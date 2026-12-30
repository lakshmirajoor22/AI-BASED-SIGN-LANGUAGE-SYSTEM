import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Camera,
  CameraOff,
  Volume2,
  Square,
  Plus,
  Trash2,
  Save,
  RotateCcw,
  Upload,
  Loader2,
  SlidersHorizontal,
} from 'lucide-react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { api, ApiError } from '../services/api';
import { getAvailableVoices, isSpeechSupported, speakText, stopSpeech } from '../services/speech';
import type { LandmarkPoint, PageRoute, PredictionResult, SignEntry, TrainingSample, User } from '../types';

interface RecognitionPageProps {
  user: User | null;
  token: string | null;
  signs: SignEntry[];
  onNavigate: (route: PageRoute) => void;
  onNotify: (message: string, type?: 'success' | 'error') => void;
}

const HAND_CONNECTIONS: Array<[number, number]> = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];

const WASM_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm';
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

export const RecognitionPage: React.FC<RecognitionPageProps> = ({
  user,
  token,
  signs,
  onNavigate,
  onNotify,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const landmarkerRef = useRef<HandLandmarker | null>(null);
  const imageLandmarkerRef = useRef<HandLandmarker | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastPredictAtRef = useRef<number>(0);
  const predictInFlightRef = useRef<boolean>(false);
  const smoothBufferRef = useRef<string[]>([]);
  const latestLandmarksRef = useRef<LandmarkPoint[] | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [modelLoading, setModelLoading] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [handDetected, setHandDetected] = useState(false);
  const [prediction, setPrediction] = useState<PredictionResult | null>(null);
  const [smoothedLabel, setSmoothedLabel] = useState('');
  const [lastMode, setLastMode] = useState<'LIVE_CAMERA' | 'IMAGE_UPLOAD'>('LIVE_CAMERA');
  const [staticPreviewUrl, setStaticPreviewUrl] = useState<string | null>(null);

  // Sentence Builder state
  const [words, setWords] = useState<string[]>([]);
  const [manualWord, setManualWord] = useState('');
  const [savingSentence, setSavingSentence] = useState(false);
  const [savingWord, setSavingWord] = useState(false);

  // Speech state
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState('');
  const [speechRate, setSpeechRate] = useState(1.0);
  const [speaking, setSpeaking] = useState(false);

  // Custom KNN Training samples
  const [samples, setSamples] = useState<TrainingSample[]>([]);
  const [sampleLabel, setSampleLabel] = useState('Hello');
  const [recordingSample, setRecordingSample] = useState(false);

  const supportedSigns = signs.filter((s) => s.supportedByModel);

  // Load TTS voices
  useEffect(() => {
    if (!isSpeechSupported()) return;
    const loadVoices = () => {
      const list = getAvailableVoices();
      setVoices(list);
      if (list.length > 0 && !selectedVoiceURI) {
        setSelectedVoiceURI(list[0].voiceURI);
      }
    };
    loadVoices();
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
      stopSpeech();
    };
  }, [selectedVoiceURI]);

  // Load user's custom KNN samples
  useEffect(() => {
    if (!token) {
      setSamples([]);
      return;
    }
    api
      .getSamples(token)
      .then((res) => setSamples(res.samples))
      .catch(() => setSamples([]));
  }, [token]);

  const drawLandmarks = useCallback(
    (landmarks: LandmarkPoint[], width: number, height: number, mirror: boolean) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.clearRect(0, 0, width, height);
      const px = (pt: LandmarkPoint) => (mirror ? (1 - pt.x) * width : pt.x * width);
      const py = (pt: LandmarkPoint) => pt.y * height;

      // Connections
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      for (const [startIdx, endIdx] of HAND_CONNECTIONS) {
        const a = landmarks[startIdx];
        const b = landmarks[endIdx];
        if (!a || !b) continue;
        ctx.strokeStyle = startIdx === 0 || endIdx <= 4 ? '#7c3aed' : '#2563eb';
        ctx.beginPath();
        ctx.moveTo(px(a), py(a));
        ctx.lineTo(px(b), py(b));
        ctx.stroke();
      }

      // 21 landmark nodes
      for (let i = 0; i < landmarks.length; i++) {
        const pt = landmarks[i];
        const isTip = i === 4 || i === 8 || i === 12 || i === 16 || i === 20;
        ctx.beginPath();
        ctx.arc(px(pt), py(pt), isTip ? 5 : 3.2, 0, Math.PI * 2);
        ctx.fillStyle = isTip ? '#7c3aed' : '#ffffff';
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = isTip ? '#ffffff' : '#2563eb';
        ctx.stroke();
      }
    },
    []
  );

  const clearOverlay = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
  }, []);

  const callBackendPredict = useCallback(
    async (landmarks: LandmarkPoint[], immediate = false) => {
      const now = performance.now();
      if (!immediate && (now - lastPredictAtRef.current < 210 || predictInFlightRef.current)) {
        return;
      }
      lastPredictAtRef.current = now;
      predictInFlightRef.current = true;
      try {
        const res = await api.predict(landmarks, token);
        const p = res.prediction;
        setPrediction(p);

        if (p.recognized) {
          const buf = smoothBufferRef.current;
          buf.push(p.label);
          if (buf.length > 5) buf.shift();
          const counts = new Map<string, number>();
          for (const item of buf) {
            counts.set(item, (counts.get(item) ?? 0) + 1);
          }
          let topLabel = p.label;
          let topCount = 0;
          counts.forEach((c, lbl) => {
            if (c > topCount) {
              topCount = c;
              topLabel = lbl;
            }
          });
          setSmoothedLabel(topLabel);
        } else {
          smoothBufferRef.current = [];
          setSmoothedLabel('');
        }
      } catch {
        // Keep last state quiet without flooding UI
      } finally {
        predictInFlightRef.current = false;
      }
    },
    [token]
  );

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    clearOverlay();
    latestLandmarksRef.current = null;
    setCameraActive(false);
    setHandDetected(false);
  }, [clearOverlay]);

  useEffect(() => {
    return () => {
      stopCamera();
      landmarkerRef.current?.close();
      imageLandmarkerRef.current?.close();
    };
  }, [stopCamera]);

  const ensureVideoLandmarker = async (): Promise<HandLandmarker> => {
    if (landmarkerRef.current) return landmarkerRef.current;
    const vision = await FilesetResolver.forVisionTasks(WASM_URL);
    const lm = await HandLandmarker.createFromOptions(vision, {
      baseOptions: { modelAssetPath: MODEL_URL, delegate: 'GPU' },
      runningMode: 'VIDEO',
      numHands: 1,
      minHandDetectionConfidence: 0.55,
      minHandPresenceConfidence: 0.55,
      minTrackingConfidence: 0.5,
    });
    landmarkerRef.current = lm;
    return lm;
  };

  const ensureImageLandmarker = async (): Promise<HandLandmarker> => {
    if (imageLandmarkerRef.current) return imageLandmarkerRef.current;
    const vision = await FilesetResolver.forVisionTasks(WASM_URL);
    const lm = await HandLandmarker.createFromOptions(vision, {
      baseOptions: { modelAssetPath: MODEL_URL, delegate: 'CPU' },
      runningMode: 'IMAGE',
      numHands: 1,
      minHandDetectionConfidence: 0.45,
    });
    imageLandmarkerRef.current = lm;
    return lm;
  };

  const startCamera = async () => {
    setCameraError('');
    setStaticPreviewUrl(null);
    setLastMode('LIVE_CAMERA');

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Your browser does not support webcam access (getUserMedia).');
      return;
    }

    setModelLoading(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 960 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;

      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        await video.play();
      }

      const landmarker = await ensureVideoLandmarker();
      setCameraActive(true);
      setModelLoading(false);

      let lastVideoTime = -1;
      const detectLoop = () => {
        const v = videoRef.current;
        if (!v || !streamRef.current) return;

        if (v.readyState >= 2 && v.currentTime !== lastVideoTime) {
          lastVideoTime = v.currentTime;
          const result = landmarker.detectForVideo(v, performance.now());
          if (result.landmarks && result.landmarks.length > 0) {
            const lm = result.landmarks[0].map((p) => ({ x: p.x, y: p.y, z: p.z }));
            latestLandmarksRef.current = lm;
            setHandDetected(true);
            drawLandmarks(lm, v.videoWidth || 640, v.videoHeight || 480, true);
            void callBackendPredict(lm);
          } else {
            latestLandmarksRef.current = null;
            setHandDetected(false);
            clearOverlay();
          }
        }
        rafRef.current = requestAnimationFrame(detectLoop);
      };
      rafRef.current = requestAnimationFrame(detectLoop);
    } catch (err: any) {
      stopCamera();
      setModelLoading(false);
      if (err?.name === 'NotAllowedError') {
        setCameraError(
          'Camera permission was denied. Allow webcam access in your browser bar and try again.'
        );
      } else {
        setCameraError(
          err?.message ||
            'Could not initialize webcam or MediaPipe HandLandmarker. You can also test with an uploaded hand image.'
        );
      }
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    stopCamera();
    setCameraError('');
    setLastMode('IMAGE_UPLOAD');

    const objectUrl = URL.createObjectURL(file);
    setStaticPreviewUrl(objectUrl);
    setModelLoading(true);

    try {
      const img = new Image();
      img.src = objectUrl;
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Failed to load selected image.'));
      });

      const landmarker = await ensureImageLandmarker();
      const result = landmarker.detect(img);
      if (result.landmarks && result.landmarks.length > 0) {
        const lm = result.landmarks[0].map((p) => ({ x: p.x, y: p.y, z: p.z }));
        latestLandmarksRef.current = lm;
        setHandDetected(true);
        drawLandmarks(lm, img.naturalWidth, img.naturalHeight, false);
        await callBackendPredict(lm, true);
        onNotify('Hand landmarks detected from uploaded image.', 'success');
      } else {
        latestLandmarksRef.current = null;
        setHandDetected(false);
        setPrediction(null);
        clearOverlay();
        setCameraError('No hand was detected in that image. Try a clearer, well-lit hand photo.');
      }
    } catch (err: any) {
      setCameraError(err?.message || 'Unable to process image with MediaPipe.');
    } finally {
      setModelLoading(false);
      e.target.value = '';
    }
  };

  const handleSpeak = (text: string) => {
    if (!text.trim()) return;
    if (!isSpeechSupported()) {
      onNotify('Web Speech API is not supported in this browser.', 'error');
      return;
    }
    speakText(text, {
      voiceURI: selectedVoiceURI,
      rate: speechRate,
      onStart: () => setSpeaking(true),
      onEnd: () => setSpeaking(false),
    });
  };

  const handleAddRecognizedWord = () => {
    const label = smoothedLabel || (prediction?.recognized ? prediction.label : '');
    if (!label) return;
    setWords((prev) => [...prev, label]);
    onNotify(`Added "${label}" to sentence builder.`, 'success');
  };

  const handleSaveWordHistory = async () => {
    const label = smoothedLabel || (prediction?.recognized ? prediction.label : '');
    if (!label) return;
    if (!token) {
      onNotify('Please sign in to save recognition history.', 'error');
      onNavigate('login');
      return;
    }
    setSavingWord(true);
    try {
      await api.saveHistory(token, {
        recognizedText: label,
        recognitionType: prediction?.engine.includes('KNN') ? 'CUSTOM_KNN' : lastMode,
        confidence: prediction?.confidence ?? null,
      });
      onNotify(`Saved "${label}" to recognition history.`, 'success');
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Failed to save record.', 'error');
    } finally {
      setSavingWord(false);
    }
  };

  const handleAddManualWord = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = manualWord.trim();
    if (!trimmed) return;
    setWords((prev) => [...prev, trimmed]);
    setManualWord('');
  };

  const handleSaveSentence = async () => {
    const sentence = words.join(' ').trim();
    if (!sentence) return;
    if (!token) {
      onNotify('Please sign in to save sentences.', 'error');
      onNavigate('login');
      return;
    }
    setSavingSentence(true);
    try {
      await api.saveSentence(token, sentence);
      onNotify('Sentence saved to database.', 'success');
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Could not save sentence.', 'error');
    } finally {
      setSavingSentence(false);
    }
  };

  const handleRecordSample = async () => {
    if (!token) {
      onNotify('Sign in to record custom KNN training samples.', 'error');
      onNavigate('login');
      return;
    }
    const lm = latestLandmarksRef.current;
    if (!lm) {
      onNotify('No hand currently detected. Show a clear hand pose first.', 'error');
      return;
    }
    if (!sampleLabel.trim()) {
      onNotify('Enter a label for the gesture sample.', 'error');
      return;
    }
    setRecordingSample(true);
    try {
      const res = await api.addSample(token, sampleLabel.trim(), lm);
      setSamples((prev) => [...prev, res.sample]);
      onNotify(res.message, 'success');
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Failed to save sample.', 'error');
    } finally {
      setRecordingSample(false);
    }
  };

  const handleDeleteSample = async (id: number) => {
    if (!token) return;
    try {
      await api.deleteSample(token, id);
      setSamples((prev) => prev.filter((s) => s.id !== id));
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Failed to delete sample.', 'error');
    }
  };

  const clearRecognition = () => {
    smoothBufferRef.current = [];
    setSmoothedLabel('');
    setPrediction(null);
  };

  const activeWord = smoothedLabel || (prediction?.recognized ? prediction.label : '');
  const sentenceText = words.join(' ');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Live Sign Recognition
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Real MediaPipe 21-point hand landmark tracking with deterministic geometric + custom
            KNN classification.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!cameraActive ? (
            <button
              type="button"
              disabled={modelLoading}
              onClick={startCamera}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {modelLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Camera className="w-4 h-4" />
              )}
              <span>{modelLoading ? 'Loading Model...' : 'Start Camera'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={stopCamera}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <CameraOff className="w-4 h-4" />
              <span>Stop Camera</span>
            </button>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            className="hidden"
          />
          <button
            type="button"
            disabled={modelLoading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-100 bg-white dark:bg-[#0F172A] border border-slate-300 dark:border-slate-700 hover:border-blue-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>Test Image</span>
          </button>
        </div>
      </div>

      {cameraError && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-sm text-amber-800 dark:text-amber-300"
        >
          {cameraError}
        </div>
      )}

      {/* Main Split Workspace */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Camera + Landmark Canvas */}
        <div className="lg:col-span-7 space-y-4">
          <div className="relative aspect-[4/3] w-full rounded-xl overflow-hidden bg-slate-900 border border-slate-200 dark:border-slate-800">
            <video
              ref={videoRef}
              playsInline
              muted
              className={`w-full h-full object-cover scale-x-[-1] ${cameraActive ? 'block' : 'hidden'}`}
            />
            {!cameraActive && staticPreviewUrl && (
              <img
                src={staticPreviewUrl}
                alt="Uploaded hand gesture test"
                className="w-full h-full object-contain bg-slate-950"
              />
            )}
            <canvas
              ref={canvasRef}
              className={`absolute inset-0 w-full h-full pointer-events-none ${
                cameraActive ? 'object-cover' : 'object-contain'
              }`}
            />
            {!cameraActive && !staticPreviewUrl && (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-slate-900 via-[#0F172A] to-indigo-950 text-white">
                <Camera className="w-10 h-10 text-blue-400 mb-3" />
                <p className="text-lg font-medium">Camera preview is ready</p>
                <p className="mt-1.5 text-sm text-slate-300 max-w-sm">
                  Click <strong>Start Camera</strong> to track hand landmarks in real time, or{' '}
                  <strong>Test Image</strong> to classify a static hand photo.
                </p>
              </div>
            )}

            {(cameraActive || staticPreviewUrl) && (
              <div className="absolute top-3 left-3 px-3 py-1 rounded-md bg-slate-950/75 text-xs text-white backdrop-blur-sm">
                {handDetected ? 'Hand detected (21 landmarks)' : 'No hand in frame'}
              </div>
            )}
          </div>

          {/* Supported Gestures Reference Strip */}
          <div className="p-4 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
              Supported static gestures ({supportedSigns.length}) — not full ISL/ASL coverage
            </p>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {supportedSigns.map((s) => s.signName).join(' · ')}
            </p>
          </div>
        </div>

        {/* Recognition Result + Speech + Finger Telemetry */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-violet-700 dark:text-violet-400">
                Recognition Result
              </p>
              <button
                type="button"
                onClick={clearRecognition}
                className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            </div>

            <div className="mt-3 min-h-[84px]">
              {!handDetected ? (
                <div>
                  <p className="text-2xl font-semibold text-slate-400 dark:text-slate-500">
                    Waiting for hand
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    No random or placeholder predictions are emitted.
                  </p>
                </div>
              ) : prediction?.recognized ? (
                <div>
                  <p className="text-4xl font-semibold tracking-tight text-slate-900 dark:text-white">
                    {activeWord}
                  </p>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
                    {prediction.meaning}
                  </p>
                </div>
              ) : (
                <div>
                  <p className="text-2xl font-semibold text-amber-600 dark:text-amber-400">
                    Unrecognized pose
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {prediction?.note || 'Hold a supported static gesture clearly inside the frame.'}
                  </p>
                </div>
              )}
            </div>

            {/* Real Confidence Indicator */}
            <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                <span>Model confidence</span>
                <span className="font-mono tabular-nums text-slate-900 dark:text-white">
                  {handDetected && prediction?.confidence !== null && prediction?.confidence !== undefined
                    ? `${prediction.confidence}%`
                    : '—'}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-blue-600 to-violet-600 transition-all duration-150"
                  style={{
                    width: `${
                      handDetected && prediction?.confidence ? prediction.confidence : 0
                    }%`,
                  }}
                />
              </div>
              {prediction && (
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  Engine: {prediction.engine}
                </p>
              )}
            </div>

            {/* Finger Extension Readout */}
            {handDetected && prediction?.fingerStates && (
              <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                  Detected finger extension
                </p>
                <div className="grid grid-cols-5 gap-1.5 text-center text-xs">
                  {(['thumb', 'index', 'middle', 'ring', 'pinky'] as const).map((f) => {
                    const up = prediction.fingerStates[f];
                    return (
                      <div
                        key={f}
                        className={`py-1.5 rounded-md font-medium capitalize ${
                          up
                            ? 'bg-blue-600/12 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300'
                            : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                        }`}
                      >
                        {f}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Primary Result Actions */}
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={!activeWord}
                onClick={handleAddRecognizedWord}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-45 rounded-lg transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add to Sentence</span>
              </button>
              <button
                type="button"
                disabled={!activeWord}
                onClick={() => handleSpeak(activeWord)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-sm font-semibold text-slate-800 dark:text-slate-100 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-45 rounded-lg transition-colors cursor-pointer"
              >
                <Volume2 className="w-4 h-4" />
                <span>Speak Word</span>
              </button>
            </div>
            <button
              type="button"
              disabled={!activeWord || savingWord}
              onClick={handleSaveWordHistory}
              className="mt-2.5 w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-violet-700 dark:text-violet-300 border border-violet-300 dark:border-violet-800 hover:bg-violet-50 dark:hover:bg-violet-950/40 disabled:opacity-45 rounded-lg transition-colors cursor-pointer"
            >
              {savingWord ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>Save Word to History</span>
            </button>
          </div>

          {/* Text-to-Speech Controls */}
          <div className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-5 space-y-3.5">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Text-to-Speech Settings (Web Speech API)
            </h2>
            <div>
              <label
                htmlFor="tts-voice"
                className="block text-xs text-slate-500 dark:text-slate-400 mb-1"
              >
                Voice
              </label>
              <select
                id="tts-voice"
                value={selectedVoiceURI}
                onChange={(e) => setSelectedVoiceURI(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-900 dark:text-white"
              >
                {voices.length === 0 ? (
                  <option value="">Default System Voice</option>
                ) : (
                  voices.map((v) => (
                    <option key={v.voiceURI} value={v.voiceURI}>
                      {v.name} ({v.lang})
                    </option>
                  ))
                )}
              </select>
            </div>
            <div>
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
                <label htmlFor="tts-rate">Speech speed</label>
                <span className="font-mono tabular-nums">{speechRate.toFixed(1)}x</span>
              </div>
              <input
                id="tts-rate"
                type="range"
                min={0.5}
                max={2}
                step={0.1}
                value={speechRate}
                onChange={(e) => setSpeechRate(Number(e.target.value))}
                className="w-full accent-blue-600"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Sentence Builder Module */}
      <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Sentence Builder
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Combine recognized words into English sentences, speak them aloud, and save to the
              database.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {speaking ? (
              <button
                type="button"
                onClick={() => {
                  stopSpeech();
                  setSpeaking(false);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-white bg-rose-600 hover:bg-rose-700 rounded-lg cursor-pointer"
              >
                <Square className="w-3.5 h-3.5" />
                <span>Stop Speech</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={!sentenceText}
                onClick={() => handleSpeak(sentenceText)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-white bg-violet-700 hover:bg-violet-800 disabled:opacity-45 rounded-lg cursor-pointer"
              >
                <Volume2 className="w-4 h-4" />
                <span>Speak Sentence</span>
              </button>
            )}
            <button
              type="button"
              disabled={!sentenceText || savingSentence}
              onClick={handleSaveSentence}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-45 rounded-lg cursor-pointer"
            >
              {savingSentence ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>Save Sentence</span>
            </button>
            <button
              type="button"
              disabled={words.length === 0}
              onClick={() => setWords([])}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-45 rounded-lg cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Clear</span>
            </button>
          </div>
        </div>

        {/* Assembled sentence preview */}
        <div className="p-4 rounded-lg bg-slate-50 dark:bg-[#111827] border border-slate-200 dark:border-slate-800 min-h-[64px] flex items-center">
          {sentenceText ? (
            <p className="text-lg font-medium text-slate-900 dark:text-white">{sentenceText}</p>
          ) : (
            <p className="text-sm text-slate-400 dark:text-slate-500">
              No words added yet. Use “Add to Sentence” above or type a word below.
            </p>
          )}
        </div>

        {/* Removable Word Tokens */}
        {words.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {words.map((word, idx) => (
              <button
                key={`${word}-${idx}`}
                type="button"
                onClick={() => setWords((prev) => prev.filter((_, i) => i !== idx))}
                title="Click to remove word"
                className="inline-flex items-center gap-1.5 px-3 py-1 text-sm font-medium rounded-md bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-blue-200 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/50 dark:hover:text-rose-300 transition-colors cursor-pointer"
              >
                <span>{word}</span>
                <span aria-hidden="true">×</span>
              </button>
            ))}
          </div>
        )}

        <form onSubmit={handleAddManualWord} className="mt-4 flex gap-2.5 max-w-md">
          <input
            type="text"
            value={manualWord}
            onChange={(e) => setManualWord(e.target.value)}
            placeholder="Add custom word manually..."
            className="flex-1 px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-900 dark:text-white"
          />
          <button
            type="submit"
            className="px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg cursor-pointer"
          >
            Add
          </button>
        </form>
      </section>

      {/* Custom KNN Sample Trainer (Real ML Extension) */}
      <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-violet-600 dark:text-violet-400" />
              <span>Custom Gesture Trainer (Weighted KNN)</span>
            </h2>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Record real normalized 63D hand landmark vectors from your camera to personalize or
              add new static signs to the recognition engine.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <input
              type="text"
              value={sampleLabel}
              onChange={(e) => setSampleLabel(e.target.value)}
              placeholder="Gesture label (e.g. Namaste)"
              className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-900 dark:text-white w-48"
            />
            <button
              type="button"
              disabled={!handDetected || recordingSample}
              onClick={handleRecordSample}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-violet-700 hover:bg-violet-800 disabled:opacity-45 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {recordingSample && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Record Sample</span>
            </button>
          </div>
        </div>

        {samples.length > 0 ? (
          <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap gap-2">
            {samples.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => handleDeleteSample(s.id)}
                title="Remove training sample"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-md bg-violet-50 dark:bg-violet-950/40 text-violet-800 dark:text-violet-300 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
              >
                <span>{s.label}</span>
                <span aria-hidden="true">×</span>
              </button>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            {user
              ? 'No custom samples recorded yet. Show a hand pose in the camera above and click Record Sample.'
              : 'Sign in to save personal Weighted KNN training samples.'}
          </p>
        )}
      </section>
    </div>
  );
};
