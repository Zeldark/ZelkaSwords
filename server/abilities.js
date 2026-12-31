// Ataques especiales de jefes y élites. Los números están en ABILITIES (shared/content.js).
//
// Cómo funciona:
// 1. El enemigo empieza un ataque: se queda quieto `telegraphS` segundos ("cast") y se crean
//    zonas rojas en el suelo (círculos o líneas) que el PC dibuja llenándose.
// 2. Cuando el contador de una zona llega a 0, daña a los jugadores que estén dentro
//    (esquivar te salva; bloquear mirando al enemigo reduce el daño como siempre).
// 3. Al acabar el cast se hace lo que no es una zona: moverse, invocar, teletransportarse…
import { ABILITIES, roomDims, inRoomShape } from '../shared/content.js';
import { ENEMIES, PLAYER } from '../shared/config.js';

const DEG = Math.PI / 180;

// ¿Está el punto (px, pz) dentro de la zona?
export function inZone(z, px, pz, pad = PLAYER.radius) {
  if (z.shape === 'circle') {
    if (Math.hypot(px - z.x, pz - z.z) > z.r + pad) return false;
    // Huecos seguros (refugio): dentro de un hueso no te da.
    return !(z.holes ?? []).some((h) => Math.hypot(px - h.x, pz - h.z) <= h.r);
  }
  if (z.shape === 'ring') {
    const d = Math.hypot(px - z.x, pz - z.z);
    return d <= z.r + pad && d >= z.r0 - pad;
  }
  if (z.shape === 'rect') return Math.abs(px - z.x) <= z.s / 2 + pad && Math.abs(pz - z.z) <= z.s / 2 + pad;
  // Línea: rectángulo desde (x, z) en la dirección `ang`, de largo `len` y ancho `w`.
  const dx = px - z.x, dz = pz - z.z;
  const along = dx * Math.sin(z.ang) + dz * Math.cos(z.ang);
  const side = dx * Math.cos(z.ang) - dz * Math.sin(z.ang);
  return along >= -pad && along <= z.len + pad && Math.abs(side) <= z.w / 2 + pad;
}

