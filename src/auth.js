import { one, query } from './db.js';
import { hashPassword, verifyPassword, issueSession, newToken, cookie } from './security.js';

export async function registerUser({ username, password, displayName, discordId, avatarUrl }) {
  const handle = username.trim().toLowerCase();
  if (!/^[a-z0-9]{3,20}$/.test(handle)) throw new Error('Username must be 3–20 letters/numbers');
  if (!password || password.length < 8) throw new Error('Password must be at least 8 characters');
  const exists = await one('SELECT 1 AS x FROM users WHERE username = $1', [handle]);
  if (exists) throw new Error('That username is taken');
  const user = await one(
    `INSERT INTO users (username, display_name, password_hash, discord_id, avatar_url, role)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [handle, displayName || null, hashPassword(password), discordId || null, avatarUrl || null, 'user']
  );
  await query('INSERT INTO username_history (user_id, handle, active) VALUES ($1, $2, true)', [user.id, handle]);
  await query('INSERT INTO morbux_ledger (user_id, delta, reason) VALUES ($1, 250, $2)', [user.id, 'Welcome bonus']);
  return user;
}

export async function loginUser(res, username, password) {
  const handle = String(username || '').trim().toLowerCase();
  const user = await one('SELECT * FROM users WHERE username = $1', [handle]);
  if (!user || !verifyPassword(password, user.password_hash)) throw new Error('Wrong username or password');
  if (user.banned) throw new Error('This account is banned');
  await issueSession(res, user.id);
  return user;
}