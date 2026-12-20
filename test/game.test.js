// Tests rápidos de la lógica del servidor. Ejecuta: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../server/game.js';
import { MAX_PLAYERS, ARENA, PLAYER, RECONNECT_GRACE_S, stickToWorld } from '../shared/config.js';
import { MSG, encode, decode } from '../shared/protocol.js';
import { comboKey, getCombo } from '../shared/combos.js';

test('admite hasta MAX_PLAYERS con colores distintos y rechaza el siguiente', () => {
  const g = new Game();
  const colors = new Set();
  for (let i = 0; i < MAX_PLAYERS; i++) colors.add(g.addPlayer(`t${i}`, { name: `J${i}`, cls: 'mage' }).colorIndex);
  assert.equal(colors.size, MAX_PLAYERS);
  assert.equal(g.addPlayer('extra', { name: 'X', cls: 'mage' }), null);
});

test('al reconectar con el mismo token recupera id y color', () => {
  const g = new Game();
  const a = g.addPlayer('tok', { name: 'Ana', cls: 'rogue' });
  g.setDisconnected('tok');
  const b = g.addPlayer('tok', { name: 'Ana', cls: 'rogue' });
  assert.equal(b.id, a.id);
  assert.equal(b.colorIndex, a.colorIndex);
  assert.equal(b.connected, true);
});

test('libera el hueco tras RECONNECT_GRACE_S desconectado', () => {
  const g = new Game();
  g.addPlayer('tok', { name: 'Ana', cls: 'rogue' });
  g.setDisconnected('tok');
  g.tick(0.1);
  g.time += RECONNECT_GRACE_S;
  g.tick(0.1);
  assert.equal(g.players.size, 0);
});

test('el joystick mueve al jugador y no sale de la sala', () => {
  const g = new Game();
  const p = g.addPlayer('tok', { name: 'Ana', cls: 'knight' });
  g.breakables = [];   // las cajas salen al azar y a veces cortan el paso
  g.applyInput('tok', { mx: 1, my: 0 });
  for (let i = 0; i < 300; i++) g.tick(1 / 30);
  assert.ok(Math.abs(p.x) <= ARENA.width / 2 - PLAYER.radius + 1e-9);
  assert.ok(Math.abs(p.z) <= ARENA.depth / 2 - PLAYER.radius + 1e-9);
  assert.ok(p.x > 0, 'derecha en el joystick va hacia +x');
});

test('el input se normaliza y no acepta posiciones', () => {
  const g = new Game();
  const p = g.addPlayer('tok', { name: 'Ana', cls: 'knight' });
  g.applyInput('tok', { mx: 5, my: 5, x: 100, z: 100 });
  assert.ok(Math.hypot(p.input.mx, p.input.my) <= 1 + 1e-9);
  assert.notEqual(p.x, 100);
});

test('stickToWorld conserva la longitud del vector', () => {
  const d = stickToWorld(0.6, 0.8);
  assert.ok(Math.abs(Math.hypot(d.x, d.z) - 1) < 1e-9);
});

test('el tipo del mensaje no se puede pisar con los datos', () => {
  const msg = decode(encode(MSG.SNAPSHOT, { t: 123, time: 5 }));
  assert.equal(msg.t, MSG.SNAPSHOT);
  assert.equal(decode('no es json'), null);
});

test('los combos no dependen del orden de los elementos', () => {
  assert.equal(comboKey(['ice', 'fire']), comboKey(['fire', 'ice']));
  assert.ok(getCombo(['lightning', 'earth']));
  assert.equal(getCombo([]), null);
});

test('la primera oleada espera a que la tele acabe la intro (o se salte)', async () => {
  const { WAVE } = await import('../shared/config.js');
  const g = new Game();
  g.addPlayer('a', { name: 'Ana', cls: 'knight' });
  g.start();
  g.tick(WAVE.firstDelayS + 1);
  assert.equal(g.enemies.length, 0, 'durante la intro no sale nadie');
  g.introDone();
  for (let i = 0; i < (WAVE.firstDelayS + 1) * 30; i++) g.tick(1 / 30);
  assert.ok(g.enemies.length > 0, 'tras la intro llega la primera oleada');
});

test('reintentar tras perder repite la misma sala y conserva el nivel', () => {
  assert.equal(MSG.RETRY, 'retry');
  const g = new Game();
  const p = g.addPlayer('tok', { name: 'Ana', cls: 'knight' });
  g.start();
  g.resetRun(5);
  p.prog.level = 4;
  p.hp = 0; p.down = true;
  g.state = 'gameover';
  g.retry();
  assert.equal(g.state, 'playing');
  assert.equal(g.room, 5);
  assert.equal(p.prog.level, 4);
  assert.equal(p.down, false);
  assert.equal(p.hp, p.maxHp);
});

test('«¿dónde estoy?» marca al jugador en la tele, como mucho una vez por segundo', () => {
  assert.equal(MSG.LOCATE, 'locate');
  const g = new Game();
  const p = g.addPlayer('tok', { name: 'Ana', cls: 'knight' });
  g.start();
  g.locate('tok'); g.locate('tok');
  assert.equal(g.events.filter((e) => e.k === 'locate' && e.id === p.id).length, 1);
});

test('menú de pausa: repetir la sala y volver al menú conservando el nivel', () => {
  assert.equal(MSG.PAUSE_ACTION, 'pause_action');
  const g = new Game();
  const p = g.addPlayer('tok', { name: 'Ana', cls: 'knight' });
  g.start();
  g.resetRun(4);
  g.setPaused(true);
  p.prog.level = 3;
  p.hp = 5;
  g.restartRoom();
  assert.equal(g.state, 'playing');
  assert.equal(g.room, 4);
  assert.equal(g.paused, false);
  assert.equal(p.hp, p.maxHp);
  g.toLobby();
  assert.equal(g.state, 'lobby');
  assert.equal(g.enemies.length, 0);
  assert.equal(p.prog.level, 3);
  assert.ok(g.players.has(p.id) || [...g.players.values()].includes(p), 'el héroe sigue dentro');
  g.start();
  assert.equal(g.state, 'playing');
  assert.equal(g.room, 0);
});

test('el epílogo tiene una voz por cartel', async () => {
  const { STORY } = await import('../shared/content.js');
  const { voiceLines } = await import('../shared/voice.js');
  const ids = voiceLines().map((l) => l.id);
  STORY.ending.forEach((_, i) => assert.ok(ids.includes(`epilogo-${i + 1}`)));
  assert.equal(STORY.endingImages.length, STORY.ending.length);
});
