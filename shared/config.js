// Configuración compartida por servidor, pantalla del PC y mando del móvil.
// Cambia aquí los valores del juego: nada de números fijos repartidos por el código.

// Jugadores simultáneos por defecto. Desde el lobby del PC se puede abrir una plaza más
// (hasta MAX_PLAYERS_LIMIT, uno por color definido en PLAYER_COLORS).
export const MAX_PLAYERS = 6;
export const MAX_PLAYERS_LIMIT = 7;

export const DEFAULT_PORT = 3000;

// Simulación autoritativa en el servidor y frecuencia de envío de snapshots.
// 60 Hz: el servidor y la tele van al ritmo de una pantalla normal (cuesta menos de 1 ms por tick).
export const TICK_RATE = 60;      // Hz
export const SNAPSHOT_RATE = 60;  // Hz (la tele está en el mismo PC: no pasa por la wifi)
// Retraso de interpolación en el PC (ms). Debe ser > 1000 / SNAPSHOT_RATE más el tembleque del
// temporizador (en Windows, hasta ~16 ms).
export const INTERP_DELAY_MS = 50;
// El estado del mando (vida, cooldowns…) va por la wifi: como mucho cada estos ms.
export const PAD_STATE_MS = 33;

// Frecuencia a la que el móvil envía inputs (Hz) y latido mínimo si no cambian.
export const PAD_INPUT_RATE = 60;
export const PAD_HEARTBEAT_MS = 250;
// Si solo se mueve el joystick basta con la mitad de envíos (los botones salen al momento): menos wifi ocupada.
export const PAD_MOVE_MS = 33;
// Conexión del mando (client-pad/conexion.js). El móvil pregunta cada `pingMs` y, si pasa `deadMs` sin que
// llegue nada, abre otra conexión. `openMs`: lo que espera a que se abra. `maxQueued`: bytes sin salir a
// partir de los que no se manda más joystick (llegaría tarde). `slowMs`: respuesta que ya se avisa como floja.
export const PAD_LINK = { pingMs: 700, deadMs: 2500, openMs: 1800, retryMs: 200, retryMaxMs: 1000, maxQueued: 600, slowMs: 200 };
// En el servidor: sin noticias de un mando durante `stillMs`, su héroe se queda quieto (no sigue andando solo);
// durante `goneMs`, se da por desconectado. `maxQueued`: bytes atascados a partir de los que no se le manda más estado.
export const PAD_SILENCE = { stillMs: 900, goneMs: 4000, maxQueued: 4096 };

// Segundos que se guarda el personaje de un móvil desconectado en la sala.
export const RECONNECT_GRACE_S = 180;

