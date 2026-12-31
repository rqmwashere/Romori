import { one, query } from './db.js';
import { newToken, cookie, parseCookies } from './security.js';

const SCOPES = 'identify';
const AUTH = 'https://discord.com/api/oauth2/authorize';
const TOKEN = 'https://discord.com/api/oauth2/token';
const ME = 'https://discord.com/api/users/@me';

export function redirectUri() {
  return `${process.env.PUBLIC_URL}/auth/discord/callback`;
}

export function startAuth(res) {
  const state = newToken();
  res.setHeader('Set-Cookie', cookie('romori_oauth', state, { maxAge: 600 }));
  const url = `${AUTH}?client_id=${encodeURIComponent(process.env.DISCORD_CLIENT_ID)}` +
    `&redirect_uri=${encodeURIComponent(redirectUri())}` +
    `&response_type=code&scope=${SCOPES}&state=${state}`;
  res.writeHead(302, { Location: url });
  res.end();
}

export async function handleCallback(req, res) {
  const url = new URL(req.url, process.env.PUBLIC_URL);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const saved = parseCookies(req).romori_oauth;
  if (!code || !state || state !== saved) {
    res.writeHead(400); res.end('Bad OAuth state'); return null;
  }
  const body = new URLSearchParams({
    client_id: process.env.DISCORD_CLIENT_ID,
    client_secret: process.env.DISCORD_CLIENT_SECRET,
    grant_type: 'authorization_code',
    code,
    redirect_uri: redirectUri(),
  });
  const tokenRes = await fetch(TOKEN, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  if (!tokenRes.ok) { res.writeHead(400); res.end('Discord token exchange failed'); return null; }
  const { access_token } = await tokenRes.json();
  const meRes = await fetch(ME, { headers: { Authorization: `Bearer ${access_token}` } });
  const me = await meRes.json();
  const existing = await one('SELECT * FROM users WHERE discord_id = $1', [me.id]);
  if (existing) return { user: existing, redirect: '/home' };
  const pending = await one(
    `INSERT INTO pending_oauth (state, discord_id, discord_name, avatar_url)
     VALUES ($1, $2, $3, $4) RETURNING *`,
    [newToken(), me.id, me.global_name || me.username, me.avatar ? `https://cdn.discordapp.com/avatars/${me.id}/${me.avatar}.png` : null]
  );
  return { pending, redirect: `/signup?p=${pending.state}` };
}