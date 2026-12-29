const crypto = require('node:crypto');
const { promisify } = require('node:util');
const scrypt = promisify(crypto.scrypt);
const COOKIE = 'crimson_session';
const SESSION_MS = 7 * 24 * 60 * 60 * 1000;

// Salted, one-way scrypt hashing; raw passwords are never stored.
async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = await scrypt(password, salt, 64);
  return salt + ':' + hash.toString('hex');
}
async function verifyPassword(password, stored) {
  const [salt, hash] = stored.split(':');
  const expected = Buffer.from(hash, 'hex');
  const actual = await scrypt(password, salt, expected.length);
  return crypto.timingSafeEqual(expected, actual);
}
const hashToken = token => crypto.createHash('sha256').update(token).digest('hex');
function readToken(req) {
  const cookie = (req.headers.cookie || '').split(';').map(s => s.trim())
    .find(s => s.startsWith(COOKIE + '='));
  const token = cookie ? cookie.slice(COOKIE.length + 1) : '';
  return /^[a-f0-9]{64}$/.test(token) ? token : null;
}
const cookieOptions = {
  httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/'
};
async function createSession(db, req, res, userId) {
  const token = crypto.randomBytes(32).toString('hex');
  const oldToken = readToken(req);
  await db.transaction(async tx => {
    await tx.query('DELETE FROM sessions WHERE expires_at <= NOW()');
    if (oldToken) await tx.query('DELETE FROM sessions WHERE token_hash = $1', [hashToken(oldToken)]);
    await tx.query('INSERT INTO sessions (token_hash,user_id,expires_at) VALUES ($1,$2,$3)',
      [hashToken(token), userId, new Date(Date.now()+SESSION_MS).toISOString()]);
  });
  res.cookie(COOKIE, token, {...cookieOptions, maxAge: SESSION_MS});
}
async function endSession(db, req, res) {
  const token = readToken(req);
  if (token) await db.query('DELETE FROM sessions WHERE token_hash = $1', [hashToken(token)]);
  res.clearCookie(COOKIE, cookieOptions);
}
// Custom auth middleware: a valid DB-backed session is required.
function requireAuth(db) {
  return async (req, res, next) => {
    const token = readToken(req);
    if (!token) return res.status(401).json({error:'Please log in first.'});
    const {rows} = await db.query(
      'SELECT u.id,u.name,u.email FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=$1 AND s.expires_at>NOW()',
      [hashToken(token)]);
    if (!rows.length) return res.status(401).json({error:'Session expired. Please log in again.'});
    req.user = rows[0];
    next();
  };
}
module.exports = { hashPassword, verifyPassword, createSession, endSession, requireAuth };
