// Tests del botín: cajas que se rompen, objetos que se cogen, potenciadores y racha de golpes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../server/game.js';
import { LOOT, CHAIN, ENEMIES, PLAYER } from '../shared/config.js';
import { dropItem } from '../server/loot.js';

function seeded() { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }
function setup() {
  const g = new Game({ random: seeded() });
  const p = g.addPlayer('t0', { name: 'Ana', cls: 'knight' });
  g.start();
  g.introDone();
  g.phaseTimer = 999;   // sin oleadas
  p.invuln = 0;
  return { g, p };
}
const press = (g, p, input) => { g.applyInput(p.token, input); g.tick(1 / 30); g.applyInput(p.token, {}); };
const swing = (g, p) => { press(g, p, { attack: true }); for (let i = 0; i < 20; i++) g.tick(1 / 30); };

test('cada sala trae cajas y barriles, lejos del centro', () => {
  const { g } = setup();
  assert.equal(g.breakables.length, LOOT.breakables.perRoom);
  for (const b of g.breakables) assert.ok(Math.abs(b.x) >= 4 || Math.abs(b.z - g.roomZ) >= 3);
});

test('un espadazo rompe la caja de delante y suelta un objeto', () => {
  const { g, p } = setup();
  const b = g.breakables[0];
  g.breakables = [b];
  p.x = b.x; p.z = b.z + 1.2; p.r = Math.PI;   // mirando al norte, hacia la caja
  swing(g, p);
  assert.equal(g.breakables.length, 0);
  assert.equal(g.pickups.length, 1);
});

test('las cajas estorban al andar', () => {
  const { g, p } = setup();
  g.breakables = [{ id: 1, kind: 'crate', x: 0, z: g.roomZ - 1 }];
  p.x = 0; p.z = g.roomZ + 1; p.r = Math.PI;
  for (let i = 0; i < 40; i++) g.moveWithin(p, 0, -0.1, PLAYER.radius);   // andando hacia el norte
  assert.ok(p.z > g.roomZ - 1 + LOOT.breakables.radius, 'no atraviesa la caja');
});

test('monedas y pociones se cogen al pasar; la poción solo si hace falta', () => {
  const { g, p } = setup();
  g.breakables = [];
  dropItem(g, 'potion', p.x, p.z);
  g.tick(1 / 30);
  assert.equal(g.pickups.length, 1, 'con la vida llena no se gasta');
  p.hp = 10;
  dropItem(g, 'coin', p.x, p.z);
  g.tick(1 / 30);
  assert.equal(g.pickups.length, 0);
  assert.ok(p.hp > 10);
  assert.equal(p.stats.coins, 1);
});

test('furia duplica el daño y escudo para los golpes', () => {
  const { g, p } = setup();
  g.breakables = [];
  const mk = () => { const d = ENEMIES.skeleton_minion; const e = { id: g.nextId++, type: 'skeleton_minion', x: p.x, z: p.z - 1.2, r: 0, hp: 500, maxHp: 500, state: 'chase', timer: 0, cooldown: 0, boss: false }; g.enemies.push(e); return e; };
  p.r = Math.PI;
  const e1 = mk(); swing(g, p); const normal = 500 - e1.hp;
  g.enemies = [];
  p.buffs.rage = 5; p.attackCd = 0;
  const e2 = mk(); swing(g, p); const raged = 500 - e2.hp;
  assert.equal(raged, normal * LOOT.buffs.rage.damageMult);
  p.buffs.shield = 5;
  assert.equal(g.damagePlayer(p, 30, null), false);
});

test('la racha cuenta golpes seguidos y da experiencia al acabar', () => {
  const { g, p } = setup();
  g.breakables = [];
  const e = { id: g.nextId++, type: 'skeleton_minion', x: p.x, z: p.z - 1.2, r: 0, hp: 9999, maxHp: 9999, state: 'chase', timer: 0, cooldown: 0, boss: false };
  g.enemies.push(e);
  p.r = Math.PI;
  for (let i = 0; i < CHAIN.xpEvery; i++) { e.x = p.x; e.z = p.z - 1.2; p.attackCd = 0; swing(g, p); }
  assert.equal(p.chain, CHAIN.xpEvery);
  const before = p.waveXp;
  g.enemies = [];
  for (let i = 0; i < (CHAIN.windowS + 0.5) * 30; i++) g.tick(1 / 30);
  assert.equal(p.chain, 0);
  assert.equal(p.waveXp - before, CHAIN.xp);
  assert.equal(p.stats.bestChain, CHAIN.xpEvery);
});
