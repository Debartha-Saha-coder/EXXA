import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import http from 'node:http';
import {
  COOKIE_NAME,
  createAuthRouter,
  hashPassword,
  SignUpSchema,
  signSessionId,
  verifyPassword,
  verifySignedSessionToken,
} from './auth';

test('SignUpSchema enforces valid email and password strength', () => {
  assert.equal(SignUpSchema.safeParse({ name: 'Aarav', email: 'bad', password: 'Password1' }).success, false);
  assert.equal(SignUpSchema.safeParse({ name: 'Aarav', email: 'a@b.in', password: 'short1' }).success, false);
  assert.equal(SignUpSchema.safeParse({ name: 'Aarav', email: 'a@b.in', password: 'OnlyLetters' }).success, false);
  assert.equal(SignUpSchema.safeParse({ name: 'Aarav', email: 'a@b.in', password: 'Signal2026' }).success, true);
});

test('Argon2id hashes and verifies passwords safely', async () => {
  const hash = await hashPassword('Signal2026!');
  assert.ok(hash.startsWith('$argon2id$'));
  assert.equal(await verifyPassword(hash, 'Signal2026!'), true);
  assert.equal(await verifyPassword(hash, 'WrongPass1'), false);
});

test('Signed session tokens reject tampering', () => {
  const signed = signSessionId('sess_abc123');
  assert.equal(verifySignedSessionToken(signed), 'sess_abc123');
  assert.equal(verifySignedSessionToken(`${signed}tamper`), null);
  assert.equal(verifySignedSessionToken('no-dot-token'), null);
});

test('Auth routes support signup, me, signout, signin, and CSRF check', async () => {
  const app = express();
  app.use(express.json());
  app.use('/api/auth', createAuthRouter());

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address() as { port: number };
  const base = `http://127.0.0.1:${addr.port}/api/auth`;

  try {
    // Missing CSRF rejected
    const noCsrf = await fetch(`${base}/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Test User', email: 'u@exxa.in', password: 'Password1' }),
    });
    assert.equal(noCsrf.status, 403);

    const uniqueEmail = `analyst-${Date.now()}@exxa.in`;
    const signupRes = await fetch(`${base}/signup`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-EXXA-CSRF': 'exxa-client',
      },
      body: JSON.stringify({ name: 'Souhardya Test', email: uniqueEmail, password: 'Signal2026' }),
    });
    assert.equal(signupRes.status, 201);
    const setCookie = signupRes.headers.get('set-cookie') ?? '';
    assert.ok(setCookie.includes(`${COOKIE_NAME}=`));
    assert.ok(setCookie.toLowerCase().includes('httponly'));
    const cookiePair = setCookie.split(';')[0]!;

    const meRes = await fetch(`${base}/me`, { headers: { Cookie: cookiePair } });
    const meBody = (await meRes.json()) as { ok: boolean; data: { user: { email: string } | null } };
    assert.equal(meBody.ok, true);
    assert.equal(meBody.data.user?.email, uniqueEmail);

    const signoutRes = await fetch(`${base}/signout`, {
      method: 'POST',
      headers: { Cookie: cookiePair, 'X-EXXA-CSRF': 'exxa-client' },
    });
    assert.equal(signoutRes.status, 200);

    const meAfter = await fetch(`${base}/me`, { headers: { Cookie: cookiePair } });
    const meAfterBody = (await meAfter.json()) as { data: { user: unknown } };
    assert.equal(meAfterBody.data.user, null);

    const signinRes = await fetch(`${base}/signin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-EXXA-CSRF': 'exxa-client' },
      body: JSON.stringify({ email: uniqueEmail, password: 'Signal2026' }),
    });
    assert.equal(signinRes.status, 200);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
