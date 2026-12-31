import test from 'node:test';
import assert from 'node:assert/strict';
import { velocidadGolpe, embestida, impacto, finAnimacion, gestoEspecial } from '../client-host/golpe.js';
import { ENEMIES } from '../shared/config.js';
import { ABILITIES } from '../shared/content.js';

test('el arma cae cuando el servidor hace el daño, en todos los enemigos que avisan', () => {
  const dura = 1.07, parte = impacto('skeleton');
  for (const [id, e] of Object.entries(ENEMIES)) {
    if (!e.windup) continue;
    const cae = (dura * parte) / velocidadGolpe(dura, parte, e.windup);
    assert.ok(Math.abs(cae - e.windup) < 0.06, `${id}: cae a ${cae.toFixed(2)} s y el daño llega a ${e.windup} s`);
  }
});

test('la embestida se echa atrás al avisar, sale adelante al golpear y vuelve a su sitio', () => {
  assert.ok(embestida(0.4, 0.5) < 0);
  assert.ok(embestida(0.58, 0.5) > 0.5);
  assert.equal(embestida(1, 0.5), 0);
  assert.equal(embestida(-1, 0.5), 0);
  for (let t = 0; t < 1; t += 0.001) assert.ok(Math.abs(embestida(t + 0.001, 0.5) - embestida(t, 0.5)) < 0.02);   // sin saltos
});

test('una animación de golpe no se corta: manda casi todo lo que dura (en milisegundos)', () => {
  assert.equal(finAnimacion(1000, 1), 1850);
});

test('cada ataque especial tiene su gesto', () => {
  for (const [id, a] of Object.entries(ABILITIES)) assert.ok(['attack', 'cast'].includes(gestoEspecial(id, a)), id);
  assert.equal(gestoEspecial('snowcharge', ABILITIES.snowcharge), 'attack');
  assert.equal(gestoEspecial('bells', ABILITIES.bells), 'cast');
});
