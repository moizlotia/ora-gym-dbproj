// Login session: a signed cookie that holds the staff member's id, name and role.
// The signature (HMAC-SHA256) means nobody can edit the cookie to change their role.
// Uses Web Crypto so it works in both the middleware and the server actions.
export const COOKIE = 'ora_session';
const HOURS = 12;
const encoder = new TextEncoder();

function getKey() {
  const secret = process.env.SESSION_SECRET || process.env.DATABASE_URL || 'ora-local-secret';
  return crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
}

function toBase64Url(bytes) {
  let text = '';
  bytes.forEach((b) => { text += String.fromCharCode(b); });
  return btoa(text).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(value) {
  const text = atob(value.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(text, (c) => c.charCodeAt(0));
}

async function sign(data) {
  const signature = await crypto.subtle.sign('HMAC', await getKey(), encoder.encode(data));
  return toBase64Url(new Uint8Array(signature));
}

export async function createSession(user) {
  const data = toBase64Url(encoder.encode(JSON.stringify({ ...user, exp: Date.now() + HOURS * 3600 * 1000 })));
  return data + '.' + (await sign(data));
}

// Returns { id, name, role } if the cookie is valid and not expired, otherwise null
export async function readSession(token) {
  try {
    if (!token) return null;
    const [data, signature] = token.split('.');
    if (!data || !signature || (await sign(data)) !== signature) return null;
    const user = JSON.parse(new TextDecoder().decode(fromBase64Url(data)));
    return user.exp > Date.now() ? user : null;
  } catch {
    return null;
  }
}
