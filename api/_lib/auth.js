// Admin sign-in: ADMIN_ID + password, then a signed 8-hour session token.
const crypto = require('crypto');

const PASSWORD_KEY = 'sf:admin-password'; // dashboard password; ignored once ADMIN_PASSWORD is changed (that is the reset)
const sha = s => crypto.createHash('sha256').update(String(s ?? '')).digest();
const same = (a, b) => crypto.timingSafeEqual(sha(a), sha(b));
const hmac = (key, s) => crypto.createHmac('sha256', key).update(s).digest('hex');
const scrypt = (p, salt) => crypto.scryptSync(String(p), salt, 64).toString('hex');

module.exports = (db, fail) => {
  const env = () => {
    const { ADMIN_ID: id, ADMIN_PASSWORD: password, ADMIN_SECRET: secret } = process.env;
    if (!id || !password || !secret) fail(503, 'Set ADMIN_ID, ADMIN_PASSWORD and ADMIN_SECRET on the server');
    return { id, password, secret };
  };
  // Saved as salt:hash:hash-of-ADMIN_PASSWORD-at-that-time
  const stored = async () => {
    const [salt, hash, base] = String((await (await db()).get(PASSWORD_KEY)) || '').split(':');
    return base && same(scrypt(env().password, salt), base) ? { salt, hash } : null;
  };
  // Changing the password changes the signing key, which signs out every old session
  const signingKey = async () => hmac(env().secret, (await stored())?.hash || env().password);
  const checkPassword = async p => {
    const saved = await stored();
    if (!saved) return same(p, env().password);
    return same(scrypt(p, saved.salt), saved.hash);
  };
  const setPassword = async p => {
    if (typeof p !== 'string' || p.length < 10 || p.length > 100) fail(400, 'Use 10 to 100 characters for the new password');
    const salt = crypto.randomBytes(16).toString('hex');
    await (await db()).set(PASSWORD_KEY, `${salt}:${scrypt(p, salt)}:${scrypt(env().password, salt)}`);
  };
  const issue = async () => {
    const exp = Date.now() + 8 * 3600e3;
    return { token: `${exp}.${hmac(await signingKey(), `${env().id}.${exp}`)}` };
  };
  const requireAdmin = async req => {
    const [exp, sig] = String(req.headers.authorization || '').replace(/^Bearer /, '').split('.');
    if (!(Number(exp) > Date.now()) || !same(sig, hmac(await signingKey(), `${env().id}.${exp}`))) fail(401, 'Please sign in again');
  };
  return { env, same, checkPassword, setPassword, issue, requireAdmin };
};
