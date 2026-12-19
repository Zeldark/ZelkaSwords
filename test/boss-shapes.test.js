// Formas nuevas de zona roja de los jefes
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inZone } from '../server/abilities.js';
import { BOSSES, ABILITIES } from '../shared/content.js';

test('donut: a salvo pegado al centro y fuera; dentro del aro duele', () => {
  const z = { shape: 'ring', x: 0, z: 0, r0: 3, r: 8 };
  assert.equal(inZone(z, 0, 0, 0), false);
  assert.equal(inZone(z, 5, 0, 0), true);
  assert.equal(inZone(z, 10, 0, 0), false);
});

test('refugio: toda la sala duele menos los huecos', () => {
  const z = { shape: 'circle', x: 0, z: 0, r: 10, holes: [{ x: 4, z: 0, r: 2 }] };
  assert.equal(inZone(z, 0, 0, 0), true);
  assert.equal(inZone(z, 4.5, 0.5, 0), false);
});

test('casilla del tablero', () => {
  const z = { shape: 'rect', x: 1.5, z: 1.5, s: 3 };
  assert.equal(inZone(z, 2, 2, 0), true);
  assert.equal(inZone(z, -1, 2, 0), false);
});

test('cada jefe tiene al menos un ataque propio y todos existen', () => {
  const seen = new Set();
  for (const b of BOSSES) {
    const all = [...b.attacks, ...(b.phase2Attacks ?? []), ...(b.forms ?? []).flatMap((f) => f.attacks)];
    for (const id of all) assert.ok(ABILITIES[id], `${b.name}: ${id}`);
  }
  for (const b of BOSSES) {
    const own = b.attacks.find((id) => ['cross', 'donut', 'clock', 'waves', 'checker', 'puddles', 'refuge'].includes(id));
    assert.ok(own, b.name); assert.ok(!seen.has(own), own); seen.add(own);
  }
});
