// Contenido del juego: jefes, oleadas y frases. Ajusta aquí sin tocar la lógica.

// Un jefe cada 5 oleadas. `model` es una clave de ENEMIES (shared/config.js) y de shared/models.json.
// `attacks` son claves de ABILITIES (abajo). A mitad de vida entra en la fase 2: dice `phaseLine`,
// va más rápido y ataca más a menudo; los ataques de `phase2Attacks` solo los usa entonces.
// `weakTo`: los combos con ese elemento le hacen el doble. `resists`: la mitad.
export const BOSSES = [
  {
    wave: 5,
    name: 'Huesitos el Portero',
    title: 'Guardián de la Cripta y de la lista de invitados',   // sale en la presentación
    model: 'boss_porter',
    hp: 900,                 // con 1 jugador; se multiplica por scaleHp(jugadores)
    weakTo: 'fire', resists: 'ice',
    attackEvery: 4.5,        // segundos entre ataques especiales (fase 1); el primero llega a los 2,5 s
    attacks: ['slam', 'charge'],
    phase2Attacks: ['summon'],
    phaseLine: '¡Sin invitación no se pasa! ¡Seguridad!',
  },
  {
    wave: 10,
    name: 'La Archimaga de las Campanadas',
    title: 'Señora del Reloj de Medianoche',
    model: 'boss_archmage',
    hp: 1300,
    weakTo: 'earth', resists: 'lightning',
    attackEvery: 4,
    attacks: ['bells', 'ray'],
    phase2Attacks: ['blink'],
    phaseLine: '¡Aún quedan campanadas, mortales!',
  },
  {
    // Jefe sorpresa en las cocinas: un dragón que se ha zampado las uvas.
    wave: 12,
    name: 'Tragauvas el Dragón',
    title: 'Se ha zampado las uvas de la cocina',
    model: 'boss_dragon',
    hp: 1500,
    attackEvery: 3.8,
    attacks: ['breath', 'dive'],
    phase2Attacks: ['embers', 'slimes'],
    phaseLine: '¡Me sientan fatal las uvas! ¡BUUURP!',
  },
  {
    wave: 15,
    name: 'El Último Hueso del Año',
    title: 'Rey de la Resaca Eterna',
    model: 'boss_final',
    hp: 2000,
    weakTo: 'lightning', resists: 'fire',
    attackEvery: 4,
    attacks: ['spin', 'quake'],
    phase2Attacks: ['revive'],
    phaseLine: '¡Este año no se acaba sin mí!',
  },
];

// Ataques especiales de jefes y élites. Todos avisan antes con una zona roja en el suelo
// que se va llenando durante `telegraphS` segundos.
export const ABILITIES = {
  // Huesitos el Portero
  slam:   { name: 'Portazo',            telegraphS: 1.0, damage: 25, radius: 3.5 },                 // círculo alrededor
  charge: { name: 'Aquí no entras',     telegraphS: 0.8, damage: 30, length: 9, width: 1.8 },       // embestida en línea
  summon: { name: 'Lista de invitados', telegraphS: 1.5, count: 3, enemy: 'skeleton_minion' },      // llama esbirros
  // La Archimaga
  bells:  { name: 'Doce campanadas',    telegraphS: 1.2, damage: 20, radius: 1.6, count: 12, stepS: 0.18 },
  ray:    { name: 'Rayo de uva',        telegraphS: 1.0, damage: 22, length: 13, width: 1.2, spreadDeg: 25 },
  blink:  { name: 'Ahora me ves',       telegraphS: 0.6, minDist: 6, maxDist: 9 },                 // se teletransporta
  // El Último Hueso del Año
  spin:   { name: 'Remolino de confeti', telegraphS: 1.0, damage: 12, radius: 2.3, durationS: 3, tickS: 0.5, speed: 3.4 },
  quake:  { name: 'Fin de fiesta',      telegraphS: 1.5, damage: 30, radius: 15 },                  // toda la sala: esquiva o bloquea
  revive: { name: 'Resaca eterna',      telegraphS: 2.0, count: 4, hpFactor: 0.5 },                 // levanta caídos
  // Tragauvas el Dragón. `as`: usa el mismo funcionamiento que ese otro ataque (server/abilities.js).
  breath: { name: 'Aliento de cava',    as: 'ray',    telegraphS: 1.0, damage: 24, length: 12, width: 1.6, spreadDeg: 20 },
  dive:   { name: 'Picado en plancha',  as: 'charge', telegraphS: 0.9, damage: 28, length: 10, width: 2.2 },
  embers: { name: 'Lluvia de pasas',    as: 'bells',  telegraphS: 1.1, damage: 18, radius: 1.5, count: 10, stepS: 0.15 },
  slimes: { name: 'Babas de dragón',    as: 'summon', telegraphS: 1.2, count: 2, enemy: 'slime' },
  // Esqueleto élite
  stomp:  { name: 'Pisotón',            telegraphS: 0.9, damage: 18, radius: 2.6 },
  // Esqueleto bombardero
  bomb:   { name: 'Bomba',              telegraphS: 1.1, damage: 16, radius: 1.6, maxDist: 9 },
  fan:    { name: 'Abanico elemental',  telegraphS: 0.7, count: 3, spreadDeg: 20, elements: ['fire', 'ice'] },
};

