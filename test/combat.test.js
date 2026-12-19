// Tests del combate, los esqueletos y las salas encadenadas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../server/game.js';
import { CLASSES, COMBAT, ENEMIES, ARENA, roomCenterZ, WAVE } from '../shared/config.js';
import { ROOMS, STORY } from '../shared/content.js';

// Aleatorio fijo para que los tests den siempre lo mismo.
function seeded() { let s = 42; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

function setup(n = 1) {
  const g = new Game({ random: seeded() });
  const ps = [];
  for (let i = 0; i < n; i++) ps.push(g.addPlayer(`t${i}`, { name: `P${i}`, cls: 'knight' }));
  g.start();
  return { g, ps };
}

function addEnemy(g, type, x, z) {
  const def = ENEMIES[type];
  const e = { id: g.nextId++, type, x, z, r: 0, hp: def.hp, maxHp: def.hp, state: 'chase', timer: 0, cooldown: 0, boss: false };
  g.enemies.push(e);
  return e;
}

const press = (g, p, input) => { g.applyInput(p.token, input); g.tick(1 / 30); g.applyInput(p.token, {}); };

test('atacar daña al esqueleto que está delante', () => {
  const { g, ps: [p] } = setup();
  g.phaseTimer = 999;                       // sin oleadas
  p.x = 0; p.z = g.roomZ; p.r = 0;          // mirando a +z
  const e = addEnemy(g, 'skeleton_warrior', 0, g.roomZ + 1.2);
  press(g, p, { attack: true });
  for (let i = 0; i < 10; i++) g.tick(1 / 30);
  assert.equal(e.hp, ENEMIES.skeleton_warrior.hp - CLASSES.knight.damage);
  assert.equal(p.stats.damage, CLASSES.knight.damage);
});

test('el golpe no alcanza a un esqueleto que está detrás si empujas el joystick al otro lado', () => {
  const { g, ps: [p] } = setup();
  g.phaseTimer = 999;
  p.x = 0; p.z = g.roomZ; p.r = 0;
  const e = addEnemy(g, 'skeleton_warrior', 0, g.roomZ - 1.2);
  // Joystick hacia el sur (mx, my = -0.707): la ayuda a apuntar no te da la vuelta.
  g.applyInput(p.token, { mx: -0.7071, my: -0.7071, attack: true }); g.tick(1 / 30); g.applyInput(p.token, {});
  for (let i = 0; i < 10; i++) g.tick(1 / 30);
  assert.equal(e.hp, ENEMIES.skeleton_warrior.hp);
});

test('bloquear de frente reduce el daño y esquivar lo evita', () => {
  const { g, ps: [p] } = setup();
  p.invuln = 0; p.r = 0;
  p.act = 'block';
  g.damagePlayer(p, 100, { x: p.x, z: p.z + 1 });
  assert.equal(p.hp, CLASSES.knight.hp - Math.round(100 * g.difficulty().dmg * (1 - COMBAT.blockReduction)));
  const before = p.hp;
  p.act = 'dodge';
  g.damagePlayer(p, 50, { x: p.x, z: p.z + 1 });
  assert.equal(p.hp, before);
});

test('caído y revivido por un aliado tras reviveTime', () => {
  const { g, ps: [a, b] } = setup(2);
  g.phaseTimer = 999;
  a.invuln = 0;
  g.damagePlayer(a, 9999, null);
  assert.equal(a.down, true);
  b.x = a.x + 0.5; b.z = a.z;
  for (let i = 0; i < Math.ceil(COMBAT.reviveTime * 30) + 2; i++) g.tick(1 / 30);
  assert.equal(a.down, false);
  assert.equal(a.hp, Math.round(a.maxHp * COMBAT.reviveHpFactor));
  assert.equal(b.stats.revives, 1);
});

test('si caen todos, fin de partida; Enter repite la sala con vida llena', () => {
  const { g, ps: [p] } = setup();
  p.invuln = 0;
  g.room = 1;
  g.damagePlayer(p, 9999, null);
  g.tick(1 / 30);
  assert.equal(g.state, 'gameover');
  g.retry();
  assert.equal(g.state, 'playing');
  assert.equal(g.room, 1);
  assert.equal(p.hp, p.maxHp);
  assert.equal(p.down, false);
});

test('las oleadas sacan esqueletos y al limpiar la sala se abre la reja', () => {
  const { g } = setup();
  g.introDone();   // la tele ha terminado la historia
  g.tick(WAVE.firstDelayS + 0.1);
  assert.equal(g.phase, 'fighting');
  for (let i = 0; i < 30 * 10; i++) g.tick(1 / 30);
  assert.ok(g.enemies.length > 0, 'deberían haber salido esqueletos');
  // Matamos todo lo que salga hasta acabar las oleadas de la sala.
  for (let i = 0; i < 30 * 120 && !g.doorOpen; i++) {
    for (const e of g.enemies) if (e.state !== 'spawn') g.damageEnemy(e, 9999, null);
    g.tick(1 / 30);
    for (const p of g.players.values()) { p.hp = p.maxHp; }
  }
  assert.equal(g.doorOpen, true);
});

test('con la reja abierta se puede cruzar y al llegar todos cambia de sala', () => {
  const { g, ps: [p] } = setup();
  g.doorOpen = true;
  g.phase = 'cleared';
  p.x = 0; p.z = g.roomZ;
  // Hacia el norte (arriba-izquierda en pantalla es -x -z; arriba-derecha es +x -z): stick arriba+derecha = -z puro.
  for (let i = 0; i < 30 * 8 && g.room === 0; i++) {
    g.applyInput(p.token, { mx: Math.SQRT1_2, my: Math.SQRT1_2 });
    g.tick(1 / 30);
  }
  assert.equal(g.room, 1);
  assert.ok(p.z < roomCenterZ(1) + ARENA.depth / 2);
});

test('sin reja abierta no se sale de la sala', () => {
  const { g, ps: [p] } = setup();
  g.phaseTimer = 999;
  for (let i = 0; i < 30 * 6; i++) { g.applyInput(p.token, { mx: Math.SQRT1_2, my: Math.SQRT1_2 }); g.tick(1 / 30); }
  assert.ok(p.z >= g.roomZ - ARENA.depth / 2);
  assert.equal(g.room, 0);
});

test('hay jefe en las salas de jefe y la última sala gana la partida', () => {
  assert.ok(ROOMS.some((r) => r.theme === 'boss'));
  const { g } = setup();
  g.room = ROOMS.length - 1;
  g.waveIdx = ROOMS[g.room].waves.length - 1;
  g.phase = 'fighting';
  g.spawnQueue = [];
  g.enemies = [];
  g.tick(1 / 30);
  assert.equal(g.state, 'victory');
});
