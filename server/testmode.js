// Modo prueba: atajos para que una sola persona pueda probarlo todo (salas, jefes, revivir, mejoras).
// Se activa con la casilla "Modo prueba" del lobby; las teclas del PC mandan MSG.TEST.
import { ROOMS, ROOM_EVENTS, actStart } from '../shared/content.js';
import { CLASSES, CAMERA_YAW_DEG, COMBAT, ENEMIES, PLAYER, roomCenterZ } from '../shared/config.js';
import { CHARGED, STATS } from '../shared/skills.js';
import { inZone } from './abilities.js';
import { hitsBreakable } from './loot.js';

// Ejecuta una orden de prueba. Devuelve true si ha cambiado algo.
export function runTestCommand(game, cmd, arg) {
  if (!game.options.testMode) return false;
  switch (cmd) {
    case 'god':      // G: invencible (solo las personas; los bots pueden caer para probar a revivir)
      game.options.god = !game.options.god;
      return true;
    case 'skip':     // N: mata a todos los esqueletos y vacía la cola: la oleada acaba al momento
      if (game.state !== 'playing') return false;
      game.spawnQueue = [];
      for (const e of game.enemies) {
        if (e.state === 'spawn') e.state = 'chase';
        game.damageEnemy(e, e.hp, null, { silent: true, pierce: true });
      }
      if (game.phase === 'intermission') game.phaseTimer = 0;
      return true;
    case 'room': {   // salta a esa sala (desde el lobby también empieza la partida)
      const room = Number(arg);
      if (!Number.isInteger(room) || room < 0 || room >= ROOMS.length) return false;
      game.jumpToRoom(room);
      return true;
    }
    case 'act': {    // 1-7: principio de ese acto (7 = jefazo final)
      const room = actStart(Number(arg));
      if (room < 0) return false;
      game.jumpToRoom(room);
      return true;
    }
    case 'goto': {   // J: sala del jefe del acto actual · H: su Hoguera
      const act = ROOMS[game.room]?.act ?? 0;
      const kind = arg === 'camp' ? 'camp' : 'boss';
      const room = ROOMS.findIndex((r) => r.act === act && r.kind === kind);
      if (room < 0) return false;
      game.jumpToRoom(room);
      return true;
    }
    case 'bot':      // B: añade un compañero controlado por el servidor
      return !!game.addBot();
    case 'nobots':   // V: quita todos los bots
      return game.removeBots() > 0;
    case 'points':   // X: +3 puntos de mejora y +20 monedas a cada persona (para probar mejoras y tienda)
      for (const p of game.players.values()) if (!p.bot) { p.prog.skillPoints += 3; p.wallet = (p.wallet ?? 0) + 20; }
      return true;
    case 'hurtboss': {  // K: quita al jefe un 30 % de su vida (para ver sus fases sin pelear tanto)
      const b = game.enemies.find((e) => e.boss && e.hp > 0);
      if (b) game.damageEnemy(b, Math.ceil(b.maxHp * 0.3), null);
      return true;
    }
    case 'event': {  // E: pasa al siguiente evento sorpresa de la sala (y al final, ninguno)
      const keys = [null, ...Object.keys(ROOM_EVENTS.list)];
      game.roomEvent = keys[(keys.indexOf(game.roomEvent) + 1) % keys.length];
      game.event('roomEnter', { room: game.room, roomEvent: game.roomEvent });
      return true;
    }
    default:
      return false;
  }
}

// Inverso de stickToWorld: de una dirección en el suelo al joystick que la produce.
function worldToStick(dx, dz) {
  const yaw = (CAMERA_YAW_DEG * Math.PI) / 180;
  const len = Math.hypot(dx, dz) || 1;
  dx /= len; dz /= len;
  return { mx: dx * Math.cos(yaw) - dz * Math.sin(yaw), my: -dx * Math.sin(yaw) - dz * Math.cos(yaw) };
}

const IDLE = { mx: 0, my: 0, attack: false, dodge: false, block: false, special: false };

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const nearest = (p, list) => list.reduce((best, o) => {
  const d = dist(p, o);
  return !best || d < best.d ? { o, d } : best;
}, null);

// Memoria de cada bot: piensa cada poco (como una persona, no 30 veces por segundo),
// cada uno rodea al enemigo por su lado y no todos hacen lo mismo a la vez.
function memory(game, p) {
  if (!p.bm) {
    const r = game.random();
    p.bm = {
      next: 0, plan: null,
      side: (r < 0.5 ? -1 : 1) * (0.6 + r),        // por qué lado rodea
      react: 0.15 + game.random() * 0.25,          // tiempo de reacción
      brave: 0.25 + game.random() * 0.2,           // por debajo de esta vida se aparta
      charging: false, campWait: 2 + game.random() * 4,
    };
  }
  return p.bm;
}

// ¿Está dentro de una zona roja a punto de estallar? Devuelve la zona.
function dangerZone(game, p) {
  return game.zones.find((z) => z.left < 1.2 && inZone(z, p.x, p.z, 0.8)) ?? null;
}

