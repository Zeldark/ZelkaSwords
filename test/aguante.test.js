// Los que pelean de cerca aguantan más: armadura contra enemigos y un escudo que se gasta menos.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../server/game.js';
import { CLASSES, COMBAT } from '../shared/config.js';

const MELEE = Object.keys(CLASSES).filter((c) => CLASSES[c].attack === 'melee');
const RANGED = Object.keys(CLASSES).filter((c) => CLASSES[c].attack !== 'melee');
const FOE = { x: 0, z: 0 };

// Un golpe de 40 a un jugador recién creado: cuánta vida y cuánto escudo le cuesta.
function hit(cls, { block = false, from = FOE } = {}) {
  const g = new Game();
  const p = g.addPlayer('t', { name: 'P', cls });
  g.start();
  p.invuln = 0;
  p.act = block ? 'block' : null;
  g.damagePlayer(p, 40, from);
  return { hp: p.maxHp - p.hp, shield: COMBAT.shield.max - p.shield, dmg: g.difficulty().dmg };
}

test('la armadura quita daño de los enemigos a los de cerca, y a los de lejos nada', () => {
  for (const c of MELEE) {
    const r = hit(c);
    assert.ok(CLASSES[c].armor > 0, c);
    assert.equal(r.hp, Math.round(40 * r.dmg * (1 - CLASSES[c].armor)), c);
  }
  for (const c of RANGED) { const r = hit(c); assert.equal(r.hp, Math.round(40 * r.dmg), c); }
});

test('parar el mismo golpe gasta menos escudo de cerca que de lejos, y al caballero el que menos', () => {
  const far = Math.min(...RANGED.map((c) => hit(c, { block: true }).shield));
  for (const c of MELEE) assert.ok(hit(c, { block: true }).shield < far, c);
  const knight = hit('knight', { block: true }).shield;
  for (const c of Object.keys(CLASSES)) if (c !== 'knight') assert.ok(knight < hit(c, { block: true }).shield, c);
});

test('contra otros jugadores no hay ventaja: ni armadura ni escudo más barato', () => {
  const other = { ...FOE, token: 'otro' };
  for (const c of MELEE) {
    assert.equal(hit(c, { from: other }).hp, 40, c);
    assert.equal(hit(c, { block: true, from: other }).shield, 40 * COMBAT.blockReduction * COMBAT.shield.hitCost, c);
  }
});
