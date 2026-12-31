import { html, raw, render } from '../html.js';
import { signCsrf } from '../security.js';
import { themeVars } from '../theme.js';

export function csrfInput(sid) {
  return html`<input type="hidden" name="_csrf" value="${signCsrf(sid, process.env.APP_SECRET)}">`;
}

export function layout({ user, sid, title, body, theme = '2025' }) {
  const nav = user
    ? html`<a href="/u/${user.username}">${user.username}</a> <a href="/settings">Settings</a> <a href="/admin">Admin</a>`
    : html`<a href="/login">Log in</a> <a href="/signup">Sign up</a>`;
  return html`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} - Romori</title>
<style>
${raw(themeVars(theme))}
body{margin:0;font:15px/1.5 "Segoe UI",Roboto,Helvetica,Arial,sans-serif;background:var(--bg);color:var(--text)}
header{background:var(--surface);border-bottom:1px solid rgba(0,0,0,.1);padding:12px 20px;display:flex;gap:16px;align-items:center}
header a{color:var(--text);text-decoration:none;font-weight:600}
main{max-width:1000px;margin:24px auto;padding:0 20px}
.card{background:var(--surface);border-radius:var(--radius);padding:20px;margin-bottom:16px}
input{display:block;width:100%;padding:10px;margin:8px 0;border:1px solid #c9ced3;border-radius:var(--radius);font:inherit;background:#fff;color:#1c1e20}
button{background:var(--accent);color:#fff;border:0;border-radius:var(--radius);padding:10px 18px;font:600 15px inherit;cursor:pointer}
footer{text-align:center;color:var(--muted);font-size:13px;padding:32px 0}
</style>
</head>
<body>
<header><a href="/">Romori</a><a href="/discover">Discover</a><span style="flex:1"></span>${nav}</header>
<main>${body}</main>
<footer>Romori is not affiliated with Roblox Corporation.</footer>
</body>
</html>`;
}

export function send(res, code, node) {
  res.writeHead(code, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(render(node));
}