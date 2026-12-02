const { createServer } = require('node:http');
const barriers = require('../data/barriers.json');

function send(response, status, body) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
  });
  response.end(JSON.stringify(body));
}

const server = createServer((request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname;
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET');
    return send(response, 405, { error: 'Method not allowed' });
  }

  if (path === '/barriers') return send(response, 200, barriers);

  const match = /^\/barriers\/([^/]+)$/.exec(path);
  if (match) {
    let id;
    try {
      id = decodeURIComponent(match[1]);
    } catch {
      return send(response, 400, { error: 'Invalid barrier ID' });
    }
    const barrier = barriers.find((item) => item.id === id);
    if (barrier) return send(response, 200, barrier);
  }

  return send(response, 404, { error: 'Not found' });
});

const port = Number(process.env.PORT ?? 3001);
server.listen(port, '0.0.0.0', () => {
  console.log(`Mock barrier API listening on port ${server.address().port}`);
});
