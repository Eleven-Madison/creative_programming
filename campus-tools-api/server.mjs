import { createServer } from 'node:http';
import { randomBytes, randomUUID, createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const defaultPreferences = Object.freeze({
  voiceEnabled: true, voiceLanguage: 'en-US', volume: 30,
  markerSize: 'standard', markerContrast: 'standard',
  vibrationStrength: 30, vibrationFrequency: 30,
});

// Point nature and icon type are separate. These identifiers do not name image files.
export const pointTypes = Object.freeze({
  outdoor_steps: { category: 'barrier', label: '室外台阶' },
  steep_slope: { category: 'barrier', label: '室外陡坡' },
  narrow_passage: { category: 'barrier', label: '通道狭窄' },
  uneven_surface: { category: 'barrier', label: '路面不平' },
  tactile_path_blocked: { category: 'barrier', label: '盲道中断或被杂物堵塞' },
  other_barrier: { category: 'barrier', label: '其他障碍' },
  accessible_ramp: { category: 'assistance', label: '室外无障碍通道或坡道' },
  cycle_lane: { category: 'assistance', label: '自行车专用道' },
  tactile_path: { category: 'assistance', label: '室外盲道' },
});
const statuses = ['passable', 'difficult', 'blocked', 'unknown'];
const travelModes = ['wheelchair', 'heavy_load', 'cycling', 'blind'];
const defaultStore = fileURLToPath(new URL('./runtime/store.json', import.meta.url));
const fingerprint = token => createHash('sha256').update(token).digest('hex');
const now = () => new Date().toISOString();

class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
function requireValue(ok, message) { if (!ok) throw new ApiError(400, message); }
function object(value) { return value !== null && typeof value === 'object' && !Array.isArray(value); }
function keys(value, allowed) {
  requireValue(object(value), 'Expected a JSON object');
  requireValue(Object.keys(value).every(key => allowed.includes(key)), 'Unknown or read-only field');
}
function string(value, name, max = 200) {
  requireValue(typeof value === 'string' && value.trim().length > 0 && value.length <= max,
    `${name} must be a non-empty string of at most ${max} characters`);
  return value.trim();
}
function coordinate(value) {
  requireValue(Array.isArray(value) && value.length === 2 && value.every(Number.isFinite)
    && Math.abs(value[0]) <= 180 && Math.abs(value[1]) <= 90,
  'coordinate must be [longitude, latitude] in decimal degrees');
  return [...value];
}
function preferencesPatch(body) {
  keys(body, Object.keys(defaultPreferences));
  requireValue(Object.keys(body).length > 0, 'Provide at least one preference');
  for (const [key, value] of Object.entries(body)) {
    if (key === 'voiceEnabled') requireValue(typeof value === 'boolean', 'voiceEnabled must be boolean');
    else if (['volume', 'vibrationStrength', 'vibrationFrequency'].includes(key)) {
      requireValue(Number.isInteger(value) && value >= 0 && value <= 100, `${key} must be an integer from 0 to 100`);
    } else {
      const options = { voiceLanguage: ['en-US', 'en-GB'], markerSize: ['standard', 'large'], markerContrast: ['standard', 'high'] };
      requireValue(options[key].includes(value), `Invalid ${key}`);
    }
  }
  return body;
}
function bookmarkInput(body) {
  keys(body, ['name', 'coordinate', 'placeId', 'note']);
  const result = { name: string(body.name, 'name', 120), coordinate: coordinate(body.coordinate) };
  if (body.placeId !== undefined) result.placeId = string(body.placeId, 'placeId', 120);
  if (body.note !== undefined) {
    requireValue(typeof body.note === 'string' && body.note.length <= 1000, 'note must be at most 1000 characters');
    result.note = body.note.trim();
  }
  return result;
}
function reportInput(body) {
  keys(body, ['name', 'coordinate', 'types', 'description', 'passability', 'observedAt', 'locationDescription']);
  const result = {
    name: string(body.name, 'name', 120), coordinate: coordinate(body.coordinate),
    description: string(body.description, 'description', 2000),
  };
  requireValue(Array.isArray(body.types) && body.types.length > 0 && body.types.length <= 9
    && body.types.every(type => typeof type === 'string' && Object.hasOwn(pointTypes, type)), 'Invalid point types');
  result.types = [...new Set(body.types)];
  result.categories = [...new Set(result.types.map(type => pointTypes[type].category))];
  const passability = body.passability ?? {};
  keys(passability, travelModes);
  requireValue(Object.values(passability).every(value => statuses.includes(value)), 'Invalid passability status');
  result.passability = Object.fromEntries(travelModes.map(mode => [mode, passability[mode] ?? 'unknown']));
  if (body.locationDescription !== undefined) result.locationDescription = string(body.locationDescription, 'locationDescription', 500);
  if (body.observedAt !== undefined) {
    requireValue(typeof body.observedAt === 'string'
      && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(body.observedAt)
      && Number.isFinite(Date.parse(body.observedAt)), 'observedAt must be an ISO timestamp with timezone');
    requireValue(Date.parse(body.observedAt) <= Date.now() + 300000, 'observedAt cannot be in the future');
    result.observedAt = new Date(body.observedAt).toISOString();
  }
  return result;
}

async function readJson(req) {
  if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] ?? '')) {
    throw new ApiError(415, 'Use Content-Type: application/json');
  }
  let size = 0;
  const chunks = [];
  // Drain the request on overflow so the client can still receive the JSON error.
  for await (const chunk of req) {
    size += chunk.length;
    if (size <= 16384) chunks.push(chunk);
  }
  if (size > 16384) throw new ApiError(413, 'JSON body exceeds 16 KiB');
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw new ApiError(400, 'Invalid JSON'); }
}

