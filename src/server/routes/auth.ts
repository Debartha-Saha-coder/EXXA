import crypto from 'node:crypto';
import { Router, type Request, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import argon2 from 'argon2';
import { z } from 'zod';
import { db } from '../core/db';

const EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');
function getSessionSecret(): string {
  return process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : EPHEMERAL_FALLBACK_SECRET;
}

export const COOKIE_NAME = 'exxa_sid';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export const SignUpSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128)
    .regex(/[0-9]/, 'Password must include at least one number')
    .regex(/[A-Za-z]/, 'Password must include at least one letter'),
});

export const SignInSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required').max(128),
});

export const ForgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
});

export const UpdateProfileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
});

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: 'member' | 'judge';
  avatarColor: string;
  createdAt: string;
}

export function signSessionId(sessionId: string): string {
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(sessionId)
    .digest('base64url');
  return `${sessionId}.${sig}`;
}

export function verifySignedSessionToken(rawToken: string): string | null {
  const dot = rawToken.indexOf('.');
  if (dot <= 0) return null;
  const sessionId = rawToken.slice(0, dot);
  const sig = rawToken.slice(dot + 1);
  if (!sessionId || !sig) return null;
  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(sessionId)
    .digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length) return null;
  return crypto.timingSafeEqual(a, b) ? sessionId : null;
}

export function hashToken(sessionId: string): string {
  return crypto.createHash('sha256').update(sessionId).digest('hex');
}

export async function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  });
}

export async function verifyPassword(hash: string, password: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, password);
  } catch {
    return false;
  }
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const eq = part.indexOf('=');
    if (eq <= 0) continue;
    const key = part.slice(0, eq).trim();
    const val = decodeURIComponent(part.slice(eq + 1).trim());
    out[key] = val;
  }
  return out;
}

function isCsrfValid(req: Request): boolean {
  if (req.headers['x-exxa-csrf'] === 'exxa-client') return true;
  const origin = req.headers.origin;
  const host = req.headers.host;
  if (origin && host) {
    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }
  return false;
}

