// Tests del ataque desde el móvil: toques rápidos, mantener pulsado y ayuda a apuntar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../server/game.js';
import { ENEMIES, CLASSES } from '../shared/config.js';
import { CHARGED, chargedStats } from '../shared/skills.js';

function setup() {
  const g = new Game();
  const p = g.addPlayer('t', { name: 'P', cls: 'knight' });
  g.start();
  g.phaseTimer = 999;   // sin oleadas: solo los esqueletos que pongamos
  g.breakables = [];    // ni cajas al azar en medio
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

// ---------- Ataque cargado ----------
const hold = (g, s) => { g.applyInput('t', { attack: true }); run(g, Math.round(s * 30)); g.applyInput('t', {}); run(g, 2); };

test('mantener Atacar 2 s y soltar: tajo circular que da también a los de detrás', () => {
  const { g, p } = setup();
  p.r = Math.PI;
  const back = addEnemy(g, p.x, p.z + 1.5);   // detrás
  const side = addEnemy(g, p.x + 2, p.z);     // de lado
  g.events = [];
  hold(g, CHARGED.holdS + 0.1);
  assert.ok(back.hp < 999 && side.hp < 999, 'el giro alcanza todo alrededor');
  assert.ok(g.snapshot().events.some((ev) => ev.t === 'charged' || ev.type === 'charged' || ev.kind === 'spin'));
});

test('soltar antes de tiempo no lanza el ataque cargado y mantener no repite golpes', () => {
  const { g, p } = setup();
  const e = addEnemy(g, p.x, p.z - 1.2);
  p.r = Math.PI;
  hold(g, 1);
  // Solo el primer toque golpea (1 golpe normal), nada de carga
  assert.ok(p.stats.damage > 0 && p.stats.damage <= CLASSES.knight.damage + 1, `daño ${p.stats.damage}`);
});

test('el arquero lanza más flechas con nivel', () => {
  for (const [level, want] of [[1, 5], [10, 9]]) {
    const g = new Game();
    const p = g.addPlayer('t', { name: 'A', cls: 'ranger' });
    g.start(); g.phaseTimer = 999; g.breakables = [];
    p.prog.level = level;
    g.applyInput('t', { attack: true }); run(g, Math.round(CHARGED.holdS * 30) + 1);
    const before = g.shots.length;
    g.applyInput('t', {}); g.tick(1 / 30);
    assert.equal(g.shots.length - before, want, `nivel ${level}`);
  }
});

test('la bola de fuego gigante explota con un radio mayor y quema', () => {
  const g = new Game();
  const p = g.addPlayer('t', { name: 'M', cls: 'mage' });
  g.start(); g.phaseTimer = 999; g.breakables = [];
  p.r = Math.PI;   // hacia el norte
  const target = addEnemy(g, p.x, p.z - 5);
  const near = addEnemy(g, p.x + CLASSES.mage.blastR + 0.8, p.z - 5);   // fuera de la bola normal, dentro de la gigante
  hold(g, CHARGED.holdS + 0.1);
  run(g, 30);
  assert.ok(target.hp < 999 && near.hp < 999, 'la explosión grande alcanza al de al lado');
  assert.ok(near.burn > 0, 'queda ardiendo');
});

test('el ataque cargado mejora con el nivel', () => {
  for (const c of ['knight', 'barbarian', 'mage', 'rogue', 'ranger']) {
    assert.ok(chargedStats(c, 5).damage > chargedStats(c, 1).damage, c);
  }
  assert.ok(chargedStats('knight', 5).radius > chargedStats('knight', 1).radius);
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
  for (const [cls, kind] of [['mage', 'fireball'], ['ranger', 'arrow']]) {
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

test('el pícaro ataca cuerpo a cuerpo y su carga lanza dagas en círculo', () => {
  const g = new Game();
  const p = g.addPlayer('t', { name: 'P', cls: 'rogue' });
  g.start(); g.phaseTimer = 999; g.breakables = [];
  assert.equal(CLASSES.rogue.attack, 'melee');
  p.x = 0; p.z = g.roomZ;   // en medio de la sala, lejos de los muros
  const back = addEnemy(g, 3, g.roomZ);
  const front = addEnemy(g, -3, g.roomZ);
  hold(g, CHARGED.holdS + 0.1);
  run(g, 10);
  assert.ok(back.hp < 999 && front.hp < 999, 'dagas a los dos lados');
});

test('el arquero tiene su propia especial: lluvia de flechas que ralentiza', () => {
  const g = new Game();
  const p = g.addPlayer('t', { name: 'A', cls: 'ranger' });
  g.start(); g.phaseTimer = 999; g.breakables = [];
  p.r = Math.PI;
  const e = addEnemy(g, p.x, p.z - 5);
  g.applyInput('t', { special: true }); g.tick(1 / 30); g.applyInput('t', {});
  run(g, 3);
  assert.ok(e.hp < 999 && e.slow > 0);
});
