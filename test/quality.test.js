// Calidad gráfica automática de la tele (client-host/quality.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { initialQuality, nextQuality } from '../client-host/quality.js';

const run = (q, avg, n, max = 1.5) => { for (let i = 0; i < n; i++) q = nextQuality(q, avg, max); return q; };

test('en automático, si va lento baja la resolución, luego los efectos y por último baja de 1', () => {
  let q = initialQuality('auto', 1.5);
  assert.equal(q.post, true);
  q = run(q, 1 / 30, 3);
  assert.ok(q.post && q.ratio === 1);
  q = run(q, 1 / 30, 1);
  assert.ok(!q.post && q.ratio === 1);
  q = run(q, 1 / 30, 10);
  assert.equal(q.ratio, 0.6);
});

test('si vuelve a ir fluido recupera la resolución y prueba los efectos una sola vez', () => {
  let q = run(initialQuality('auto', 1), 1 / 30, 1, 1);
  assert.equal(q.post, false);
  q = run(q, 1 / 60, 5, 1);
  assert.equal(q.post, false, 'no los vuelve a poner enseguida');
  q = run(q, 1 / 60, 40, 1);
  assert.equal(q.post, true);
  q = run(q, 1 / 30, 1, 1);
  q = run(q, 1 / 60, 200, 1);
  assert.equal(q.post, false, 'a la segunda se queda sin ellos');
});

test('«alta» nunca quita los efectos y «rápida» nunca los pone', () => {
  assert.equal(run(initialQuality('high', 1.5), 1 / 20, 20).post, true);
  const fast = run(initialQuality('fast', 1.5), 1 / 60, 200);
  assert.equal(fast.post, false);
  assert.equal(fast.ratio, 1);
});
