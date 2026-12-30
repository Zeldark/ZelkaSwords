// Tests del paso de sala: nadie bloquea al grupo y los bots no se atascan con las cajas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../server/game.js';
import { ROOMS } from '../shared/content.js';
import { STRAGGLER, roomCenterZ } from '../shared/config.js';

const DT = 1 / 30;
const secs = (g, s) => { for (let i = 0; i < s / DT; i++) g.tick(DT); };

// Sala limpia y con la reja abierta; los `cruzan` primeros ya están al otro lado.
function reja(total, cruzan, room = 0) {
  const g = new Game();
  g.options.testMode = true;
  const ps = Array.from({ length: total }, (_, i) => g.addPlayer(`t${i}`, { name: `P${i}`, cls: 'knight' }));
  g.jumpToRoom(room);
  Object.assign(g, { enemies: [], spawnQueue: [], zones: [], breakables: [], traps: [], phase: 'cleared', doorOpen: true });
  ps.forEach((p, i) => { p.x = 0; p.z = i < cruzan ? roomCenterZ(room + 1) : roomCenterZ(room); });
  return { g, ps };
}

test('a un rezagado se le espera y luego aparece en la sala nueva', () => {
  const { g, ps } = reja(3, 2);
  secs(g, STRAGGLER.mostS - 1);
  assert.equal(g.room, 0, 'antes de tiempo no cambia');
  secs(g, 2);
  assert.equal(g.room, 1);
  assert.ok(Math.abs(ps[2].z - roomCenterZ(1)) < 10, 'el rezagado está con el grupo');
});

test('si solo ha cruzado una minoría se espera más', () => {
  const { g } = reja(4, 1);
  secs(g, STRAGGLER.fewS - 1);
  assert.equal(g.room, 0);
  secs(g, 2);
  assert.equal(g.room, 1);
});

test('en la Hoguera se da tiempo a comprar', () => {
  const camp = ROOMS.findIndex((r) => r.kind === 'camp');
  const { g } = reja(3, 2, camp);
  secs(g, STRAGGLER.fewS - 1);
  assert.equal(g.room, camp);
  secs(g, 2);
  assert.equal(g.room, camp + 1);
});

test('si nadie ha cruzado, la sala no cambia sola', () => {
  const { g } = reja(3, 0);
  secs(g, STRAGGLER.fewS + 5);
  assert.equal(g.room, 0);
});

test('un bot rompe la caja que le cierra el paso y cruza', () => {
  const g = new Game();
  g.options.testMode = true;
  const bot = g.addBot();
  g.jumpToRoom(0);
  const z = g.roomZ;
  Object.assign(g, { enemies: [], spawnQueue: [], zones: [], traps: [], phase: 'cleared', doorOpen: true });
  Object.assign(bot, { x: 0, z: z + 4 });
  g.breakables = [{ id: 9999, kind: 'crate', x: 0, z: z + 1 }];
  secs(g, 12);
  assert.equal(g.room, 1);
});

test('un bot también rompe la caja que le estorba de lado', () => {
  const g = new Game();
  g.options.testMode = true;
  const bot = g.addBot();
  // De lado en medio de la sala, y pegado al muro del norte con la caja detrás.
  for (const [x, z, cx, cz] of [[5.42, -5.92, 4.37, -5.99], [4, -7.44, 3.56, -6.47], [3.12, -7.42, 3.03, -6.37]]) {
    g.jumpToRoom(0);
    Object.assign(g, { enemies: [], spawnQueue: [], zones: [], traps: [], phase: 'cleared', doorOpen: true });
    Object.assign(bot, { x, z: g.roomZ + z });
    g.breakables = [{ id: 9999, kind: 'barrel', x: cx, z: g.roomZ + cz }];
    secs(g, 12);
    assert.equal(g.room, 1);
  }
});
