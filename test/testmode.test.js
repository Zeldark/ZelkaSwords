// Tests del modo prueba: atajos para probar el juego con una sola persona.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../server/game.js';
import { runTestCommand } from '../server/testmode.js';
import { ROOMS } from '../shared/content.js';
import { MAX_PLAYERS } from '../shared/config.js';

const run = (g, n) => { for (let i = 0; i < n; i++) g.tick(1 / 30); };

test('sin el modo prueba activo, los atajos no hacen nada', () => {
  const g = new Game();
  g.addPlayer('t', { name: 'P', cls: 'knight' });
  assert.equal(runTestCommand(g, 'bot'), false);
  assert.equal(runTestCommand(g, 'room', 3), false);
  assert.equal(g.players.size, 1);
  assert.equal(g.state, 'lobby');
});

test('saltar a una sala empieza la partida allí, también al jefe final', () => {
  const g = new Game();
  g.options.testMode = true;
  g.addPlayer('t', { name: 'P', cls: 'knight' });
  assert.ok(runTestCommand(g, 'room', ROOMS.length - 1));
  assert.equal(g.state, 'playing');
  assert.equal(g.room, ROOMS.length - 1);
  assert.equal(runTestCommand(g, 'room', ROOMS.length), false, 'sala que no existe');
});

test('acabar la oleada vacía la sala y la partida avanza', () => {
  const g = new Game();
  g.options.testMode = true;
  g.addPlayer('t', { name: 'P', cls: 'knight' });
  g.start();
  g.phaseTimer = 0;   // sin esperar a la historia
  run(g, 2);
  assert.equal(g.phase, 'fighting');
  runTestCommand(g, 'skip');
  run(g, 2);
  assert.equal(g.enemies.length, 0);
  assert.notEqual(g.phase, 'fighting');
});

test('invencible: la persona no recibe daño, el bot sí', () => {
  const g = new Game();
  g.options.testMode = true;
  const p = g.addPlayer('t', { name: 'P', cls: 'knight' });
  runTestCommand(g, 'god');
  const bot = g.addBot();
  p.invuln = 0; bot.invuln = 0;
  assert.equal(g.damagePlayer(p, 50, null), false);
  assert.equal(p.hp, p.maxHp);
  g.damagePlayer(bot, 50, null);
  assert.ok(bot.hp < bot.maxHp);
});

test('los bots ocupan plaza, respetan el máximo y se quitan', () => {
  const g = new Game();
  g.options.testMode = true;
  g.addPlayer('t', { name: 'P', cls: 'knight' });
  for (let i = 0; i < MAX_PLAYERS + 2; i++) runTestCommand(g, 'bot');
  assert.equal(g.players.size, MAX_PLAYERS);
  assert.ok(runTestCommand(g, 'nobots'));
  assert.equal(g.players.size, 1);
});

test('un bot va a levantar a la persona caída', () => {
  const g = new Game();
  g.options.testMode = true;
  const p = g.addPlayer('t', { name: 'P', cls: 'knight' });
  const bot = g.addBot();
  g.start();
  g.breakables = [];   // sin cajas en medio: el test mide al bot, no el azar del botín
  bot.x = p.x + 6; bot.z = p.z - 4;
  p.invuln = 0;
  g.damagePlayer(p, 9999, null);
  assert.ok(p.down);
  run(g, 30 * 8);
  assert.equal(p.down, false, 'el bot le ha revivido');
});

test('los puntos regalados son solo para las personas', () => {
  const g = new Game();
  g.options.testMode = true;
  const p = g.addPlayer('t', { name: 'P', cls: 'knight' });
  const bot = g.addBot();
  runTestCommand(g, 'points');
  assert.equal(p.prog.skillPoints, 3);
  assert.equal(bot.prog.skillPoints, 0);
});