// Hacia dónde huir de una zona: al hueco seguro más cercano, al centro del donut, o lejos del centro.
function escapeDir(z, p) {
  if (z.holes?.length) {
    const h = z.holes.reduce((m, o) => (Math.hypot(o.x - p.x, o.z - p.z) < Math.hypot(m.x - p.x, m.z - p.z) ? o : m));
    return [h.x - p.x, h.z - p.z];
  }
  if (z.shape === 'ring' && Math.hypot(p.x - z.x, p.z - z.z) < (z.r0 + z.r) / 2) return [z.x - p.x, z.z - p.z];
  if (z.shape === 'line') {
    // Perpendicular a la línea, hacia el lado en el que ya está.
    const side = (p.x - z.x) * Math.cos(z.ang) - (p.z - z.z) * Math.sin(z.ang);
    const s = side >= 0 ? 1 : -1;
    return [Math.cos(z.ang) * s, -Math.sin(z.ang) * s];
  }
  return [p.x - z.x, p.z - z.z];
}

// En la Hoguera: gasta los puntos, compra algo si le llega y, tras un rato, cruza la reja.
function campInput(game, p, m) {
  const keys = Object.keys(STATS);
  if (p.prog.skillPoints > 0) game.spend(p.token, keys[Math.floor(game.random() * keys.length)]);
  for (const item of ['phoenix', 'sharpen', 'maxhp', 'heal']) if (game.random() < 0.02) game.buy(p.token, item);
  m.campWait -= 1 / 30;
  if (m.campWait > 0) return IDLE;
  return { ...IDLE, ...worldToStick(0 - p.x, roomCenterZ(game.room + 1) - p.z) };
}

// "Cerebro" de un bot compañero. Intenta jugar como una persona:
// esquiva las zonas rojas, se aparta si va mal de vida, los de lejos mantienen la distancia,
// bloquea cuando le van a pegar, usa la especial con grupos o jefes, carga golpes fuertes,
// revive a los caídos cuando es seguro y en la Hoguera mejora y compra.
export function botInput(game, p) {
  if (p.down) return IDLE;
  const m = memory(game, p);
  if (game.shopOpen?.()) { m.next = 0; return campInput(game, p, m); }
  // Entre decisión y decisión repite lo último (como el tiempo de reacción de una persona),
  // salvo las pulsaciones de Atacar, que se alternan para que cuenten como toques.
  if (game.time < m.next && m.plan) return tapAttack(p, m.plan);
  m.next = game.time + m.react;
  m.plan = decide(game, p, m);
  return tapAttack(p, m.plan);
}

// Atacar a toques: suelta un tick sí y otro no. Si está cargando, lo mantiene.
function tapAttack(p, plan) {
  if (!plan.attack || plan.hold) return plan;
  return { ...plan, attack: !p.prevInput?.attack };
}

// Andar hacia un sitio; si una caja estorba justo delante, la rompe en vez de quedarse empujándola.
function walkTo(game, p, x, z) {
  const dx = x - p.x, dz = z - p.z, len = Math.hypot(dx, dz) || 1;
  // Vale la que tenga delante o cualquiera pegada a él: contra una pared se avanza de lado y estorba la de al lado.
  const blocked = hitsBreakable(game, p.x + (dx / len) * 0.4, p.z + (dz / len) * 0.4, PLAYER.radius) || hitsBreakable(game, p.x, p.z, PLAYER.radius + 0.15);
  if (!blocked) return { ...IDLE, ...worldToStick(dx, dz) };
  // Mira a la caja, no al destino: si le pilla de lado, el golpe no la alcanzaría.
  const { o } = nearest(p, game.breakables);
  return { ...IDLE, ...worldToStick(o.x - p.x, o.z - p.z), attack: true };
}

