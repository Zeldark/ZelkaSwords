// Tests de la Fase 6: plaza extra, pausa y rendimiento con el máximo de jugadores.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../server/game.js';
import { CLASSES, MAX_PLAYERS, MAX_PLAYERS_LIMIT, TICK_RATE } from '../shared/config.js';

test('la plaza extra admite hasta MAX_PLAYERS_LIMIT y nada más', () => {
  const g = new Game();
  for (let i = 0; i < MAX_PLAYERS; i++) assert.ok(g.addPlayer(`t${i}`, { name: `J${i}`, cls: 'knight' }));
  assert.equal(g.addPlayer('extra', { name: 'X', cls: 'knight' }), null, 'sin plaza extra, lleno');
  g.options.maxPlayers = MAX_PLAYERS_LIMIT;
  for (let i = MAX_PLAYERS; i < MAX_PLAYERS_LIMIT; i++) assert.ok(g.addPlayer(`e${i}`, { name: `E${i}`, cls: 'mage' }));
  assert.equal(g.addPlayer('otro', { name: 'O', cls: 'mage' }), null, 'tope absoluto');
  const colors = new Set([...g.players.values()].map((p) => p.colorIndex));
  assert.equal(colors.size, MAX_PLAYERS_LIMIT, 'todos con color distinto');
});

test('la pausa congela la partida y se quita al reintentar', () => {
  const g = new Game();
  const p = g.addPlayer('t', { name: 'P', cls: 'knight' });
  g.start();
  g.setPaused(true);
  const t0 = g.time, timer = g.phaseTimer, x = p.x;
  g.applyInput('t', { mx: 1, my: 0 });
  for (let i = 0; i < 30; i++) g.tick(1 / 30);
  assert.equal(g.time, t0);
  assert.equal(g.phaseTimer, timer);
  assert.equal(p.x, x);
  g.setPaused(false);
  g.tick(1 / 30);
  assert.ok(g.time > t0);
  // En el lobby no se puede pausar.
  const g2 = new Game();
  g2.setPaused(true);
  assert.equal(g2.paused, false);
});

test('con el máximo de jugadores y muchos esqueletos el tick cabe de sobra', () => {
  const g = new Game();
  g.options.maxPlayers = MAX_PLAYERS_LIMIT;
  const ps = [];
  for (let i = 0; i < MAX_PLAYERS_LIMIT; i++) ps.push(g.addPlayer(`t${i}`, { name: `J${i}`, cls: ['knight', 'barbarian', 'mage', 'rogue', 'ranger'][i % 5] }));
  g.start();
  for (const p of ps) p.hp = p.maxHp = 1e6;
  for (let i = 0; i < 18; i++) g.spawnEnemy(['skeleton_minion', 'skeleton_archer', 'skeleton_mage', 'skeleton_elite'][i % 4]);
  let total = 0;
  const N = 30 * 10;
  for (let i = 0; i < N; i++) {
    ps.forEach((p, k) => g.applyInput(p.token, { mx: Math.cos(i / 20 + k), my: Math.sin(i / 20 + k), attack: i % 9 === k }));
    const t0 = performance.now();
    g.tick(1 / 30);
    total += performance.now() - t0;
    g.snapshot();
  }
  // Presupuesto: 1000 / TICK_RATE ms. Exigimos menos de una décima parte de media.
  assert.ok(total / N < 1000 / TICK_RATE / 10, `media ${(total / N).toFixed(2)} ms`);
});

test('la dificultad del lobby multiplica cuántos salen, su vida y su daño', async () => {
  const { DIFFICULTIES } = await import('../shared/content.js');
  const make = (difficulty) => {
    const g = new Game();
    g.options.difficulty = difficulty;
    g.addPlayer('t', { name: 'P', cls: 'knight' });
    for (let i = 0; i < 3; i++) g.addPlayer(`o${i}`, { name: `O${i}`, cls: 'knight' });   // oleadas grandes
    g.start();
    g.resetRun(6);           // una sala con oleadas grandes
    g.startNextWave();
    return g;
  };
  const normal = make('normal'), locura = make('locura');
  assert.ok(locura.spawnQueue.length > normal.spawnQueue.length);
  normal.random = locura.random = () => 0.99;   // sin gigantes, para comparar
  normal.spawnEnemy('skeleton_warrior'); locura.spawnEnemy('skeleton_warrior');
  assert.ok(locura.enemies.at(-1).maxHp > normal.enemies.at(-1).maxHp);
  const p1 = [...normal.players.values()][0], p2 = [...locura.players.values()][0];
  p1.invuln = p2.invuln = 0;
  normal.damagePlayer(p1, 10, { x: 0, z: 0 });
  locura.damagePlayer(p2, 10, { x: 0, z: 0 });
  assert.ok(p2.maxHp - p2.hp > p1.maxHp - p1.hp);
  assert.equal(p2.maxHp - p2.hp, Math.round(10 * DIFFICULTIES.locura.dmg * (1 - CLASSES.knight.armor)));
});
