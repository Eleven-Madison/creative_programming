const modes = ['wheelchair', 'heavy_load', 'cycling', 'blind'];
const passabilities = ['passable', 'difficult', 'blocked', 'unknown'];
const kinds = ['barrier', 'accessible_entrance', 'closed_entrance'];
const types = ['outdoor_steps', 'steep_slope', 'uneven_road', 'narrow_passage',
  'accessible_ramp', 'cycle_lane', 'tactile_path', 'tactile_path_blocked', 'other_barrier'];

export function normalizeBarrierServer(value) {
  const address = value.trim().replace(/\/+$/, '');
  if (!address) return '';
  let url;
  try { url = new URL(address); } catch { throw new Error('Enter a server address such as http://192.168.1.10:1880'); }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password ||
      url.search || url.hash || !['', '/'].includes(url.pathname)) {
    throw new Error('Enter only the server address and port, without /ableway/barriers.');
  }
  return url.origin;
}

// This first endpoint updates surveyed points; personal markers remain separate.
// Never replace bundled photo resources with server-supplied React Native asset IDs.
export function mergeBarrierFeed(payload, bundled, bounds) {
  if (payload?.schemaVersion !== 1 || !Array.isArray(payload.barriers) ||
      payload.barriers.length === 0 || payload.barriers.length > 1000 ||
      payload.count !== payload.barriers.length) throw new Error('Invalid obstacle list.');
  const known = new Map(bundled.map(point => [point.id, point]));
  const updates = new Map();
  for (const point of payload.barriers) {
    if (!point || !known.has(point.id) || updates.has(point.id)) throw new Error('Unrecognized or duplicate point ID.');
    if (typeof point.name !== 'string' || !point.name.trim() || point.name.length > 200 ||
        typeof point.condition !== 'string' || point.condition.length > 500 ||
        typeof point.description !== 'string' || point.description.length > 3000 ||
        !kinds.includes(point.kind) || !['ready', 'outside_map'].includes(point.mapStatus) ||
        !Array.isArray(point.types) || !point.types.length || point.types.some(type => !types.includes(type)) ||
        modes.some(mode => !passabilities.includes(point.passability?.[mode])) ||
        !Array.isArray(point.mapCoordinate) || point.mapCoordinate.length !== 2 ||
        !point.mapCoordinate.every(Number.isFinite) ||
        Math.abs(point.mapCoordinate[0]) > 180 || Math.abs(point.mapCoordinate[1]) > 90) {
      throw new Error('Invalid obstacle data.');
    }
    const [longitude, latitude] = point.mapCoordinate;
    const inside = longitude >= bounds[0] && latitude >= bounds[1] && longitude <= bounds[2] && latitude <= bounds[3];
    updates.set(point.id, {
      ...known.get(point.id),
      name: point.name.trim(), condition: point.condition, description: point.description,
      kind: point.kind, types: [...point.types], passability: { ...point.passability },
      mapCoordinate: [...point.mapCoordinate], mapStatus: inside ? point.mapStatus : 'outside_map',
    });
  }
  return bundled.map(point => updates.get(point.id) ?? point);
}

export async function loadBarrierFeed(address, bundled, bounds, { signal, fetcher = fetch } = {}) {
  const response = await fetcher(normalizeBarrierServer(address) + '/ableway/barriers', { signal });
  if (!response.ok) throw new Error('The obstacle server returned HTTP ' + response.status + '.');
  return mergeBarrierFeed(await response.json(), bundled, bounds);
}
