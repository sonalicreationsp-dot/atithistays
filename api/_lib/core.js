// Shared Redis client, validation and request helpers. (Folders starting with "_" are not exposed as routes.)
const { createClient } = require('redis');
const crypto = require('crypto');
const { LISTINGS } = require('../../js/data.js'); // default content
const { DEFAULTS } = require('./content.js');

let clientPromise;
function db() {
  if (!clientPromise) {
    const url = process.env.REDIS_URL || process.env.KV_URL;
    if (!url) return Promise.reject(new Error('REDIS_URL is not set'));
    const client = createClient({ url, socket: { connectTimeout: 5000, reconnectStrategy: n => (n > 3 ? new Error('Redis unreachable') : n * 200) } });
    client.on('error', e => console.error('Redis:', e.message));
    clientPromise = client.connect().then(() => client).catch(e => { clientPromise = null; throw e; });
  }
  return clientPromise;
}

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const fail = (status, message) => { throw new HttpError(status, message); };

// Wraps a route: method routing, JSON errors, no caching.
function route(methods) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const handler = methods[req.method];
      if (!handler) {
        res.setHeader('Allow', Object.keys(methods).join(', '));
        fail(405, 'Method not allowed');
      }
      const out = await handler(req);
      res.status(req.method === 'POST' ? 201 : 200).json(out);
    } catch (e) {
      if (!e.status) console.error(e);
      res.status(e.status || 500).json({ error: e.status ? e.message : 'Something went wrong. Please try again.' });
    }
  };
}

function body(req) {
  let b;
  try { b = req.body; if (typeof b === 'string') b = JSON.parse(b); } catch { fail(400, 'Invalid JSON'); }
  if (!b || typeof b !== 'object' || Array.isArray(b)) fail(400, 'Invalid request body');
  if (JSON.stringify(b).length > 5000) fail(413, 'Request too large');
  return b;
}

const text = (v, max) => String(v ?? '').trim().slice(0, max);
const required = (v, max, label) => text(v, max) || fail(400, `${label} is required`);
const phone = v => {
  const p = required(v, 24, 'Phone number');
  if (!/^\+?[\d\s()-]{7,}$/.test(p)) fail(400, 'Please enter a valid phone number');
  return p;
};

// "Today" in India, since servers run on UTC.
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
const isDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) &&
  !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s;
function stayDates(a, b) {
  const out = [];
  for (let t = Date.parse(a); t < Date.parse(b); t += 864e5) out.push(new Date(t).toISOString().slice(0, 10));
  return out;
}

async function getContent() {
  const raw = await (await db()).get('sf:content');
  if (raw) return JSON.parse(raw);
  const listings = LISTINGS.map(l => ({ ...l, rooms: l.rooms.map(({ name, beds, price }) => ({ key: name, name, beds, price })) }));
  return { version: 0, settings: DEFAULTS, listings };
}
const listing = async id => (await getContent()).listings.find(l => l.id === Number(id)) || fail(400, 'Unknown listing');
const bookedKey = (listingId, roomName) => `sf:booked:${listingId}:${roomName}`;
const reviewKey = listingId => `sf:reviews:${listingId}`;
const makeRef = prefix => `${prefix}-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;

const clientIp = req => String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || 'unknown').split(',')[0].trim();
async function rateLimit(req, name, max, seconds) {
  const r = await db();
  const key = `sf:rl:${name}:${clientIp(req)}`;
  // SET NX EX starts the window once; INCR counts. Works on every Redis version (EXPIRE ... NX needs Redis 7+).
  const [, n] = await r.multi().set(key, 0, { EX: seconds, NX: true }).incr(key).exec();
  if (n > max) fail(429, 'Too many requests. Please try again later.');
}

const auth = require('./auth.js')(db, fail);

// Newest-first lists
async function push(key, record, keep = 2000) {
  const r = await db();
  await r.multi().lPush(key, JSON.stringify(record)).lTrim(key, 0, keep - 1).exec();
}
const readList = async key => (await (await db()).lRange(key, 0, -1)).map(x => JSON.parse(x));

module.exports = {
  getContent, db, fail, route, body, text, required, phone, today, isDate, stayDates,
  listing, bookedKey, reviewKey, makeRef, rateLimit, auth, requireAdmin: auth.requireAdmin, push, readList
};
