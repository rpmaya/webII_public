// src/routes/health.routes.test.js
// Tests con el test runner de Node.js: los ejecutan `npm test` y el pipeline

import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import healthRoutes, { setReady } from './health.routes.js';

let server;
let url;

before(async () => {
  const app = express();
  app.use(healthRoutes);

  // Puerto 0: el sistema elige uno libre
  await new Promise((resolve, reject) => {
    server = app.listen(0, (error) => (error ? reject(error) : resolve()));
  });
  url = `http://localhost:${server.address().port}`;
});

after(() => server.close());

test('GET /health responde 200', async () => {
  const res = await fetch(`${url}/health`);

  assert.equal(res.status, 200);
  assert.equal((await res.json()).status, 'ok');
});

test('GET /ready responde 503 hasta que la aplicación está lista', async () => {
  assert.equal((await fetch(`${url}/ready`)).status, 503);

  setReady();

  assert.equal((await fetch(`${url}/ready`)).status, 200);
});
