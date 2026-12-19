// Tests de los tipos de esqueleto: tanque con escudo, arquero, berserker y mago elemental.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../server/game.js';
import { ENEMIES, PLAYER_STATUS, PLAYER } from '../shared/config.js';
import { WAVES } from '../shared/content.js';

function seeded() { let s = 11; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

function setup() {
  const g = new Game({ random: seeded() });
  const p = g.addPlayer('t', { name: 'P', cls: 'knight' });
  g.start();
  g.phaseTimer = 999; // sin oleadas
  p.x = 0; p.z = g.roomZ; p.r = 0; // mirando a +z
  p.invuln = 0;
  return { g, p };
}

function addEnemy(g, type, x, z, r = 0) {
  const e = {
    id: g.nextId++, type, x, z, r, hp: 500, maxHp: 500, state: 'chase', timer: 0, cooldown: 0, boss: false,
    burn: 0, burnDps: 0, slow: 0, slowFactor: 0, stun: 0, frozen: 0, frozenBonus: 1, blind: 0,
  };
  g.enemies.push(e);
  return e;
}

test('todas las claves de las oleadas son tipos de enemigo que existen', () => {
  for (const w of WAVES) {
    for (const key of Object.keys(w)) {
      if (['wave', 'boss', 'act'].includes(key)) continue;
      assert.ok(ENEMIES[key] ?? ENEMIES[`skeleton_${key}`], `oleada ${w.wave}: ${key}`);
    }
  }
});

test('el escudo del tanque para los golpes de frente pero no por la espalda', () => {
  const { g, p } = setup();
  // Tanque delante mirando al jugador (hacia -z).
  const front = addEnemy(g, 'skeleton_tank', 0, g.roomZ + 1.5, Math.PI);
  g.damageEnemy(front, 20, p);
  const blockedHp = 500 - front.hp;
  assert.ok(blockedHp <= 20 * (1 - ENEMIES.skeleton_tank.shield.reduction) + 1, `de frente: ${blockedHp}`);
  assert.ok(g.events.some((e) => e.k === 'shieldBlock'));
  // Mismo tanque de espaldas al jugador: daño completo.
  const back = addEnemy(g, 'skeleton_tank', 0, g.roomZ + 1.5, 0);
  g.damageEnemy(back, 20, p);
  assert.equal(500 - back.hp, 20);
});

test('los combos atraviesan el escudo del tanque', () => {
  const { g, p } = setup();
  const t = addEnemy(g, 'skeleton_tank', 0, g.roomZ + 1.5, Math.PI);
  g.damageEnemy(t, 20, p, { pierce: true });
  assert.equal(500 - t.hp, 20);
});

test('el arquero y el mago guardan las distancias', () => {
  for (const type of ['skeleton_archer', 'skeleton_mage']) {
    const { g, p } = setup();
    const e = addEnemy(g, type, 0, g.roomZ + 2);
    e.cooldown = 99; // que no dispare, solo que se mueva
    for (let i = 0; i < 30; i++) g.tick(1 / 30);
    const d = Math.hypot(e.x - p.x, e.z - p.z);
    assert.ok(d > 2.5, `${type} se aleja: ${d.toFixed(2)}`);
  }
});

test('el arquero dispara virotes', () => {
  const { g } = setup();
  const e = addEnemy(g, 'skeleton_archer', 0, g.roomZ + 7);
  for (let i = 0; i < 40 && !g.projectiles.length; i++) g.tick(1 / 30);
  assert.equal(g.projectiles[0]?.kind, 'arrow');
  assert.ok(e);
});

test('la bola de fuego del mago quema al jugador y la de hielo lo ralentiza', () => {
  const { g, p } = setup();
  g.projectiles.push({ id: 1, x: p.x, z: p.z - 0.2, vx: 0, vz: 1, damage: 5, ttl: 1, kind: 'orb', element: 'fire' });
  g.tick(1 / 30);
  assert.ok(p.burn > 0, 'quemado');
  const hp = p.hp;
  for (let i = 0; i < 30; i++) g.tick(1 / 30);
  assert.ok(p.hp < hp, 'el fuego hace daño con el tiempo');

  p.invuln = 0;
  g.projectiles.push({ id: 2, x: p.x, z: p.z - 0.2, vx: 0, vz: 1, damage: 5, ttl: 1, kind: 'orb', element: 'ice' });
  g.tick(1 / 30);
  assert.ok(p.slow > 0, 'lento');
  // Lento: anda más despacio.
  const z0 = p.z;
  g.applyInput(p.token, { mx: 0, my: 1 });
  g.tick(0.1);
  const moved = Math.hypot(p.z - z0);
  assert.ok(moved < PLAYER.speed * 0.1 * 0.8, `se mueve ${moved.toFixed(3)}`);
  assert.ok(PLAYER_STATUS.ice.slowFactor > 0);
});

test('bloquear una bola elemental evita el estado', () => {
  const { g, p } = setup();
  p.r = Math.PI; // mirando a -z, de donde viene la bola
  g.applyInput(p.token, { block: true });
  g.projectiles.push({ id: 1, x: p.x, z: p.z - 0.2, vx: 0, vz: 1, damage: 5, ttl: 1, kind: 'orb', element: 'fire' });
  g.tick(1 / 30);
  assert.equal(p.burn, 0);
});

test('el berserker ataca más rápido que el esbirro', () => {
  assert.ok(ENEMIES.skeleton_berserker.cooldown < ENEMIES.skeleton_minion.cooldown);
  assert.ok(ENEMIES.skeleton_berserker.speed > ENEMIES.skeleton_minion.speed);
  assert.ok(ENEMIES.skeleton_berserker.hp < ENEMIES.skeleton_minion.hp);
});
