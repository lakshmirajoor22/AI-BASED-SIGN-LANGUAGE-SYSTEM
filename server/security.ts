import crypto from 'crypto';
import type { UserRole } from './types.ts';

export interface AuthTokenPayload {
  sub: number;
  email: string;
  name: string;
  role: UserRole;
  exp: number;
}

/**
 * Mirrors Spring Security BCryptPasswordEncoder using Node's native scrypt KDF.
 */
export class PasswordService {
  private static readonly KEY_LEN = 64;
  private static readonly SCRYPT_PARAMS = { N: 16384, r: 8, p: 1 };

  public static hashPassword(plainPassword: string): string {
    const salt = crypto.randomBytes(16).toString('hex');
    const derived = crypto
      .scryptSync(plainPassword, salt, this.KEY_LEN, this.SCRYPT_PARAMS)
      .toString('hex');
    return `scrypt:${salt}:${derived}`;
  }

  public static verifyPassword(plainPassword: string, storedHash: string): boolean {
    const parts = storedHash.split(':');
    if (parts.length !== 3 || parts[0] !== 'scrypt') {
      return false;
    }
    const [, salt, originalHex] = parts;
    try {
      const derived = crypto.scryptSync(plainPassword, salt, this.KEY_LEN, this.SCRYPT_PARAMS);
      const original = Buffer.from(originalHex, 'hex');
      if (derived.length !== original.length) {
        return false;
      }
      return crypto.timingSafeEqual(derived, original);
    } catch {
      return false;
    }
  }

  public static validatePasswordPolicy(password: string): string | null {
    if (typeof password !== 'string' || password.length < 8) {
      return 'Password must be at least 8 characters long.';
    }
    if (password.length > 128) {
      return 'Password must be fewer than 128 characters.';
    }
    if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      return 'Password must include at least one letter and one number.';
    }
    return null;
  }
}

/**
 * HMAC-SHA256 stateless Bearer token issuer & verifier.
 * Uses process.env.SESSION_SECRET if provided, otherwise an ephemeral CSPRNG key in memory.
 */
export class TokenService {
  private readonly secret: Buffer;
  private readonly ttlMs = 1000 * 60 * 60 * 12; // 12 hours

  constructor() {
    const envSecret = process.env.SESSION_SECRET;
    if (envSecret && envSecret.length >= 16) {
      this.secret = Buffer.from(envSecret, 'utf8');
    } else {
      this.secret = crypto.randomBytes(32);
    }
  }

  public sign(payload: Omit<AuthTokenPayload, 'exp'>): string {
    const body: AuthTokenPayload = {
      ...payload,
      exp: Date.now() + this.ttlMs,
    };
    const encoded = Buffer.from(JSON.stringify(body), 'utf8').toString('base64url');
    const sig = crypto.createHmac('sha256', this.secret).update(encoded).digest('base64url');
    return `${encoded}.${sig}`;
  }

  public verify(token: string): AuthTokenPayload | null {
    if (!token || typeof token !== 'string') return null;
    const dotIndex = token.indexOf('.');
    if (dotIndex <= 0) return null;
    const encoded = token.slice(0, dotIndex);
    const sig = token.slice(dotIndex + 1);
    const expectedSig = crypto
      .createHmac('sha256', this.secret)
      .update(encoded)
      .digest('base64url');

    const sigBuf = Buffer.from(sig, 'utf8');
    const expectedBuf = Buffer.from(expectedSig, 'utf8');
    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return null;
    }
    try {
      const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as AuthTokenPayload;
      if (typeof parsed.sub !== 'number' || typeof parsed.exp !== 'number') return null;
      if (Date.now() > parsed.exp) return null;
      return parsed;
    } catch {
      return null;
    }
  }
}
