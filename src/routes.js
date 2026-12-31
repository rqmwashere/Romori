
import { one, many, query } from './db.js';
import { sessionUser, isStaff, verifyCsrf, cookie, parseCookies, issueSession, newToken } from './security.js';
import { registerUser, loginUser } from './auth.js';
import { balance, history, activeHandles, renameUser, equipHandle, RENAME_COST } from './economy.js';
import { startAuth, handleCallback } from './oauth.js';
import { render } from './html.js';
import { pageHome, pageDiscover, pageProfile, pageLogin, pageSignup, pageSettings, pageAdmin } from './views/pages.js';

async function issueSid(res) {
  const sid = newToken();
  const prev = res.getHeader('Set-Cookie');
  const jar = cookie('romori_sid', sid, { maxAge: 60 * 60 * 24 });
  res.setHeader('Set-Cookie', prev ? [].concat(prev, jar) : jar);
  return sid;
}

export async function route(req, res) {
  const url = new URL(req.url, process.env.PUBLIC_URL);
  const p = url.pathname;
  const user = await sessionUser(req);
  const sid = parseCookies(req).romori_sid || (await issueSid(res));

  if (p === '/') return serve(res, pageHome(user, sid));
  if (p === '/discover') return serve(res, pageDiscover(user, sid, await many('SELECT * FROM places WHERE is_public = true ORDER BY visits DESC LIMIT 24')));
  if (p === '/login') return serve(res, pageLogin(user, sid));
  if (p === '/signup') return serve(res, pageSignup(user, sid, url.searchParams.get('p')));
  if (p === '/auth/discord') return startAuth(res);
  if (p === '/auth/discord/callback') {
    const out = await handleCallback(req, res);
    if (out?.user) { await issueSession(res, out.user.id); return redirect(res, '/home'); }
    if (out?.pending) return redirect(res, `/signup?p=${out.pending.state}`);
    return;
  }

  if (p.startsWith('/u/')) {
    const handle = decodeURIComponent(p.slice(3));
    const them = await one('SELECT * FROM users WHERE username = $1', [handle]);
    if (!them) return send(res, 404, pageProfile(user, sid, null));
    return serve(res, pageProfile(user, sid, them, await history(them.id, 10)));
  }

  if (p === '/home' || p === '/settings') {
    if (!user) return redirect(res, '/login');
    if (p === '/settings') {
      return serve(res, pageSettings(user, sid, {
        bal: await balance(user.id), hist: await history(user.id), handles: await activeHandles(user.id),
      }));
    }
    return redirect(res, `/u/${user.username}`);
  }

  if (p === '/admin') {
    if (!isStaff(user)) return send(res, user ? 403 : 401, pageAdmin(user, sid, null));
    const users = await many('SELECT id, username, display_name, role, banned, created_at FROM users ORDER BY id LIMIT 200');
    const logs = await many('SELECT * FROM audit_log ORDER BY id DESC LIMIT 50');
    return serve(res, pageAdmin(user, sid, { users, logs }));
  }

  if (req.method === 'POST') return handlePost(req, res, url, user, sid);

  return serve(res, pageHome(user, sid));
}

async function handlePost(req, res, url, user, sid) {
  const form = await readForm(req);
  if (!verifyCsrf(sid, form._csrf, process.env.APP_SECRET)) return send(res, 419, 'CSRF failed');
  const p = url.pathname;

  try {
    if (p === '/login') {
      await loginUser(res, form.username, form.password);
      return redirect(res, '/home');
    }
    if (p === '/signup') {
      const pending = await one('SELECT * FROM pending_oauth WHERE state = $1', [form.p || '']);
      const u = await registerUser({
        username: form.username, password: form.password, displayName: form.display_name,
        discordId: pending?.discord_id, avatarUrl: pending?.avatar_url,
      });
      if (pending) await query('DELETE FROM pending_oauth WHERE id = $1', [pending.id]);
      await issueSession(res, u.id);
      return redirect(res, '/home');
    }
    if (!user) return redirect(res, '/login');

    if (p === '/settings/rename') {
      await renameUser(user.id, form.username);
      return redirect(res, '/settings');
    }
    if (p === '/settings/equip') {
      await equipHandle(user.id, form.handle, true);
      return redirect(res, '/settings');
    }
    if (p === '/admin/grant') {
      if (!isStaff(user)) return send(res, 403, 'Staff only');
      const target = await one('SELECT * FROM users WHERE username = $1', [form.username]);
      if (!target) return send(res, 404, 'No such user');
      await query('INSERT INTO morbux_ledger (user_id, delta, reason) VALUES ($1, $2, $3)',
        [target.id, Number(form.amount), 'Admin grant']);
      await query('INSERT INTO audit_log (actor_id, action, target, detail) VALUES ($1,$2,$3,$4)',
        [user.id, 'grant', target.username, String(form.amount)]);
      return redirect(res, '/admin');
    }
    if (p === '/admin/ban') {
      if (!isStaff(user)) return send(res, 403, 'Staff only');
      await query('UPDATE users SET banned = NOT banned WHERE username = $1', [form.username]);
      await query('INSERT INTO audit_log (actor_id, action, target) VALUES ($1,$2,$3)', [user.id, 'ban', form.username]);
      return redirect(res, '/admin');
    }
  } catch (e) {
    return send(res, 400, e.message);
  }
  return send(res, 404, 'Unknown action');
}

function send(res, code, body) {
  res.writeHead(code, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(body);
}

function serve(res, node) {
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(render(node));
}

function redirect(res, to) {
  res.writeHead(302, { Location: to });
  res.end();
}

async function readForm(req) {
  let body = '';
  for await (const chunk of req) body += chunk;
  return Object.fromEntries(new URLSearchParams(body));
}
