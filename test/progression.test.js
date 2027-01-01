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
    assert.ok(!g.snapshot().events.some((x) => x.k === 'special' && x.name));   // (los golpes que siguen llegan sin nombre)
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
  assert.ok(p.shadow > 0 && p.shadow <= specialStats('rogue', 1).escapeS, 'tras pegar le queda un momento para apartarse');
  for (let i = 0; i < 40; i++) g.tick(1 / 30);
  assert.equal(p.shadow, 0);
});

test('en la sombra no le da nadie, ni las zonas de los jefes, aunque machaque Atacar; en la última uva sí', () => {
  const { g, p } = setup('rogue');
  const boss = addEnemy(g, 'skeleton_warrior', 0, p.z + 1.5); boss.boss = true; boss.hp = boss.maxHp = 1e5;
  press(g, p, { special: true });
  let oculto = 0;
  for (let i = 0; i < 90; i++) {
    g.applyInput('t', { attack: i % 4 < 2 });
    g.tick(1 / 30);
    if (!p.dash && !(p.shadow > 0)) break;
    oculto += 1 / 30;
    const hp = p.hp; p.invuln = 0;
    g.zones.push({ id: g.nextId++, owner: boss.id, shape: 'circle', x: p.x, z: p.z, r: 3, left: 0, total: 1, damage: 50 });
    g.tick(1 / 30); oculto += 1 / 30;
    assert.equal(p.hp, hp);
  }
  assert.ok(oculto > 1, `protegido ${oculto.toFixed(2)} s`);
  p.shadow = 2; p.invuln = 0; g.phase = 'finale';
  assert.notEqual(g.damagePlayer(p, 5), false);
});

const run = (g, n = 45) => { const evs = []; for (let i = 0; i < n; i++) { g.tick(1 / 30); evs.push(...g.events); g.events.length = 0; } return evs; };

test('la Carga arrolla: avanza de verdad, se lleva al grupo, lo aturde y acaba en porrazo', () => {
  const { g, p } = setup('knight');
  g.breakables = [];
  const sp = specialStats('knight', 1), z0 = p.z;
  const near = addEnemy(g, 'skeleton_warrior', 0, z0 + 1.5), side = addEnemy(g, 'skeleton_warrior', 1.2, z0 + 3);
  const e0 = near.z;
  g.applyInput('t', { special: true }); g.tick(1 / 30); g.applyInput('t', {});
  g.tick(1 / 30);
  assert.ok(p.dash && p.z - z0 < sp.length, 'no se teletransporta');
  p.invuln = 0;
  assert.equal(g.damagePlayer(p, 50), false, 'no le pueden dar mientras embiste');
  const evs = run(g, 12);
  assert.ok(p.z - z0 > sp.length * 0.8, `avanza ${(p.z - z0).toFixed(1)}`);
  assert.ok(near.z - e0 > 3, 'se lo lleva por delante');
  for (const e of [near, side]) { assert.equal(500 - e.hp, sp.damage + Math.round(sp.damage * sp.shockDamage)); assert.ok(e.stun > 0.5); }
  assert.ok(evs.some((x) => x.kind === 'shockwave'));
  assert.equal(p.dash, null); assert.notEqual(p.act, 'dash');
});

test('la Carga se frena en seco contra un jefe y contra la pared, sin salirse de la sala', () => {
  const { g, p } = setup('knight');
  g.breakables = [];
  const boss = addEnemy(g, 'skeleton_warrior', 0, p.z + 3); boss.boss = true;
  const z0 = p.z;
  press(g, p, { special: true }); run(g, 10);
  assert.ok(p.z < boss.z && p.z > z0, 'no lo atraviesa');
  assert.ok(500 - boss.hp > specialStats('knight', 1).damage, 'le da el golpe y el porrazo');
  g.enemies = []; p.specialCd = 0; p.x = 0; p.r = Math.PI / 2;
  for (let i = 0; i < 4; i++) { p.specialCd = 0; p.r = Math.PI / 2; press(g, p, { special: true }); run(g, 10); }
  const x = p.x; g.moveWithin(p, 0, 0, PLAYER.radius);
  assert.equal(p.x, x); assert.equal(p.dash, null);
});

test('la Sombra reparte tajos entre los de cerca, vuelve a su sitio y deja el golpe preparado', () => {
  const { g, p } = setup('rogue');
  g.breakables = [];
  const sp = specialStats('rogue', 1), x0 = p.x, z0 = p.z;
  const es = [addEnemy(g, 'skeleton_warrior', 2, z0), addEnemy(g, 'skeleton_warrior', -2, z0 + 1)];
  const far = addEnemy(g, 'skeleton_warrior', 0, z0 + 30);
  press(g, p, { special: true });
  const evs = run(g, 30);
  assert.deepEqual(es.map((e) => 500 - e.hp), [2 * sp.damage, 2 * sp.damage]);
  assert.equal(far.hp, 500);
  assert.ok(evs.some((x) => x.kind === 'cutEnd'));
  assert.ok(Math.hypot(p.x - x0, p.z - z0) < 0.01, 'vuelve');
  assert.ok(p.shadow > 0 && p.shadowStrike && !p.dash);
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
