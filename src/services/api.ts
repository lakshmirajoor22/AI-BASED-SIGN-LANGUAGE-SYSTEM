import type {
  AdminStats,
  LandmarkPoint,
  PredictionResult,
  ProjectFileMeta,
  RecognitionHistoryEntry,
  SavedSentence,
  SignCategory,
  SignEntry,
  TrainingSample,
  User,
} from '../types';

export class ApiError extends Error {
  public readonly status: number;
  public readonly code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) ?? {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const response = await fetch(path, {
    ...options,
    headers,
  });
  let payload: any = null;
  try {
    payload = await response.json();
  } catch {
    throw new ApiError('Unexpected non-JSON response from server.', response.status);
  }
  if (!response.ok || payload?.success === false) {
    throw new ApiError(
      payload?.error || `Request failed with status ${response.status}`,
      response.status,
      payload?.code
    );
  }
  return payload as T;
}

export const api = {
  // Auth
  register: (body: { name: string; email: string; password: string }) =>
    request<{ token: string; user: User; message: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  login: (body: { email: string; password: string }) =>
    request<{ token: string; user: User; message: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  logout: () => request<{ message: string }>('/api/auth/logout', { method: 'POST' }),

  // Profile
  getProfile: (token: string) =>
    request<{
      user: User;
      stats: {
        recognitionCount: number;
        savedSentenceCount: number;
        trainingSampleCount: number;
      };
    }>('/api/user/profile', {}, token),

  updateProfile: (token: string, name: string) =>
    request<{ user: User; message: string }>(
      '/api/user/profile',
      { method: 'PUT', body: JSON.stringify({ name }) },
      token
    ),

  // Recognition
  predict: (landmarks: LandmarkPoint[], token?: string | null) =>
    request<{ prediction: PredictionResult }>(
      '/api/recognition/predict',
      { method: 'POST', body: JSON.stringify({ landmarks }) },
      token
    ),

  // Training samples (Real KNN)
  getSamples: (token: string) =>
    request<{ samples: TrainingSample[] }>('/api/models/samples', {}, token),

  addSample: (token: string, label: string, landmarks: LandmarkPoint[]) =>
    request<{ sample: TrainingSample; message: string }>(
      '/api/models/samples',
      { method: 'POST', body: JSON.stringify({ label, landmarks }) },
      token
    ),

  deleteSample: (token: string, id: number) =>
    request<{ message: string }>(`/api/models/samples/${id}`, { method: 'DELETE' }, token),

  // History
  getHistory: (token: string) =>
    request<{ history: RecognitionHistoryEntry[] }>('/api/recognition/history', {}, token),

  saveHistory: (
    token: string,
    body: {
      recognizedText: string;
      recognitionType: RecognitionHistoryEntry['recognitionType'];
      confidence: number | null;
    }
  ) =>
    request<{ entry: RecognitionHistoryEntry; message: string }>(
      '/api/recognition/history',
      { method: 'POST', body: JSON.stringify(body) },
      token
    ),

  deleteHistory: (token: string, id: number) =>
    request<{ message: string }>(
      `/api/recognition/history/${id}`,
      { method: 'DELETE' },
      token
    ),

  // Sentences
  getSentences: (token: string) =>
    request<{ sentences: SavedSentence[] }>('/api/sentences', {}, token),

  saveSentence: (token: string, sentence: string) =>
    request<{ sentence: SavedSentence; message: string }>(
      '/api/sentences',
      { method: 'POST', body: JSON.stringify({ sentence }) },
      token
    ),

  toggleFavoriteSentence: (token: string, id: number) =>
    request<{ sentence: SavedSentence }>(
      `/api/sentences/${id}/favorite`,
      { method: 'PATCH' },
      token
    ),

  deleteSentence: (token: string, id: number) =>
    request<{ message: string }>(`/api/sentences/${id}`, { method: 'DELETE' }, token),

  // Dictionary
  getSigns: () => request<{ signs: SignEntry[] }>('/api/signs'),

  addSign: (
    token: string,
    body: {
      signName: string;
      meaning: string;
      description: string;
      category: SignCategory;
      imageUrl?: string;
      fingerHint?: string;
      supportedByModel: boolean;
    }
  ) =>
    request<{ sign: SignEntry; message: string }>(
      '/api/signs',
      { method: 'POST', body: JSON.stringify(body) },
      token
    ),

  deleteSign: (token: string, id: number) =>
    request<{ message: string }>(`/api/signs/${id}`, { method: 'DELETE' }, token),

  // Admin
  getAdminStatus: () => request<{ adminConfigured: boolean }>('/api/admin/status'),

  bootstrapAdmin: (body: { name: string; email: string; password: string }) =>
    request<{ token: string; user: User; message: string }>('/api/admin/bootstrap', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  getAdminStats: (token: string) =>
    request<{ stats: AdminStats }>('/api/admin/stats', {}, token),

  getAdminUsers: (token: string) =>
    request<{ users: User[] }>('/api/admin/users', {}, token),

  getAdminActivity: (token: string) =>
    request<{ activity: RecognitionHistoryEntry[] }>('/api/admin/activity', {}, token),

  // Java backend source viewer
  listProjectFiles: () => request<{ files: ProjectFileMeta[] }>('/api/project/files'),

  getProjectFile: (key: string) =>
    request<{ meta: ProjectFileMeta; content: string }>(`/api/project/files/${key}`),
};
