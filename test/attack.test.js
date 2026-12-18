// Tests del ataque desde el móvil: toques rápidos, mantener pulsado y ayuda a apuntar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../server/game.js';
import { ENEMIES } from '../shared/config.js';

function setup() {
  const g = new Game();
  const p = g.addPlayer('t', { name: 'P', cls: 'knight' });
  g.start();
  g.phaseTimer = 999;   // sin oleadas: solo los esqueletos que pongamos
  return { g, p };
}
function addEnemy(g, x, z) {
  const def = ENEMIES.skeleton_minion;
  const e = { id: g.nextId++, type: 'skeleton_minion', x, z, r: 0, hp: 999, maxHp: 999, state: 'recover', timer: 99, cooldown: 99, boss: false };
  g.enemies.push(e);
  return e;
}
const run = (g, n) => { for (let i = 0; i < n; i++) g.tick(1 / 30); };

test('un toque rápido (pulsado y soltado entre dos ticks) no se pierde', () => {
  const { g, p } = setup();
  const e = addEnemy(g, p.x, p.z - 1.2);
  p.r = Math.PI;
  g.applyInput('t', { attack: true });
  g.applyInput('t', { attack: false });   // el móvil ya lo soltó antes del tick
  run(g, 10);
  assert.ok(e.hp < 999, 'el golpe tiene que haber salido');
});

test('pulsar durante el enfriamiento ataca en cuanto se puede', () => {
  const { g, p } = setup();
  const e = addEnemy(g, p.x, p.z - 1.2);
  p.r = Math.PI;
  g.applyInput('t', { attack: true }); g.applyInput('t', {}); run(g, 6);
  const afterFirst = e.hp;
  g.applyInput('t', { attack: true }); g.applyInput('t', {}); run(g, 20);
  assert.ok(e.hp < afterFirst, 'el segundo golpe también entra');
});

test('mantener Atacar sigue golpeando', () => {
  const { g, p } = setup();
  const e = addEnemy(g, p.x, p.z - 1.2);
  p.r = Math.PI;
  g.applyInput('t', { attack: true });
  // 2 segundos con el botón pulsado (devolvemos al esqueleto a su sitio tras cada empujón)
  for (let i = 0; i < 60; i++) { g.tick(1 / 30); e.x = p.x; e.z = p.z - 1.2; }
  assert.ok(p.stats.damage >= 3 * 20, `varios golpes (daño ${p.stats.damage})`);
});

test('sin joystick, el golpe se gira hacia el esqueleto que tienes al lado', () => {
  const { g, p } = setup();
  p.r = 0;                                  // mirando al sur
  const e = addEnemy(g, p.x + 1.3, p.z);    // esqueleto al este
  g.applyInput('t', { attack: true }); g.applyInput('t', {});
  run(g, 10);
  assert.ok(e.hp < 999);
});

test('con joystick, no se gira hacia un esqueleto que queda de lado o detrás', () => {
  const { g, p } = setup();
  const back = addEnemy(g, p.x, p.z + 1.3);   // detrás (sur) mientras empujas al norte
  // Joystick hacia el oeste: el esqueleto del sur queda a 90°, fuera de la ayuda.
  g.applyInput('t', { mx: -0.7071, my: 0.7071, attack: true }); g.applyInput('t', { mx: -0.7071, my: 0.7071 });
  run(g, 10);
  assert.equal(back.hp, 999);
});

test('cada clase ataca a su manera: la maga lanza bolas que explotan y el arquero flechas', async () => {
  const { Game } = await import('../server/game.js');
  for (const [cls, kind] of [['mage', 'fireball'], ['rogue', 'arrow']]) {
    const g = new Game({ random: () => 0.5 });
    const p = g.addPlayer('t', { name: 'A', cls });
    g.start(); g.introDone(); g.phaseTimer = 999; g.breakables = [];
    p.x = 0; p.z = g.roomZ + 4; p.r = Math.PI;   // mirando al norte
    const e = { id: g.nextId++, type: 'skeleton_minion', x: 0, z: g.roomZ - 3, r: 0, hp: 999, maxHp: 999, state: 'chase', timer: 0, cooldown: 0, boss: false };
    g.enemies.push(e);
    g.applyInput('t', { attack: true }); g.tick(1 / 30); g.applyInput('t', {});
    let shot = false;
    for (let i = 0; i < 40; i++) { e.x = 0; e.z = g.roomZ - 3; g.tick(1 / 30); if (g.shots.some((s) => s.kind === kind)) shot = true; }
    assert.ok(shot, `${cls} dispara ${kind}`);
    assert.ok(e.hp < 999, `${cls} da al esqueleto a 7 metros`);
  }
});

test('el bárbaro barre un arco más ancho que el caballero', async () => {
  const { CLASSES } = await import('../shared/config.js');
  assert.ok(CLASSES.barbarian.arcDeg > CLASSES.knight.arcDeg);
});
