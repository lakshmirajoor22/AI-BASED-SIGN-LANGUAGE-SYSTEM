import fs from 'fs';
import path from 'path';
import type {
  DatabaseSchema,
  PublicUserDto,
  RecognitionHistoryEntity,
  SavedSentenceEntity,
  SignDictionaryEntity,
  TrainingSampleEntity,
  UserEntity,
} from './types.ts';

const INITIAL_SIGNS: Omit<SignDictionaryEntity, 'id'>[] = [
  {
    signName: 'Hello',
    meaning: 'Open palm greeting',
    description: 'Raise one hand facing the camera with all five fingers extended and slightly separated.',
    imageUrl: '',
    category: 'Common Words',
    poseKey: 'hello',
    supportedByModel: true,
    fingerHint: 'All 5 fingers open and spread',
  },
  {
    signName: 'Yes',
    meaning: 'Affirmation / Closed fist (ASL A/S)',
    description: 'Curl all four fingers into the palm and keep the thumb resting tightly alongside the index finger.',
    imageUrl: '',
    category: 'Common Words',
    poseKey: 'yes',
    supportedByModel: true,
    fingerHint: '4 fingers curled, thumb tucked',
  },
  {
    signName: 'No',
    meaning: 'Pinch / Negative check',
    description: 'Bring the tip of the thumb and index finger close together while tucking the middle, ring, and pinky fingers.',
    imageUrl: '',
    category: 'Common Words',
    poseKey: 'no',
    supportedByModel: true,
    fingerHint: 'Thumb + index pinched',
  },
  {
    signName: 'Good',
    meaning: 'Thumbs up / Approval',
    description: 'Close all four fingers into a fist and extend the thumb straight upward.',
    imageUrl: '',
    category: 'Common Words',
    poseKey: 'good',
    supportedByModel: true,
    fingerHint: 'Thumb pointing up, fist closed',
  },
  {
    signName: 'Bad',
    meaning: 'Thumbs down / Disapproval',
    description: 'Close all four fingers into a fist and point the thumb clearly downward.',
    imageUrl: '',
    category: 'Common Words',
    poseKey: 'bad',
    supportedByModel: true,
    fingerHint: 'Thumb pointing down, fist closed',
  },
  {
    signName: 'I Love You',
    meaning: 'ILY expression',
    description: 'Extend the thumb, index finger, and pinky finger simultaneously while folding the middle and ring fingers.',
    imageUrl: '',
    category: 'Common Words',
    poseKey: 'ily',
    supportedByModel: true,
    fingerHint: 'Thumb, index, and pinky extended',
  },
  {
    signName: 'Peace',
    meaning: 'Victory / Number 2 / ASL V',
    description: 'Raise the index and middle fingers in a clear V shape while folding the thumb, ring, and pinky fingers.',
    imageUrl: '',
    category: 'Common Words',
    poseKey: 'peace',
    supportedByModel: true,
    fingerHint: 'Index and middle spread in V',
  },
  {
    signName: 'OK',
    meaning: 'Acknowledgment / Okay',
    description: 'Touch the thumb tip and index fingertip to form a circle while extending the middle, ring, and pinky fingers.',
    imageUrl: '',
    category: 'Common Words',
    poseKey: 'ok',
    supportedByModel: true,
    fingerHint: 'Thumb-index ring, 3 fingers up',
  },
  {
    signName: 'B',
    meaning: 'Alphabet letter B',
    description: 'Hold all four fingers upright and pressed tightly together with the thumb folded across the palm.',
    imageUrl: '',
    category: 'Alphabet',
    poseKey: 'b',
    supportedByModel: true,
    fingerHint: '4 fingers straight together',
  },
  {
    signName: 'I',
    meaning: 'Alphabet letter I',
    description: 'Make a closed fist and extend only the pinky finger straight upward.',
    imageUrl: '',
    category: 'Alphabet',
    poseKey: 'i',
    supportedByModel: true,
    fingerHint: 'Only pinky finger raised',
  },
  {
    signName: 'L',
    meaning: 'Alphabet letter L',
    description: 'Point the index finger straight up and extend the thumb outward at a 90-degree angle.',
    imageUrl: '',
    category: 'Alphabet',
    poseKey: 'l',
    supportedByModel: true,
    fingerHint: 'Thumb + index at 90°',
  },
  {
    signName: 'U',
    meaning: 'Alphabet letter U',
    description: 'Extend the index and middle fingers straight upward and hold them pressed together.',
    imageUrl: '',
    category: 'Alphabet',
    poseKey: 'u',
    supportedByModel: true,
    fingerHint: 'Index + middle together',
  },
  {
    signName: 'Y',
    meaning: 'Alphabet letter Y / Call Me',
    description: 'Fold the index, middle, and ring fingers into the palm while extending both the thumb and pinky.',
    imageUrl: '',
    category: 'Alphabet',
    poseKey: 'y',
    supportedByModel: true,
    fingerHint: 'Thumb + pinky out',
  },
  {
    signName: 'One',
    meaning: 'Number 1 / Index point',
    description: 'Extend only the index finger straight upward while keeping the thumb and other three fingers curled.',
    imageUrl: '',
    category: 'Numbers',
    poseKey: 'one',
    supportedByModel: true,
    fingerHint: 'Only index finger up',
  },
  {
    signName: 'Three',
    meaning: 'Number 3 / ASL W',
    description: 'Extend the index, middle, and ring fingers upward while folding the pinky and thumb across the palm.',
    imageUrl: '',
    category: 'Numbers',
    poseKey: 'three',
    supportedByModel: true,
    fingerHint: 'Index, middle, ring extended',
  },
  {
    signName: 'Four',
    meaning: 'Number 4',
    description: 'Extend all four fingers upward and slightly apart while folding the thumb tightly into the palm.',
    imageUrl: '',
    category: 'Numbers',
    poseKey: 'four',
    supportedByModel: true,
    fingerHint: '4 fingers spread, thumb tucked',
  },
];