// Cada sala de mazmorra (unidades del mundo). La sala k está centrada en (0, -k * ROOM_SPACING):
// las salas se encadenan hacia el norte, unidas por un pasillo detrás de la reja.
export const ARENA = { width: 24, depth: 16 };
export const ROOM_GAP = 4;                       // largo del pasillo entre salas
export const ROOM_SPACING = ARENA.depth + ROOM_GAP;
// Rezagados: si ya ha cruzado al menos la mitad del grupo, se espera `mostS` al resto y luego aparecen
// en la sala nueva. Si ha cruzado menos gente, o en la Hoguera (están comprando), se espera `fewS`.
export const STRAGGLER = { mostS: 20, fewS: 60 };
export const DOOR_HALF_WIDTH = 2;                // la reja va de x = -2 a x = 2
// Salas con medidas propias, por número de sala. `antes` y `despues`: pasillo de más al sur y al norte, para que quepan.
export const ROOM_SIZES = {
  3: { width: 21.6, depth: 21.6, round: true, antes: 2.2, despues: 3 },   // La Puerta del Portero: un 20 % más de diámetro
  8: { width: 21.6, depth: 21.6, round: true, antes: 2.2, despues: 3 },   // El Trono de Musgo: igual, y la orilla sobresale (solo aspecto)
  13: { width: 21.6, depth: 21.6, round: true, antes: 2.2, despues: 3 },   // la torre de la Archimaga
  18: { width: 21.6, depth: 21.6, round: true, antes: 2.2, despues: 3 },   // la guarida del Yeti
  23: { width: 21.6, depth: 21.6, round: true, antes: 2.2, despues: 3 },   // la verbena de Belcebú
  28: { width: 23.4, depth: 23.4, round: true, antes: 3.1, despues: 4 },   // la bodega de Tragauvas: un 30 % más
  30: { width: 23.4, depth: 23.4, round: true, antes: 5, despues: 0 },   // la Plaza de la Última Campanada; lo de alrededor llega mucho más lejos
};
export const roomCenterZ = (k) => Object.entries(ROOM_SIZES).reduce((z, [n, s]) => z - (k >= n ? s.antes : 0) - (k > n ? s.despues : 0), -k * ROOM_SPACING);
// La Hoguera es un claro pequeño en medio del camino (mismo centro, pasillos más largos).
export const CAMP_ARENA = { width: 12, depth: 8 };
// Las salas de jefe son redondas (rodeadas de un foso de lava): círculo de este diámetro.
export const BOSS_ARENA = { width: 18, depth: 18, round: true };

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
// hp: vida; damage: daño por golpe; range: alcance del arma; attackCd: segundos entre golpes.
// Cada clase ataca a su manera (attack):
//  - melee: golpe delante en un arco de arcDeg grados y alcance `range`.
//  - fireball: bola que vuela (shotSpeed) y explota al chocar, dañando en un radio `blastR`.
//  - arrow: flecha rápida que da al primero que toca (atraviesa a `pierce` más).
// `range` en los de distancia es lo lejos que llega el disparo (y hasta dónde apunta solo).
// Aguante de los de cerca (los enemigos van a por el más próximo, así que reciben el triple de golpes):
//  - armor: parte del daño de los enemigos que no les llega nunca, estén haciendo lo que estén haciendo.
//  - shieldCost: lo que gasta su escudo al parar un golpe (0.5 = la mitad; los de lejos gastan 1).
// Ninguna de las dos cuenta contra otros jugadores (fuego amigo y pelea por la uva).
// attackCd bajito a propósito: la gracia es machacar el botón.
export const CLASSES = {
  knight:    { label: 'Caballero', tint: '#b0b8c8', hp: 120, damage: 14, range: 1.7, attackCd: 0.22, attack: 'melee', arcDeg: 120, armor: 0.25, shieldCost: 0.5 },
  barbarian: { label: 'Bárbaro',   tint: '#a0522d', hp: 115, damage: 24, range: 2.2, attackCd: 0.42, attack: 'melee', arcDeg: 200, armor: 0.25, shieldCost: 0.75 },
  mage:      { label: 'Maga',      tint: '#6a5acd', hp: 85,  damage: 15, range: 11,  attackCd: 0.36, attack: 'fireball', shotSpeed: 13, blastR: 1.7 },
  rogue:     { label: 'Pícaro',    tint: '#5a2d82', hp: 90,  damage: 8,  range: 1.6, attackCd: 0.13, attack: 'melee', arcDeg: 110, armor: 0.3, shieldCost: 0.75 },   // dos dagas: el más rápido
  ranger:    { label: 'Arquero',   tint: '#2f6f3f', hp: 95,  damage: 10, range: 13,  attackCd: 0.2,  attack: 'arrow', shotSpeed: 22, pierce: 1 },
};

