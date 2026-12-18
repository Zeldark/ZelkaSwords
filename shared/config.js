// Configuración compartida por servidor, pantalla del PC y mando del móvil.
// Cambia aquí los valores del juego: nada de números fijos repartidos por el código.

// Jugadores simultáneos. Sube a 7 si hace falta (hay 7 colores definidos).
export const MAX_PLAYERS = 6;

export const DEFAULT_PORT = 3000;

// Simulación autoritativa en el servidor y frecuencia de envío de snapshots.
export const TICK_RATE = 30;      // Hz
export const SNAPSHOT_RATE = 20;  // Hz
// Retraso de interpolación en el PC (ms). Debe ser > 1000 / SNAPSHOT_RATE.
export const INTERP_DELAY_MS = 100;

// Frecuencia a la que el móvil envía inputs (Hz) y latido mínimo si no cambian.
export const PAD_INPUT_RATE = 30;
export const PAD_HEARTBEAT_MS = 250;

// Segundos que se guarda el personaje de un móvil desconectado en la sala.
export const RECONNECT_GRACE_S = 60;

// Sala de mazmorra (unidades del mundo, centrada en el origen).
export const ARENA = { width: 24, depth: 16 };

export const PLAYER = {
  speed: 5,        // unidades por segundo
  radius: 0.5,
  maxNameLength: 12,
};

// 7 colores bien distinguibles (anillo bajo los pies y nombre encima).
export const PLAYER_COLORS = [
  { name: 'Rojo',     hex: '#e6194b' },
  { name: 'Azul',     hex: '#4363d8' },
  { name: 'Verde',    hex: '#3cb44b' },
  { name: 'Amarillo', hex: '#ffe119' },
  { name: 'Naranja',  hex: '#f58231' },
  { name: 'Morado',   hex: '#911eb4' },
  { name: 'Cian',     hex: '#42d4f4' },
];

// Clases jugables. Se pueden repetir entre jugadores.
// `tint` es el color de la cápsula provisional hasta tener los modelos KayKit.
export const CLASSES = {
  knight:    { label: 'Caballero', tint: '#b0b8c8' },
  barbarian: { label: 'Bárbaro',   tint: '#a0522d' },
  mage:      { label: 'Mago',      tint: '#6a5acd' },
  rogue:     { label: 'Pícaro',    tint: '#2f4f4f' },
};

export const ELEMENTS = {
  fire:      { label: 'Fuego', color: '#ff6a00' },
  ice:       { label: 'Hielo', color: '#7fdbff' },
  lightning: { label: 'Rayo',  color: '#ffe600' },
  earth:     { label: 'Tierra', color: '#8b5a2b' },
};
export const MAX_QUEUED_ELEMENTS = 2;

// Cámara isométrica: ángulo de la cámara alrededor del eje vertical (grados).
// El servidor lo usa para convertir el joystick (pantalla) en dirección del mundo,
// así "arriba" en el joystick siempre es "arriba" en la tele.
export const CAMERA_YAW_DEG = 45;

if (MAX_PLAYERS > PLAYER_COLORS.length) {
  throw new Error(`MAX_PLAYERS (${MAX_PLAYERS}) no puede superar los ${PLAYER_COLORS.length} colores definidos`);
}

// Convierte el joystick (x a la derecha, y hacia arriba, en [-1, 1]) en dirección del mundo (x, z).
export function stickToWorld(sx, sy) {
  const yaw = (CAMERA_YAW_DEG * Math.PI) / 180;
  // Vectores "derecha" y "arriba" de la pantalla proyectados sobre el suelo.
  const rightX = Math.cos(yaw), rightZ = -Math.sin(yaw);
  const upX = -Math.sin(yaw), upZ = -Math.cos(yaw);
  return { x: sx * rightX + sy * upX, z: sx * rightZ + sy * upZ };
}
