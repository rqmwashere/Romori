const SAFE = Symbol('safe');

export function raw(str) {
  return { [SAFE]: true, value: String(str) };
}

const MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function esc(value) {
  if (value === null || value === undefined || value === false) return '';
  if (typeof value === 'object' && value[SAFE]) return value.value;
  if (Array.isArray(value)) return value.map(esc).join('');
  return String(value).replace(/[&<>"']/g, (c) => MAP[c]);
}

export function html(strings, ...values) {
  let out = '';
  strings.forEach((part, i) => {
    out += part;
    if (i < values.length) out += esc(values[i]);
  });
  return raw(out);
}

export function render(node) {
  return esc(node);
}