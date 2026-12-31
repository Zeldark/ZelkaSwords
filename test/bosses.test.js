// Tests de los jefes y élites (Fase 5): zonas avisadas, fases, debilidades y ataques especiales.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../server/game.js';
import { ENEMIES, BOSS_EVOLVE_S } from '../shared/config.js';
import { BOSSES, ABILITIES, ROOMS, WAVES, inRoomShape } from '../shared/content.js';
import { startAbility, inZone } from '../server/abilities.js';

function seeded() { let s = 3; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

// Partida en la sala del jefe `bossIndex`, con el jefe ya en juego.
function bossFight(bossIndex = 0) {
  const g = new Game({ random: seeded() });
  const p = g.addPlayer('t', { name: 'P', cls: 'knight' });
  g.start();
  const room = ROOMS.findIndex((r) => r.waves.includes(BOSSES[bossIndex].wave));
  g.resetRun(room);
  g.waveIdx = 0;
  g.phase = 'fighting';
  g.spawnQueue = [];
  g.spawnEnemy('boss');
  const b = g.enemies[0];
  b.state = 'chase';
  b.x = 0; b.z = g.roomZ;
  p.x = 0; p.z = g.roomZ + 2; p.invuln = 0;
  return { g, p, b };
}

// El Último Hueso (el jefe del final), busque donde esté en la lista.
const FINAL = BOSSES.findIndex((b) => b.model === 'boss_final');

const ticks = (g, s) => { for (let i = 0; i < Math.round(s * 30); i++) g.tick(1 / 30); };

test('todos los ataques de jefes y élites existen en ABILITIES', () => {
  for (const b of BOSSES) {
    assert.ok(ENEMIES[b.model], b.model);
    for (const id of [...b.attacks, ...(b.phase2Attacks ?? [])]) assert.ok(ABILITIES[id], `${b.name}: ${id}`);
  }
  for (const id of ENEMIES.skeleton_elite.abilities) assert.ok(ABILITIES[id], id);
  assert.ok(WAVES.some((w) => w.elite), 'hay élites en alguna oleada');
});

test('inZone: círculos y líneas', () => {
  assert.ok(inZone({ shape: 'circle', x: 0, z: 0, r: 2 }, 1.5, 0, 0));
  assert.ok(!inZone({ shape: 'circle', x: 0, z: 0, r: 2 }, 3, 0, 0));
  const line = { shape: 'line', x: 0, z: 0, ang: 0, len: 5, w: 1 };   // hacia +z
  assert.ok(inZone(line, 0.2, 4, 0));
  assert.ok(!inZone(line, 2, 4, 0));
  assert.ok(!inZone(line, 0, -1, 0));
});

test('la zona avisa antes de dañar y esquivar salva', () => {
  const { g, p, b } = bossFight(0);
  b.abilityCd = 99;
  g.random = () => 0;   // primer ataque de la lista: Portazo
  startAbility(g, b, p);
  assert.equal(g.zones.length, 1);
  const hp = p.hp;
  ticks(g, ABILITIES.slam.telegraphS * 0.5);
  assert.equal(p.hp, hp, 'aún no ha golpeado');
  ticks(g, ABILITIES.slam.telegraphS * 0.6);
  assert.ok(p.hp < hp, 'golpea al acabar el aviso');

  // Segunda vez esquivando justo a tiempo.
  p.hp = p.maxHp; p.invuln = 0;
  b.cast = null; b.abilityCd = 99;
  startAbility(g, b, p);
  ticks(g, ABILITIES.slam.telegraphS - 0.1);
  g.applyInput('t', { dodge: true });
  ticks(g, 0.15);
  assert.equal(p.hp, p.maxHp, 'esquivado');
});

test('a mitad de vida el jefe entra en fase 2', () => {
  const { g, p, b } = bossFight(0);
  g.damageEnemy(b, Math.ceil(b.maxHp / 2) + 1, p);
  assert.ok(b.enraged);
  const ev = g.snapshot().events.find((e) => e.k === 'bossPhase');
  assert.equal(ev.line, BOSSES[0].phaseLine);
});

test('Lista de invitados invoca esbirros', () => {
  const { g, p, b } = bossFight(0);
  b.enraged = true;
  b.abilityCd = 99;
  g.random = () => 0.99;   // último de la lista: summon
  startAbility(g, b, p);
  assert.equal(b.cast.id, 'summon');
  ticks(g, ABILITIES.summon.telegraphS + 0.1);
  assert.equal(g.enemies.filter((e) => e.type === 'skeleton_minion').length, ABILITIES.summon.count);
});

test('Resaca eterna levanta esqueletos caídos', () => {
  const { g, p, b } = bossFight(FINAL);
  for (let i = 0; i < 3; i++) {
    g.spawnEnemy('skeleton_minion', { x: 3, z: g.roomZ });
    const m = g.enemies.at(-1);
    m.state = 'chase';
    g.damageEnemy(m, 999, p);
  }
  g.enemies = g.enemies.filter((e) => e.hp > 0);
  assert.equal(g.fallen.length, 3);
  b.enraged = true; b.form = 1; b.abilityCd = 99;   // forma 2: ya puede levantar caídos
  const list = [...b.bossDef.attacks, ...b.bossDef.forms[0].attacks];
  g.random = () => (list.indexOf('revive') + 0.5) / list.length;   // elige revive
  startAbility(g, b, p);
  assert.equal(b.cast.id, 'revive');
  ticks(g, ABILITIES.revive.telegraphS + 0.1);
  assert.equal(g.enemies.filter((e) => e.type === 'skeleton_minion').length, 3);
});

test('Ahora me ves teletransporta a la Archimaga', () => {
  const { g, p, b } = bossFight(BOSSES.findIndex((x) => x.name.includes('Archimaga')));
  b.abilityCd = 99;
  g.random = seeded();
  startAbility(g, b, p, 'blink');
  assert.equal(b.cast.id, 'blink');
  const x0 = b.x, z0 = b.z;
  ticks(g, ABILITIES.blink.telegraphS + 0.1);
  assert.ok(Math.hypot(b.x - x0, b.z - z0) > 1, 'se ha movido');
});

test('la Archimaga se teletransporta sola desde el principio, y más a menudo con media vida', () => {
  const saltos = (enfadada) => {
    const { g, p, b } = bossFight(BOSSES.findIndex((x) => x.name.includes('Archimaga')));
    g.random = seeded();
    b.enraged = enfadada;
    let n = 0;
    const ev = g.event.bind(g);
    g.event = (k, d) => { if (k === 'blink') { n++; assert.ok(inRoomShape(g.room, d.x2, d.z2 - g.roomZ, 1), 'aparece dentro de la sala'); } return ev(k, d); };
    for (let i = 0; i < 40; i++) { p.hp = p.maxHp; ticks(g, 1); }
    return n;
  };
  const tranquila = saltos(false), rabiosa = saltos(true);
  assert.ok(tranquila >= 3, `solo ${tranquila} saltos en 40 s`);
  assert.ok(rabiosa > tranquila, `${rabiosa} frente a ${tranquila}`);
});

test('el Remolino persigue y hace daño varias veces', () => {
  const { g, p, b } = bossFight(FINAL);
  b.abilityCd = 99;
  g.random = () => 0;   // spin
  startAbility(g, b, p);
  ticks(g, ABILITIES.spin.telegraphS + 0.1);
  assert.ok(b.spin > 0);
  const hp = p.hp;
  ticks(g, 1.2);
  assert.ok(hp - p.hp >= ABILITIES.spin.damage * 2, `daño: ${hp - p.hp}`);
});

test('el élite usa sus habilidades', () => {
  const g = new Game({ random: seeded() });
  const p = g.addPlayer('t', { name: 'P', cls: 'knight' });
  g.start();
  g.phaseTimer = 999;
  g.spawnEnemy('skeleton_elite', { x: 0, z: g.roomZ + 3 });
  const e = g.enemies[0];
  e.state = 'chase';
  p.x = 0; p.z = g.roomZ; p.invuln = 0;
  const seen = new Set();
  for (let i = 0; i < 30 * 20; i++) {
    g.tick(1 / 30);
    for (const ev of g.snapshot().events) if (ev.k === 'bossAttack') seen.add(ev.ability);
    p.hp = p.maxHp;
  }
  assert.ok(seen.size >= 1, `habilidades: ${[...seen]}`);
  for (const id of seen) assert.ok(ENEMIES.skeleton_elite.abilities.includes(id));
});

test('al transformarse el jefazo todo se para: nadie se mueve, ataca ni recibe daño, y luego se sueltan', () => {
  const { g, p, b } = bossFight(FINAL);
  b.state = 'chase'; p.x = 6; p.z = g.roomZ; p.invuln = 0;
  g.addZone({ shape: 'circle', x: p.x, z: p.z, r: 3, left: 1, total: 1, damage: 50, owner: b.id });
  g.damageEnemy(b, b.hp + 5, p);
  assert.equal(b.form, 1);
  assert.equal(g.zones.length, 0, 'los ataques en marcha se borran');
  assert.ok(g.snapshot().trance && g.padStatus('t').trance);
  const { x, z, hp } = p, vida = b.hp;
  p.input = { ...p.input, mx: 1, my: 0, attack: true };
  ticks(g, BOSS_EVOLVE_S - 0.2);
  assert.deepEqual([p.x, p.z, p.hp, b.hp], [x, z, hp, vida]);
  assert.ok(g.trance > 0);
  ticks(g, 0.4);
  assert.equal(g.trance, 0);
  assert.ok(p.invuln > 0, 'un respiro al soltarse');
  ticks(g, 0.5);
  assert.ok(Math.hypot(p.x - x, p.z - z) > 0.3, 'ya se mueve');
});

test('el jefazo tiene tres formas: al acabarse la vida se transforma con la barra llena', () => {
  const { g, p, b } = bossFight(FINAL);
  const forms = BOSSES[FINAL].forms;
  assert.equal(forms.length, 2);
  b.state = 'chase';
  const base = b.maxHp;
  g.damageEnemy(b, b.hp - 1, p);
  assert.equal(b.form ?? 0, 0, 'con vida no cambia');
  g.damageEnemy(b, 5, p);
  assert.equal(b.form, 1);
  assert.equal(b.type, forms[0].model);
  assert.equal(b.name, forms[0].name);
  assert.equal(b.maxHp, Math.round(base * forms[0].hp));
  assert.equal(b.hp, b.maxHp, 'barra llena');
  const ev = g.snapshot().events.find((e) => e.k === 'bossEvolve');
  assert.equal(ev.form, 1);
  assert.ok(!g.snapshot().events.some((e) => e.k === 'death'), 'no muere al transformarse');
  // Mientras se transforma no recibe daño.
  g.damageEnemy(b, 50, p);
  assert.equal(b.hp, b.maxHp);
  b.state = 'chase';
  g.damageEnemy(b, b.hp + 10, p);
  assert.equal(b.form, 2);
  assert.equal(b.type, forms[1].model);
  assert.equal(b.hp, Math.round(base * forms[1].hp));
  assert.ok(ENEMIES[b.type], 'tiene estadísticas');
  // La última forma sí muere.
  b.state = 'chase';
  g.damageEnemy(b, b.hp + 10, p);
  assert.ok(b.hp <= 0);
});