// Elige y empieza un ataque (o el que se le pida en `fijo`, que no se anuncia). Devuelve false si no tiene ninguno.
export function startAbility(game, e, target, fijo = null) {
  const list = abilityList(e);
  if (!list.length) return false;
  const id = fijo ?? list[Math.floor(game.random() * list.length)];
  const a = ABILITIES[id];
  e.cast = { id, left: a.telegraphS, target: target.id, ang: Math.atan2(target.x - e.x, target.z - e.z) };
  e.r = e.cast.ang;
  if (e.state === 'windup') e.state = 'chase';
  const zone = (z, delay = 0) => game.addZone({ owner: e.id, left: a.telegraphS + delay, total: a.telegraphS + delay, damage: a.damage, ...z });

  switch (a.as ?? id) {
    case 'slam':
    case 'stomp':
      zone({ shape: 'circle', x: e.x, z: e.z, r: a.radius });
      break;
    case 'quake':
      zone({ shape: 'circle', x: e.x, z: e.z, r: a.radius });
      break;
    case 'charge':
      zone({ shape: 'line', x: e.x, z: e.z, ang: e.cast.ang, len: a.length, w: a.width });
      break;
    case 'ray':
      for (const off of [-a.spreadDeg, 0, a.spreadDeg]) {
        zone({ shape: 'line', x: e.x, z: e.z, ang: e.cast.ang + off * DEG, len: a.length, w: a.width });
      }
      break;
    case 'bells': {
      // Las campanadas caen cerca de los jugadores, una detrás de otra.
      const players = game.alivePlayers();
      const A = roomDims(game.room), hw = A.width / 2 - 1, hd = A.depth / 2 - 1;
      for (let i = 0; i < a.count; i++) {
        const p = players[i % Math.max(1, players.length)];
        let x = (p?.x ?? 0) + (game.random() - 0.5) * 6, z = (p?.z ?? game.roomZ) + (game.random() - 0.5) * 6;
        x = Math.max(-hw, Math.min(hw, x));
        z = Math.max(game.roomZ - hd, Math.min(game.roomZ + hd, z));
        // Sala redonda: dentro del círculo.
        const R = roomDims(game.room).width / 2 - 1, d = Math.hypot(x, z - game.roomZ);
        if (d > R) { x *= R / d; z = game.roomZ + (z - game.roomZ) * (R / d); }
        zone({ shape: 'circle', x, z, r: a.radius }, i * a.stepS);
      }
      break;
    }
    case 'bomb': {
      // Bomba lanzada a donde está el jugador (con un poco de puntería mala), como mucho a `maxDist`.
      const d = Math.min(a.maxDist, Math.hypot(target.x - e.x, target.z - e.z));
      const x = e.x + Math.sin(e.cast.ang) * d + (game.random() - 0.5) * 1.2;
      const z = e.z + Math.cos(e.cast.ang) * d + (game.random() - 0.5) * 1.2;
      zone({ shape: 'circle', x, z, r: a.radius });
      game.event('bomb', { id: e.id, x: +e.x.toFixed(2), z: +e.z.toFixed(2), x2: +x.toFixed(2), z2: +z.toFixed(2), s: a.telegraphS });
      break;
    }
    case 'cross':
      // Cruz de rayos desde el jefe; un momento después, otra en aspa.
      for (let k = 0; k < 8; k++) {
        zone({ shape: 'line', x: e.x, z: e.z, ang: e.cast.ang + k * 45 * DEG, len: a.length, w: a.width, show: a.telegraphS }, k % 2 ? a.secondS : 0);
      }
      break;
    case 'donut':
      zone({ shape: 'ring', x: e.x, z: e.z, r0: a.r0, r: a.r });
      break;
    case 'clock': {
      // Una aguja que sale del centro de la sala y gira paso a paso.
      const cx = 0, cz = game.roomZ;
      const start = Math.atan2(target.x - cx, target.z - cz);
      const dir = game.random() < 0.5 ? 1 : -1;
      for (let i = 0; i < a.steps; i++) {
        zone({ shape: 'line', x: cx, z: cz, ang: start + dir * i * a.stepDeg * DEG, len: a.length, w: a.width, show: a.telegraphS }, i * a.stepS);
      }
      break;
    }
    case 'waves':
      // Ondas que se alejan del jefe: anillos uno detrás de otro (salta con la voltereta).
      for (let i = 0; i < a.count; i++) {
        const r = a.firstR + i * a.gap;
        zone({ shape: 'ring', x: e.x, z: e.z, r0: r - a.width, r, show: a.telegraphS }, i * a.stepS);
      }
      break;
    case 'checker': {
      // Tablero de ajedrez sobre toda la sala: primero un color, luego el otro.
      const R = roomDims(game.room).width / 2, t = a.tile, n = Math.ceil(R / t);
      for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) {
        const x = (i + 0.5) * t, z = (j + 0.5) * t;
        if (Math.hypot(x, z) > R) continue;
        zone({ shape: 'rect', x, z: game.roomZ + z, s: t - 0.1 }, ((i + j) & 1) ? a.secondS : 0);
      }
      break;
    }
    case 'puddles': {
      // Charcos que caen junto a los jugadores y se quedan un rato quemando.
      const players = game.alivePlayers();
      for (let i = 0; i < a.count; i++) {
        const p = players[i % Math.max(1, players.length)];
        const pt = clampToRoom(game, (p?.x ?? 0) + (game.random() - 0.5) * 5, (p?.z ?? game.roomZ) + (game.random() - 0.5) * 5, a.radius);
        zone({ shape: 'circle', x: pt.x, z: pt.z, r: a.radius, linger: a.lingerS, tickS: a.tickS, tickDamage: a.tickDamage }, i * 0.15);
      }
      break;
    }
    case 'refuge': {
      // Toda la sala en rojo salvo unos huecos seguros lejos del jefe.
      const R = roomDims(game.room).width / 2;
      const holes = [];
      for (let tries = 0; holes.length < a.holes && tries < 60; tries++) {
        const ang = game.random() * Math.PI * 2, d = 2 + game.random() * (R - 2 - a.holeR);
        const x = Math.sin(ang) * d, z = game.roomZ + Math.cos(ang) * d;
        if (Math.hypot(x - e.x, z - e.z) < 4) continue;
        if (holes.some((h) => Math.hypot(h.x - x, h.z - z) < 5)) continue;
        holes.push({ x: +x.toFixed(2), z: +z.toFixed(2), r: a.holeR });
      }
      zone({ shape: 'circle', x: 0, z: game.roomZ, r: R + 1, holes });
      break;
    }
    // summon, blink, revive, spin, fan: sin zona al principio (el PC muestra el nombre del ataque).
  }
  game.event('bossAttack', { id: e.id, name: a.name, ability: id, boss: e.boss, quiet: fijo ? true : undefined });
  return true;
}

