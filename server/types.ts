export type UserRole = 'USER' | 'ADMIN';

export interface UserEntity {
  id: number;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  createdAt: string;
}

export interface PublicUserDto {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface RecognitionHistoryEntity {
  id: number;
  userId: number;
  userName?: string;
  recognizedText: string;
  recognitionDate: string; // ISO timestamp
  recognitionType: 'LIVE_CAMERA' | 'IMAGE_UPLOAD' | 'SERVER_API' | 'CUSTOM_KNN';
  confidence: number | null;
}

export interface SavedSentenceEntity {
  id: number;
  userId: number;
  sentence: string;
  isFavorite: boolean;
  createdAt: string;
}

export type SignCategory = 'Alphabet' | 'Numbers' | 'Common Words' | 'Custom';

export interface SignDictionaryEntity {
  id: number;
  signName: string;
  meaning: string;
  description: string;
  imageUrl: string;
  category: SignCategory;
  poseKey: string; // Maps to hand pose vector illustration & classifier key
  supportedByModel: boolean;
  fingerHint: string;
}

export interface LandmarkPoint {
  x: number;
  y: number;
  z: number;
}

export interface TrainingSampleEntity {
  id: number;
  userId: number;
  label: string;
  features: number[]; // Normalized 63D vector (21 * 3)
  createdAt: string;
}

export interface RecognitionPrediction {
  recognized: boolean;
  label: string;
  meaning: string;
  confidence: number | null; // 0..100 when model supports confidence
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

export interface DatabaseSchema {
  counters: {
    users: number;
    history: number;
    sentences: number;
    signs: number;
    samples: number;
  };
  users: UserEntity[];
  recognitionHistory: RecognitionHistoryEntity[];
  savedSentences: SavedSentenceEntity[];
  signDictionary: SignDictionaryEntity[];
  trainingSamples: TrainingSampleEntity[];
}
