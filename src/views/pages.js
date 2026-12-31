import { html, render } from '../html.js';
import { layout, csrfInput } from './layout.js';

export function pageHome(user, sid) {
  return render(layout({ user, sid, title: 'Home', body: html`
    <div class="card"><h1>Romori</h1><p>Build. Play. Repeat.</p>
    ${user ? html`<a href="/u/${user.username}">Go to your profile</a>` : html`<a href="/signup">Create account</a>`}</div>` }));
}

export function pageDiscover(user, sid, places) {
  return render(layout({ user, sid, title: 'Discover', body: html`
    <h1>Discover</h1>
    <div class="card">${places.length ? places.map((g) => html`<div><b>${g.title}</b> — ${g.visits} visits</div>`) : html`<p>No games yet.</p>`}</div>` }));
}

export function pageProfile(user, sid, them, hist = []) {
  if (!them) return render(layout({ user, sid, title: 'Not found', body: html`<h1>User not found</h1>` }));
  return render(layout({ user, sid, title: them.username, body: html`
    <div class="card"><h1>@${them.username}</h1>
    <p>${them.display_name || ''}</p>
    <p>Joined ${new Date(them.created_at).toDateString()}</p></div>
    <div class="card"><h2>Past usernames</h2>
    ${hist.length ? hist.map((h) => html`<div>@${h.handle} <small>${h.reason}</small></div>`) : html`<p>None.</p>`}</div>` }));
}

export function pageLogin(user, sid) {
  return render(layout({ user, sid, title: 'Log in', body: html`
    <div class="card"><h1>Log in</h1>
    <form method="post" action="/login">${csrfInput(sid)}
      <input name="username" placeholder="Username" required>
      <input name="password" type="password" placeholder="Password" required>
      <button>Log in</button>
    </form>
    <p><a href="/auth/discord">Log in with Discord</a></p></div>` }));
}

export function pageSignup(user, sid, pending) {
  return render(layout({ user, sid, title: 'Sign up', body: html`
    <div class="card"><h1>Create your account</h1>
    <form method="post" action="/signup">${csrfInput(sid)}
      <input type="hidden" name="p" value="${pending || ''}">
      <input name="username" placeholder="Username" required>
      <input name="display_name" placeholder="Display name (optional)">
      <input name="password" type="password" placeholder="Password" required>
      <button>Sign up</button>
    </form>
    <p><a href="/auth/discord">Sign up with Discord</a></p></div>` }));
}

export function pageSettings(user, sid, data) {
  return render(layout({ user, sid, title: 'Settings', body: html`
    <div class="card"><h1>Settings</h1><p>Balance: <b>${data.bal} Morbux</b></p></div>
    <div class="card"><h2>Change username (400 Morbux)</h2>
      <form method="post" action="/settings/rename">${csrfInput(sid)}
      <input name="username" placeholder="New username" required><button>Rename</button></form></div>
    <div class="card"><h2>Your handles</h2>
      ${data.handles.map((h) => html`<div>@${h.handle} ${h.active ? html`<b>(active)</b>` : html`<form method="post" action="/settings/equip" style="display:inline">${csrfInput(sid)}<input type="hidden" name="handle" value="${h.handle}"><button>Equip</button></form>`}</div>`)}</div>
    <div class="card"><h2>Morbux history</h2>
      ${data.hist.map((r) => html`<div>${r.delta > 0 ? '+' : ''}${r.delta} — ${r.reason}</div>`)}</div>` }));
}

export function pageAdmin(user, sid, data) {
  if (!data) return render(layout({ user, sid, title: 'Admin', body: html`<h1>Staff only</h1>` }));
  return render(layout({ user, sid, title: 'Admin', body: html`
    <h1>Admin — @${user.username}</h1>
    <div class="card"><h2>Grant Morbux</h2>
      <form method="post" action="/admin/grant">${csrfInput(sid)}
      <input name="username" placeholder="Username" required>
      <input name="amount" type="number" placeholder="Amount" required>
      <button>Grant</button></form></div>
    <div class="card"><h2>Users</h2>
      ${data.users.map((u) => html`<div>@${u.username} — ${u.role}${u.banned ? ' (banned)' : ''}</div>`)}</div>
    <div class="card"><h2>Audit log</h2>
      ${data.logs.map((l) => html`<div>${l.action} ${l.target || ''} ${l.detail || ''}</div>`)}</div>` }));
}