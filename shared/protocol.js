// Protocolo de mensajes por WebSocket (ruta /ws). Todos los mensajes son JSON
// con la forma { t: TIPO, ...datos }. Documentado también en el README.
//
// El móvil SOLO envía inputs; el servidor es autoritativo y nunca acepta posiciones.

export const MSG = {
  // --- Cualquier cliente -> servidor (primer mensaje obligatorio) ---
  HELLO: 'hello',        // { role: 'host' | 'pad', token?: string, drops?, why? }  (drops y why: cortes que lleva el móvil y motivo del último)

  // --- Móvil -> servidor ---
  JOIN: 'join',          // { mode: 'continue' | 'new', name?: string, cls?: string }
  INPUT: 'input',        // { seq, mx, my, attack, dodge, block, special }  (mx, my en [-1, 1])
  ELEMENT: 'element',    // { el: 'fire' | 'ice' | 'lightning' | 'earth' }
  BUY: 'buy',            // { item: 'heal' | 'maxhp' | 'sharpen' | 'phoenix' }  compra en la tienda (solo en la Hoguera)
  EMOTE: 'emote',        // { emote: 'dance' | 'taunt' | 'fart' | 'love' }  burla desde el móvil (EMOTES en content.js)
  LOCATE: 'locate',      // {}  «¿dónde estoy?»: la tele marca al jugador con un haz de luz de su color
  RETRY: 'retry',        // {}  tras perder, cualquier jugador repite la sala desde el móvil (como Enter en el PC)
  SPEND: 'spend',        // { skill: 'hp' | 'damage' | 'speed' | 'special' | 'combo:<clave>' }  gasta un punto de mejora

  // --- Pantalla del PC -> servidor ---
  PAUSE_ACTION: 'pause_action', // { action: 'restart' | 'lobby' }  menú de pausa de la tele: repetir la sala o volver al menú
  PAUSE: 'pause',        // {}  el anfitrión pulsa P: pausa o reanuda la partida
  START: 'start',        // {}  el anfitrión pulsa Enter (en el lobby empieza; tras perder, repite la sala; tras ganar, vuelve al lobby)
  INTRO_DONE: 'intro_done', // {}  la tele terminó (o saltó con Escape) la intro o la frase de la sala: llega la primera oleada
  SET_OPTION: 'set_option', // { key: 'friendlyFire' | 'extraSeat' | 'testMode', value: boolean } o { key: 'difficulty', value: 'normal' | 'dificil' | 'locura' } o { key: 'startAt', value: índice de STARTS }
  TEST: 'test',          // { cmd: 'god' | 'skip' | 'room' | 'act' | 'goto' | 'bot' | 'nobots' | 'points' | 'event', room? }  solo con el modo prueba activo
  SET_NETWORK: 'set_network', // { ip }  elige otra IP para el QR si los móviles no conectan

  // --- Servidor -> móvil ---
  WELCOME: 'welcome',    // { token, profile: {name, cls, level} | null }
  JOINED: 'joined',      // { id, colorIndex, name, cls }
  REJECTED: 'rejected',  // { reason }
  PAD_STATE: 'pad_state', // { state, hp, maxHp, down, elements }  se manda cuando cambia

  // --- Servidor -> pantalla del PC ---
  LOBBY: 'lobby',        // { url, qr, ip, ips, state, maxPlayers, options, players: [{id, name, cls, colorIndex, connected}] }
  SNAPSHOT: 'snapshot',  // { time, state, room, roomName, roomCount, doorOpen, phase, phaseTimer, wave,
                         //   players: [{ id, x, z, r, colorIndex, name, cls, connected, hp, maxHp, down, act, revive, invuln }],
                         //   enemies: [{ id, type, name, boss, x, z, r, hp, maxHp, state }],
                         //   projectiles: [{ id, x, z }], events: [{ k, ... }], roomEvent, slowmo }
  SUMMARY: 'summary',    // { result: 'gameover' | 'victory', room, players: [{ id, name, colorIndex, damage, kills, falls, revives, ... }] }

  // --- Ambos sentidos ---
  PING: 'ping',          // { c, rtt? }  el receptor responde PONG con el mismo c (el móvil cuenta en rtt lo que tarda la ida y vuelta, en ms)
  PONG: 'pong',
};

// Ojo: los datos no pueden tener un campo llamado `t` (se reserva para el tipo).
export function encode(type, data = {}) {
  return JSON.stringify({ ...data, t: type });
}

// Devuelve el mensaje o null si no es JSON válido con campo t.
export function decode(raw) {
  try {
    const msg = JSON.parse(typeof raw === 'string' ? raw : raw.toString());
    return msg && typeof msg.t === 'string' ? msg : null;
  } catch {
    return null;
  }
}