// Oleadas pensadas para 4 jugadores. La cantidad se escala con scaleCount().
// Cada clave es un tipo de ENEMIES (slime…) o, si no existe, skeleton_<clave> (minion → skeleton_minion).
export const WAVES = [
  { wave: 1,  minion: 4 },
  { wave: 2,  minion: 5,  berserker: 2 },
  { wave: 3,  minion: 3,  warrior: 2, archer: 1, slime: 2 },
  { wave: 4,  minion: 4,  warrior: 1, mage: 1, tank: 1, bomber: 1 },
  { wave: 5,  minion: 3,  boss: true },
  { wave: 6,  minion: 3,  warrior: 2, mage: 1, berserker: 2, ghost: 3 },
  { wave: 7,  minion: 3,  warrior: 2, mage: 1, archer: 1, tank: 1, ghost: 2, pumpkin: 1, slime: 2 },
  { wave: 8,  minion: 3,  warrior: 2, mage: 1, berserker: 2, tank: 1, pumpkin: 3 },
  { wave: 9,  minion: 4,  warrior: 2, mage: 1, archer: 1, tank: 2, elite: 1, pumpkin: 2, ghost: 2 },
  { wave: 10, minion: 4,  warrior: 2, boss: true },
  { wave: 11, minion: 5,  warrior: 3, mage: 2, berserker: 3, archer: 2, bomber: 2 },
  { wave: 12, minion: 3,  slime: 2, boss: true },
  { wave: 13, minion: 4,  warrior: 4, mage: 2, berserker: 4, tank: 2, elite: 1, bomber: 2, ghost: 2, slime: 3 },
  { wave: 14, minion: 6,  warrior: 4, mage: 2, archer: 2, tank: 3, elite: 2, bomber: 3, pumpkin: 2, ghost: 2 },
  { wave: 15, minion: 6,  warrior: 3, mage: 2, boss: true },
];

// Salas encadenadas: limpias sus oleadas, se abre la reja del norte y pasáis a la siguiente.
// `waves` son números de WAVES. `biome` es la zona (suelo, muros, luz) y `theme` la decoración
// de la sala (client-host/scene.js).
export const ROOMS = [
  // Zona 1: las mazmorras
  { name: 'La Entrada',                biome: 'dungeon',   theme: 'entrance', waves: [1, 2] },
  { name: 'La Cripta',                 biome: 'dungeon',   theme: 'crypt',    waves: [3, 4] },
  { name: 'La Puerta del Portero',     biome: 'dungeon',   theme: 'boss',     waves: [5] },
  // Zona 2: el cementerio del bosque (de noche)
  { name: 'El Cementerio Olvidado',    biome: 'graveyard', theme: 'cemetery', waves: [6, 7] },
  { name: 'El Huerto de las Calabazas', biome: 'graveyard', theme: 'pumpkins', waves: [8, 9] },
  { name: 'La Torre de la Maga',       biome: 'graveyard', theme: 'tower',    waves: [10] },
  // Zona 3: el castillo en fiesta
  { name: 'Las Cocinas del Castillo',  biome: 'castle',    theme: 'kitchen',  waves: [11, 12] },
  { name: 'El Salón del Banquete',     biome: 'castle',    theme: 'banquet',  waves: [13, 14] },
  { name: 'El Fin de Año',             biome: 'castle',    theme: 'newyear',  waves: [15] },
];

