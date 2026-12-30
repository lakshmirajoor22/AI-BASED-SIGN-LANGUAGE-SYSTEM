import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { JsonDatabaseRepository } from './server/storage.ts';
import { PasswordService, TokenService, type AuthTokenPayload } from './server/security.ts';
import {
  HybridLandmarkRecognitionEngine,
  isValidLandmarks,
  normalizeLandmarks,
} from './server/recognitionEngine.ts';
import { PROJECT_FILE_ALLOWLIST, readAllowlistedProjectFile } from './server/projectFiles.ts';
import type { SignCategory } from './server/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface AuthedRequest extends Request {
  user?: AuthTokenPayload;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_CATEGORIES = new Set<SignCategory>(['Alphabet', 'Numbers', 'Common Words', 'Custom']);

function sanitizeImageUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

function sendError(res: Response, status: number, message: string, code?: string) {
  res.status(status).json({
    success: false,
    error: message,
    code: code ?? 'API_ERROR',
    timestamp: new Date().toISOString(),
  });
}

async function startServer() {
  const app = express();
  const repo = new JsonDatabaseRepository();
  const tokenService = new TokenService();
  const recognitionEngine = new HybridLandmarkRecognitionEngine();

  app.use(express.json({ limit: '512kb' }));

  // Auth helpers
  const extractUser = (req: Request): AuthTokenPayload | null => {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) return null;
    const token = header.slice('Bearer '.length).trim();
    return tokenService.verify(token);
  };

  const requireAuth = (req: AuthedRequest, res: Response, next: NextFunction) => {
    const user = extractUser(req);
    if (!user) {
      sendError(res, 401, 'Authentication required. Please sign in.', 'UNAUTHORIZED');
      return;
    }
    req.user = user;
    next();
  };

  const requireAdmin = (req: AuthedRequest, res: Response, next: NextFunction) => {
    const user = extractUser(req);
    if (!user) {
      sendError(res, 401, 'Authentication required.', 'UNAUTHORIZED');
      return;
    }
    if (user.role !== 'ADMIN') {
      sendError(res, 403, 'Administrator privileges are required for this action.', 'FORBIDDEN');
      return;
    }
    req.user = user;
    next();
  };

  // ---------------- Health & Admin Bootstrap ----------------
  app.get('/api/health', (_req, res) => {
    res.json({
      success: true,
      service: 'SignSpeak AI REST API',
      engine: recognitionEngine.engineName,
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/admin/status', (_req, res) => {
    res.json({
      success: true,
      adminConfigured: repo.hasAdmin(),
    });
  });

  /**
   * One-time atomic first-run Admin setup/claim endpoint.
   * Locks permanently once an admin account exists in the store.
   */
  app.post('/api/admin/bootstrap', (req, res) => {
    if (repo.hasAdmin()) {
      sendError(res, 409, 'An administrator account is already configured.', 'ADMIN_EXISTS');
      return;
    }
    const { name, email, password } = req.body ?? {};
    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 80) {
      sendError(res, 400, 'Please enter a full name (2–80 characters).', 'VALIDATION_ERROR');
      return;
    }
    if (typeof email !== 'string' || !EMAIL_RE.test(email.trim())) {
      sendError(res, 400, 'Please enter a valid email address.', 'VALIDATION_ERROR');
      return;
    }
    const pwErr = PasswordService.validatePasswordPolicy(password);
    if (pwErr) {
      sendError(res, 400, pwErr, 'VALIDATION_ERROR');
      return;
    }
    if (repo.findUserByEmail(email)) {
      sendError(res, 409, 'An account with this email already exists.', 'EMAIL_TAKEN');
      return;
    }

    const passwordHash = PasswordService.hashPassword(password);
    const admin = repo.createUser(name, email, passwordHash, 'ADMIN');
    const token = tokenService.sign({
      sub: admin.id,
      email: admin.email,
      name: admin.name,
      role: admin.role,
    });

    res.status(201).json({
      success: true,
      message: 'Administrator account created successfully.',
      token,
      user: JsonDatabaseRepository.toPublicUser(admin),
    });
  });

  // ---------------- Authentication API ----------------
  app.post('/api/auth/register', (req, res) => {
    const { name, email, password } = req.body ?? {};
    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 80) {
      sendError(res, 400, 'Name must be between 2 and 80 characters.', 'VALIDATION_ERROR');
      return;
    }
    if (typeof email !== 'string' || !EMAIL_RE.test(email.trim())) {
      sendError(res, 400, 'Please provide a valid email address.', 'VALIDATION_ERROR');
      return;
    }
    const pwErr = PasswordService.validatePasswordPolicy(password);
    if (pwErr) {
      sendError(res, 400, pwErr, 'VALIDATION_ERROR');
      return;
    }
    if (repo.findUserByEmail(email)) {
      sendError(res, 409, 'An account with this email address already exists.', 'EMAIL_TAKEN');
      return;
    }

    const passwordHash = PasswordService.hashPassword(password);
    const user = repo.createUser(name, email, passwordHash, 'USER');
    const token = tokenService.sign({
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });

    res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      token,
      user: JsonDatabaseRepository.toPublicUser(user),
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body ?? {};
    if (typeof email !== 'string' || typeof password !== 'string') {
      sendError(res, 400, 'Email and password are required.', 'VALIDATION_ERROR');
      return;
    }
    const user = repo.findUserByEmail(email);
    if (!user || !PasswordService.verifyPassword(password, user.passwordHash)) {
      sendError(res, 401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
      return;
    }

    const token = tokenService.sign({
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });

    res.json({
      success: true,
      message: 'Signed in successfully.',
      token,
      user: JsonDatabaseRepository.toPublicUser(user),
    });
  });

  app.post('/api/auth/logout', (_req, res) => {
    res.json({
      success: true,
      message: 'Signed out. Token cleared client-side.',
    });
  });

  // ---------------- User Profile API ----------------
  app.get('/api/user/profile', requireAuth, (req: AuthedRequest, res) => {
    const user = repo.findUserById(req.user!.sub);
    if (!user) {
      sendError(res, 404, 'User profile not found.', 'NOT_FOUND');
      return;
    }
    const historyCount = repo.getHistoryByUser(user.id).length;
    const sentenceCount = repo.getSentencesByUser(user.id).length;
    const sampleCount = repo.listSamplesByUser(user.id).length;

    res.json({
      success: true,
      user: JsonDatabaseRepository.toPublicUser(user),
      stats: {
        recognitionCount: historyCount,
        savedSentenceCount: sentenceCount,
        trainingSampleCount: sampleCount,
      },
    });
  });

  app.put('/api/user/profile', requireAuth, (req: AuthedRequest, res) => {
    const { name } = req.body ?? {};
    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 80) {
      sendError(res, 400, 'Name must be between 2 and 80 characters.', 'VALIDATION_ERROR');
      return;
    }
    const updated = repo.updateUserName(req.user!.sub, name);
    if (!updated) {
      sendError(res, 404, 'User not found.', 'NOT_FOUND');
      return;
    }
    res.json({
      success: true,
      message: 'Profile updated successfully.',
      user: JsonDatabaseRepository.toPublicUser(updated),
    });
  });

  // ---------------- Recognition Prediction API ----------------
  app.post('/api/recognition/predict', (req, res) => {
    const { landmarks } = req.body ?? {};
    if (!isValidLandmarks(landmarks)) {
      sendError(
        res,
        400,
        'Expected exactly 21 MediaPipe hand landmarks with finite { x, y, z } coordinates.',
        'INVALID_LANDMARKS'
      );
      return;
    }

    const user = extractUser(req);
    const customSamples = user ? repo.listSamplesByUser(user.sub) : [];
    const prediction = recognitionEngine.predict(landmarks, customSamples);

    res.json({
      success: true,
      prediction,
    });
  });

  // ---------------- Custom KNN Training Samples API ----------------
  app.get('/api/models/samples', requireAuth, (req: AuthedRequest, res) => {
    const samples = repo.listSamplesByUser(req.user!.sub);
    res.json({
      success: true,
      samples,
    });
  });

  app.post('/api/models/samples', requireAuth, (req: AuthedRequest, res) => {
    const { label, landmarks } = req.body ?? {};
    if (typeof label !== 'string' || label.trim().length < 1 || label.trim().length > 40) {
      sendError(res, 400, 'Gesture label must be between 1 and 40 characters.', 'VALIDATION_ERROR');
      return;
    }
    if (!isValidLandmarks(landmarks)) {
      sendError(res, 400, 'Valid 21-point hand landmarks are required to record a sample.', 'INVALID_LANDMARKS');
      return;
    }
    const existing = repo.listSamplesByUser(req.user!.sub);
    if (existing.length >= 250) {
      sendError(res, 400, 'Maximum of 250 custom training samples reached per account.', 'LIMIT_EXCEEDED');
      return;
    }
    const features = normalizeLandmarks(landmarks);
    const sample = repo.addSample(req.user!.sub, label, features);
    res.status(201).json({
      success: true,
      message: `Recorded training sample for "${sample.label}".`,
      sample,
    });
  });

  app.delete('/api/models/samples/:id', requireAuth, (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      sendError(res, 400, 'Invalid sample ID.', 'VALIDATION_ERROR');
      return;
    }
    const ok = repo.deleteSample(id, req.user!.sub);
    if (!ok) {
      sendError(res, 404, 'Training sample not found.', 'NOT_FOUND');
      return;
    }
    res.json({ success: true, message: 'Sample deleted.' });
  });

  // ---------------- Recognition History API ----------------
  app.get('/api/recognition/history', requireAuth, (req: AuthedRequest, res) => {
    const history = repo.getHistoryByUser(req.user!.sub);
    res.json({
      success: true,
      history,
    });
  });

  app.post('/api/recognition/history', requireAuth, (req: AuthedRequest, res) => {
    const { recognizedText, recognitionType, confidence } = req.body ?? {};
    if (
      typeof recognizedText !== 'string' ||
      recognizedText.trim().length < 1 ||
      recognizedText.trim().length > 200
    ) {
      sendError(res, 400, 'Recognized text must be between 1 and 200 characters.', 'VALIDATION_ERROR');
      return;
    }
    const allowedTypes = new Set(['LIVE_CAMERA', 'IMAGE_UPLOAD', 'SERVER_API', 'CUSTOM_KNN']);
    const type = allowedTypes.has(recognitionType) ? recognitionType : 'LIVE_CAMERA';
    const safeConfidence =
      typeof confidence === 'number' && Number.isFinite(confidence)
        ? Math.max(0, Math.min(100, Math.round(confidence)))
        : null;

    const entry = repo.addHistory(req.user!.sub, recognizedText, type, safeConfidence);
    res.status(201).json({
      success: true,
      message: 'Recognition entry saved.',
      entry,
    });
  });

  app.delete('/api/recognition/history/:id', requireAuth, (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      sendError(res, 400, 'Invalid history record ID.', 'VALIDATION_ERROR');
      return;
    }
    const ok = repo.deleteHistory(id, req.user!.sub, req.user!.role === 'ADMIN');
    if (!ok) {
      sendError(res, 404, 'Recognition history record not found.', 'NOT_FOUND');
      return;
    }
    res.json({
      success: true,
      message: 'Recognition history record deleted.',
    });
  });

  // ---------------- Saved Sentences API ----------------
  app.get('/api/sentences', requireAuth, (req: AuthedRequest, res) => {
    const sentences = repo.getSentencesByUser(req.user!.sub);
    res.json({
      success: true,
      sentences,
    });
  });

  app.post('/api/sentences', requireAuth, (req: AuthedRequest, res) => {
    const { sentence } = req.body ?? {};
    if (typeof sentence !== 'string' || sentence.trim().length < 1 || sentence.trim().length > 500) {
      sendError(res, 400, 'Sentence must be between 1 and 500 characters.', 'VALIDATION_ERROR');
      return;
    }
    const entry = repo.addSentence(req.user!.sub, sentence);
    res.status(201).json({
      success: true,
      message: 'Sentence saved successfully.',
      sentence: entry,
    });
  });

  app.patch('/api/sentences/:id/favorite', requireAuth, (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      sendError(res, 400, 'Invalid sentence ID.', 'VALIDATION_ERROR');
      return;
    }
    const updated = repo.toggleFavoriteSentence(id, req.user!.sub);
    if (!updated) {
      sendError(res, 404, 'Saved sentence not found.', 'NOT_FOUND');
      return;
    }
    res.json({
      success: true,
      sentence: updated,
    });
  });

  app.delete('/api/sentences/:id', requireAuth, (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      sendError(res, 400, 'Invalid sentence ID.', 'VALIDATION_ERROR');
      return;
    }
    const ok = repo.deleteSentence(id, req.user!.sub);
    if (!ok) {
      sendError(res, 404, 'Saved sentence not found.', 'NOT_FOUND');
      return;
    }
    res.json({
      success: true,
      message: 'Saved sentence deleted.',
    });
  });

  // ---------------- Sign Dictionary API ----------------
  app.get('/api/signs', (_req, res) => {
    res.json({
      success: true,
      signs: repo.listSigns(),
    });
  });

  app.get('/api/signs/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      sendError(res, 400, 'Invalid sign ID.', 'VALIDATION_ERROR');
      return;
    }
    const sign = repo.findSignById(id);
    if (!sign) {
      sendError(res, 404, 'Sign dictionary entry not found.', 'NOT_FOUND');
      return;
    }
    res.json({
      success: true,
      sign,
    });
  });

  app.post('/api/signs', requireAdmin, (req: AuthedRequest, res) => {
    const { signName, meaning, description, category, imageUrl, fingerHint, supportedByModel } = req.body ?? {};
    if (typeof signName !== 'string' || signName.trim().length < 1 || signName.trim().length > 50) {
      sendError(res, 400, 'Sign name is required (1–50 characters).', 'VALIDATION_ERROR');
      return;
    }
    if (typeof meaning !== 'string' || meaning.trim().length < 1 || meaning.trim().length > 120) {
      sendError(res, 400, 'Meaning is required (1–120 characters).', 'VALIDATION_ERROR');
      return;
    }
    if (typeof description !== 'string' || description.trim().length < 5 || description.trim().length > 400) {
      sendError(res, 400, 'Gesture description must be at least 5 characters.', 'VALIDATION_ERROR');
      return;
    }
    const safeCat: SignCategory = VALID_CATEGORIES.has(category) ? category : 'Custom';
    const created = repo.addSign({
      signName: signName.trim(),
      meaning: meaning.trim(),
      description: description.trim(),
      category: safeCat,
      imageUrl: sanitizeImageUrl(imageUrl),
      poseKey: signName.trim().toLowerCase().replace(/[^a-z0-9]/g, '') || 'custom',
      supportedByModel: Boolean(supportedByModel),
      fingerHint: typeof fingerHint === 'string' ? fingerHint.trim().slice(0, 80) : 'Custom gesture entry',
    });

    res.status(201).json({
      success: true,
      message: 'Sign dictionary entry added.',
      sign: created,
    });
  });

  app.delete('/api/signs/:id', requireAdmin, (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      sendError(res, 400, 'Invalid sign ID.', 'VALIDATION_ERROR');
      return;
    }
    const ok = repo.deleteSign(id);
    if (!ok) {
      sendError(res, 404, 'Sign dictionary entry not found.', 'NOT_FOUND');
      return;
    }
    res.json({
      success: true,
      message: 'Sign dictionary entry removed.',
    });
  });

  // ---------------- Admin Dashboard API ----------------
  app.get('/api/admin/stats', requireAdmin, (_req, res) => {
    res.json({
      success: true,
      stats: repo.getStats(),
    });
  });

  app.get('/api/admin/users', requireAdmin, (_req, res) => {
    res.json({
      success: true,
      users: repo.listUsers(),
    });
  });

  app.get('/api/admin/activity', requireAdmin, (_req, res) => {
    res.json({
      success: true,
      activity: repo.getAllHistory(),
    });
  });

  // ---------------- Java Spring Boot Project Explorer API ----------------
  app.get('/api/project/files', (_req, res) => {
    res.json({
      success: true,
      files: PROJECT_FILE_ALLOWLIST,
    });
  });

  app.get('/api/project/files/:key', (req, res) => {
    const result = readAllowlistedProjectFile(req.params.key);
    if (!result) {
      sendError(res, 404, 'Project file not found.', 'NOT_FOUND');
      return;
    }
    res.json({
      success: true,
      meta: result.meta,
      content: result.content,
    });
  });

  // Catch-all JSON 404 for unknown API routes
  app.use('/api/*', (_req, res) => {
    sendError(res, 404, 'API endpoint not found.', 'NOT_FOUND');
  });

  // ---------------- Frontend Serving ----------------
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  // Error middleware
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error('[SignSpeak API Error]', err.message);
    sendError(res, 500, 'An unexpected server error occurred.', 'INTERNAL_ERROR');
  });

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`SignSpeak AI server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start SignSpeak AI server:', err);
  process.exit(1);
});
