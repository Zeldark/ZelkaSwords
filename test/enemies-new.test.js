// Tests de los enemigos nuevos: bombardero, calabacero y fantasma.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../server/game.js';
import { ENEMIES } from '../shared/config.js';
import { WAVES } from '../shared/content.js';

function setup() {
  const g = new Game();
  const p = g.addPlayer('t', { name: 'P', cls: 'knight' });
  g.start(); g.phaseTimer = 999; g.breakables = []; g.traps = [];
  p.x = 0; p.z = g.roomZ + 3;
  return { g, p };
}
function add(g, type, x, z) {
  g.spawnEnemy(type, { x, z });
  const e = g.enemies.at(-1);
  e.state = 'chase'; e.timer = 0;
  return e;
}
const run = (g, s) => { for (let i = 0; i < Math.round(s * 30); i++) g.tick(1 / 30); };

test('los tres salen en las oleadas', () => {
  for (const k of ['bomber', 'pumpkin', 'ghost']) {
    assert.ok(ENEMIES[`skeleton_${k}`], k);
    assert.ok(WAVES.some((w) => w[k] > 0), `${k} en alguna oleada`);
  }
});

test('el bombardero lanza una bomba: zona roja donde está el jugador', () => {
  const { g, p } = setup();
  const e = add(g, 'skeleton_bomber', 0, g.roomZ - 4);
  e.abilityCd = 0.01;
  run(g, 0.2);
  const z = g.zones.find((z) => z.owner === e.id);
  assert.ok(z, 'hay zona');
  assert.ok(Math.hypot(z.x - p.x, z.z - p.z) < 3, 'cerca del jugador');
});

test('el fantasma se vuelve etéreo y entonces no recibe daño', () => {
  const { g } = setup();
  const e = add(g, 'skeleton_ghost', 0, g.roomZ - 6);
  e.ghostT = ENEMIES.skeleton_ghost.ghost.solidS - 0.01;
  run(g, 0.1);
  assert.equal(e.ethereal, true);
  const hp = e.hp;
  g.damageEnemy(e, 10, null);
  assert.equal(e.hp, hp);
  run(g, ENEMIES.skeleton_ghost.ghost.etherealS + 0.1);
  assert.equal(e.ethereal, false);
  g.damageEnemy(e, 10, null);
  assert.ok(e.hp < hp);
});

test('el fantasma atraviesa las cajas', () => {
  const { g } = setup();
  const e = add(g, 'skeleton_ghost', 0, g.roomZ);
  g.breakables = [{ id: 1, kind: 'crate', x: 0, z: g.roomZ - 1 }];
  for (let i = 0; i < 30; i++) g.moveWithin(e, 0, -0.1, ENEMIES.skeleton_ghost.radius);
  assert.ok(e.z < g.roomZ - 2);
});

test('la semilla del calabacero quema', () => {
  const { g, p } = setup();
  const e = add(g, 'skeleton_pumpkin', 0, p.z - 3);
  p.invuln = 0;
  g.options.god = false;
  g.shoot(e, ENEMIES.skeleton_pumpkin, 0);   // hacia el sur, hacia el jugador
  run(g, 0.5);
  assert.ok(p.burn > 0);
});

test('el limo grande se parte en limos pequeños al morir', () => {
  const g = new Game({ random: () => 0.4 });
  const p = g.addPlayer('t', { name: 'P', cls: 'knight' });
  g.start();
  g.phaseTimer = 999;
  g.breakables = [];
  g.spawnEnemy('slime', { x: 0, z: g.roomZ + 2 });
  const s = g.enemies[0];
  s.state = 'chase';
  g.damageEnemy(s, 999, p);
  const small = g.enemies.filter((e) => e.type === 'slime_small');
  assert.equal(small.length, ENEMIES.slime.split.count);
  // Los pequeños no se parten.
  for (const e of small) { e.state = 'chase'; g.damageEnemy(e, 999, p); }
  assert.equal(g.enemies.filter((e) => e.hp > 0).length, 0);
});

test('Tragauvas la Dragona: jefe sorpresa con ataques que reutilizan otros', async () => {
  const { BOSSES, ABILITIES } = await import('../shared/content.js');
  const { startAbility } = await import('../server/abilities.js');
  const dragon = BOSSES.find((b) => b.model === 'boss_dragon');
  assert.ok(dragon && ENEMIES.boss_dragon);
  const g = new Game({ random: () => 0 });
  const p = g.addPlayer('t', { name: 'P', cls: 'knight' });
  g.start();
  g.phaseTimer = 999;
  g.spawnEnemy('boss_dragon', { x: 0, z: g.roomZ });
  const b = g.enemies[0];
  b.bossDef = dragon; b.state = 'chase';
  p.x = 0; p.z = g.roomZ + 3;
  startAbility(g, b, p);   // random 0 → aliento: 3 líneas como el rayo
  assert.equal(b.cast.id, 'breath');
  assert.equal(g.zones.length, 3);
  // Babas de dragón: invoca limos al acabar.
  g.zones = [];
  b.enraged = true;
  g.random = () => 0.99;
  startAbility(g, b, p);
  assert.equal(b.cast.id, 'slimes');
  for (let i = 0; i < Math.round((ABILITIES.slimes.telegraphS + 0.2) * 30); i++) g.tick(1 / 30);
  assert.ok(g.enemies.some((e) => e.type === 'slime'));
});
