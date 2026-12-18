// Contenido del juego: jefes, oleadas y frases. Ajusta aquí sin tocar la lógica.
// Lo usarán las fases 2 (oleadas), 4 (resumen) y 5 (jefes).

// Un jefe cada 5 oleadas. `model` es una clave de shared/models.json.
export const BOSSES = [
  {
    wave: 5,
    name: 'Huesitos el Portero',
    model: 'skeleton_boss',
    hp: 600,                 // con 1 jugador; se multiplica por scaleHp(jugadores)
    weakTo: 'fire', resists: 'ice',
    attacks: [
      { id: 'slam', name: 'Portazo', telegraphS: 1.0, desc: 'Levanta el escudo y golpea el suelo en círculo.' },
      { id: 'charge', name: 'Aquí no entras', telegraphS: 0.8, desc: 'Embiste en línea recta hacia el jugador más cercano.' },
      { id: 'summon', name: 'Lista de invitados', telegraphS: 1.5, desc: 'Llama a 3 esbirros por la puerta.' },
    ],
  },
  {
    wave: 10,
    name: 'La Archimaga de las Campanadas',
    model: 'skeleton_mage',
    hp: 900,
    weakTo: 'earth', resists: 'lightning',
    attacks: [
      { id: 'bells', name: 'Doce campanadas', telegraphS: 1.2, desc: 'Marca 12 círculos en el suelo que explotan uno tras otro.' },
      { id: 'blink', name: 'Ahora me ves', telegraphS: 0.6, desc: 'Se teletransporta junto a una pared.' },
      { id: 'ray', name: 'Rayo de uva', telegraphS: 1.0, desc: 'Rayo morado que gira despacio desde el centro.' },
    ],
  },
  {
    wave: 15,
    name: 'El Último Hueso del Año',
    model: 'skeleton_boss',
    hp: 1400,
    weakTo: 'lightning', resists: 'fire',
    attacks: [
      { id: 'spin', name: 'Remolino de confeti', telegraphS: 1.0, desc: 'Gira con la espada y te persigue 3 s.' },
      { id: 'quake', name: 'Fin de fiesta', telegraphS: 1.5, desc: 'Onda de choque desde el centro: hay que esquivar.' },
      { id: 'revive', name: 'Resaca eterna', telegraphS: 2.0, desc: 'Levanta a todos los esqueletos caídos con media vida.' },
    ],
  },
];

// Oleadas pensadas para 4 jugadores. La cantidad se escala con scaleCount().
export const WAVES = [
  { wave: 1,  minion: 4 },
  { wave: 2,  minion: 5,  berserker: 2 },
  { wave: 3,  minion: 4,  warrior: 2, archer: 1 },
  { wave: 4,  minion: 4,  warrior: 1, mage: 1, tank: 1 },
  { wave: 5,  minion: 3,  boss: true },
  { wave: 6,  minion: 4,  warrior: 2, mage: 1, berserker: 3 },
  { wave: 7,  minion: 5,  warrior: 2, mage: 1, archer: 2, tank: 1 },
  { wave: 8,  minion: 4,  warrior: 3, mage: 2, berserker: 3, tank: 1 },
  { wave: 9,  minion: 5,  warrior: 2, mage: 2, archer: 2, tank: 2 },
  { wave: 10, minion: 4,  warrior: 2, boss: true },
  { wave: 11, minion: 6,  warrior: 4, mage: 2, berserker: 4, archer: 2 },
  { wave: 12, minion: 6,  warrior: 4, mage: 3, archer: 3, tank: 2 },
  { wave: 13, minion: 5,  warrior: 5, mage: 3, berserker: 5, tank: 2 },
  { wave: 14, minion: 8,  warrior: 5, mage: 3, archer: 3, tank: 3 },
  { wave: 15, minion: 6,  warrior: 3, mage: 2, boss: true },
];

// Salas encadenadas: limpias sus oleadas, se abre la reja del norte y pasáis a la siguiente.
// `waves` son números de WAVES. `theme` decide la decoración (client-host/scene.js).
export const ROOMS = [
  { name: 'La Entrada',            theme: 'entrance', waves: [1, 2] },
  { name: 'La Cripta',             theme: 'crypt',    waves: [3, 4] },
  { name: 'La Puerta del Portero', theme: 'boss',     waves: [5] },
  { name: 'El Almacén del Tesoro', theme: 'treasure', waves: [6, 7] },
  { name: 'El Salón de las Uvas',  theme: 'newyear',  waves: [8, 9] },
  { name: 'La Torre de la Maga',   theme: 'boss',     waves: [10] },
  { name: 'Las Catacumbas',        theme: 'crypt',    waves: [11, 12] },
  { name: 'La Antesala',           theme: 'treasure', waves: [13, 14] },
  { name: 'El Fin de Año',         theme: 'newyear',  waves: [15] },
];

// Escalado con los jugadores conectados (1 a MAX_PLAYERS). 4 jugadores = 1.
export const scaleCount = (players) => 0.5 + players * 0.125;
export const scaleHp = (players) => 0.6 + players * 0.25;

// Frases que salen en la tele (máximo ~40 caracteres). {name} = nombre del jugador.
export const LINES = {
  fall: [
    '{name} se ha tumbado un ratito',
    '{name} ha pedido la cuenta',
    '{name} necesita un abrazo (y un aliado)',
    'A {name} se le acabó la batería',
    '{name} está viendo pasar su vida',
    '{name}: modo alfombra activado',
    '{name} se ha quedado en el suelo… otra vez',
    '¡Que alguien levante a {name}!',
    '{name} ha tropezado con un hueso',
    '{name} pide pausa para las uvas',
  ],
  revive: [
    '{name} vuelve a la fiesta',
    '¡{name} ha resucitado! Los esqueletos, celosos',
    '{name}: segunda ronda',
    'Amistad 1, esqueletos 0',
    '{name} está de vuelta y con ganas',
  ],
  boss: [
    'Algo grande baja por las escaleras…',
    'Los huesos tiemblan. Viene el jefe',
    'Se apagan las antorchas. Mala señal',
    'Quedan pocas campanadas para el jefe',
    '¡Jefe a la vista! Juntaos',
  ],
  waveStart: [
    'Oleada {n}. Huele a polvo de hueso',
    'Oleada {n}: más esqueletos, más fiesta',
    'Oleada {n}. Nadie se va a casa todavía',
  ],
};

// Títulos del resumen final. `stat` lo calculará el servidor en la Fase 4.
export const AWARDS = [
  { stat: 'damage',        title: 'Picadora de huesos' },
  { stat: 'kills',         title: 'Coleccionista de calaveras' },
  { stat: 'revives',       title: 'Alma de la fiesta' },
  { stat: 'falls',         title: 'Amante del suelo' },
  { stat: 'friendlyFire',  title: 'Más daño a sus amigos' },
  { stat: 'combos',        title: 'Químico loco' },
  { stat: 'blocks',        title: 'Muro de carga' },
  { stat: 'dodges',        title: 'Escurridizo' },
];