// Combate de los jugadores (Fase 2).
export const COMBAT = {
  attackArcDeg: 110,      // ancho del golpe delante del jugador
  attackHitDelay: 0.12,   // s desde que pulsas hasta que el golpe cuenta
  inputBufferS: 0.3,      // una pulsación se recuerda este tiempo (si aún hay enfriamiento, sale después)
  aimAssistExtra: 0.6,    // al atacar, te giras solo hacia un esqueleto a tu alcance + esto
  shotHitExtra: 0.65,     // margen extra para que una bola o flecha de jugador «toque» a alguien (antes 0,3)
  aimAssistDeg: 140,      // ...si está dentro de este ángulo hacia donde mueves el joystick
  attackMoveFactor: 0.5,  // velocidad mientras atacas
  dodgeSpeed: 15,         // unidades/s durante el esquive (eres invulnerable)
  dodgeTime: 0.2,
  dodgeCd: 0.8,
  blockReduction: 0.8,    // daño que para el escudo si el golpe viene de delante
  blockArcDeg: 150,        // (ya no se usa: el escudo es una burbuja que protege por todos lados)
  // Escudo (Defender): aguante que se gasta mientras lo mantienes y con cada golpe parado;
  // al soltar se recarga. Si llega a 0 se rompe y no puedes defenderte durante `brokenS`.
  shield: { max: 100, drainPerS: 16, hitCost: 1.2, regenPerS: 35, regenDelayS: 0.5, brokenS: 3 },
  blockMoveFactor: 0.4,
  knockback: 0.6,         // empujón a un esqueleto golpeado
  reviveRange: 1.6,       // distancia para revivir a un aliado
  reviveTime: 3,          // segundos al lado del caído
  reviveHpFactor: 0.5,    // vuelve con la mitad de vida
  friendlyFireFactor: 0.5,
  respawnInvulnS: 1.5,    // invulnerable al revivir o al empezar oleada
};

