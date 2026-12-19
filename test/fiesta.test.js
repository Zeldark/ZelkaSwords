// Tests de los eventos sorpresa de las salas, las burlas y la cámara lenta del golpe final.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../server/game.js';
import { SLOWMO } from '../shared/config.js';
import { ROOMS, WAVES, ROOM_EVENTS, EMOTES } from '../shared/content.js';

const ticks = (g, s) => { for (let i = 0; i < Math.round(s * 30); i++) g.tick(1 / 30); };
const bossRoom = (i) => ROOMS[i].waves.some((w) => WAVES.find((x) => x.wave === w)?.boss);

function game(random = () => 0) {
  const g = new Game({ random });
  const p = g.addPlayer('t', { name: 'Miguel', cls: 'knight' });
  g.start();
  g.phaseTimer = 999;
  return { g, p };
}

test('los eventos sorpresa solo salen en salas sin jefe y desde fromRoom', () => {
  const { g } = game(() => 0);   // random 0: siempre hay evento
  for (let i = 0; i < ROOMS.length; i++) {
    g.resetRun(i);
    const want = i >= ROOM_EVENTS.fromRoom && !bossRoom(i);
    assert.equal(!!g.roomEvent, want, `sala ${i}`);
    if (g.roomEvent) assert.ok(ROOM_EVENTS.list[g.roomEvent]);
  }
  g.random = () => 0.99;   // por encima de chance: sin evento
  g.resetRun(ROOMS.findIndex((_, i) => i >= ROOM_EVENTS.fromRoom && !bossRoom(i)));
  assert.equal(g.roomEvent, null);
});

test('lluvia de confeti: las monedas valen el doble', () => {
  const { g, p } = game();
  g.roomEvent = 'confetti';
  g.pickups = [{ id: 999, kind: 'coin', x: p.x, z: p.z, life: 10 }];
  const before = p.wallet ?? 0;
  ticks(g, 0.1);
  assert.equal(p.wallet - before, ROOM_EVENTS.list.confetti.coinMult);
});

test('suelo de hielo: al soltar el joystick se sigue resbalando', () => {
  const { g, p } = game();
  g.roomEvent = 'ice';
  g.applyInput('t', { mx: 1, my: 0 });
  ticks(g, 1);
  g.applyInput('t', {});
  const x = p.x;
  ticks(g, 0.2);
  assert.ok(Math.abs(p.x - x) > 0.1, 'sigue moviéndose sin joystick');
  // Sin hielo se para en seco.
  g.roomEvent = null;
  ticks(g, 0.1);
  const x2 = p.x;
  ticks(g, 0.2);
  assert.ok(Math.abs(p.x - x2) < 0.01);
});

test('burlas: generan un evento y tienen espera', () => {
  const { g } = game();
  const count = () => g.events.filter((e) => e.k === 'emote').length;
  g.emote('t', 'fart');
  assert.equal(count(), 1);
  g.emote('t', 'dance');   // demasiado pronto
  assert.equal(count(), 1);
  g.emote('t', 'nada');    // no existe
  ticks(g, EMOTES.cooldownS + 0.1);
  g.emote('t', 'love');
  assert.equal(g.events.filter((e) => e.k === 'emote').length >= 1, true);
});

test('golpe final al jefe: cámara lenta y nombre de quien lo remató', () => {
  const { g, p } = game();
  g.spawnEnemy('boss_porter', { x: 0, z: g.roomZ });
  const b = g.enemies[0];
  b.boss = true; b.state = 'chase';
  g.damageEnemy(b, 99999, p);
  const ev = g.events.find((e) => e.k === 'death' && e.boss);
  assert.equal(ev.by, 'Miguel');
  assert.equal(g.slowmo, SLOWMO.durationS);
  // Durante la cámara lenta el juego avanza a SLOWMO.factor.
  const t0 = g.time;
  g.tick(0.1);
  assert.ok(Math.abs(g.time - t0 - 0.1 * SLOWMO.factor) < 1e-9);
});

test('las monedas son del grupo: al coger una, todos la reciben', async () => {
  const { Game } = await import('../server/game.js');
  const g = new Game();
  const a = g.addPlayer('a', { name: 'A', cls: 'rogue' });
  const b = g.addPlayer('b', { name: 'B', cls: 'mage' });
  g.start();
  g.breakables = []; g.roomEvent = null;
  g.pickups = [{ id: 999, kind: 'coin', x: a.x, z: a.z, life: 10 }];
  b.x = a.x + 6; b.z = a.z;
  const wa = a.wallet, wb = b.wallet;
  g.tick(1 / 30);
  assert.equal(a.wallet - wa, 1);
  assert.equal(b.wallet - wb, 1, 'la maga también la recibe aunque esté lejos');
  assert.equal(a.stats.coins, 1);
});
