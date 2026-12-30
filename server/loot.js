// Botín: objetos en el suelo (monedas, pociones, potenciadores), cajas/barriles que se rompen
// y la racha de golpes. Ajustes en LOOT y CHAIN (shared/config.js).
import { explodeKeg } from './traps.js';
import { LOOT, CHAIN, DOOR_HALF_WIDTH, PLAYER, COMBAT, roomCenterZ } from '../shared/config.js';
import { inRoomShape, roomDims } from '../shared/content.js';

// Elige un objeto según una tabla { tipo: peso }.
export function pickWeighted(table, random) {
  const total = Object.values(table).reduce((a, b) => a + b, 0);
  let r = random() * total;
  for (const [k, w] of Object.entries(table)) { r -= w; if (r <= 0) return k; }
  return Object.keys(table)[0];
}

export function dropItem(game, kind, x, z) {
  // Un poco desperdigado para que no salgan todos en el mismo punto.
  const a = game.random() * Math.PI * 2, d = game.random() * 0.8;
  game.pickups.push({ id: game.nextId++, kind, x: x + Math.cos(a) * d, z: z + Math.sin(a) * d, life: LOOT.lifeS });
}

// Al morir un esqueleto.
export function dropFromEnemy(game, e) {
  if (e.boss) {
    for (const [kind, n] of Object.entries(LOOT.bossDrops)) for (let i = 0; i < n; i++) dropItem(game, kind, e.x, e.z);
    return;
  }
  // Con más jugadores salen más esqueletos y cada moneda llega a todos: la probabilidad de
  // moneda baja en proporción para que cada uno gane más o menos lo mismo que en una partida de 2.
  const coinScale = LOOT.coinRefPlayers / Math.max(LOOT.coinRefPlayers, game.activePlayers().length);
  for (const [kind, chance] of Object.entries(LOOT.enemyDrops)) {
    if (game.random() < (kind === 'coin' ? chance * coinScale : chance)) dropItem(game, kind, e.x, e.z);
  }
}

// Cajas y barriles repartidos por la sala, lejos del centro, de la reja y de la entrada.
export function spawnBreakables(game) {
  game.breakables = [];
  const A = roomDims(game.room), hw = A.width / 2 - 1.5, hd = A.depth / 2 - 1.5, cz = roomCenterZ(game.room);
  for (let tries = 0; game.breakables.length < LOOT.breakables.perRoom && tries < 60; tries++) {
    const x = (game.random() * 2 - 1) * hw, z = (game.random() * 2 - 1) * hd;
    if (Math.abs(x) < 4 && Math.abs(z) < 3) continue;                       // centro: zona de pelea
    if (!inRoomShape(game.room, x, z, 1.5)) continue;                          // sala redonda del jefe
    if (Math.abs(x) < DOOR_HALF_WIDTH + 1 && Math.abs(z) > hd - 2) continue;  // reja y entrada
    if (game.breakables.some((b) => Math.hypot(b.x - x, b.z - cz - z) < 2)) continue;
    game.breakables.push({ id: game.nextId++, kind: game.random() < 0.5 ? 'barrel' : 'crate', x, z: cz + z });
  }
}

// ¿Choca una entidad de radio `radius` en (x, z) con alguna caja?
export function hitsBreakable(game, x, z, radius) {
  return game.breakables.some((b) => Math.hypot(b.x - x, b.z - z) < LOOT.breakables.radius + radius);
}

// Un espadazo rompe las cajas que tenga delante.
export function breakInArc(game, p, range, inArc) {
  for (const b of [...game.breakables]) {
    if (!game.breakables.includes(b)) continue;   // ya reventó en cadena
    if (!inArc(p.x, p.z, p.r, b.x, b.z, range + LOOT.breakables.radius, COMBAT.attackArcDeg)) continue;
    if (b.kind === 'keg') { explodeKeg(game, b, p); continue; }   // barril explosivo
    game.breakables = game.breakables.filter((o) => o !== b);
    dropItem(game, pickWeighted(LOOT.breakables.contents, game.random), b.x, b.z);
    game.event('break', { id: b.id, kind: b.kind, x: b.x, z: b.z });
  }
}