// Historia en tono de humor que enlaza las salas (sale en la tele).
// intro: carteles al empezar desde la sala 1. rooms: lo que dice el narrador al entrar en cada sala
// (mismo orden que ROOMS). bossIntro: lo que suelta cada jefe al aparecer (por nombre).
export const STORY = {
  title: 'La Noche de las Uvas Robadas',
  // La intro va al ritmo de la voz; el servidor espera como mucho introMaxS (o hasta que la tele avisa
  // de que ha terminado o se ha saltado con Escape).
  introMaxS: 60,
  // Imagen de cada cartel (en assets/ui/). Si no existe, sale el fondo con un dibujo de emojis.
  introImages: ['intro-1.jpg', 'intro-2.jpg', 'intro-3.jpg', 'intro-4.jpg'],
  introEmoji: ['🕛🎆', '💀🍇💨', '📅😱', '⚔️🍾'],
  intro: [
    '31 de diciembre. Faltan unas horas para las campanadas…',
    '…y un ejército de esqueletos ha robado TODAS las uvas del reino.',
    'Sin uvas no hay año nuevo: os quedaríais en este año para siempre. Y en lunes.',
    'Coged la espada. El cava no se va a enfriar solo.',
  ],
  rooms: [
    'Las mazmorras huelen a humedad y a calcetín de esqueleto.',
    'Aquí descansaban los muertos. Descansaban, en pasado.',
    'Para salir hay que pasar por la puerta. Y la puerta tiene portero.',
    'Por fin aire libre. Lástima que sea un cementerio.',
    'Alguien se ha equivocado de fiesta y ha montado Halloween. Ha sido un esqueleto.',
    'En esa torre vive la Archimaga, la que convierte las uvas en pasas.',
    'Huele a cordero asado. Los esqueletos no pueden comer, pero lo intentan.',
    'Mesas puestas, cuñados esqueleto y ni una uva a la vista.',
    'Quedan minutos para las doce. El Último Hueso tiene las uvas.',
  ],
  bossIntro: {
    'Huesitos el Portero': 'Con esas zapatillas no entráis. Fiesta privada.',
    'La Archimaga de las Campanadas': 'Doce uvas, doce pasas. ¡Ja, ja, ja!',
    'Tragauvas el Dragón': '¿Uvas? ¿Qué uvas? Yo no he visto ninguna uva. ¡Burp!',
    'El Último Hueso del Año': 'Sin campanadas, la fiesta no acaba nunca. ¡Resaca eterna!',
  },
  victory: 'Recuperáis las uvas a las 23:59 y os las coméis a la vez, sin atragantaros. Casi. ¡Feliz año nuevo!',
  gameover: [
    'Los esqueletos se comen vuestras uvas. Se les caen por las costillas, pero se las comen.',
    'Este año empezará sin vosotros. Y sin uvas.',
    'Tranquilos: los esqueletos tampoco saben contar hasta doce.',
  ],
};

// Escalado con los jugadores conectados (1 a MAX_PLAYERS). 4 jugadores = 1.
export const scaleCount = (players) => 0.5 + players * 0.18;      // 4 jugadores ≈ 1,2; 7 ≈ 1,75
export const scaleHp = (players) => 0.6 + players * 0.25;          // vida de los jefes
export const scaleEnemyHp = (players) => 1 + (players - 1) * 0.12; // vida del resto (7 jugadores = ×1,7)

// Dificultad que se elige en el lobby: multiplica cuántos salen, su vida y su daño.
// Ajustada tras la primera prueba real (19 dic): con dos jugadores, Normal era «un paseo».
export const DIFFICULTIES = {
  normal:  { label: 'Normal',  count: 1.3, hp: 1.3, dmg: 1.3 },
  dificil: { label: 'Difícil', count: 1.7, hp: 1.6, dmg: 1.6 },
  locura:  { label: 'Locura',  count: 2.1, hp: 2,   dmg: 2 },
};

