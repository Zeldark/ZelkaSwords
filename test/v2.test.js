// La v2 se enciende solo con SALA_V2=1 y no cambia nada de la v1.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

// Carga el juego en un proceso aparte, porque la v2 se decide al importar.
function load(v2) {
  const code = `
    const c = await import('./shared/config.js'), k = await import('./shared/content.js');
    const { V2 } = await import('./shared/v2/activa.js');
    const { ENEMIES, CLASSES, MAX_PLAYERS } = c;
    console.log(JSON.stringify({ V2, max: MAX_PLAYERS, classes: Object.keys(CLASSES), enemies: Object.keys(ENEMIES), rooms: k.ROOMS, waves: k.WAVES, bosses: k.BOSSES }));`;
  const env = { ...process.env };
  delete env.SALA_V2;
  if (v2) env.SALA_V2 = '1';
  return JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', code], { env, encoding: 'utf8' }));
}
const v1 = load(false), v2 = load(true);

test('sin SALA_V2 el juego es el de siempre', () => {
  assert.equal(v1.V2, false);
  assert.ok(v1.classes.length > 1);
  assert.ok(v1.rooms.length > 1);
});

test('la v2 es una sola sala que acaba con Tragauvas', () => {
  assert.equal(v2.V2, true);
  assert.deepEqual(v2.classes, ['knight']);
  assert.equal(v2.rooms.length, 1);
  assert.equal(v2.max, v1.max);
  const last = v2.rooms[0].waves.at(-1);
  assert.ok(v2.waves.find((w) => w.wave === last).boss);
  assert.equal(v2.bosses.find((b) => b.wave === last).model, 'boss_dragon');
});

test('todos los enemigos de la sala v2 existen', () => {
  for (const kind of ['skeleton_minion', 'skeleton_warrior', 'boss_dragon']) assert.ok(v2.enemies.includes(kind), kind);
});
