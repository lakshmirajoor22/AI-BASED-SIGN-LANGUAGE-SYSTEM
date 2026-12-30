import type { LandmarkPoint, RecognitionPrediction, TrainingSampleEntity } from './types.ts';

/**
 * Modular recognition interface mirroring Java's com.signspeak.service.SignRecognitionEngine.
 * Swap this implementation for a TensorFlow Serving, ONNX Runtime, or Python ML microservice
 * without changing controllers or frontend clients.
 */
export interface SignRecognitionEngine {
  readonly engineName: string;
  predict(
    landmarks: LandmarkPoint[],
    customSamples?: TrainingSampleEntity[]
  ): RecognitionPrediction;
}

function dist3(a: LandmarkPoint, b: LandmarkPoint): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = (a.z ?? 0) - (b.z ?? 0);
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

function dist2(a: LandmarkPoint, b: LandmarkPoint): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Normalizes 21 MediaPipe hand landmarks into a translation- and scale-invariant 63D vector.
 */
export function normalizeLandmarks(landmarks: LandmarkPoint[]): number[] {
  const wrist = landmarks[0];
  const middleMcp = landmarks[9];
  const palmScale = Math.max(dist3(wrist, middleMcp), 1e-4);

  const vec: number[] = [];
  for (let i = 0; i < 21; i++) {
    const pt = landmarks[i];
    vec.push(
      Number(((pt.x - wrist.x) / palmScale).toFixed(5)),
      Number(((pt.y - wrist.y) / palmScale).toFixed(5)),
      Number((((pt.z ?? 0) - (wrist.z ?? 0)) / palmScale).toFixed(5))
    );
  }
  return vec;
}

export function isValidLandmarks(raw: unknown): raw is LandmarkPoint[] {
  if (!Array.isArray(raw) || raw.length !== 21) return false;
  return raw.every(
    (pt) =>
      pt !== null &&
      typeof pt === 'object' &&
      typeof (pt as LandmarkPoint).x === 'number' &&
      typeof (pt as LandmarkPoint).y === 'number' &&
      Number.isFinite((pt as LandmarkPoint).x) &&
      Number.isFinite((pt as LandmarkPoint).y)
  );
}

/**
 * Computes anatomical finger extension states from 21 MediaPipe hand landmarks.
 * Uses wrist-to-tip vs wrist-to-PIP distance ratios for orientation robustness.
 */
export function computeFingerMetrics(lm: LandmarkPoint[]) {
  const wrist = lm[0];
  const palmScale = Math.max(dist2(wrist, lm[9]), 1e-4);

  const thumbTip = lm[4];
  const thumbIp = lm[3];
  const indexMcp = lm[5];
  const pinkyMcp = lm[17];

  const isExtended = (tipIdx: number, pipIdx: number, mcpIdx: number) => {
    const tipDist = dist2(wrist, lm[tipIdx]);
    const pipDist = dist2(wrist, lm[pipIdx]);
    const mcpDist = dist2(wrist, lm[mcpIdx]);
    return tipDist > pipDist * 1.09 && tipDist > mcpDist * 1.25;
  };

  // Thumb extends away from palm centerline (index MCP to pinky MCP midpoint)
  const thumbToPinky = dist2(thumbTip, pinkyMcp) / palmScale;
  const thumbIpToPinky = dist2(thumbIp, pinkyMcp) / palmScale;
  const thumbToIndexMcp = dist2(thumbTip, indexMcp) / palmScale;
  const thumbExtended = thumbToPinky > thumbIpToPinky * 1.08 && thumbToIndexMcp > 0.58;

  const indexExtended = isExtended(8, 6, 5);
  const middleExtended = isExtended(12, 10, 9);
  const ringExtended = isExtended(16, 14, 13);
  const pinkyExtended = isExtended(20, 18, 17);

  // Pairwise normalized distances
  const thumbIndexDist = dist2(lm[4], lm[8]) / palmScale;
  const indexMiddleDist = dist2(lm[8], lm[12]) / palmScale;
  const middleRingDist = dist2(lm[12], lm[16]) / palmScale;
  const ringPinkyDist = dist2(lm[16], lm[20]) / palmScale;

  // Vertical direction of thumb (in MediaPipe image space, smaller y is higher/up)
  const thumbDy = (lm[4].y - lm[2].y) / palmScale;
  const fingersCurledCount = [!indexExtended, !middleExtended, !ringExtended, !pinkyExtended].filter(Boolean).length;

  // Hand vertical orientation (index pointing up vs horizontal vs down)
  const indexTipDy = (lm[8].y - lm[5].y) / palmScale;
  const pinkyTipDx = Math.abs(lm[20].x - lm[0].x) / palmScale;

  return {
    thumb: thumbExtended,
    index: indexExtended,
    middle: middleExtended,
    ring: ringExtended,
    pinky: pinkyExtended,
    thumbIndexDist,
    indexMiddleDist,
    middleRingDist,
    ringPinkyDist,
    thumbDy,
    fingersCurledCount,
    indexTipDy,
    pinkyTipDx,
  };
}

