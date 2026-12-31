import { one, query, tx } from './db.js';

export const RENAME_COST = 400;
export const SIGNUP_BONUS = 250;
export const HANDLE_FEE = 50;

export async function credit(userId, delta, reason, refId = null) {
  return query(
    'INSERT INTO morbux_ledger (user_id, delta, reason, ref_id) VALUES ($1, $2, $3, $4)',
    [userId, delta, reason, refId]
  );
}

export async function balance(userId) {
  const row = await one('SELECT COALESCE(SUM(delta), 0) AS total FROM morbux_ledger WHERE user_id = $1', [userId]);
  return Number(row.total);
}

export async function history(userId, limit = 25) {
  const { many } = await import('./db.js');
  return many(
    'SELECT delta, reason, created_at FROM morbux_ledger WHERE user_id = $1 ORDER BY id DESC LIMIT $2',
    [userId, limit]
  );
}

export async function activeHandles(userId) {
  const { many } = await import('./db.js');
  return many('SELECT handle, active FROM username_history WHERE user_id = $1 ORDER BY id DESC', [userId]);
}

export async function renameUser(userId, newHandle) {
  const handle = newHandle.trim().toLowerCase();
  if (!/^[a-z0-9]{3,20}$/.test(handle)) throw new Error('Invalid username');
  return tx(async (c) => {
    const taken = await c.query(
      'SELECT 1 FROM username_history WHERE handle = $1 AND active = true FOR UPDATE',
      [handle]
    );
    if (taken.rowCount) throw new Error('That username is taken');
    const bal = await c.query('SELECT COALESCE(SUM(delta), 0) AS t FROM morbux_ledger WHERE user_id = $1', [userId]);
    if (Number(bal.rows[0].t) < RENAME_COST) throw new Error('Not enough Morbux');
    await c.query('INSERT INTO morbux_ledger (user_id, delta, reason) VALUES ($1, $2, $3)',
      [userId, -RENAME_COST, 'Rename']);
    await c.query('UPDATE username_history SET active = false WHERE user_id = $1 AND active', [userId]);
    await c.query('INSERT INTO username_history (user_id, handle, active) VALUES ($1, $2, true)', [userId, handle]);
    await c.query('UPDATE users SET username = $1 WHERE id = $2', [handle, userId]);
    return handle;
  });
}

export async function equipHandle(userId, handle, free = true) {
  const h = handle.trim().toLowerCase();
  return tx(async (c) => {
    const own = await c.query(
      'SELECT 1 FROM username_history WHERE user_id = $1 AND handle = $2', [userId, h]
    );
    if (!own.rowCount) throw new Error('You do not own that handle');
    if (!free) {
      const bal = await c.query('SELECT COALESCE(SUM(delta), 0) AS t FROM morbux_ledger WHERE user_id = $1', [userId]);
      if (Number(bal.rows[0].t) < HANDLE_FEE) throw new Error('Not enough Morbux');
      await c.query('INSERT INTO morbux_ledger (user_id, delta, reason) VALUES ($1, $2, $3)',
        [userId, -HANDLE_FEE, 'Equip handle']);
    }
    await c.query('UPDATE username_history SET active = false WHERE user_id = $1 AND active', [userId]);
    await c.query('UPDATE username_history SET active = true WHERE user_id = $1 AND handle = $2', [userId, h]);
    await c.query('UPDATE users SET username = $1 WHERE id = $2', [h, userId]);
    return h;
  });
}

export async function sellHandle(userId, handle, price) {
  const h = handle.trim().toLowerCase();
  const p = Math.max(1, Number(price) || 0);
  return tx(async (c) => {
    await c.query('UPDATE username_history SET active = false WHERE user_id = $1 AND handle = $2', [userId, h]);
  });
}