function setSessionCookie(req: Request, res: Response, signedToken: string, maxAgeSec: number): void {
  const isHttpsOrLocal =
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https' ||
    req.hostname === 'localhost' ||
    req.hostname === '127.0.0.1';
  const attrs = [
    `${COOKIE_NAME}=${encodeURIComponent(signedToken)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${maxAgeSec}`,
  ];
  if (isHttpsOrLocal) {
    attrs.push('SameSite=None', 'Secure', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function createDbSession(userId: string): string {
  const sessionId = crypto.randomBytes(24).toString('base64url');
  const tokenHash = hashToken(sessionId);
  const now = Date.now();
  db.prepare(
    'INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)'
  ).run(tokenHash, userId, now + SESSION_TTL_MS, new Date(now).toISOString());
  return signSessionId(sessionId);
}

export function getSessionUserFromRequest(req: Request): PublicUser | null {
  const cookies = parseCookies(req.headers.cookie);
  const raw = cookies[COOKIE_NAME];
  if (!raw) return null;
  const sessionId = verifySignedSessionToken(raw);
  if (!sessionId) return null;
  const tokenHash = hashToken(sessionId);
  const row = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.role, u.avatar_color, u.created_at, s.expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`
    )
    .get(tokenHash) as
    | {
        id: string;
        name: string;
        email: string;
        role: 'member' | 'judge';
        avatar_color: string;
        created_at: string;
        expires_at: number;
      }
    | undefined;
  if (!row) return null;
  if (Date.now() > row.expires_at) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    return null;
  }
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    avatarColor: row.avatar_color,
    createdAt: row.created_at,
  };
}

function envelope<T>(data: T) {
  return {
    ok: true,
    data,
    error: null,
    meta: { cached: false, ms: 0, sources: ['EXXA Auth'], replay: false },
  };
}

function errorEnvelope(code: string, message: string) {
  return {
    ok: false,
    data: null,
    error: { code, message },
    meta: { cached: false, ms: 0, sources: [], replay: false },
  };
}

const authLimiter = rateLimit({
  windowMs: 15 * 60_000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    res
      .status(429)
      .json(errorEnvelope('AUTH_RATE_LIMITED', 'Too many authentication attempts. Try again shortly.'));
  },
});

export function createAuthRouter(): Router {
  const router = Router();

  router.get('/me', (req: Request, res: Response) => {
    const user = getSessionUserFromRequest(req);
    res.json(envelope({ user }));
  });

  router.post('/signup', authLimiter, async (req: Request, res: Response) => {
    if (!isCsrfValid(req)) {
      res.status(403).json(errorEnvelope('CSRF_FAILED', 'Invalid request origin or CSRF header.'));
      return;
    }
    const parsed = SignUpSchema.safeParse(req.body);
    if (!parsed.success) {
      res
        .status(400)
        .json(errorEnvelope('VALIDATION_ERROR', parsed.error.issues[0]?.message ?? 'Invalid input'));
      return;
    }
    const { name, email, password } = parsed.data;
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email) as
      | { id: string }
      | undefined;
    if (existing) {
      res.status(409).json(errorEnvelope('EMAIL_EXISTS', 'An account with this email already exists.'));
      return;
    }

    const id = `usr_${crypto.randomUUID()}`;
    const passwordHash = await hashPassword(password);
    const createdAt = new Date().toISOString();
    const palette = ['#4f6bff', '#6ea8ff', '#8b7bff', '#34d399'];
    const avatarColor = palette[email.length % palette.length]!;

    db.prepare(
      'INSERT INTO users (id, name, email, password_hash, role, avatar_color, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(id, name, email, passwordHash, 'member', avatarColor, createdAt);

    const token = createDbSession(id);
    setSessionCookie(req, res, token, Math.floor(SESSION_TTL_MS / 1000));

    const user: PublicUser = { id, name, email, role: 'member', avatarColor, createdAt };
    res.status(201).json(envelope({ user }));
  });

  router.post('/signin', authLimiter, async (req: Request, res: Response) => {
    if (!isCsrfValid(req)) {
      res.status(403).json(errorEnvelope('CSRF_FAILED', 'Invalid request origin or CSRF header.'));
      return;
    }
    const parsed = SignInSchema.safeParse(req.body);
    if (!parsed.success) {
      res
        .status(400)
        .json(errorEnvelope('VALIDATION_ERROR', parsed.error.issues[0]?.message ?? 'Invalid input'));
      return;
    }
    const { email, password } = parsed.data;
    const row = db
      .prepare(
        'SELECT id, name, email, password_hash, role, avatar_color, created_at FROM users WHERE email = ?'
      )
      .get(email) as
      | {
          id: string;
          name: string;
          email: string;
          password_hash: string;
          role: 'member' | 'judge';
          avatar_color: string;
          created_at: string;
        }
      | undefined;

    if (!row || !(await verifyPassword(row.password_hash, password))) {
      res.status(401).json(errorEnvelope('INVALID_CREDENTIALS', 'Incorrect email or password.'));
      return;
    }

    const token = createDbSession(row.id);
    setSessionCookie(req, res, token, Math.floor(SESSION_TTL_MS / 1000));

    const user: PublicUser = {
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
      avatarColor: row.avatar_color,
      createdAt: row.created_at,
    };
    res.json(envelope({ user }));
  });

  router.post('/judge-guest', authLimiter, async (req: Request, res: Response) => {
    if (!isCsrfValid(req)) {
      res.status(403).json(errorEnvelope('CSRF_FAILED', 'Invalid request origin or CSRF header.'));
      return;
    }
    const label =
      typeof req.body?.label === 'string' && req.body.label.trim().length > 0
        ? req.body.label.trim().slice(0, 40)
        : 'Judge Guest';
    const guestEmail = 'judge.guest@exxa.local';
    let row = db
      .prepare('SELECT id, name, email, role, avatar_color, created_at FROM users WHERE email = ?')
      .get(guestEmail) as
      | {
          id: string;
          name: string;
          email: string;
          role: 'member' | 'judge';
          avatar_color: string;
          created_at: string;
        }
      | undefined;

    if (!row) {
      const id = 'usr_judge_guest';
      const createdAt = new Date().toISOString();
      const randPass = await hashPassword(crypto.randomBytes(24).toString('hex'));
      db.prepare(
        'INSERT INTO users (id, name, email, password_hash, role, avatar_color, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
      ).run(id, label, guestEmail, randPass, 'judge', '#6ea8ff', createdAt);
      row = {
        id,
        name: label,
        email: guestEmail,
        role: 'judge',
        avatar_color: '#6ea8ff',
        created_at: createdAt,
      };
    }

    const token = createDbSession(row.id);
    setSessionCookie(req, res, token, Math.floor(SESSION_TTL_MS / 1000));
    res.json(
      envelope({
        user: {
          id: row.id,
          name: row.name,
          email: row.email,
          role: row.role,
          avatarColor: row.avatar_color,
          createdAt: row.created_at,
        } satisfies PublicUser,
      })
    );
  });

  router.post('/forgot-password', authLimiter, (req: Request, res: Response) => {
    if (!isCsrfValid(req)) {
      res.status(403).json(errorEnvelope('CSRF_FAILED', 'Invalid request origin or CSRF header.'));
      return;
    }
    const parsed = ForgotPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      res
        .status(400)
        .json(errorEnvelope('VALIDATION_ERROR', parsed.error.issues[0]?.message ?? 'Invalid email'));
      return;
    }
    res.json(
      envelope({
        sent: true,
        message: 'If an EXXA account matches that email, password recovery steps have been prepared.',
      })
    );
  });

  router.patch('/profile', (req: Request, res: Response) => {
    if (!isCsrfValid(req)) {
      res.status(403).json(errorEnvelope('CSRF_FAILED', 'Invalid request origin or CSRF header.'));
      return;
    }
    const user = getSessionUserFromRequest(req);
    if (!user) {
      res.status(401).json(errorEnvelope('UNAUTHORIZED', 'Sign in to update your profile.'));
      return;
    }
    const parsed = UpdateProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      res
        .status(400)
        .json(errorEnvelope('VALIDATION_ERROR', parsed.error.issues[0]?.message ?? 'Invalid name'));
      return;
    }
    db.prepare('UPDATE users SET name = ? WHERE id = ?').run(parsed.data.name, user.id);
    res.json(envelope({ user: { ...user, name: parsed.data.name } }));
  });

  router.post('/signout', (req: Request, res: Response) => {
    if (!isCsrfValid(req)) {
      res.status(403).json(errorEnvelope('CSRF_FAILED', 'Invalid request origin or CSRF header.'));
      return;
    }
    const cookies = parseCookies(req.headers.cookie);
    const raw = cookies[COOKIE_NAME];
    if (raw) {
      const sessionId = verifySignedSessionToken(raw);
      if (sessionId) {
        db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(sessionId));
      }
    }
    setSessionCookie(req, res, '', 0);
    res.json(envelope({ signedOut: true }));
  });

  return router;
}
