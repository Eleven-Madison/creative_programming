import { createServer } from 'node:http';
import { mockBarriers } from '../data/mock.js';

function json(response, status, data) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Cache-Control': 'no-store',
  });
  response.end(JSON.stringify(data));
}

const server = createServer((request, response) => {
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET');
    return json(response, 405, { error: 'Method not allowed' });
  }

  const path = request.url.split('?')[0];
  if (path === '/barriers') return json(response, 200, mockBarriers);

  const match = /^\/barriers\/([^/]+)$/.exec(path);
  if (match) {
    let id;
    try {
      id = decodeURIComponent(match[1]);
    } catch {
      return json(response, 400, { error: 'Invalid barrier ID' });
    }
    const barrier = mockBarriers.find((item) => item.id === id);
    if (barrier) return json(response, 200, barrier);
  }
  json(response, 404, { error: 'Not found' });
});

server.listen(Number(process.env.PORT ?? 3001), '0.0.0.0', () => {
  console.log(`Mock barrier API listening on port ${server.address().port}`);
});