export class JsonDatabaseRepository {
  private readonly filePath: string;
  private data: DatabaseSchema;

  constructor(dataDir = path.resolve(process.cwd(), 'data')) {
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    this.filePath = path.join(dataDir, 'signspeak_store.json');
    this.data = this.loadOrSeed();
  }

  private loadOrSeed(): DatabaseSchema {
    if (fs.existsSync(this.filePath)) {
      try {
        const raw = fs.readFileSync(this.filePath, 'utf8');
        const parsed = JSON.parse(raw) as DatabaseSchema;
        if (parsed && parsed.counters && Array.isArray(parsed.signDictionary)) {
          return parsed;
        }
      } catch {
        // Re-seed if corrupted
      }
    }

    const seededSigns: SignDictionaryEntity[] = INITIAL_SIGNS.map((sign, idx) => ({
      ...sign,
      id: idx + 1,
    }));

    const initial: DatabaseSchema = {
      counters: {
        users: 0,
        history: 0,
        sentences: 0,
        signs: seededSigns.length,
        samples: 0,
      },
      users: [],
      recognitionHistory: [],
      savedSentences: [],
      signDictionary: seededSigns,
      trainingSamples: [],
    };
    this.persist(initial);
    return initial;
  }

  private persist(next: DatabaseSchema = this.data): void {
    const tmpPath = `${this.filePath}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(next, null, 2), 'utf8');
    fs.renameSync(tmpPath, this.filePath);
  }

  public static toPublicUser(user: UserEntity): PublicUserDto {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    };
  }

  // ---- Users ----
  public hasAdmin(): boolean {
    return this.data.users.some((u) => u.role === 'ADMIN');
  }

  public findUserByEmail(email: string): UserEntity | undefined {
    const norm = email.trim().toLowerCase();
    return this.data.users.find((u) => u.email.toLowerCase() === norm);
  }

  public findUserById(id: number): UserEntity | undefined {
    return this.data.users.find((u) => u.id === id);
  }

  public createUser(name: string, email: string, passwordHash: string, role: 'USER' | 'ADMIN'): UserEntity {
    const id = ++this.data.counters.users;
    const entity: UserEntity = {
      id,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      passwordHash,
      role,
      createdAt: new Date().toISOString(),
    };
    this.data.users.push(entity);
    this.persist();
    return entity;
  }

  public updateUserName(id: number, name: string): UserEntity | null {
    const user = this.findUserById(id);
    if (!user) return null;
    user.name = name.trim();
    this.persist();
    return user;
  }

  public listUsers(): PublicUserDto[] {
    return this.data.users.map(JsonDatabaseRepository.toPublicUser);
  }

  // ---- Recognition History ----
  public addHistory(
    userId: number,
    recognizedText: string,
    recognitionType: RecognitionHistoryEntity['recognitionType'],
    confidence: number | null
  ): RecognitionHistoryEntity {
    const id = ++this.data.counters.history;
    const user = this.findUserById(userId);
    const entry: RecognitionHistoryEntity = {
      id,
      userId,
      userName: user?.name ?? 'User',
      recognizedText: recognizedText.trim(),
      recognitionDate: new Date().toISOString(),
      recognitionType,
      confidence,
    };
    this.data.recognitionHistory.unshift(entry);
    this.persist();
    return entry;
  }

  public getHistoryByUser(userId: number): RecognitionHistoryEntity[] {
    return this.data.recognitionHistory.filter((h) => h.userId === userId);
  }

  public getAllHistory(): RecognitionHistoryEntity[] {
    return this.data.recognitionHistory.slice(0, 200);
  }

  public deleteHistory(id: number, userId: number, isAdmin: boolean): boolean {
    const idx = this.data.recognitionHistory.findIndex((h) => h.id === id);
    if (idx === -1) return false;
    if (!isAdmin && this.data.recognitionHistory[idx].userId !== userId) {
      return false;
    }
    this.data.recognitionHistory.splice(idx, 1);
    this.persist();
    return true;
  }

  // ---- Saved Sentences ----
  public addSentence(userId: number, sentence: string): SavedSentenceEntity {
    const id = ++this.data.counters.sentences;
    const entry: SavedSentenceEntity = {
      id,
      userId,
      sentence: sentence.trim(),
      isFavorite: false,
      createdAt: new Date().toISOString(),
    };
    this.data.savedSentences.unshift(entry);
    this.persist();
    return entry;
  }

  public getSentencesByUser(userId: number): SavedSentenceEntity[] {
    return this.data.savedSentences.filter((s) => s.userId === userId);
  }

  public toggleFavoriteSentence(id: number, userId: number): SavedSentenceEntity | null {
    const entry = this.data.savedSentences.find((s) => s.id === id && s.userId === userId);
    if (!entry) return null;
    entry.isFavorite = !entry.isFavorite;
    this.persist();
    return entry;
  }

  public deleteSentence(id: number, userId: number): boolean {
    const idx = this.data.savedSentences.findIndex((s) => s.id === id && s.userId === userId);
    if (idx === -1) return false;
    this.data.savedSentences.splice(idx, 1);
    this.persist();
    return true;
  }

  // ---- Sign Dictionary ----
  public listSigns(): SignDictionaryEntity[] {
    return this.data.signDictionary;
  }

  public findSignById(id: number): SignDictionaryEntity | undefined {
    return this.data.signDictionary.find((s) => s.id === id);
  }

  public addSign(payload: Omit<SignDictionaryEntity, 'id'>): SignDictionaryEntity {
    const id = ++this.data.counters.signs;
    const entry: SignDictionaryEntity = { ...payload, id };
    this.data.signDictionary.push(entry);
    this.persist();
    return entry;
  }

  public deleteSign(id: number): boolean {
    const idx = this.data.signDictionary.findIndex((s) => s.id === id);
    if (idx === -1) return false;
    this.data.signDictionary.splice(idx, 1);
    this.persist();
    return true;
  }

  // ---- Training Samples (User-Recorded KNN vectors) ----
  public listSamplesByUser(userId: number): TrainingSampleEntity[] {
    return this.data.trainingSamples.filter((s) => s.userId === userId);
  }

  public addSample(userId: number, label: string, features: number[]): TrainingSampleEntity {
    const id = ++this.data.counters.samples;
    const entry: TrainingSampleEntity = {
      id,
      userId,
      label: label.trim(),
      features,
      createdAt: new Date().toISOString(),
    };
    this.data.trainingSamples.push(entry);
    this.persist();
    return entry;
  }

  public deleteSample(id: number, userId: number): boolean {
    const idx = this.data.trainingSamples.findIndex((s) => s.id === id && s.userId === userId);
    if (idx === -1) return false;
    this.data.trainingSamples.splice(idx, 1);
    this.persist();
    return true;
  }

  // ---- Admin Statistics ----
  public getStats() {
    const wordCounts = new Map<string, number>();
    for (const h of this.data.recognitionHistory) {
      wordCounts.set(h.recognizedText, (wordCounts.get(h.recognizedText) ?? 0) + 1);
    }
    const topSigns = Array.from(wordCounts.entries())
      .map(([word, count]) => ({ word, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    return {
      totalUsers: this.data.users.length,
      totalRecognitions: this.data.recognitionHistory.length,
      totalSentences: this.data.savedSentences.length,
      totalSigns: this.data.signDictionary.length,
      totalTrainingSamples: this.data.trainingSamples.length,
      topSigns,
    };
  }
}