export function createToolsServer({ dataFile = defaultStore, allowedOrigin = '*' } = {}) {
  const path = resolve(dataFile);
  let state = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : { version: 1, users: {} };
  if (state.version !== 1 || !object(state.users)) throw new Error('Unsupported or invalid data store');
  function transaction(change) {
    const next = structuredClone(state);
    const result = change(next);
    mkdirSync(dirname(path), { recursive: true });
    const temporary = `${path}.${randomUUID()}.tmp`;
    writeFileSync(temporary, JSON.stringify(next, null, 2), { encoding: 'utf8', mode: 0o600 });
    renameSync(temporary, path);
    state = next;
    return result;
  }
  function authenticate(req) {
    const match = /^Bearer ([a-f0-9]{64})$/.exec(req.headers.authorization ?? '');
    if (!match || !Object.hasOwn(state.users, fingerprint(match[1]))) throw new ApiError(401, 'Valid visitor token required');
    return fingerprint(match[1]);
  }
  const server = createServer(async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    function send(status, data) {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(data === undefined ? undefined : JSON.stringify(data));
    }
    function method(...allowed) {
      if (!allowed.includes(req.method)) {
        res.setHeader('Allow', allowed.join(', '));
        throw new ApiError(405, 'Method not allowed');
      }
    }
    try {
      if (req.method === 'OPTIONS') return send(204);
      const { pathname } = new URL(req.url, 'http://localhost');
      if (pathname === '/health') {
        method('GET'); return send(200, { ok: true, service: 'campus-tools-api', version: 1 });
      }
      if (pathname === '/point-types') {
        method('GET'); return send(200, { items: Object.entries(pointTypes).map(([id, value]) => ({ id, ...value })) });
      }
      if (pathname === '/visitors') {
        method('POST');
        keys(await readJson(req), []);
        const token = randomBytes(32).toString('hex');
        const user = { id: randomUUID(), preferences: { ...defaultPreferences }, bookmarks: [], reports: [], createdAt: now() };
        transaction(next => { next.users[fingerprint(token)] = user; });
        return send(201, { visitorId: user.id, token });
      }
      const known = pathname === '/preferences' || pathname === '/bookmarks' || pathname === '/reports'
        || /^\/(bookmarks|reports)\/[a-f0-9-]{36}$/.test(pathname);
      if (!known) throw new ApiError(404, 'Endpoint not found');
      const owner = authenticate(req);
      if (pathname === '/preferences') {
        method('GET', 'PATCH');
        if (req.method === 'GET') return send(200, state.users[owner].preferences);
        const patch = preferencesPatch(await readJson(req));
        return send(200, transaction(next => Object.assign(next.users[owner].preferences, patch)));
      }
      const [, collection, id] = pathname.split('/');
      if (!id) {
        method('GET', 'POST');
        if (req.method === 'GET') return send(200, { items: state.users[owner][collection] });
        const input = (collection === 'bookmarks' ? bookmarkInput : reportInput)(await readJson(req));
        // Stable placeId avoids duplicate saves when an app repeats the same request.
        if (collection === 'bookmarks' && input.placeId) {
          const existing = state.users[owner].bookmarks.find(item => item.placeId === input.placeId);
          if (existing) return send(200, existing);
        }
        const item = { id: randomUUID(), ...input, createdAt: now() };
        if (collection === 'reports') item.status = 'pending_review';
        transaction(next => { next.users[owner][collection].push(item); });
        return send(201, item);
      }
      method('GET', 'DELETE');
      const item = state.users[owner][collection].find(entry => entry.id === id);
      if (!item) throw new ApiError(404, 'Item not found');
      if (req.method === 'GET') return send(200, item);
      transaction(next => { next.users[owner][collection] = next.users[owner][collection].filter(entry => entry.id !== id); });
      return send(204);
    } catch (error) {
      if (!(error instanceof ApiError)) console.error('Campus tools API storage/request failure:', error.message);
      return send(error.status ?? 500, { error: error instanceof ApiError ? error.message : 'Internal server error' });
    }
  });
  server.requestTimeout = 30000;
  return server;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const host = process.env.HOST ?? '127.0.0.1';
  const port = Number(process.env.PORT ?? 3003);
  const server = createToolsServer({ dataFile: process.env.DATA_FILE ?? defaultStore, allowedOrigin: process.env.ALLOWED_ORIGIN ?? '*' });
  server.listen(port, host, () => console.log(`Campus tools API: http://${host}:${server.address().port}`));
  server.on('error', error => { console.error(error.message); process.exitCode = 1; });
}
