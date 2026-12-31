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
  const boxes = g.breakables.filter((b) => b.kind !== 'keg');   // los barriles explosivos van aparte (trampas)
  assert.equal(boxes.length, LOOT.breakables.perRoom);
  for (const b of boxes) assert.ok(Math.abs(b.x) >= 4 || Math.abs(b.z - g.roomZ) >= 3);
});

test('un espadazo rompe la caja de delante y suelta un objeto', () => {
  const { g, p } = setup();
  const b = g.breakables[0];
  g.breakables = [b];
  p.x = b.x; p.z = b.z + 1.2; p.r = Math.PI;   // mirando al norte, hacia la caja
  g.events = [];
  swing(g, p);
  assert.equal(g.breakables.length, 0);
  // El objeto queda en el suelo o, si cae a sus pies, ya lo ha cogido.
  const picked = g.events.filter((ev) => ev.k === 'pickup').length;
  assert.equal(g.pickups.length + picked, 1);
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

test('tras el último jefe, la pelea por la última uva: gana el último en pie', async () => {
  const { ROOMS } = await import('../shared/content.js');
  const { FINALE } = await import('../shared/config.js');
  const g = new Game({ random: seeded() });
  const a = g.addPlayer('a', { name: 'Ana', cls: 'knight' });
  const b = g.addPlayer('b', { name: 'Bea', cls: 'knight' });
  g.start(); g.introDone();
  g.resetRun(ROOMS.length - 1);
  g.waveIdx = ROOMS[g.room].waves.length - 1; g.phase = 'fighting'; g.spawnQueue = []; g.enemies = [];
  g.tick(1 / 30);
  assert.equal(g.phase, 'finale');
  assert.equal(g.state, 'playing');
  g.breakables = [];
  a.invuln = 0; b.invuln = 0;
  // Ana pega a Bea hasta tumbarla.
  b.x = 0; b.z = g.roomZ; a.x = 0; a.z = g.roomZ + 1.2; a.r = Math.PI;
  for (let i = 0; i < 300 && !b.down; i++) {
    b.x = 0; b.z = g.roomZ; b.invuln = 0; a.x = 0; a.z = g.roomZ + 1.2; a.r = Math.PI;
    g.applyInput('a', { attack: true }); g.tick(1 / 30); g.applyInput('a', {});
    for (let k = 0; k < 10; k++) g.tick(1 / 30);
  }
  assert.ok(b.down, 'Bea cae');
  g.tick(1 / 30);
  assert.equal(g.state, 'victory');
  assert.equal(g.grapeWinner, 'Ana');
  assert.ok(FINALE.durationS > 0);
});

test('al caer el jefazo final caen sus esbirros y ya no se puede perder', async () => {
  const { ROOMS } = await import('../shared/content.js');
  const g = new Game({ random: seeded() });
  const a = g.addPlayer('a', { name: 'Ana', cls: 'knight' });
  g.addPlayer('b', { name: 'Bea', cls: 'knight' });
  g.start(); g.introDone();
  g.resetRun(ROOMS.length - 1);
  g.waveIdx = ROOMS[g.room].waves.length - 1; g.phase = 'fighting'; g.spawnQueue = []; g.enemies = [];
  g.spawnEnemy('skeleton_minion'); g.spawnEnemy('skeleton_minion');
  g.spawnEnemy('boss_final');
  const jefe = g.enemies.at(-1);
  jefe.boss = true; jefe.bossDef = null; jefe.state = 'chase'; jefe.hp = 1;
  g.damageEnemy(jefe, 50, a);
  assert.ok(g.enemies.every((e) => e.hp <= 0));
  for (const p of g.players.values()) p.down = true;   // aunque caigan justo a la vez que él
  let ticks = 0;
  for (; ticks < 120 && g.phase !== 'finale'; ticks++) g.tick(1 / 30);
  assert.equal(g.phase, 'finale');
  assert.ok(ticks > 30, 'antes se ve entero el golpe final');
  // «TODOS CONTRA TODOS»: nadie se mueve hasta que acaba el cartel, y el reloj de la pelea no corre.
  const z = a.z, t0 = g.finaleTimer;
  g.applyInput('a', { mx: 1, my: 1 });
  for (let i = 0; i < 60; i++) g.tick(1 / 30);
  assert.equal(a.z, z);
  assert.equal(g.finaleTimer, t0);
  for (let i = 0; i < 90; i++) g.tick(1 / 30);
  assert.notEqual(a.z, z);
});

test('con un solo jugador no hay pelea: victoria directa', async () => {
  const { ROOMS } = await import('../shared/content.js');
  const g = new Game({ random: seeded() });
  g.addPlayer('a', { name: 'Ana', cls: 'knight' });
  g.start(); g.introDone();
  g.resetRun(ROOMS.length - 1);
  g.waveIdx = ROOMS[g.room].waves.length - 1; g.phase = 'fighting'; g.spawnQueue = []; g.enemies = [];
  g.tick(1 / 30);
  assert.equal(g.state, 'victory');
});

test('el orbe de vida vuela hacia un jugador herido cercano y le cura', async () => {
  const { Game } = await import('../server/game.js');
  const { LOOT } = await import('../shared/config.js');
  const g = new Game();
  const p = g.addPlayer('t', { name: 'P', cls: 'knight' });
  g.start(); g.phaseTimer = 999; g.breakables = [];
  p.hp = 50;
  g.pickups.push({ id: 999, kind: 'heart', x: p.x + 3, z: p.z, life: 15 });
  for (let i = 0; i < 30; i++) g.tick(1 / 30);
  assert.equal(g.pickups.some((it) => it.id === 999), false, 'lo ha cogido');
  assert.equal(p.hp, 50 + Math.round(p.maxHp * LOOT.heartHeal));
});

test('con la vida llena el orbe no se mueve ni se gasta', async () => {
  const { Game } = await import('../server/game.js');
  const g = new Game();
  const p = g.addPlayer('t', { name: 'P', cls: 'knight' });
  g.start(); g.phaseTimer = 999; g.breakables = [];
  g.pickups.push({ id: 998, kind: 'heart', x: p.x + 2, z: p.z, life: 15 });
  for (let i = 0; i < 10; i++) g.tick(1 / 30);
  const orb = g.pickups.find((it) => it.id === 998);
  assert.ok(orb && Math.abs(orb.x - (p.x + 2)) < 0.01);
});

test('en la pelea por la uva, la maga apunta sola al otro jugador', async () => {
  const { ROOMS } = await import('../shared/content.js');
  const g = new Game({ random: seeded() });
  const m = g.addPlayer('m', { name: 'Zel', cls: 'mage' });
  const r = g.addPlayer('r', { name: 'Senka', cls: 'rogue' });
  g.start(); g.introDone();
  g.resetRun(ROOMS.length - 1);
  g.waveIdx = ROOMS[g.room].waves.length - 1; g.phase = 'fighting'; g.spawnQueue = []; g.enemies = [];
  g.tick(1 / 30);
  assert.equal(g.phase, 'finale');
  g.breakables = []; g.traps = [];
  // La maga mira hacia el norte y el pícaro está a su derecha (este), a 5 m.
  m.x = 0; m.z = g.roomZ; m.r = Math.PI; r.x = 5; r.z = g.roomZ;
  m.invuln = 0; r.invuln = 0;
  const hp = r.hp;
  for (let i = 0; i < 40; i++) {
    r.x = 5; r.z = g.roomZ; r.r = 0;
    g.applyInput('m', { attack: true }); g.tick(1 / 30); g.applyInput('m', {});
    for (let k = 0; k < 8; k++) { r.x = 5; r.z = g.roomZ; g.tick(1 / 30); }
  }
  assert.ok(r.hp < hp, 'las bolas de fuego le dan');
});

test('con más jugadores los esqueletos sueltan menos monedas (cada moneda llega a todos)', async () => {
  const { Game } = await import('../server/game.js');
  const { dropFromEnemy } = await import('../server/loot.js');
  const count = (n) => {
    const g = new Game();
    for (let i = 0; i < n; i++) g.addPlayer(`t${i}`, { name: `J${i}`, cls: 'knight' });
    g.start();
    let s = 1; g.random = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    g.pickups = [];
    for (let i = 0; i < 2000; i++) dropFromEnemy(g, { x: 0, z: 0, type: 'skeleton' });
    return g.pickups.filter((it) => it.kind === 'coin').length;
  };
  const two = count(2), six = count(6);
  assert.ok(six < two * 0.45, `2 jugadores: ${two}, 6 jugadores: ${six}`);
});
