// Tests de las trampas: barriles explosivos y pinchos.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../server/game.js';
import { TRAPS } from '../shared/config.js';

function setup(room = 0) {
  const g = new Game();
  const p = g.addPlayer('t', { name: 'P', cls: 'knight' });
  g.start(); g.phaseTimer = 999;
  return { g, p };
}
const enemy = (g, x, z) => {
  const e = { id: g.nextId++, type: 'skeleton_minion', x, z, r: 0, hp: 999, maxHp: 999, state: 'recover', timer: 99, cooldown: 99, boss: false };
  g.enemies.push(e);
  return e;
};

test('cada sala trae barriles explosivos', () => {
  const { g } = setup();
  assert.equal(g.breakables.filter((b) => b.kind === 'keg').length, TRAPS.kegsPerRoom);
});

test('un espadazo a un barril explosivo daña a los esqueletos de alrededor, también en cadena', () => {
  const { g, p } = setup();
  const k1 = { id: 501, kind: 'keg', x: 0, z: g.roomZ - 1 };
  const k2 = { id: 502, kind: 'keg', x: 2, z: g.roomZ - 1 };
  g.breakables = [k1, k2];
  const far = enemy(g, 4, g.roomZ - 1);   // solo le llega el segundo barril
  p.x = 0; p.z = g.roomZ + 0.3; p.r = Math.PI;
  g.applyInput('t', { attack: true }); g.applyInput('t', {});
  for (let i = 0; i < 10; i++) g.tick(1 / 30);
  assert.equal(g.breakables.length, 0, 'revientan los dos');
  assert.ok(far.hp < 999, 'la cadena llega lejos');
});

test('los pinchos salen cada cierto tiempo y dañan a quien esté encima', () => {
  const { g, p } = setup();
  g.traps = [{ id: 600, kind: 'spikes', x: 0, z: g.roomZ, timer: 0, state: 'down' }];
  const e = enemy(g, 0.3, g.roomZ + 0.3);
  p.x = 0; p.z = g.roomZ; p.invuln = 0;
  const hp0 = p.hp;
  for (let i = 0; i < Math.ceil((TRAPS.downS + TRAPS.warnS + 0.1) * 30); i++) { g.tick(1 / 30); p.invuln = 0; }
  assert.ok(e.hp < 999 && p.hp < hp0);
});

test('el jefe se presenta: entra por la reja, con título, y no se le puede dañar durante la presentación', async () => {
  const { BOSS_INTRO_S } = await import('../shared/config.js');
  const { BOSSES } = await import('../shared/content.js');
  const { g } = setup();
  g.events = [];
  g.spawnEnemy('boss');
  const boss = g.enemies.find((e) => e.boss);
  assert.equal(boss.x, 0);
  const ev = g.events.find((e) => e.k === 'bossIntro');
  assert.ok(ev && BOSSES.some((b) => b.title === ev.title));
  g.damageEnemy(boss, 100, null);
  assert.equal(boss.hp, boss.maxHp, 'invulnerable al presentarse');
  assert.ok(g.spawnTimer >= BOSS_INTRO_S - 0.01, 'los esbirros esperan');
});
