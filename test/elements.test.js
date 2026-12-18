// Tests de los elementos y combos.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../server/game.js';
import { CLASSES, ENEMIES, MAX_QUEUED_ELEMENTS } from '../shared/config.js';
import { COMBOS } from '../shared/combos.js';
import { LOCKED_COMBOS } from '../shared/skills.js';

function seeded() { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

function setup() {
  const g = new Game({ random: seeded() });
  // Con todos los combos desbloqueados (el bloqueo se prueba en progression.test.js).
  const p = g.addPlayer('t', { name: 'P', cls: 'knight', progress: { unlocks: LOCKED_COMBOS } });
  g.start();
  g.phaseTimer = 999; // sin oleadas
  p.x = 0; p.z = g.roomZ; p.r = 0; // mirando a +z
  return { g, p };
}

function addEnemy(g, type, x, z) {
  const def = ENEMIES[type];
  const e = {
    id: g.nextId++, type, x, z, r: 0, hp: 500, maxHp: 500, state: 'chase', timer: 0, cooldown: 0, boss: false,
    burn: 0, burnDps: 0, slow: 0, slowFactor: 0, stun: 0, frozen: 0, frozenBonus: 1, blind: 0,
  };
  g.enemies.push(e);
  return e;
}

// Pulsa elementos y ataca; avanza hasta que el golpe cuenta.
function comboAttack(g, p, els) {
  for (const el of els) g.addElement(p.token, el);
  g.applyInput(p.token, { attack: true });
  g.tick(1 / 30);
  g.applyInput(p.token, {});
  for (let i = 0; i < 6; i++) g.tick(1 / 30);
  return g.snapshot().events.filter((e) => e.k === 'combo');
}

test('la cola guarda como mucho 2 elementos y se vacía al atacar', () => {
  const { g, p } = setup();
  for (const el of ['fire', 'ice', 'earth']) g.addElement(p.token, el);
  assert.deepEqual(p.elements, ['ice', 'earth']);
  assert.equal(p.elements.length, MAX_QUEUED_ELEMENTS);
  g.addElement(p.token, 'agua');            // elemento que no existe: se ignora
  assert.deepEqual(p.elements, ['ice', 'earth']);
  comboAttack(g, p, []);
  assert.deepEqual(p.elements, []);
});

test('sin elementos el ataque es normal (sin combo)', () => {
  const { g, p } = setup();
  const e = addEnemy(g, 'skeleton_warrior', 0, g.roomZ + 1.2);
  assert.equal(comboAttack(g, p, []).length, 0);
  assert.equal(e.hp, 500 - CLASSES.knight.damage);
});

test('fuego quema con el tiempo', () => {
  const { g, p } = setup();
  const e = addEnemy(g, 'skeleton_warrior', 0, g.roomZ + 1.2);
  const ev = comboAttack(g, p, ['fire']);
  assert.equal(ev[0].effect, 'burn');
  const after = e.hp;
  assert.equal(after, 500 - CLASSES.knight.damage - COMBOS.fire.damage);
  for (let i = 0; i < 30; i++) g.tick(1 / 30);
  assert.ok(e.hp < after, 'la quemadura debería hacer daño');
});

test('hielo ralentiza y hielo+rayo congela con daño extra', () => {
  const { g, p } = setup();
  const e = addEnemy(g, 'skeleton_warrior', 0, g.roomZ + 1.2);
  comboAttack(g, p, ['ice']);
  assert.ok(e.slow > 0 && e.slowFactor === COMBOS.ice.slow);
  for (let i = 0; i < 20; i++) g.tick(1 / 30);
  comboAttack(g, p, ['ice', 'lightning']);
  assert.ok(e.frozen > 0);
  const before = e.hp;
  g.damageEnemy(e, 10, p);
  assert.equal(before - e.hp, Math.round(10 * COMBOS['ice+lightning'].frozenBonus));
});

test('rayo salta a esqueletos cercanos', () => {
  const { g, p } = setup();
  const a = addEnemy(g, 'skeleton_minion', 0, g.roomZ + 1.2);
  const b = addEnemy(g, 'skeleton_minion', 2.5, g.roomZ + 3);
  const ev = comboAttack(g, p, ['lightning']);
  assert.ok(a.hp < 500 && b.hp < 500);
  assert.equal(ev[0].links.length, 1);
});

test('fuego+rayo explota en área delante y tierra+rayo empuja alrededor', () => {
  const { g, p } = setup();
  const front = addEnemy(g, 'skeleton_minion', 1, g.roomZ + 3);
  const behind = addEnemy(g, 'skeleton_minion', 0, g.roomZ - 3);
  comboAttack(g, p, ['fire', 'lightning']);
  assert.ok(front.hp < 500);
  assert.equal(behind.hp, 500);
  for (let i = 0; i < 20; i++) g.tick(1 / 30);
  const z0 = behind.z;
  comboAttack(g, p, ['earth', 'lightning']);
  assert.ok(behind.hp < 500);
  assert.ok(behind.z < z0, 'la onda debería empujarlo hacia atrás');
});

test('la ola de lava y los pinchos alcanzan en línea recta', () => {
  const { g, p } = setup();
  const far = addEnemy(g, 'skeleton_minion', 0, g.roomZ + 5);
  const side = addEnemy(g, 'skeleton_minion', 4, g.roomZ + 3);
  comboAttack(g, p, ['earth', 'fire']);
  assert.ok(far.hp < 500 && far.burn > 0);
  assert.equal(side.hp, 500);
  for (let i = 0; i < 20; i++) g.tick(1 / 30);
  // El de al lado se ha acercado: lo devolvemos lejos para que la ayuda a apuntar no gire al jugador.
  side.x = 4; side.z = g.roomZ + 3; p.r = 0;
  comboAttack(g, p, ['ice', 'earth']);
  assert.ok(far.slow > 0);
});

test('el vapor ciega: el esqueleto no puede atacar', () => {
  const { g, p } = setup();
  const e = addEnemy(g, 'skeleton_minion', 0, g.roomZ + 1.5);
  comboAttack(g, p, ['fire', 'ice']);
  assert.ok(e.blind > 0);
  p.invuln = 0;
  const hp = p.hp;
  for (let i = 0; i < 30; i++) g.tick(1 / 30);
  assert.equal(p.hp, hp);
  assert.notEqual(e.state, 'windup');
});

test('todas las combinaciones de dos elementos tienen combo', async () => {
  const { ELEMENTS } = await import('../shared/config.js');
  const { getCombo } = await import('../shared/combos.js');
  const els = Object.keys(ELEMENTS);
  for (const a of els) {
    assert.ok(getCombo([a]), a);
    for (const b of els) assert.ok(getCombo([a, b]), `${a}+${b}`);
  }
});