interface PoseRule {
  label: string;
  meaning: string;
  score: (m: ReturnType<typeof computeFingerMetrics>) => number;
}

const STATIC_POSE_RULES: PoseRule[] = [
  {
    label: 'Hello',
    meaning: 'Open palm greeting (five fingers extended and slightly spread)',
    score: (m) => {
      if (!m.thumb || !m.index || !m.middle || !m.ring || !m.pinky) return 0;
      const spread = (m.indexMiddleDist + m.middleRingDist + m.ringPinkyDist) / 3;
      return spread >= 0.3 ? 0.94 : 0.62;
    },
  },
  {
    label: 'B',
    meaning: 'ASL Letter B (four fingers upright together, thumb tucked across palm)',
    score: (m) => {
      if (!m.index || !m.middle || !m.ring || !m.pinky) return 0;
      const together = (m.indexMiddleDist + m.middleRingDist) / 2 < 0.34;
      if (!m.thumb && together) return 0.93;
      if (!m.thumb) return 0.72;
      return 0;
    },
  },
  {
    label: 'Four',
    meaning: 'Number 4 (four fingers extended up, thumb folded into palm)',
    score: (m) => {
      if (!m.index || !m.middle || !m.ring || !m.pinky || m.thumb) return 0;
      const spread = (m.indexMiddleDist + m.middleRingDist + m.ringPinkyDist) / 3;
      return spread >= 0.34 ? 0.91 : 0.6;
    },
  },
  {
    label: 'Good',
    meaning: 'Thumbs Up / Good / Approval',
    score: (m) => {
      if (m.thumb && m.fingersCurledCount === 4 && m.thumbDy < -0.35) return 0.95;
      if (m.thumb && m.fingersCurledCount >= 3 && m.thumbDy < -0.45) return 0.76;
      return 0;
    },
  },
  {
    label: 'Bad',
    meaning: 'Thumbs Down / Disapproval',
    score: (m) => {
      if (m.thumb && m.fingersCurledCount === 4 && m.thumbDy > 0.3) return 0.95;
      if (m.thumb && m.fingersCurledCount >= 3 && m.thumbDy > 0.42) return 0.75;
      return 0;
    },
  },
  {
    label: 'Yes',
    meaning: 'Closed fist (ASL Letter A / S confirmation)',
    score: (m) => {
      if (m.fingersCurledCount === 4 && !m.thumb) return 0.92;
      if (m.fingersCurledCount === 4 && Math.abs(m.thumbDy) < 0.32) return 0.78;
      return 0;
    },
  },
  {
    label: 'I Love You',
    meaning: 'ILY sign (thumb, index, and pinky extended; middle and ring folded)',
    score: (m) => {
      if (m.thumb && m.index && !m.middle && !m.ring && m.pinky) return 0.97;
      return 0;
    },
  },
  {
    label: 'Y',
    meaning: 'ASL Letter Y / Call Me (thumb and pinky extended)',
    score: (m) => {
      if (m.thumb && !m.index && !m.middle && !m.ring && m.pinky) return 0.96;
      return 0;
    },
  },
  {
    label: 'L',
    meaning: 'ASL Letter L (index finger up and thumb out forming an L)',
    score: (m) => {
      if (m.thumb && m.index && !m.middle && !m.ring && !m.pinky && m.thumbIndexDist > 0.85) return 0.95;
      return 0;
    },
  },
  {
    label: 'One',
    meaning: 'Number 1 / Index pointing up (ASL D/1 shape)',
    score: (m) => {
      if (!m.thumb && m.index && !m.middle && !m.ring && !m.pinky && m.indexTipDy < -0.35) return 0.93;
      if (!m.thumb && m.index && !m.middle && !m.ring && !m.pinky) return 0.78;
      return 0;
    },
  },
  {
    label: 'Peace',
    meaning: 'Victory / ASL Letter V / Number 2 (index and middle spread)',
    score: (m) => {
      if (!m.thumb && m.index && m.middle && !m.ring && !m.pinky) {
        return m.indexMiddleDist >= 0.34 ? 0.95 : 0.72;
      }
      if (m.thumb && m.index && m.middle && !m.ring && !m.pinky && m.indexMiddleDist >= 0.42) {
        return 0.68;
      }
      return 0;
    },
  },
  {
    label: 'U',
    meaning: 'ASL Letter U (index and middle held upright together)',
    score: (m) => {
      if (!m.thumb && m.index && m.middle && !m.ring && !m.pinky && m.indexMiddleDist < 0.34) {
        return 0.91;
      }
      return 0;
    },
  },
  {
    label: 'Three',
    meaning: 'Number 3 / ASL Letter W (index, middle, and ring extended)',
    score: (m) => {
      if (!m.thumb && m.index && m.middle && m.ring && !m.pinky) return 0.94;
      if (m.thumb && m.index && m.middle && !m.ring && !m.pinky && m.thumbIndexDist > 0.75) return 0.85;
      return 0;
    },
  },
  {
    label: 'OK',
    meaning: 'OK sign (thumb and index tips touching, remaining three fingers extended)',
    score: (m) => {
      if (m.thumbIndexDist < 0.42 && m.middle && m.ring && m.pinky) return 0.95;
      if (m.thumbIndexDist < 0.48 && m.middle && m.ring) return 0.72;
      return 0;
    },
  },
  {
    label: 'No',
    meaning: 'Pinch / Closed Check (thumb and index pinched close, other fingers tucked)',
    score: (m) => {
      if (m.thumbIndexDist < 0.38 && !m.middle && !m.ring && !m.pinky && m.index) return 0.84;
      return 0;
    },
  },
  {
    label: 'I',
    meaning: 'ASL Letter I (only pinky finger raised)',
    score: (m) => {
      if (!m.thumb && !m.index && !m.middle && !m.ring && m.pinky) return 0.92;
      return 0;
    },
  },
];

