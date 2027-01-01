// Tests de la campaña larga: 6 actos (3 salas + jefe + Hoguera) y el jefazo final,
// la tienda de la Hoguera, enemigos que salen al azar y bots que juegan «como personas».
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../server/game.js';
import { botInput } from '../server/testmode.js';
import { CLASSES, WAVE, SHOP, POTION } from '../shared/config.js';
import { ROOMS, WAVES, ACTS, BOSSES, actScale, actStart } from '../shared/content.js';

function seeded(s = 11) { return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

function game(n = 1) {
  const g = new Game({ random: seeded() });
  const ps = [];
  for (let i = 0; i < n; i++) ps.push(g.addPlayer(`t${i}`, { name: `P${i}`, cls: 'knight' }));
  g.start();
  return { g, ps, p: ps[0] };
}
const campRoom = (act = 0) => ROOMS.findIndex((r) => r.kind === 'camp' && r.act === act);

test('estructura: cada acto es 3 salas de 3 oleadas, jefe y Hoguera; al final el jefazo', () => {
  assert.equal(ACTS.length, 6);
  ACTS.forEach((_, act) => {
    const rooms = ROOMS.filter((r) => r.act === act);
    assert.deepEqual(rooms.map((r) => r.kind), ['waves', 'waves', 'waves', 'boss', 'camp'], `acto ${act}`);
    for (const r of rooms.filter((x) => x.kind === 'waves')) assert.equal(r.waves.length, 3);
    // La sala del jefe tiene su propio aspecto (no es una sala de oleadas más).
    assert.equal(rooms[3].theme, 'arena');
  });
  const last = ROOMS.at(-1);
  assert.equal(last.kind, 'boss');
  assert.equal(last.theme, 'throne');
  assert.equal(BOSSES.filter((b) => ROOMS.some((r) => r.waves.includes(b.wave))).length, 7, '6 jefes + jefazo');
});

test('cada acto trae oleadas más grandes y enemigos más duros', () => {
  const size = (act) => {
    const w = WAVES.find((x) => x.wave === ROOMS[actStart(act)].waves[0]);
    return Object.entries(w).filter(([k]) => !['wave', 'act', 'boss'].includes(k)).reduce((s, [, v]) => s + v, 0);
  };
  assert.ok(size(5) > size(0));
  assert.ok(actScale(5).hp > actScale(0).hp && actScale(5).dmg > actScale(0).dmg);
  const { g } = game();
  g.resetRun(actStart(3));
  g.spawnEnemy('skeleton_minion');
  assert.ok(g.enemies.at(-1).dmgMult > 1);
});

test('los enemigos salen en sitios distintos y lejos de los jugadores', () => {
  const { g, p } = game();
  p.x = 0; p.z = g.roomZ;
  const spots = new Set();
  for (let i = 0; i < 20; i++) {
    const pt = g.randomSpawnPoint();
    assert.ok(Math.hypot(pt.x - p.x, pt.z - p.z) >= WAVE.spawnMinDist - 1e-9);
    spots.add(`${pt.x.toFixed(1)},${pt.z.toFixed(1)}`);
  }
  assert.ok(spots.size > 10, 'no salen siempre en el mismo sitio');
});

test('la tienda y los puntos solo funcionan en la Hoguera', () => {
  const { g, p } = game();
  p.wallet = 100;
  assert.equal(g.buy('t0', 'sharpen'), false, 'en una sala de oleadas no');
  g.resetRun(campRoom(0));
  assert.equal(g.phase, 'camp');
  assert.equal(g.doorOpen, true);
  assert.ok(g.buy('t0', 'sharpen'));
  assert.equal(p.wallet, 100 - SHOP.sharpen.price);
  assert.equal(g.buy('t0', 'point'), false, 'ya no se venden puntos');
});

test('lo comprado dura hasta la siguiente Hoguera', () => {
  const { g, p } = game();
  p.wallet = 100;
  g.resetRun(campRoom(0));
  const base = p.maxHp;
  assert.ok(g.buy('t0', 'maxhp'));
  assert.ok(p.maxHp > base);
  g.enterCamp();   // siguiente Hoguera
  assert.equal(p.maxHp, base);
  assert.equal(p.hp, p.maxHp, 'en la Hoguera os curáis del todo');
});

test('la poción de bolsillo se bebe sola y la pluma de fénix evita caer una vez', () => {
  const { g, p } = game();
  p.wallet = 100;
  g.resetRun(campRoom(0));
  assert.ok(g.buy('t0', 'heal'));
  assert.ok(g.buy('t0', 'heal'));
  assert.equal(g.buy('t0', 'heal'), false, `máximo ${POTION.max}`);
  assert.ok(g.buy('t0', 'phoenix'));
  g.resetRun(actStart(1));
  p.invuln = 0;
  g.damagePlayer(p, (p.maxHp * 0.8) / (g.difficulty().dmg * (1 - CLASSES[p.cls].armor)));
  assert.equal(p.potions, 1);
  assert.ok(p.hp > p.maxHp * POTION.below);
  p.potions = 0; p.invuln = 0;
  g.damagePlayer(p, p.maxHp * 5);
  assert.equal(p.down, false, 'el fénix le levanta');
  assert.equal(p.phoenix, false);
});

test('los bots usan su especial cuando les rodean', () => {
  const { g } = game(0);
  g.addBot();
  const b = [...g.players.values()][0];
  g.phase = 'fighting';
  g.phaseTimer = 999;
  b.x = 0; b.z = g.roomZ; b.specialCd = 0;
  for (let i = 0; i < 4; i++) g.spawnEnemy('skeleton_minion', { x: Math.cos(i) * 1.5, z: g.roomZ + Math.sin(i) * 1.5 });
  for (const e of g.enemies) e.state = 'chase';
  let used = false;
  for (let i = 0; i < 60 && !used; i++) { g.time += 0.5; used = !!botInput(g, b).special; }
  assert.ok(used);
});

test('la Hoguera es más pequeña: no se puede salir de su claro y se cruza a la sala siguiente', async () => {
  const { CAMP_ARENA, roomCenterZ } = await import('../shared/config.js');
  const { roomDims } = await import('../shared/content.js');
  const { g, p } = game();
  const k = campRoom(0);
  g.resetRun(k);
  assert.deepEqual(roomDims(k), CAMP_ARENA);
  // Andando hacia el este no pasa del borde del claro.
  for (let i = 0; i < 30 * 4; i++) { g.applyInput('t0', { mx: 1, my: -1 }); g.tick(1 / 30); }
  assert.ok(p.x <= CAMP_ARENA.width / 2 + 1e-6, `x = ${p.x}`);
  // Hacia el norte cruza el pasillo (más largo) y llega a la sala siguiente.
  p.x = 0;
  for (let i = 0; i < 30 * 10 && g.room === k; i++) { g.applyInput('t0', { mx: Math.SQRT1_2, my: Math.SQRT1_2 }); g.tick(1 / 30); }
  assert.equal(g.room, k + 1);
  assert.ok(p.z < roomCenterZ(k + 1) + 8);
});

test('el jefe surge en el centro y aparta a quien esté encima', async () => {
  const { BOSS_PUSH_R } = await import('../shared/config.js');
  const { g, p } = game();
  g.resetRun(ROOMS.findIndex((r) => r.kind === 'boss'));
  g.waveIdx = 0;
  p.x = 0.5; p.z = g.roomZ + 0.5;
  g.spawnEnemy('boss');
  const b = g.enemies.at(-1);
  assert.equal(b.x, 0);
  assert.equal(b.z, g.roomZ);
  assert.ok(Math.hypot(p.x - b.x, p.z - b.z) >= BOSS_PUSH_R - 0.01);
});

test('la sala del jefe es redonda: no se sale del círculo y se cruza a la Hoguera', async () => {
  const { PLAYER } = await import('../shared/config.js');
  const { roomDims } = await import('../shared/content.js');
  const { g, p } = game();
  const k = ROOMS.findIndex((r) => r.kind === 'boss');
  g.resetRun(k);
  g.phaseTimer = 999;
  // Hacia la esquina de abajo a la derecha: se queda en el borde del círculo.
  for (let i = 0; i < 30 * 5; i++) { g.applyInput('t0', { mx: 1, my: -1 }); g.tick(1 / 30); }
  assert.ok(Math.hypot(p.x, p.z - g.roomZ) <= roomDims(k).width / 2 - PLAYER.radius + 1e-6);
  // Con la reja abierta se sale por el norte.
  g.doorOpen = true; g.phase = 'cleared';
  g.breakables = [];   // que ninguna caja estorbe el camino recto
  p.x = 0; p.z = g.roomZ;
  for (let i = 0; i < 30 * 10 && g.room === k; i++) { g.applyInput('t0', { mx: Math.SQRT1_2, my: Math.SQRT1_2 }); g.tick(1 / 30); }
  assert.equal(g.room, k + 1);
});

test('todas las salas caben: ninguna pisa a la siguiente y queda pasillo entre las dos', async () => {
  const { roomCenterZ } = await import('../shared/config.js');
  const { roomDims } = await import('../shared/content.js');
  for (let k = 0; k + 1 < ROOMS.length; k++) {
    const pasillo = roomCenterZ(k) - roomDims(k).depth / 2 - (roomCenterZ(k + 1) + roomDims(k + 1).depth / 2);
    assert.ok(pasillo >= 2.9, `sala ${k}: pasillo de ${pasillo}`);
  }
});

test('en la sala grande del Portero las flechas llegan hasta el borde', async () => {
  const { roomDims } = await import('../shared/content.js');
  const { g, p } = game();
  g.resetRun(3);
  g.phaseTimer = 999; g.breakables = [];
  const borde = roomDims(3).depth / 2;
  g.shots = [{ id: 1, owner: p, kind: 'arrow', x: 0, z: g.roomZ - borde + 1, vx: 0, vz: 0, ttl: 1, hit: new Set(), damage: 0 }];
  g.updateShots(1 / 30);
  assert.equal(g.shots.length, 1);
});