// Mete un punto dentro de la sala (redonda o rectangular), dejando `margin` al borde.
function clampToRoom(game, x, z, margin = 1) {
  const { width, depth } = roomDims(game.room);
  const R = width / 2 - margin, dz = z - game.roomZ, d = Math.hypot(x, dz);
  if (d > R) { x *= R / d; z = game.roomZ + dz * (R / d); }
  z = Math.max(game.roomZ - depth / 2 + margin, Math.min(game.roomZ + depth / 2 - margin, z));
  return { x, z };
}

// Ataques que puede usar ahora (los de fase 2 solo con la mitad de vida).
function abilityList(e) {
  if (e.bossDef?.forms) return [...e.bossDef.attacks, ...(e.form ? e.bossDef.forms[e.form - 1].attacks : [])];
  if (e.bossDef) return [...e.bossDef.attacks, ...(e.enraged ? e.bossDef.phase2Attacks ?? [] : [])];
  return ENEMIES[e.type].abilities ?? [];
}

// Fin del cast: lo que no es una zona.
export function finishAbility(game, e) {
  const { id, ang } = e.cast;
  const a = ABILITIES[id];
  e.cast = null;
  switch (a.as ?? id) {
    case 'charge':
      // Avanza a pasos por la línea (sin atravesar paredes).
      for (let i = 0; i < 12; i++) game.moveWithin(e, (Math.sin(ang) * a.length) / 12, (Math.cos(ang) * a.length) / 12, ENEMIES[e.type].radius);
      break;
    case 'summon':
      for (let i = 0; i < a.count; i++) game.spawnEnemy(a.enemy, { x: e.x + (game.random() - 0.5) * 3, z: e.z + (game.random() - 0.5) * 3 });
      break;
    case 'blink': {
      // Aparece lejos del jugador más cercano, dentro de la sala.
      const A = roomDims(game.room), hw = A.width / 2 - 1.5, hd = A.depth / 2 - 1.5;
      const players = game.alivePlayers();
      let best = null;
      for (let i = 0; i < 12; i++) {
        const x = (game.random() * 2 - 1) * hw, z = game.roomZ + (game.random() * 2 - 1) * hd;
        if (!inRoomShape(game.room, x, z - game.roomZ, 1.5)) continue;
        const d = Math.min(...players.map((p) => Math.hypot(p.x - x, p.z - z)), 99);
        const [cerca, lejos] = e.bossDef?.teleportDist ?? [a.minDist, a.maxDist + 4];
        if (d >= cerca && d <= lejos) { best = { x, z }; break; }
        if (!best || d > best.d) best = { x, z, d };
      }
      const from = { x: e.x, z: e.z };
      e.x = best.x; e.z = best.z;
      if (e.bossDef?.teleportRestS) { e.state = 'recover'; e.timer = e.bossDef.teleportRestS; }   // se queda quieta un momento: la ocasión de pegarle
      game.event('blink', { id: e.id, x1: +from.x.toFixed(2), z1: +from.z.toFixed(2), x2: +e.x.toFixed(2), z2: +e.z.toFixed(2) });
      break;
    }
    case 'revive': {
      const back = game.fallen.splice(0, a.count);
      for (const f of back) game.spawnEnemy(f.type, { x: f.x, z: f.z, hpFactor: a.hpFactor });
      break;
    }
    case 'spin':
      e.spin = a.durationS;
      e.spinTick = 0;
      break;
    case 'fan': {
      const def = ENEMIES[e.type];
      for (let i = 0; i < a.count; i++) {
        const off = (i - (a.count - 1) / 2) * a.spreadDeg * DEG;
        game.shoot(e, { ...def, projectileSpeed: 8, damage: Math.round(def.damage * 0.6), elements: a.elements }, e.r + off);
      }
      break;
    }
  }
}

// Remolino: persigue al más cercano y hace daño alrededor cada `tickS`.
export function updateSpin(game, e, dt, target) {
  const a = ABILITIES.spin;
  e.spin = Math.max(0, e.spin - dt);
  if (target) {
    const dx = target.x - e.x, dz = target.z - e.z, d = Math.hypot(dx, dz) || 1;
    game.moveWithin(e, (dx / d) * a.speed * dt, (dz / d) * a.speed * dt, ENEMIES[e.type].radius);
  }
  e.r += dt * 12;
  e.spinTick -= dt;
  if (e.spinTick <= 0) {
    e.spinTick = a.tickS;
    for (const p of game.alivePlayers()) {
      if (Math.hypot(p.x - e.x, p.z - e.z) <= a.radius + PLAYER.radius) game.damagePlayer(p, a.damage, e);
    }
  }
}
