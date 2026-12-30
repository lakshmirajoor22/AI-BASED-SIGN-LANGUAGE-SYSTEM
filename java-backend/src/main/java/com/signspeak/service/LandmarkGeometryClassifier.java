package com.signspeak.service;

import com.signspeak.dto.ApiDtos.LandmarkDto;
import com.signspeak.dto.ApiDtos.PredictionResponse;
import org.springframework.stereotype.Service;
import java.util.List;

/**
 * Deterministic geometric classifier operating on 21 real MediaPipe hand landmarks.
 * Mirrors the TypeScript engine used in the live preview — zero random predictions.
 */
@Service
public class LandmarkGeometryClassifier implements SignRecognitionEngine {

    @Override
    public String getEngineName() {
        return "Geometric Landmark Classifier (16 Static Gestures)";
    }

    private double dist(LandmarkDto a, LandmarkDto b) {
        double dx = a.x() - b.x();
        double dy = a.y() - b.y();
        return Math.sqrt(dx * dx + dy * dy);
    }

    private boolean isExtended(List<LandmarkDto> lm, int tip, int pip, int mcp) {
        LandmarkDto wrist = lm.get(0);
        double tipDist = dist(wrist, lm.get(tip));
        double pipDist = dist(wrist, lm.get(pip));
        double mcpDist = dist(wrist, lm.get(mcp));
        return tipDist > pipDist * 1.09 && tipDist > mcpDist * 1.25;
    }

    @Override
    public PredictionResponse predict(List<LandmarkDto> lm) {
        if (lm == null || lm.size() != 21) {
            throw new IllegalArgumentException("Expected exactly 21 hand landmarks.");
        }

        LandmarkDto wrist = lm.get(0);
        double palmScale = Math.max(dist(wrist, lm.get(9)), 1e-4);

        boolean thumb = (dist(lm.get(4), lm.get(17)) / palmScale)
                > (dist(lm.get(3), lm.get(17)) / palmScale) * 1.08
                && (dist(lm.get(4), lm.get(5)) / palmScale) > 0.58;
        boolean index = isExtended(lm, 8, 6, 5);
        boolean middle = isExtended(lm, 12, 10, 9);
        boolean ring = isExtended(lm, 16, 14, 13);
        boolean pinky = isExtended(lm, 20, 18, 17);

        double thumbIndexDist = dist(lm.get(4), lm.get(8)) / palmScale;
        double indexMiddleDist = dist(lm.get(8), lm.get(12)) / palmScale;
        double middleRingDist = dist(lm.get(12), lm.get(16)) / palmScale;
        double ringPinkyDist = dist(lm.get(16), lm.get(20)) / palmScale;
        double thumbDy = (lm.get(4).y() - lm.get(2).y()) / palmScale;

        int curled = (!index ? 1 : 0) + (!middle ? 1 : 0) + (!ring ? 1 : 0) + (!pinky ? 1 : 0);

        if (thumb && index && !middle && !ring && pinky) {
            return match("I Love You", "ILY expression", 97);
        }
        if (thumb && !index && !middle && !ring && pinky) {
            return match("Y", "Alphabet letter Y / Call Me", 96);
        }
        if (thumb && curled == 4 && thumbDy < -0.35) {
            return match("Good", "Thumbs Up / Approval", 95);
        }
        if (thumb && curled == 4 && thumbDy > 0.30) {
            return match("Bad", "Thumbs Down / Disapproval", 95);
        }
        if (thumb && index && !middle && !ring && !pinky && thumbIndexDist > 0.85) {
            return match("L", "Alphabet letter L", 95);
        }
        if (thumbIndexDist < 0.42 && middle && ring && pinky) {
            return match("OK", "OK sign", 95);
        }
        if (thumb && index && middle && ring && pinky) {
            double spread = (indexMiddleDist + middleRingDist + ringPinkyDist) / 3.0;
            return spread >= 0.30
                    ? match("Hello", "Open palm greeting", 94)
                    : match("Hello", "Flat palm gesture", 68);
        }
        if (!thumb && index && middle && ring && pinky) {
            double spread = (indexMiddleDist + middleRingDist) / 2.0;
            return spread < 0.34
                    ? match("B", "Alphabet letter B", 93)
                    : match("Four", "Number 4", 91);
        }
        if (!thumb && index && middle && ring && !pinky) {
            return match("Three", "Number 3 / ASL W", 94);
        }
        if (!thumb && index && middle && !ring && !pinky) {
            return indexMiddleDist >= 0.34
                    ? match("Peace", "Victory / Number 2 / ASL V", 95)
                    : match("U", "Alphabet letter U", 91);
        }
        if (!thumb && index && !middle && !ring && !pinky) {
            return match("One", "Number 1 / Index point", 93);
        }
        if (!thumb && !index && !middle && !ring && pinky) {
            return match("I", "Alphabet letter I", 92);
        }
        if (curled == 4 && !thumb) {
            return match("Yes", "Closed fist (ASL A/S)", 92);
        }
        if (thumbIndexDist < 0.38 && index && !middle && !ring && !pinky) {
            return match("No", "Pinch / Negative check", 84);
        }

        return new PredictionResponse(
                false,
                "Unrecognized Pose",
                "Hand detected, but pose does not match one of the 16 supported static gestures.",
                null,
                getEngineName(),
                "Provide a supported static pose or swap in a trained ML classifier."
        );
    }

    private PredictionResponse match(String label, String meaning, int confidence) {
        return new PredictionResponse(
                true,
                label,
                meaning,
                confidence,
                getEngineName(),
                "Classified deterministically from 21 MediaPipe hand landmarks."
        );
    }
}
