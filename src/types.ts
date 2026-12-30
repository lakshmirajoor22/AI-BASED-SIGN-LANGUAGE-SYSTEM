export type PageRoute =
  | 'home'
  | 'login'
  | 'register'
  | 'dashboard'
  | 'recognition'
  | 'dictionary'
  | 'history'
  | 'profile'
  | 'admin'
  | 'architecture';

export type UserRole = 'USER' | 'ADMIN';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface RecognitionHistoryEntry {
  id: number;
  userId: number;
  userName?: string;
  recognizedText: string;
  recognitionDate: string;
  recognitionType: 'LIVE_CAMERA' | 'IMAGE_UPLOAD' | 'SERVER_API' | 'CUSTOM_KNN';
  confidence: number | null;
}

export interface SavedSentence {
  id: number;
  userId: number;
  sentence: string;
  isFavorite: boolean;
  createdAt: string;
}

export type SignCategory = 'Alphabet' | 'Numbers' | 'Common Words' | 'Custom';

export interface SignEntry {
  id: number;
  signName: string;
  meaning: string;
  description: string;
  imageUrl: string;
  category: SignCategory;
  poseKey: string;
  supportedByModel: boolean;
  fingerHint: string;
}

export interface LandmarkPoint {
  x: number;
  y: number;
  z: number;
}

export interface PredictionResult {
  recognized: boolean;
  label: string;
  meaning: string;
  confidence: number | null;
  engine: string;
  candidates: Array<{ label: string; confidence: number }>;
  fingerStates: {
    thumb: boolean;
    index: boolean;
    middle: boolean;
    ring: boolean;
    pinky: boolean;
  };
  note: string;
}

export interface TrainingSample {
  id: number;
  userId: number;
  label: string;
  features: number[];
  createdAt: string;
}

export interface AdminStats {
  totalUsers: number;
  totalRecognitions: number;
  totalSentences: number;
  totalSigns: number;
  totalTrainingSamples: number;
  topSigns: Array<{ word: string; count: number }>;
}

export interface ProjectFileMeta {
  key: string;
  label: string;
  relativePath: string;
  language: 'java' | 'sql' | 'xml' | 'properties' | 'markdown';
  category: string;
}