// Cada tick: caducan los objetos y los jugadores cogen lo que pisan.
export function updateLoot(game, dt) {
  game.pickups = game.pickups.filter((it) => (it.life -= dt) > 0);
  for (const p of game.players.values()) {
    // Potenciadores activos que se acaban.
    for (const k of Object.keys(p.buffs)) if ((p.buffs[k] -= dt) <= 0) delete p.buffs[k];
    // Racha: si pasa el tiempo sin golpear, se cobra.
    if (p.chain > 0 && (p.chainTimer -= dt) <= 0) endChain(game, p);
    if (p.down || !p.connected) continue;
    for (const it of [...game.pickups]) {
      const d = Math.hypot(it.x - p.x, it.z - p.z);
      const heals = it.kind === 'potion' || it.kind === 'heart';
      if (heals && p.hp >= p.maxHp) continue;   // la vida se queda para quien la necesite
      // Orbe de vida: si estás herido y cerca, vuela hacia ti.
      if (it.kind === 'heart' && d <= LOOT.heartMagnet && d > 0.01) {
        const step = Math.min(d, LOOT.heartSpeed * dt);
        it.x += ((p.x - it.x) / d) * step; it.z += ((p.z - it.z) / d) * step;
      }
      if (Math.hypot(it.x - p.x, it.z - p.z) > LOOT.pickupRadius + PLAYER.radius) continue;
      game.pickups = game.pickups.filter((o) => o !== it);
      applyPickup(game, p, it);
    }
  }
}

function applyPickup(game, p, it) {
  if (it.kind === 'coin') {
    // Lluvia de confeti (evento sorpresa): cada moneda vale más.
    const value = game.roomEventDef?.coinMult ?? 1;
    p.stats.coins = (p.stats.coins ?? 0) + value;   // para los premios: quién las ha ido a coger
    // Las monedas son del grupo: cada jugador conectado recibe su valor en el monedero,
    // así los de lejos (maga, arquero) no se quedan sin tienda frente a los de cuerpo a cuerpo.
    for (const q of game.activePlayers()) q.wallet = (q.wallet ?? 0) + value;
  }
  else if (it.kind === 'potion') p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * LOOT.potionHeal));
  else if (it.kind === 'heart') p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * LOOT.heartHeal));
  else if (LOOT.buffs[it.kind]) p.buffs[it.kind] = LOOT.buffs[it.kind].durationS;
  game.event('pickup', { id: p.id, name: p.name, kind: it.kind, x: it.x, z: it.z });
}

// Multiplicadores de los potenciadores.
export const buffDamage = (p) => (p.buffs?.rage > 0 ? LOOT.buffs.rage.damageMult : 1);
export const buffSpeed = (p) => (p.buffs?.haste > 0 ? LOOT.buffs.haste.speedMult : 1);
export const hasShield = (p) => p.buffs?.shield > 0;

// Racha de golpes: suma uno por golpe que acierta.
export function addChain(game, p) {
  p.chain = (p.chain ?? 0) + 1;
  p.chainTimer = CHAIN.windowS;
  if (p.chain > (p.stats.bestChain ?? 0)) p.stats.bestChain = p.chain;
  if (p.chain % CHAIN.announceEvery === 0) game.event('chain', { id: p.id, n: p.chain });
}

function endChain(game, p) {
  const bonus = Math.floor(p.chain / CHAIN.xpEvery) * CHAIN.xp;
  if (bonus) { p.waveXp = (p.waveXp ?? 0) + bonus; game.event('chainEnd', { id: p.id, n: p.chain, xp: bonus }); }
  p.chain = 0;
}