// Esqueletos. radius: tamaño para chocar; range: alcance; windup: aviso antes del golpe.
export const ENEMIES = {
  skeleton_minion:  { hp: 30,  speed: 2.8, damage: 8,  range: 1.3, windup: 0.5, cooldown: 1.2, radius: 0.45, xp: 5 },
  skeleton_warrior: { hp: 75,  speed: 2.1, damage: 15, range: 1.5, windup: 0.7, cooldown: 1.6, radius: 0.55, xp: 12 },
  // Mago elemental: sus bolas queman (fuego) o ralentizan (hielo) al jugador.
  skeleton_mage:    { hp: 40,  speed: 2.0, damage: 10, range: 8,   windup: 0.9, cooldown: 2.4, radius: 0.45, xp: 10,
                      ranged: true, keepDistance: 5.5, projectileSpeed: 7, elements: ['fire', 'ice'] },
  // Berserker: rápido, golpea seguido y aguanta poco.
  skeleton_berserker: { hp: 22, speed: 4.2, damage: 6, range: 1.2, windup: 0.3, cooldown: 0.6, radius: 0.4, xp: 6 },
  // Tanque: escudo grande que para casi todo lo que le llega de frente
  // (hay que rodearlo o usar combos elementales, que lo atraviesan).
  skeleton_tank:    { hp: 110, speed: 1.6, damage: 18, range: 1.6, windup: 0.9, cooldown: 2.0, radius: 0.6, xp: 15,
                      shield: { arcDeg: 120, reduction: 0.85 } },
  // Arquero: se queda lejos y dispara virotes rápidos.
  skeleton_archer:  { hp: 30,  speed: 2.5, damage: 8,  range: 10,  windup: 0.7, cooldown: 2.0, radius: 0.45, xp: 8,
                      ranged: true, keepDistance: 7.5, projectileSpeed: 12, projectile: 'arrow' },
  // Élite: grande, pega fuerte y cada `abilityEvery` s usa una habilidad de ABILITIES (shared/content.js).
  skeleton_elite:   { hp: 200, speed: 2.4, damage: 20, range: 1.8, windup: 0.6, cooldown: 1.4, radius: 0.65, xp: 35,
                      abilities: ['stomp', 'fan'], abilityEvery: 5 },
  // Bombardero: se queda a distancia y lanza bombas (zona roja que explota al caer).
  skeleton_bomber:  { hp: 35,  speed: 2.4, damage: 6,  range: 1.2, windup: 0.5, cooldown: 1.5, radius: 0.45, xp: 10,
                      keepDistance: 6.5, abilities: ['bomb'], abilityEvery: 3 },
  // Calabacero (cementerio): cabeza de calabaza que escupe semillas ardientes.
  skeleton_pumpkin: { hp: 45,  speed: 2.2, damage: 9,  range: 8,   windup: 0.6, cooldown: 1.8, radius: 0.5, xp: 10,
                      ranged: true, keepDistance: 5, projectileSpeed: 9, elements: ['fire'], projectile: 'seed' },
  // Fantasma: rápido, atraviesa las cajas y cada poco se vuelve etéreo (no se le puede dañar).
  skeleton_ghost:   { hp: 28,  speed: 3.4, damage: 9,  range: 1.3, windup: 0.4, cooldown: 1.0, radius: 0.42, xp: 9,
                      ghost: { solidS: 2.6, etherealS: 1.4 } },
  // Limos (Cute Animated Monsters): saltan hacia ti y muerden. El grande se parte en `split.count` pequeños.
  slime:            { hp: 45,  speed: 2.2, damage: 10, range: 1.2, windup: 0.45, cooldown: 1.3, radius: 0.55, xp: 6,
                      split: { into: 'slime_small', count: 2 } },
  slime_small:      { hp: 14,  speed: 3.3, damage: 5,  range: 1.0, windup: 0.35, cooldown: 1.0, radius: 0.35, xp: 2 },
  // Kamikaze (Petardo): corre hacia el héroe más cercano y, al tocarlo, enciende la mecha:
  // sale una zona roja que le sigue y a los `fuse.s` segundos explota (daña a jugadores y esqueletos).
  // Si lo matas antes, no explota.
  kamikaze:         { hp: 26,  speed: 4.4, damage: 0,  range: 1.0, windup: 0,    cooldown: 0,   radius: 0.45, xp: 8,
                      fuse: { s: 2, radius: 2.6, damage: 32, enemyDamage: 40, speedFactor: 0.55 } },
  // Calavera voladora: rápida, revolotea en zigzag y esquiva muchos golpes (`evade`, probabilidad;
  // las áreas como meteoros o torbellinos la esquivan la mitad de veces).
  // Bichos (gallinas, gatos, perros, setas y limos de colores): rápidos y mordedores.
  critter:          { hp: 32,  speed: 3.0, damage: 8,  range: 1.2, windup: 0.4,  cooldown: 1.1, radius: 0.45, xp: 6 },
  bat:              { hp: 24,  speed: 3.6, damage: 7,  range: 1.3, windup: 0.35, cooldown: 1.0, radius: 0.4, xp: 9,
                      evade: 0.45, flying: true },
  // Jefes: cuerpo y golpe normal. Sus ataques especiales y su vida están en BOSSES (shared/content.js).
  skeleton_boss:    { hp: 600, speed: 2.3, damage: 25, range: 2.3, windup: 1.0, cooldown: 1.8, radius: 1.0, xp: 80 },
  boss_dragon:      { hp: 900, speed: 3.0, damage: 20, range: 2.6, windup: 0.8, cooldown: 1.6, radius: 1.43, xp: 90 },
  boss_porter:      { hp: 600, speed: 2.3, damage: 25, range: 2.3, windup: 1.0, cooldown: 1.8, radius: 1.3, xp: 80 },
  boss_archmage:    { hp: 900, speed: 2.4, damage: 14, range: 9,   windup: 0.8, cooldown: 1.6, radius: 1.3, xp: 100,
                      ranged: true, keepDistance: 6, projectileSpeed: 8, elements: ['fire', 'ice'] },
  boss_mushroom:    { hp: 800, speed: 2.4, damage: 22, range: 2.4, windup: 0.9, cooldown: 1.7, radius: 1.3, xp: 90 },
  boss_yeti:        { hp: 1000, speed: 2.8, damage: 26, range: 2.5, windup: 0.9, cooldown: 1.6, radius: 1.43, xp: 110 },
  boss_demon:       { hp: 1000, speed: 2.6, damage: 13, range: 9,   windup: 0.8, cooldown: 1.5, radius: 1.3, xp: 120,
                      ranged: true, keepDistance: 5, projectileSpeed: 9, elements: ['fire'] },
  boss_final:       { hp: 1400, speed: 2.5, damage: 30, range: 2.6, windup: 0.9, cooldown: 1.6, radius: 1.56, xp: 150 },
  // Formas 2 y 3 del jefazo (ver `forms` en content.js): más rápido y pega más en cada una.
  boss_final_king:  { hp: 1400, speed: 2.8, damage: 34, range: 2.6, windup: 0.8, cooldown: 1.4, radius: 1.56, xp: 150 },
  boss_final_demon: { hp: 1400, speed: 3.2, damage: 38, range: 2.8, windup: 0.7, cooldown: 1.2, radius: 1.69, xp: 150 },
};

