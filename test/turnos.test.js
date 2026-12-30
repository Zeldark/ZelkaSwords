import test from 'node:test';
import assert from 'node:assert/strict';
import { Turno, avanza } from '../client-host/turnos.js';

const respira = () => new Promise((r) => setImmediate(r));

test('lo que no es urgente espera al fotograma siguiente', async () => {
  const t = new Turno(false);
  let hecho = false;
  t.cede().then(() => { hecho = true; });
  await respira(); assert.equal(hecho, false);
  avanza(); await respira(); assert.equal(hecho, true);
});

test('lo urgente no espera nunca', async () => {
  const t = new Turno(true);
  t.desde -= 1000;
  assert.equal(t.tarde(), false);
  await t.cede();
});

test('si la sala ya no hace falta, el trabajo se corta', async () => {
  let vigente = true;
  const p = new Turno(false, () => vigente).cede();
  vigente = false; avanza();
  await assert.rejects(p, /cancelado/);
});