/**
 * Deterministic landmark-geometry + optional user-trained Weighted KNN classifier.
 * Runs strictly on real 21-point MediaPipe hand coordinates — never emits random guesses.
 */
export class HybridLandmarkRecognitionEngine implements SignRecognitionEngine {
  public readonly engineName = 'MediaPipe 21-Landmark Geometric + Weighted KNN Engine';

  public predict(
    landmarks: LandmarkPoint[],
    customSamples: TrainingSampleEntity[] = []
  ): RecognitionPrediction {
    const metrics = computeFingerMetrics(landmarks);
    const fingerStates = {
      thumb: metrics.thumb,
      index: metrics.index,
      middle: metrics.middle,
      ring: metrics.ring,
      pinky: metrics.pinky,
    };

    // 1. If the user has recorded real custom KNN samples, score them with Weighted 3-NN
    if (customSamples.length > 0) {
      const vec = normalizeLandmarks(landmarks);
      const distances = customSamples
        .filter((s) => Array.isArray(s.features) && s.features.length === 63)
        .map((sample) => {
          let sumSq = 0;
          for (let i = 0; i < 63; i++) {
            const d = vec[i] - sample.features[i];
            sumSq += d * d;
          }
          return { label: sample.label, dist: Math.sqrt(sumSq) };
        })
        .sort((a, b) => a.dist - b.dist);

      if (distances.length > 0 && distances[0].dist < 1.35) {
        const k = Math.min(5, distances.length);
        const weights = new Map<string, number>();
        let totalWeight = 0;
        for (let i = 0; i < k; i++) {
          const item = distances[i];
          const w = 1 / (item.dist + 0.08);
          weights.set(item.label, (weights.get(item.label) ?? 0) + w);
          totalWeight += w;
        }
        const ranked = Array.from(weights.entries())
          .map(([label, w]) => ({
            label,
            confidence: Math.min(99, Math.round((w / totalWeight) * 100 * Math.max(0.55, 1 - distances[0].dist / 2.6))),
          }))
          .sort((a, b) => b.confidence - a.confidence);

        if (ranked[0] && ranked[0].confidence >= 60) {
          return {
            recognized: true,
            label: ranked[0].label,
            meaning: `Custom KNN match (${distances.length} recorded sample${distances.length === 1 ? '' : 's'})`,
            confidence: ranked[0].confidence,
            engine: 'Weighted KNN (User-Recorded Landmarks)',
            candidates: ranked.slice(0, 3),
            fingerStates,
            note: 'Classified against normalized 63D vectors recorded by the user.',
          };
        }
      }
    }

    // 2. Deterministic Geometric Pose Classifier
    const scored = STATIC_POSE_RULES.map((rule) => ({
      label: rule.label,
      meaning: rule.meaning,
      confidence: Math.round(rule.score(metrics) * 100),
    }))
      .filter((r) => r.confidence > 0)
      .sort((a, b) => b.confidence - a.confidence);

    if (scored.length === 0 || scored[0].confidence < 65) {
      return {
        recognized: false,
        label: 'Unrecognized Pose',
        meaning: 'Hand detected, but pose does not match one of the 16 supported static gestures.',
        confidence: scored[0]?.confidence ?? null,
        engine: 'Geometric Landmark Classifier',
        candidates: scored.slice(0, 3).map(({ label, confidence }) => ({ label, confidence })),
        fingerStates,
        note: 'Adjust hand framing or record a custom KNN sample for this gesture.',
      };
    }

    return {
      recognized: true,
      label: scored[0].label,
      meaning: scored[0].meaning,
      confidence: scored[0].confidence,
      engine: 'Geometric Landmark Classifier',
      candidates: scored.slice(0, 3).map(({ label, confidence }) => ({ label, confidence })),
      fingerStates,
      note: 'Derived deterministically from MediaPipe 21-point finger geometry.',
    };
  }
}