export const WAVE = {
  firstDelayS: 3,         // tras pulsar Enter
  intermissionS: 2,       // descanso entre oleadas (lo justo para colocarse)
  // Al entrar en una sala, la primera oleada espera a que el narrador acabe de hablar
  // (como mucho talkMaxS) y llega afterTalkS segundos después.
  talkMaxS: 16,
  afterTalkS: 2,
  spawnEveryS: 0.6,       // un esqueleto cada…
  maxAlive: 24,           // tope de esqueletos a la vez (rendimiento)
  // Los enemigos salen en sitios al azar de la sala, como mínimo a esta distancia de los jugadores.
  spawnMinDist: 6,
};

// Enemigos gigantes: cada enemigo normal tiene `chance` de salir más grande, con más vida,
// más daño, sin retroceso al golpearle y más XP al matarlo.
export const BIG_ENEMY = { chance: 0.2, hp: 2.2, damage: 1.3, xp: 2.5, scale: 1.45 };

// Estados que los magos elementales ponen a los jugadores.
export const PLAYER_STATUS = {
  fire: { burn: 3, burnDps: 3 },      // quemado: 3 s a 3 de daño por segundo
  ice:  { slow: 2.5, slowFactor: 0.4 }, // lento: 2,5 s al 60 % de velocidad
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

if (MAX_PLAYERS > MAX_PLAYERS_LIMIT || MAX_PLAYERS_LIMIT > PLAYER_COLORS.length) {
  throw new Error(`MAX_PLAYERS (${MAX_PLAYERS}) y MAX_PLAYERS_LIMIT (${MAX_PLAYERS_LIMIT}) no pueden superar los ${PLAYER_COLORS.length} colores definidos`);
}

// Convierte el joystick (x a la derecha, y hacia arriba, en [-1, 1]) en dirección del mundo (x, z).
export function stickToWorld(sx, sy) {
  const yaw = (CAMERA_YAW_DEG * Math.PI) / 180;
  // Vectores "derecha" y "arriba" de la pantalla proyectados sobre el suelo.
  const rightX = Math.cos(yaw), rightZ = -Math.sin(yaw);
  const upX = -Math.sin(yaw), upZ = -Math.cos(yaw);
  return { x: sx * rightX + sy * upX, z: sx * rightZ + sy * upZ };
}

// ---------- Botín, cajas y racha de golpes ----------
// Lo que sueltan los esqueletos y las cajas/barriles, y lo que hace cada cosa al cogerla.
export const LOOT = {
  pickupRadius: 1.0,     // distancia para coger un objeto al pasar
  lifeS: 15,             // segundos antes de desaparecer del suelo
  // Probabilidad de cada objeto al morir un esqueleto normal (se tira una vez por objeto).
  // `heart` es el orbe verde de vida: pequeño, frecuente y vuela hacia quien lo necesita.
  enemyDrops: { heart: 0.18, coin: 0.35, potion: 0.04, rage: 0.03, haste: 0.03, shield: 0.025 },
  // La moneda de los esqueletos está pensada para este número de jugadores; con más, sale menos.
  coinRefPlayers: 2,
  bossDrops: { heart: 4, coin: 12, potion: 1, rage: 1 },   // cantidades fijas al morir un jefe
  potionHeal: 0.35,      // fracción de la vida máxima
  heartHeal: 0.06,       // lo que cura cada orbe (fracción de la vida máxima)
  heartMagnet: 3.5,      // a esta distancia el orbe vuela hacia un jugador herido
  heartSpeed: 9,
  roomClearHeal: 0.15,   // al limpiar una sala, todos recuperan esto
  buffs: {
    rage:   { label: 'Furia',      durationS: 8, damageMult: 2 },
    haste:  { label: 'Prisa',      durationS: 8, speedMult: 1.45 },
    shield: { label: 'Escudo',     durationS: 6 },
  },
  // Cajas y barriles que se rompen de un golpe y siempre llevan algo dentro.
  breakables: { perRoom: 5, radius: 0.55, contents: { coin: 0.45, potion: 0.15, rage: 0.15, haste: 0.15, shield: 0.1 } },
};

// Presentación del jefe: surge del suelo en el centro de la sala, la cámara se acerca y nadie
// (ni él ni sus esbirros) ataca durante estos segundos.
export const BOSS_INTRO_S = 4;
// Transformación del jefazo entre formas: estos segundos el juego entero se para (nadie se mueve, ataca ni
// recibe daño) mientras él evoluciona y la plaza cambia.
export const BOSS_EVOLVE_S = 5.5;
export const TRANCE_INVULN_S = 1.5;  // al soltarse, un respiro sin daño
export const BOSS_PUSH_R = 4.5;     // al surgir, aparta hasta aquí a los que estén en el centro

// ---------- Trampas ----------
// Barriles explosivos (se rompen como las cajas y explotan: dañan a esqueletos y jugadores)
// y pinchos que salen del suelo cada cierto tiempo (avisan temblando antes de salir).
export const TRAPS = {
  kegsPerRoom: 2, kegRadius: 2.8, kegDamage: 45, kegPlayerFactor: 0.35,
  spikesFromRoom: 1,          // índice de sala desde la que hay pinchos (0 = la primera)
  spikesPerRoom: 2, spikeHalf: 1, spikeDamage: 14,
  downS: 2.6, warnS: 0.8, upS: 1.0,   // ciclo: escondidos → avisan → fuera
};

// ---------- Tienda del mercader ----------
// Solo abre en la Hoguera (después de cada jefe). Se paga con las monedas del grupo.
// Todo lo que se compra dura hasta la próxima Hoguera; allí se pierde lo que quede.
export const SHOP = {
  heal:    { label: 'Poción de bolsillo',   desc: 'Te la bebes solo al bajar del 25 % de vida (máx. 2)', price: 8 },
  maxhp:   { label: 'Corazón de hierro',    desc: '+30 de vida máxima hasta la próxima hoguera', price: 18, hp: 30 },
  sharpen: { label: 'Piedra de afilar',     desc: '+25 % de daño hasta la próxima hoguera',     price: 22, damage: 0.25 },
  phoenix: { label: 'Pluma de fénix',       desc: 'Si caes, te levantas solo con media vida (una vez)', price: 28 },
};
export const SHOP_HEAL = 0.6;            // lo que cura la poción de bolsillo
export const POTION = { max: 2, below: 0.25 };   // cuántas se llevan y a qué vida se beben solas

// Racha: golpes seguidos sin parar más de `windowS`. Cada `xpEvery` golpes da `xp` al acabar.
export const CHAIN = { windowS: 2.2, xpEvery: 5, xp: 3, announceEvery: 5 };

// ---------- Cámara lenta al caer un jefe ----------
// Durante `durationS` segundos de verdad, todo el juego va a `factor` de velocidad.
export const SLOWMO = { durationS: 2.2, factor: 0.25 };

// ---------- Pelea por la última uva ----------
// Tras el último jefe, si hay 2 o más jugadores: todos contra todos. Gana el último en pie
// o, si se acaba el tiempo, el que más vida (en %) conserve.
export const FINALE = { durationS: 40, damageFactor: 0.6, startInvulnS: 1, minPlayers: 2,
  introS: 4 }   // presentación («TODOS CONTRA TODOS»): nadie se mueve hasta que acaba;

// ---------- Volumen ----------
// De 0 a 1. Cada canción lleva el suyo porque no están grabadas igual de fuertes.
export const AUDIO = {
  music: { lobby: 0.8, camp: 0.95, battle: 0.7, boss: 0.9, final: 0.72, last: 0.6, victory: 0.75 },
  duck: 0.2,                 // a qué parte de su volumen baja la música mientras alguien habla
  // Los golpes de la pelea suenan más flojos que el resto de efectos, y el mismo no se repite antes de `gapMs`
  // (con seis pegando a la vez se amontonaban y solo se oían espadazos).
  combat: { swing: 0.35, hit: 0.4, block: 0.45, dodge: 0.45, enemyDeath: 0.55 }, gapMs: 90,
};
