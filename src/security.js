import crypto from 'node:crypto';
import { one, query } from './db.js';

export function hashPassword(pw) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(pw, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(pw, stored) {
  const [salt, hash] = String(stored).split(':');
  const test = crypto.scryptSync(pw, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(test, 'hex'));
}

export function signCsrf(sid, secret) {
  return crypto.createHmac('sha256', secret).update(String(sid)).digest('hex');
}

export function verifyCsrf(sid, token, secret) {
  if (!sid || !token) return false;
  const want = signCsrf(sid, secret);
  return crypto.timingSafeEqual(Buffer.from(want), Buffer.from(String(token))) ;
}

export function cookie(name, value, opts = {}) {
  const parts = [`${name}=${encodeURIComponent(value)}`, 'Path=/', 'HttpOnly', 'SameSite=Lax'];
  if (opts.maxAge) parts.push(`Max-Age=${opts.maxAge}`);
  if (process.env.NODE_ENV === 'production') parts.push('Secure');
  return parts.join('; ');
}

export function parseCookies(req) {
  const out = {};
  for (const bit of (req.headers.cookie || '').split(';')) {
    const i = bit.indexOf('=');
    if (i > 0) out[bit.slice(0, i).trim()] = decodeURIComponent(bit.slice(i + 1).trim());
  }
  return out;
}

export function newToken() {
  return crypto.randomBytes(32).toString('hex');
}

export async function issueSession(res, userId) {
  const token = newToken();
  await query(
    'INSERT INTO sessions (token, user_id, expires_at) VALUES ($1, $2, now() + interval \'30 days\')',
    [token, userId]
  );
  res.setHeader('Set-Cookie', cookie('romori_session', token, { maxAge: 60 * 60 * 24 * 30 }));
  return token;
}

export async function sessionUser(req) {
  const token = parseCookies(req).romori_session;
  if (!token) return null;
  const row = await one(
    'SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = $1 AND s.expires_at > now()',
    [token]
  );
  return row || null;
}

export function isStaff(user) {
  return user && (user.username.toLowerCase() === 'w' || user.username.toLowerCase() === 'romori');
}

export function isOwner(user) {
  return user && user.username.toLowerCase() === 'w';
}