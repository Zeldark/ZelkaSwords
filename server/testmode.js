// Modo prueba: atajos para que una sola persona pueda probarlo todo (salas, jefes, revivir, mejoras).
// Se activa con la casilla "Modo prueba" del lobby; las teclas del PC mandan MSG.TEST.
import { ROOMS, ROOM_EVENTS } from '../shared/content.js';
import { CLASSES, CAMERA_YAW_DEG, COMBAT } from '../shared/config.js';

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
    case 'room': {   // 1-9: salta a esa sala (desde el lobby también empieza la partida)
      const room = Number(arg);
      if (!Number.isInteger(room) || room < 0 || room >= ROOMS.length) return false;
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

// "Cerebro" de un bot compañero: revive a quien esté caído, si no pelea con el esqueleto
// más cercano y, con la reja abierta, se va a la sala siguiente.
export function botInput(game, p) {
  if (p.down) return IDLE;
  const near = (list) => list.reduce((best, o) => {
    const d = Math.hypot(o.x - p.x, o.z - p.z);
    return !best || d < best.d ? { o, d } : best;
  }, null);

  // Pelea por la última uva: nada de revivir, a por el jugador vivo más cercano.
  const finale = game.phase === 'finale';

  // 1) Revivir a un compañero caído.
  const fallen = finale ? null : near([...game.players.values()].filter((o) => o !== p && o.down && o.connected));
  if (fallen) {
    if (fallen.d <= COMBAT.reviveRange * 0.8) return IDLE;
    return { ...IDLE, ...worldToStick(fallen.o.x - p.x, fallen.o.z - p.z) };
  }

  // 2) Pelear.
  const foe = finale
    ? near([...game.players.values()].filter((o) => o !== p && !o.down && o.connected))
    : near(game.enemies.filter((e) => e.hp > 0 && e.state !== 'spawn'));
  if (foe) {
    const stick = worldToStick(foe.o.x - p.x, foe.o.z - p.z);
    const reach = foe.o.boss ? 2.6 : 1.6;
    if (foe.d > reach) return { ...IDLE, ...stick };
    const r = game.random();
    // Pequeño empujón al joystick para encararse; ataca a menudo y a veces bloquea o usa la especial.
    return { ...IDLE, mx: stick.mx * 0.2, my: stick.my * 0.2, attack: r < 0.35, block: r > 0.9, special: r > 0.98 };
  }

  // 3) Reja abierta: cruzar a la sala siguiente.
  if (game.doorOpen) {
    const target = { x: 0, z: game.roomZ - 20 };
    return { ...IDLE, ...worldToStick(target.x - p.x, target.z - p.z) };
  }
  return IDLE;
}

export const BOT_CLASSES = Object.keys(CLASSES);
