// This body runs inside a Node-RED Function node. The generator inserts the dataset and validation helpers.
function respond(status, data) {
  msg.statusCode = status;
  msg.headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*',
  };
  msg.payload = data ? { schemaVersion: 1, ...data } : '';
  return msg;
}

const storeName = 'ablewayCommunity';
const storageKey = 'communityV1';
try {
  const data = context.get(storageKey, storeName) ?? { markers: [], reviews: [] };
  if (msg.req.method === 'GET') return respond(200, data);

  let payload = msg.payload;
  if (typeof payload === 'string') {
    if (payload.length > 10000) return respond(413, { error: 'Post is too large.' });
    try { payload = JSON.parse(payload); }
    catch { return respond(400, { error: 'Expected a JSON post.' }); }
  }
  const { kind, item } = payload ?? {};
  const input = normalizeCommunityItem(kind, item, campusBounds);
  if (!input) return respond(400, { error: 'Invalid marker or comment.' });
  if (kind === 'review' && !campusPointIds.includes(input.pointId) &&
      !data.markers.some(marker => marker.id === input.pointId)) {
    return respond(404, { error: 'This point is not shared on the campus server.' });
  }

  const key = kind === 'marker' ? 'markers' : 'reviews';
  const existing = data[key].find(entry => entry.id === input.id);
  if (existing) {
    if (JSON.stringify(existing) !== JSON.stringify(input)) {
      return respond(409, { error: 'This post ID has already been used.' });
    }
    return respond(200, { item: existing });
  }
  if (data[key].length >= communityLimits[key]) return respond(507, { error: 'Community storage is full.' });
  context.set(storageKey, { ...data, [key]: [...data[key], input] }, storeName);
  return respond(201, { item: input });
} catch (error) {
  node.error(error.message);
  return respond(503, { error: 'Community storage unavailable.' });
}
