// Tests de «Empezar en»: continuar otro día desde una zona o desde el jefazo final.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../server/game.js';
import { ROOMS, STARTS } from '../shared/content.js';

const FINAL = STARTS.length - 1;
const atFinal = (progress) => {
  const g = new Game();
  const p = g.addPlayer('t', { name: 'P', cls: 'knight', progress });
  g.options.startAt = FINAL;
  return { g, p };
};

test('cada punto de partida es la Hoguera anterior a su zona; el último, la del jefazo', () => {
  for (const s of STARTS.slice(1)) assert.equal(ROOMS[s.room].kind, 'camp', s.label);
  assert.equal(STARTS[FINAL].room, ROOMS.length - 2);
});

test('empezar en el jefazo: Hoguera abierta, sin intro, con nivel, puntos y monedas', () => {
  const { g, p } = atFinal();
  g.start();
  assert.equal(g.phase, 'camp');
  assert.ok(!g.events.some((e) => e.k === 'intro'));
  assert.equal(p.prog.level, STARTS[FINAL].level);
  assert.equal(p.prog.skillPoints, STARTS[FINAL].level - 1);
  assert.equal(p.wallet, STARTS[FINAL].coins);
  assert.ok(g.spend('t', 'hp') && g.buy('t', 'phoenix'));
});

test('al cruzar la reja sale el jefazo, y si caen se repite el jefazo', () => {
  const { g, p } = atFinal();
  g.start();
  p.z = g.roomZ - 200;
  g.tick(1 / 30);
  assert.equal(g.room, ROOMS.length - 1);
  g.introDone();
  for (let i = 0; i < 30 * 5; i++) { p.invuln = 1; g.tick(1 / 30); }
  assert.ok(g.enemies.some((e) => e.boss));
  p.invuln = 0;
  g.damagePlayer(p, 99999, null);
  g.tick(1 / 30);
  assert.equal(g.state, 'gameover');
  g.pressStart();
  assert.equal(g.room, ROOMS.length - 1);
});

test('quien ya tiene más nivel conserva lo suyo, y quien se une tarde también recibe el mínimo', () => {
  const { g, p } = atFinal({ level: 28, xp: 7, skillPoints: 2, skills: { damage: 5 }, unlocks: [] });
  g.start();
  assert.deepEqual([p.prog.level, p.prog.xp, p.prog.skillPoints, p.prog.skills.damage], [28, 7, 2, 5]);
  assert.equal(g.addPlayer('tarde', { name: 'T', cls: 'mage' }).prog.level, STARTS[FINAL].level);
});

test('desde el principio todo sigue igual, y tras ganar se vuelve al principio', () => {
  const g = new Game();
  const p = g.addPlayer('t', { name: 'P', cls: 'knight' });
  g.start();
  assert.equal(g.room, 0);
  assert.equal(p.prog.level, 1);
  g.options.startAt = FINAL;
  g.state = 'victory';
  g.pressStart();
  assert.equal(g.options.startAt, 0);
});