function decide(game, p, m) {
  const cls = CLASSES[p.cls];
  const ranged = cls.attack !== 'melee';
  const finale = game.phase === 'finale';
  const hpFrac = p.hp / p.maxHp;
  const foes = finale
    ? [...game.players.values()].filter((o) => o !== p && !o.down && o.connected)
    : game.enemies.filter((e) => e.hp > 0 && e.state !== 'spawn' && !e.ethereal);
  const foe = nearest(p, foes);

  // 0) Si está cargando un golpe fuerte, sigue hasta que esté listo y suelta.
  if (m.charging) {
    if (p.holdT >= CHARGED.holdS || !foe) { m.charging = false; return { ...IDLE }; }
    const st = foe ? worldToStick(foe.o.x - p.x, foe.o.z - p.z) : { mx: 0, my: 0 };
    return { ...IDLE, mx: st.mx * 0.15, my: st.my * 0.15, attack: true, hold: true };
  }

  // 1) Zona roja: salir rodando.
  const zone = dangerZone(game, p);
  if (zone) {
    const away = worldToStick(...escapeDir(zone, p));
    return { ...IDLE, ...away, dodge: p.dodgeCd <= 0 && !zone.holes };
  }

  // 2) Revivir a un compañero caído si no hay enemigos encima.
  if (!finale) {
    const fallen = nearest(p, [...game.players.values()].filter((o) => o !== p && o.down && o.connected));
    if (fallen) {
      const danger = foes.some((e) => dist(e, fallen.o) < 3);
      if (!danger || fallen.d < COMBAT.reviveRange) {
        if (fallen.d <= COMBAT.reviveRange * 0.8) return { ...IDLE, block: danger && p.shield > 30 };
        return walkTo(game, p, fallen.o.x, fallen.o.z);
      }
    }
  }

  // 3) Poca vida: a por un corazón o una poción si hay; si no, se aparta un momento
  // (como mucho 2,5 s y no más de una vez cada 8 s: si no, nadie pelearía nunca).
  if (hpFrac < m.brave && !finale) {
    const heal = nearest(p, (game.pickups ?? []).filter((it) => it.kind === 'heart' || it.kind === 'potion'));
    if (heal && heal.d < 14) return walkTo(game, p, heal.o.x, heal.o.z);
    if (!m.retreatUntil || game.time > m.retreatUntil + 8) m.retreatUntil = game.time + 2.5;
    if (foe && foe.d < 4 && game.time < m.retreatUntil) {
      const away = worldToStick(p.x - foe.o.x, p.z - foe.o.z);
      return { ...IDLE, ...away, block: foe.d < 2 && p.shield > 25, dodge: foe.d < 1.6 && p.dodgeCd <= 0 };
    }
  }

  if (!foe) {
    // Reja abierta: cruzar a la sala siguiente. Si no, recoger monedas cercanas.
    if (game.doorOpen) return walkTo(game, p, 0, roomCenterZ(game.room + 1));
    const coin = nearest(p, (game.pickups ?? []).filter((it) => it.kind === 'coin'));
    if (coin && coin.d < 8) return walkTo(game, p, coin.o.x, coin.o.z);
    return IDLE;
  }

  const toFoe = worldToStick(foe.o.x - p.x, foe.o.z - p.z);
  const close = foes.filter((e) => dist(p, e) < 4).length;
  // 4) Especial: con un grupo cerca, contra un jefe o en la pelea final.
  const special = p.specialCd <= 0 && (close >= 3 || foe.o.boss || finale) && game.random() < 0.6;
  // 5) Bloquear: si algo cercano está a punto de pegarle (preparando el golpe).
  const threat = foes.find((e) => e.state === 'windup' && dist(p, e) < (ENEMIES[e.type]?.range ?? 1.5) + 1);
  if (threat && p.shield > 30 && !p.shieldBroken && game.random() < 0.7) {
    // A veces esquiva en vez de bloquear.
    if (p.dodgeCd <= 0 && game.random() < 0.35) return { ...IDLE, ...worldToStick(p.x - threat.x, p.z - threat.z), dodge: true };
    return { ...IDLE, mx: toFoe.mx * 0.1, my: toFoe.my * 0.1, block: true };
  }
  // 6) Golpe cargado de vez en cuando, si hay varios cerca o es un jefe (y no le están pegando).
  if (!threat && (close >= 2 || foe.o.boss) && game.random() < 0.08) {
    m.charging = true;
    return { ...IDLE, mx: toFoe.mx * 0.15, my: toFoe.my * 0.15, attack: true, hold: true };
  }

  if (ranged) {
    // A distancia: se queda entre 5 y 8 metros, rodeando, y dispara.
    const want = foe.o.boss ? 7 : 6;
    let move;
    if (foe.d < want - 2) move = worldToStick(p.x - foe.o.x, p.z - foe.o.z);
    else if (foe.d > cls.range - 2) move = toFoe;
    else {
      // Rodea: perpendicular a la línea con el enemigo.
      const dx = foe.o.x - p.x, dz = foe.o.z - p.z;
      move = worldToStick(-dz * m.side, dx * m.side);
      move = { mx: move.mx * 0.5, my: move.my * 0.5 };
    }
    const dodge = foe.d < 2 && p.dodgeCd <= 0 && game.random() < 0.5;
    return { ...IDLE, ...move, attack: foe.d <= cls.range - 1, special, dodge };
  }

  // Cuerpo a cuerpo: se acerca por su lado (no todos por el mismo sitio) y pega a toques.
  const reach = (foe.o.boss ? 2.4 : 1.4) + (cls.range - 1.6);
  if (foe.d > reach) {
    const dx = foe.o.x - p.x, dz = foe.o.z - p.z, len = Math.hypot(dx, dz) || 1;
    const k = foe.d > 4 ? 0.35 * m.side : 0;   // de lejos entra en curva
    return { ...IDLE, ...worldToStick(dx / len - (dz / len) * k, dz / len + (dx / len) * k), special };
  }
  return { ...IDLE, mx: toFoe.mx * 0.2, my: toFoe.my * 0.2, attack: true, special };
}

export const BOT_CLASSES = Object.keys(CLASSES);
