// Trampas de las salas: barriles explosivos y pinchos del suelo. Ajustes en TRAPS (shared/config.js).
import { TRAPS, DOOR_HALF_WIDTH, ENEMIES, PLAYER, roomCenterZ } from '../shared/config.js';
import { inRoomShape, roomDims } from '../shared/content.js';

// Coloca los barriles (como cajas que se rompen) y los pinchos de la sala.
export function spawnTraps(game) {
  game.traps = [];
  const A = roomDims(game.room), hw = A.width / 2 - 2, hd = A.depth / 2 - 2, cz = roomCenterZ(game.room);
  const free = (x, z, gap) => Math.abs(x) >= 2.5 || Math.abs(z - cz) >= 2   // no en el centro exacto
    ? !game.breakables.some((b) => Math.hypot(b.x - x, b.z - z) < gap) && !game.traps.some((t) => Math.hypot(t.x - x, t.z - z) < gap)
    : false;
  const spot = (gap) => {
    for (let tries = 0; tries < 60; tries++) {
      const x = (game.random() * 2 - 1) * hw, z = cz + (game.random() * 2 - 1) * hd;
      if (Math.abs(x) < DOOR_HALF_WIDTH + 1 && Math.abs(z - cz) > hd - 2) continue;   // reja y entrada
      if (!inRoomShape(game.room, x, z - cz, 2)) continue;                            // sala redonda del jefe
      if (free(x, z, gap)) return { x, z };
    }
    return null;
  };
  for (let i = 0; i < TRAPS.kegsPerRoom; i++) {
    const s = spot(2.5);
    if (s) game.breakables.push({ id: game.nextId++, kind: 'keg', ...s });
  }
  if (game.room < TRAPS.spikesFromRoom) return;
  const cycle = TRAPS.downS + TRAPS.warnS + TRAPS.upS;
  for (let i = 0; i < TRAPS.spikesPerRoom; i++) {
    const s = spot(3);
    // Cada pincho empieza en un punto distinto del ciclo para que no salgan todos a la vez.
    if (s) game.traps.push({ id: game.nextId++, kind: 'spikes', ...s, timer: (i / TRAPS.spikesPerRoom) * cycle, state: 'down' });
  }
}

// ¿Está (x, z) encima de un pincho?
const onSpikes = (t, x, z, r) => Math.abs(x - t.x) <= TRAPS.spikeHalf + r && Math.abs(z - t.z) <= TRAPS.spikeHalf + r;

// Cada tick: avanza el ciclo de los pinchos y daña a quien esté encima cuando salen.
export function updateTraps(game, dt) {
  const cycle = TRAPS.downS + TRAPS.warnS + TRAPS.upS;
  for (const t of game.traps) {
    t.timer = (t.timer + dt) % cycle;
    const prev = t.state;
    t.state = t.timer < TRAPS.downS ? 'down' : t.timer < TRAPS.downS + TRAPS.warnS ? 'warn' : 'up';
    if (t.state !== 'up' || prev === 'up') continue;
    // ¡Fuera pinchos! Un golpe a cada uno que esté encima justo ahora.
    game.event('spikes', { id: t.id, x: t.x, z: t.z });
    for (const e of game.enemies) {
      if (e.hp > 0 && e.state !== 'spawn' && !e.boss && onSpikes(t, e.x, e.z, ENEMIES[e.type].radius * 0.5)) game.damageEnemy(e, TRAPS.spikeDamage, null, { pierce: true });
    }
    for (const p of game.players.values()) {
      if (p.connected && !p.down && onSpikes(t, p.x, p.z, PLAYER.radius * 0.5)) game.damagePlayer(p, TRAPS.spikeDamage, null);
    }
  }
}

// Un barril explosivo revienta: daña a todo lo que tenga cerca y hace explotar a otros barriles.
export function explodeKeg(game, b, by) {
  game.breakables = game.breakables.filter((o) => o !== b);
  game.event('explode', { x: +b.x.toFixed(2), z: +b.z.toFixed(2), r: TRAPS.kegRadius, big: true, keg: true });
  for (const e of game.enemies) {
    if (e.hp > 0 && Math.hypot(e.x - b.x, e.z - b.z) <= TRAPS.kegRadius + ENEMIES[e.type].radius) {
      game.damageEnemy(e, TRAPS.kegDamage, by?.stats ? by : null, { pierce: true });
    }
  }
  for (const p of game.players.values()) {
    if (!p.down && p.connected && Math.hypot(p.x - b.x, p.z - b.z) <= TRAPS.kegRadius + PLAYER.radius) {
      game.damagePlayer(p, TRAPS.kegDamage * TRAPS.kegPlayerFactor, null);
    }
  }
  // En cadena: los barriles cercanos también revientan.
  for (const o of [...game.breakables]) {
    if (o.kind === 'keg' && game.breakables.includes(o) && Math.hypot(o.x - b.x, o.z - b.z) <= TRAPS.kegRadius) explodeKeg(game, o, by);
  }
}
