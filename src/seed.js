import { one, query } from './db.js';
import { hashPassword } from './security.js';

const W_PASSWORD = 'changeme-W-' + Math.random().toString(36).slice(2, 8);
const ROMORI_PASSWORD = 'changeme-romori-' + Math.random().toString(36).slice(2, 8);

async function ensure(handle, role, password) {
  const found = await one('SELECT * FROM users WHERE username = $1', [handle]);
  if (found) { console.log(`${handle} already exists`); return found; }
  const u = await one(
    'INSERT INTO users (username, password_hash, role) VALUES ($1, $2, $3) RETURNING *',
    [handle, hashPassword(password), role]
  );
  await query('INSERT INTO username_history (user_id, handle, active) VALUES ($1, $2, true)', [u.id, handle]);
  await query('INSERT INTO morbux_ledger (user_id, delta, reason) VALUES ($1, 250, $2)', [u.id, 'Welcome bonus']);
  return u;
}

const w = await ensure('W', 'owner', W_PASSWORD);
const romori = await ensure('romori', 'staff', ROMORI_PASSWORD);

console.log('\nSEEDED');
console.log('  @W     password:', W_PASSWORD);
console.log('  @Romori password:', ROMORI_PASSWORD);
console.log('Change both immediately after first login.\n');
process.exit(0);