// Frases que salen en la tele (máximo 40 caracteres). {name} = nombre del jugador. Sale una al azar.
export const LINES = {
  fall: [
    '{name} ha besado el suelo con lengua',
    '{name} se ha echado la siesta',
    '{name}: muerto, pero mono',
    '{name} necesita un boca a boca',
    'A {name} le han dado hasta en el DNI',
    '{name} ha pedido un Uber al más allá',
    '{name}: ni las uvas te salvan',
    '{name} está mirando el techo',
    'RIP {name}. Bueno, casi',
    '{name} está en posición horizontal',
    '{name} cae como el cava: a la primera',
    '{name}, ¿otra vez en el suelo, cariño?',
    '{name} ha tropezado con su ego',
    'A {name} se le ha bajado todo',
    '{name} se ha quedado frito',
    '{name}: modo fiambre activado',
    '{name} pide auxilio y un cubata',
    'Los esqueletos se descojonan de {name}',
    '{name} lo ha dado todo. Literalmente',
    '{name} ha durado menos que un gatillazo',
  ],
  revive: [
    '{name} resucita sin pasar por misa',
    '{name} vuelve. Con resaca, pero vuelve',
    '{name}: segunda vida, mismas malas ideas',
    'Alguien ha reiniciado a {name}',
    '{name} vuelve del más allá sin regalos',
    '{name} vive. Los huesos, mosqueados',
    '{name}, levanta que no es domingo',
    'Boca a boca con éxito. Qué intimidad',
    '{name} ha vuelto y huele a muerto',
    '{name} se levanta con la moral dura',
  ],
  phase2: [
    '¡Ahora sí que se ha enfadado!',
    'El jefe se quita la chaqueta…',
  ],
  boss: [
    'Llega el jefe. Y no trae aguinaldo',
    '¡Jefe a la vista! Apretad el culo',
    'Se acabó el aperitivo: llega el plato',
    'El jefe no ha dormido la siesta',
    'Viene más cabreado que un lunes',
    'Que alguien llame a mamá: viene el jefe',
    'El jefe huele a miedo. Al vuestro',
    'Este no se va con cuatro hostias',
    'Jefe nuevo, mismas ganas de morir',
    'Solo quiere un abrazo. Muy fuerte',
  ],
  waveStart: [
    'Oleada {n}. Huele a polvo de hueso',
    'Oleada {n}: más esqueletos, más fiesta',
    'Oleada {n}. Nadie se va a casa todavía',
  ],
};

// Títulos del resumen final: se lo lleva quien tenga más de ese `stat` (ver summary() en server/game.js).
export const AWARDS = [
  { stat: 'damage',        title: 'Picadora de huesos' },
  { stat: 'kills',         title: 'Asesino en serie navideño' },
  { stat: 'revives',       title: 'El boca a boca más rápido' },
  { stat: 'falls',         title: 'Alfombra oficial de la mazmorra' },
  { stat: 'friendlyFire',  title: 'Más daño a sus amigos' },
  { stat: 'combos',        title: 'Químico loco de la noche' },
  { stat: 'blocks',        title: 'Muro de carga (y de bar)' },
  { stat: 'dodges',        title: 'Escurridizo como jabón en la ducha' },
  { stat: 'xp',            title: 'Empollón de la experiencia' },
  { stat: 'level',         title: 'El más viejo del lugar (más nivel)' },
  { stat: 'coins',         title: 'Rata de las monedas' },
  { stat: 'bestChain',     title: 'Pulgar de acero (mejor racha)' },
];

// Eventos sorpresa: al entrar en una sala sin jefe (desde la segunda) puede tocar uno.
// `chance`: probabilidad de que haya evento. Cada uno sale anunciado en la tele (y con voz).
export const ROOM_EVENTS = {
  chance: 0.5,
  fromRoom: 1,
  list: {
    blackout: { name: '¡Apagón!',             text: 'Alguien ha tocado los plomos. Solo se ve cerca de las antorchas.', dim: 0.1 },
    ice:      { name: 'Suelo de hielo',       text: 'Se ha derramado el cava y se ha congelado. Cuidado, que resbala.', grip: 2.2 },
    confetti: { name: 'Lluvia de confeti',    text: 'Hoy se tira la casa por la ventana: monedas dobles.', coinMult: 2 },
    drunk:    { name: 'Esqueletos de fiesta', text: 'Los esqueletos han empezado a brindar antes de tiempo. Van haciendo eses.', wobble: 1.1, speedFactor: 0.85 },
  },
};

// Burlas desde el móvil: emoji del bocadillo, animación y sonido en la tele.
export const EMOTES = {
  cooldownS: 1.5,
  list: {
    dance: { emoji: '💃', label: 'Bailar' },
    taunt: { emoji: '😜', label: 'Burlarse' },
    fart:  { emoji: '💨', label: 'Pedo' },
    love:  { emoji: '😘', label: 'Beso' },
  },
};
