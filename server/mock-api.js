#!/usr/bin/env node
const http = require('http');
const url = require('url');

const PORT = process.env.PORT || 4000;

const vessels = [
  {
    id: 'aurora',
    name: 'MV Aurora Tide',
    type: 'Container vessel',
    status: 'At sea',
    location: 'South China Sea',
    eta: 'Singapore • 18:40',
    captain: 'Capt. I. Rahman',
    alert: '2 operational alerts',
    score: 96,
    crew: ['Captain I. Rahman', 'Chief Officer L. Tan', 'Chief Engineer R. Gomez'],
    maintenance: ['Generator service due tomorrow', 'Radar calibration scheduled'],
    compliance: ['ISM log', 'Class certificate'],
    voyages: [{ id: 'v1', from: 'Jakarta', to: 'Singapore', eta: '18:40' }],
    position: { lat: 1.2, lon: 103.8, speed: 12.3 },
  },
  {
    id: 'atlas',
    name: 'MV Atlas Wave',
    type: 'Bulk carrier',
    status: 'In port',
    location: 'Rotterdam',
    eta: 'Departing • 06:10',
    captain: 'Capt. M. Fernandes',
    alert: '1 maintenance notice',
    score: 91,
    crew: ['Captain M. Fernandes', 'Chief Officer O. Jensen'],
    maintenance: ['Hull inspection report uploaded'],
    compliance: ['Insurance cover active'],
    voyages: [{ id: 'v2', from: 'Rotterdam', to: 'Hamburg', eta: '06:10' }],
    position: { lat: 51.95, lon: 4.13, speed: 0 },
  },
  {
    id: 'zephyr',
    name: 'MV Zephyr Bay',
    type: 'Ro-Ro vessel',
    status: 'Anchored',
    location: 'Jebel Ali',
    eta: 'Berth assigned • 02:20',
    captain: 'Capt. S. Okafor',
    alert: 'Compliance reviewed',
    score: 98,
    crew: ['Captain S. Okafor', 'Chief Engineer A. Bello'],
    maintenance: [],
    compliance: ['Safety drill complete this week'],
    voyages: [{ id: 'v3', from: 'Jebel Ali', to: 'Fujairah', eta: '02:20' }],
    position: { lat: 25.06, lon: 55.13, speed: 0.5 },
  },
];

function sendJSON(res, obj) {
  const str = JSON.stringify(obj);
  res.writeHead(200, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
  });
  res.end(str);
}

function handleAPI(req, res) {
  const parsed = url.parse(req.url, true);
  const parts = parsed.pathname.split('/').filter(Boolean);

  // CORS preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    return res.end();
  }

  if (parsed.pathname === '/api/vessels') {
    return sendJSON(res, vessels);
  }

  if (parts[0] === 'api' && parts[1] === 'vessels' && parts[2]) {
    const id = parts[2];
    const v = vessels.find((x) => x.id === id);
    if (!v) {
      res.writeHead(404, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
      return res.end(JSON.stringify({ error: 'Not found' }));
    }
    return sendJSON(res, v);
  }

  if (parsed.pathname === '/api/search') {
    const q = (parsed.query.q || '').toLowerCase();
    const vMatches = vessels.filter((v) => [v.name, v.type, v.location, v.status].some((s) => String(s).toLowerCase().includes(q)));
    const cMatches = vessels.flatMap((v) => v.crew).filter((c) => c.toLowerCase().includes(q));
    return sendJSON(res, { vessels: vMatches, crew: cMatches });
  }

  if (parsed.pathname === '/api/stream') {
    // SSE stream for position updates
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
      'Access-Control-Allow-Origin': '*',
    });
    res.write('\n');
    const iv = setInterval(() => {
      // mutate positions slightly
      vessels.forEach((v) => {
        v.position.lat += (Math.random() - 0.5) * 0.02;
        v.position.lon += (Math.random() - 0.5) * 0.02;
        v.position.speed = Math.max(0, v.position.speed + (Math.random() - 0.5) * 0.5);
      });
      const payload = JSON.stringify(vessels.map((v) => ({ id: v.id, position: v.position })));
      res.write(`data: ${payload}\n\n`);
    }, 5000);

    req.on('close', () => clearInterval(iv));
    return;
  }

  // fallback
  res.writeHead(404, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
  res.end(JSON.stringify({ error: 'Not found' }));
}

const server = http.createServer((req, res) => {
  try {
    handleAPI(req, res);
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify({ error: String(err) }));
  }
});

server.listen(PORT, () => {
  console.log(`Mock vessel API listening on http://localhost:${PORT}/api`);
});
