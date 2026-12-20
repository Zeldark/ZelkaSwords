// Tests de la progresión (Fase 4): XP, niveles, mejoras, combos bloqueados y habilidades.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../server/game.js';
import { CLASSES, ENEMIES, PLAYER } from '../shared/config.js';
import { addXp, xpToNext, waveXp, buy, canBuy, STATS, LOCKED_COMBOS, SPECIALS, specialStats } from '../shared/skills.js';
import { ROOMS } from '../shared/content.js';

function seeded() { let s = 5; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

function setup(cls = 'knight', progress) {
  const g = new Game({ random: seeded() });
  const p = g.addPlayer('t', { name: 'P', cls, progress });
  g.start();
  g.phaseTimer = 999; // sin oleadas
  p.x = 0; p.z = g.roomZ; p.r = 0; p.invuln = 0;
  return { g, p };
}

function addEnemy(g, type, x, z) {
  const e = {
    id: g.nextId++, type, x, z, r: Math.PI, hp: 500, maxHp: 500, state: 'chase', timer: 0, cooldown: 99, boss: false,
    burn: 0, burnDps: 0, slow: 0, slowFactor: 0, stun: 0, frozen: 0, frozenBonus: 1, blind: 0,
  };
  g.enemies.push(e);
  return e;
}

function press(g, p, input) {
  g.applyInput(p.token, input);
  g.tick(1 / 30);
  g.applyInput(p.token, {});
  for (let i = 0; i < 6; i++) g.tick(1 / 30);
}

test('la XP sube niveles y da puntos', () => {
  const prog = { level: 1, xp: 0, skillPoints: 0, skills: {}, unlocks: [] };
  const ups = addXp(prog, xpToNext(1) + xpToNext(2) + 5);
  assert.equal(ups, 2);
  assert.equal(prog.level, 3);
  assert.equal(prog.xp, 5);
  assert.equal(prog.skillPoints, 2);
});

test('las mejoras tienen tope y cuestan puntos', () => {
  const prog = { level: 1, xp: 0, skillPoints: 10, skills: {}, unlocks: [] };
  for (let i = 0; i < STATS.hp.max; i++) assert.ok(buy(prog, 'hp'));
  assert.equal(buy(prog, 'hp'), false, 'tope');
  assert.equal(prog.skillPoints, 10 - STATS.hp.max);
  assert.ok(buy(prog, `combo:${LOCKED_COMBOS[0]}`));
  assert.equal(canBuy(prog, `combo:${LOCKED_COMBOS[0]}`), false, 'ya desbloqueado');
  assert.equal(canBuy(prog, 'combo:fire+ice'), false, 'no se vende lo que ya se tiene');
  assert.equal(canBuy(prog, 'trampa'), false);
});

test('al acabar la oleada todos ganan XP y el que mata gana más', () => {
  const g = new Game({ random: seeded() });
  const a = g.addPlayer('a', { name: 'A', cls: 'knight' });
  const b = g.addPlayer('b', { name: 'B', cls: 'knight' });
  g.start();
  g.phaseTimer = 0;
  g.tick(1 / 30); // empieza la oleada 1
  g.spawnQueue = [];
  const e = addEnemy(g, 'skeleton_minion', a.x, a.z + 1);
  e.hp = 1;
  g.damageEnemy(e, 5, a);
  g.tick(1 / 30); // sin enemigos: se acaba la oleada
  const base = waveXp(1);
  assert.equal(a.stats.xp, base + ENEMIES.skeleton_minion.xp);
  assert.equal(b.stats.xp, base);
  assert.ok(a.dirty, 'hay que guardarlo');
});

test('los puntos solo se gastan en la Hoguera (o en el lobby), y la vida mejora al momento', () => {
  const { g, p } = setup('knight', { skillPoints: 2 });
  g.phase = 'fighting';
  assert.equal(g.spend('t', 'hp'), false, 'en plena oleada no');
  g.resetRun(ROOMS.findIndex((r) => r.kind === 'camp'));
  assert.equal(g.phase, 'camp');
  const before = p.maxHp;
  assert.ok(g.spend('t', 'hp'));
  assert.equal(p.maxHp, Math.round(CLASSES.knight.hp * (1 + STATS.hp.per)));
  assert.ok(p.maxHp > before);
  assert.equal(p.prog.skillPoints, 1);
});

test('al acabar una oleada la tele recuerda quién tiene puntos sin gastar', () => {
  const { g } = setup('knight', { skillPoints: 1 });
  g.events = [];
  g.remindUnspent();
  const ev = g.events.find((e) => e.k === 'unspent');
  assert.deepEqual(ev.names, ['P']);
});

test('el progreso guardado se recupera al entrar', () => {
  const { p } = setup('knight', { level: 4, xp: 12, skillPoints: 1, skills: { damage: 2, hp: 1 }, unlocks: ['earth+fire'] });
  assert.equal(p.prog.level, 4);
  assert.equal(p.maxHp, Math.round(CLASSES.knight.hp * (1 + STATS.hp.per)));
  assert.ok(Math.abs(p.mult.damage - (1 + 2 * STATS.damage.per)) < 1e-9);
});

test('las mejoras de daño y velocidad se notan', () => {
  const base = setup();
  const strong = setup('knight', { skills: { damage: 5, speed: 5 } });
  const e1 = addEnemy(base.g, 'skeleton_minion', 0, base.g.roomZ + 1);
  const e2 = addEnemy(strong.g, 'skeleton_minion', 0, strong.g.roomZ + 1);
  press(base.g, base.p, { attack: true });
  press(strong.g, strong.p, { attack: true });
  assert.ok(500 - e2.hp > 500 - e1.hp, 'más daño');
  const z1 = base.p.z, z2 = strong.p.z;
  base.g.applyInput('t', { my: 1 }); strong.g.applyInput('t', { my: 1 });
  for (let i = 0; i < 10; i++) { base.g.tick(1 / 30); strong.g.tick(1 / 30); }
  const d1 = Math.abs(base.p.z - z1), d2 = Math.abs(strong.p.z - z2);
  assert.ok(d2 > d1 * 1.1, `más rápido: ${d1.toFixed(2)} vs ${d2.toFixed(2)}`);
  assert.ok(PLAYER.speed > 0);
});

test('un combo bloqueado solo lanza el primer elemento', () => {
  const { g, p } = setup();
  addEnemy(g, 'skeleton_minion', 0, g.roomZ + 1);
  g.addElement('t', 'fire'); g.addElement('t', 'lightning');   // explosión: bloqueada al principio
  press(g, p, { attack: true });
  const evs = g.snapshot().events;
  assert.ok(evs.some((e) => e.k === 'comboLocked'));
  assert.equal(evs.find((e) => e.k === 'combo')?.effect, 'burn');
});

test('cada clase tiene su habilidad especial con enfriamiento', () => {
  for (const cls of Object.keys(CLASSES)) {
    const { g, p } = setup(cls);
    // Meteoro y lluvia caen a `distance` delante; el resto, pegado al personaje.
    const e = addEnemy(g, 'skeleton_warrior', 0, p.z + (specialStats(cls, 1).distance ?? 2));
    press(g, p, { special: true });
    const ev = g.snapshot().events.find((x) => x.k === 'special');
    assert.equal(ev?.kind, SPECIALS[cls].kind, cls);
    assert.ok(p.specialCd > 0, `${cls}: enfriamiento`);
    if (cls === 'rogue') assert.ok(p.shadow > 0);
    else assert.ok(e.hp < 500, `${cls}: hace daño`);
    // Pulsar otra vez durante el enfriamiento no hace nada.
    press(g, p, { special: true });
    assert.ok(!g.snapshot().events.some((x) => x.k === 'special'));
  }
});

test('con la sombra los esqueletos no persiguen al pícaro y el siguiente golpe hace más daño', () => {
  const { g, p } = setup('rogue');
  press(g, p, { special: true });
  const e = addEnemy(g, 'skeleton_minion', 0, g.roomZ + 4);
  e.cooldown = 0;
  const z0 = e.z;
  for (let i = 0; i < 15; i++) g.tick(1 / 30);
  assert.ok(Math.abs(e.z - z0) < 0.05, 'no se le acerca');
  e.x = 0; e.z = p.z + 1;
  press(g, p, { attack: true });
  assert.equal(500 - e.hp, Math.round(CLASSES.rogue.damage * specialStats('rogue', 1).strikeMultiplier));
  assert.equal(p.shadow, 0);
});

test('la especial sube de nivel con los puntos y el nivel 5 es la versión espectacular', () => {
  for (const cls of Object.keys(CLASSES)) {
    const a = specialStats(cls, 1), b = specialStats(cls, 5);
    assert.ok(b.top && !a.top, cls);
    if (a.damage != null) assert.ok(b.damage > a.damage, `${cls}: más daño`);
  }
  // Maga al nivel 5: tras el meteoro grande caen los pequeños.
  const { g, p } = setup('mage', { skills: { special: 4 } });
  addEnemy(g, 'skeleton_warrior', 0, p.z + 5);
  press(g, p, { special: true });
  let meteors = 0;
  for (let i = 0; i < 90; i++) { g.tick(1 / 30); meteors += g.events.filter((x) => x.k === 'special' && x.kind === 'meteor').length; g.events.length = 0; }
  assert.equal(meteors, SPECIALS.mage.top.meteors + 1);   // el grande y los pequeños
});

test('los puntos de la antigua mejora de enfriamiento pasan a la especial', () => {
  const { p } = setup('knight', { skills: { cooldown: 3, hp: 1 } });
  assert.equal(p.prog.skills.special, 3);
  assert.equal(p.prog.skills.cooldown, undefined);
  assert.equal(p.prog.skills.hp, 1);
});
