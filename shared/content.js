import { ARENA, CAMP_ARENA, BOSS_ARENA, ROOM_SIZES } from './config.js';
// Contenido del juego: jefes, oleadas y frases. Ajusta aquí sin tocar la lógica.

// Jefes: uno al final de cada acto y el jefazo final. `act` es el acto (0 a 5; 6 = jefazo final).
// `model` es una clave de ENEMIES (shared/config.js) y de shared/models.json.
// `attacks` son claves de ABILITIES (abajo). A mitad de vida entra en la fase 2: dice `phaseLine`,
// va más rápido y ataca más a menudo; los ataques de `phase2Attacks` solo los usa entonces.
// `wave` se calcula solo (más abajo) a partir de las salas.
export const BOSSES = [
  {
    act: 0,
    name: 'Huesitos el Portero',
    title: 'Guardián de la Cripta y de la lista de invitados',   // sale en la presentación
    model: 'boss_porter',
    hp: 3200,                // con 1 jugador; se multiplica por scaleHp(jugadores)
    attackEvery: 4.5,        // segundos entre ataques especiales (fase 1); el primero llega a los 2,5 s
    attacks: ['slam', 'charge', 'cross'],
    phase2Attacks: ['summon'],
    phaseLine: '¡Sin invitación no se pasa! ¡Seguridad!',
  },
  {
    act: 1,
    name: 'El Rey Champiñón',
    title: 'Se comió una seta que no era y ahora manda en el bosque',
    model: 'boss_mushroom',
    hp: 4400,
    attackEvery: 4.2,
    attacks: ['bellyflop', 'spores', 'donut'],
    phase2Attacks: ['mushrooms'],
    phaseLine: '¡Esto no es un hongo, es un estilo de vida!',
  },
  {
    act: 2,
    name: 'La Archimaga de las Campanadas',
    title: 'Señora del Reloj de Medianoche',
    model: 'boss_archmage',
    hp: 5600,
    attackEvery: 4,
    attacks: ['bells', 'ray', 'clock'],
    // Además de sus ataques, cada tantos segundos se teletransporta (más a menudo con media vida), a una distancia
    // [mín, máx] del jugador más cercano, y al aparecer se queda quieta un momento.
    teleportEvery: 6, teleportDist: [3.5, 7], teleportRestS: 1.2,
    phaseLine: '¡Aún quedan campanadas, mortales!',
  },
  {
    act: 3,
    name: 'El Yeti Cuñado',
    title: 'Sabe más que tú de todo, sobre todo de nieve',
    model: 'boss_yeti',
    hp: 7000,
    attackEvery: 3.9,
    attacks: ['snowcharge', 'avalanche', 'waves'],
    phase2Attacks: ['blizzard'],
    phaseLine: '¡Yo esto lo arreglaba en dos días!',
  },
  {
    act: 4,
    name: 'Belcebú del Cotillón',
    title: 'Organizador de fiestas del inframundo',
    model: 'boss_demon',
    hp: 7600,
    attackEvery: 4.4,
    attacks: ['hellrain', 'infernoray', 'checker'],
    phase2Attacks: ['blink', 'imps'],
    phaseLine: '¡Que alguien suba la calefacción!',
  },
  {
    act: 5,
    name: 'Tragauvas la Dragona',
    title: 'Se ha zampado las uvas de la cocina',
    model: 'boss_dragon',
    hp: 9800,
    attackEvery: 3.5,
    attacks: ['breath', 'dive', 'puddles'],
    phase2Attacks: ['embers', 'slimes'],
    phaseLine: '¡Me sientan fatal las uvas! ¡BUUURP!',
  },
  {
    act: 6,
    name: 'El Último Hueso del Año',
    title: 'Rey de la Resaca Eterna',
    model: 'boss_final',
    hp: 6300,                // vida de cada forma (ver `forms`)
    attackEvery: 3.5,
    attacks: ['spin', 'quake', 'charge', 'refuge'],
    phase2Attacks: ['bells', 'revive'],
    phaseLine: '¡Este año no se acaba sin mí!',
    // Tres formas: cuando se le acaba la vida se transforma en otro modelo, con más ataques y la
    // barra llena otra vez (`hp` multiplica la vida de la primera forma). Sustituye a la fase 2.
    forms: [
      { hp: 1.1, model: 'boss_final_king', name: 'El Rey de la Resaca', attacks: ['bells', 'revive', 'cross', 'donut'],
        line: '¿Creíais que era solo un hueso? ¡Soy el REY de la resaca!' },
      { hp: 1.25, model: 'boss_final_demon', name: 'El Demonio de las Doce', attacks: ['bells', 'revive', 'ray', 'summon', 'clock', 'checker'],
        line: '¡Se acabó la broma! ¡Que suenen las doce… en vuestro funeral!' },
    ],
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
  // Tragauvas la Dragona. `as`: usa el mismo funcionamiento que ese otro ataque (server/abilities.js).
  breath: { name: 'Aliento de cava',    as: 'ray',    telegraphS: 1.0, damage: 24, length: 12, width: 1.6, spreadDeg: 20 },
  dive:   { name: 'Picado en plancha',  as: 'charge', telegraphS: 0.9, damage: 28, length: 10, width: 2.2 },
  embers: { name: 'Lluvia de pasas',    as: 'bells',  telegraphS: 1.1, damage: 18, radius: 1.5, count: 10, stepS: 0.15 },
  slimes: { name: 'Babas de dragón',    as: 'summon', telegraphS: 1.2, count: 2, enemy: 'slime' },
  // El Rey Champiñón
  bellyflop: { name: 'Panzazo real',      as: 'slam',   telegraphS: 1.0, damage: 26, radius: 3.8 },
  spores:    { name: 'Lluvia de esporas', as: 'bells',  telegraphS: 1.1, damage: 18, radius: 1.5, count: 9, stepS: 0.2 },
  mushrooms: { name: 'Setas que no son',  as: 'summon', telegraphS: 1.3, count: 3, enemy: 'slime' },
  // El Yeti Cuñado
  snowcharge: { name: 'Embestida de cuñado', as: 'charge', telegraphS: 0.8, damage: 30, length: 11, width: 2.2 },
  avalanche:  { name: 'Avalancha',         as: 'quake',  telegraphS: 1.6, damage: 28, radius: 15 },
  blizzard:   { name: 'Ventisca',          as: 'spin',   telegraphS: 1.0, damage: 12, radius: 2.6, durationS: 3.5, tickS: 0.5, speed: 3.8 },
  // Belcebú del Cotillón
  hellrain:   { name: 'Lluvia de petardos', as: 'bells', telegraphS: 1.0, damage: 15, radius: 1.6, count: 10, stepS: 0.14 },
  infernoray: { name: 'Rayo de matasuegras', as: 'ray',  telegraphS: 0.9, damage: 20, length: 13, width: 1.4, spreadDeg: 30 },
  imps:       { name: 'Diablillos de fiesta', as: 'summon', telegraphS: 1.2, count: 2, enemy: 'skeleton_ghost' },
  // Esqueleto élite
  // Formas propias de cada jefe (una por jefe; el jefazo las mezcla en sus formas)
  cross:   { name: 'Cola de discoteca',  telegraphS: 1.0, damage: 26, length: 10, width: 1.7, secondS: 0.7 },      // cruz +, luego ×
  donut:   { name: 'Anillo de setas',    telegraphS: 1.3, damage: 26, r0: 3.0, r: 8.5 },                           // pegado a él o lejos: a salvo
  clock:   { name: 'Aguja de medianoche', telegraphS: 0.9, damage: 22, length: 9.5, width: 1.5, steps: 12, stepDeg: 30, stepS: 0.22 },
  waves:   { name: 'Ondas de cuñadismo', telegraphS: 1.0, damage: 18, count: 4, firstR: 2.6, gap: 2.4, width: 1.3, stepS: 0.5 },
  checker: { name: 'Pista de baile',     telegraphS: 1.4, damage: 22, tile: 3, secondS: 1.3 },                      // casillas de un color y luego del otro
  puddles: { name: 'Charcos de mosto',   telegraphS: 1.0, damage: 14, radius: 1.8, count: 5, lingerS: 6, tickS: 0.6, tickDamage: 6 },
  refuge:  { name: '¡Al refugio!',       telegraphS: 2.3, damage: 40, holes: 2, holeR: 1.9 },                     // toda la sala menos los huecos
  stomp:  { name: 'Pisotón',            telegraphS: 0.9, damage: 18, radius: 2.6 },
  // Esqueleto bombardero
  bomb:   { name: 'Bomba',              telegraphS: 1.1, damage: 16, radius: 1.6, maxDist: 9 },
  fan:    { name: 'Abanico elemental',  telegraphS: 0.7, count: 3, spreadDeg: 20, elements: ['fire', 'ice'] },
};

// ---------- La campaña: 6 actos y el jefazo final ----------
// Cada acto: 3 salas con 3 oleadas cada una, la sala del jefe y la Hoguera (descanso: solo allí se
// compra en la tienda y se gastan los puntos de mejora). Después del acto 6, el jefazo final.
// `pool`: qué enemigos salen en el acto y cuánto pesa cada uno. [clave, peso, desde la sala (0-2)].
// Cada clave es un tipo de ENEMIES (slime…) o, si no existe, skeleton_<clave> (minion → skeleton_minion).
// `rooms`: [nombre, decoración (client-host/scene.js), lo que dice el narrador al entrar].
export const ACTS = [
  {
    name: 'Las Mazmorras', biome: 'dungeon',
    rooms: [
      ['La Entrada', 'entrance', 'Las mazmorras huelen a humedad y a calcetín de esqueleto.'],
      ['La Cripta', 'crypt', 'Aquí descansaban los muertos. Descansaban, en pasado.'],
      ['El Almacén de Cava', 'storage', 'Cajas y cajas de cava. Vacías. Alguien ha empezado la fiesta sin vosotros.'],
    ],
    bossRoom: ['La Puerta del Portero', 'Para salir hay que pasar por la puerta. Y la puerta tiene portero.'],
    pool: [['minion', 4, 0], ['critter', 2, 0], ['warrior', 2, 0], ['berserker', 2, 1], ['bat', 2, 1], ['archer', 1, 1], ['slime', 2, 2], ['bomber', 1, 2], ['kamikaze', 1, 2]],
  },
  {
    name: 'El Bosque de las Setas', biome: 'forest',
    rooms: [
      ['El Sendero', 'glade', 'Por fin aire libre. Huele a pino y a esqueleto que no se ducha.'],
      ['El Claro de las Setas', 'mushrooms', 'No comáis ninguna seta. Lo digo por experiencia.'],
      ['El Campamento Abandonado', 'camp_ruins', 'Alguien acampó aquí. A juzgar por los huesos, no le fue bien.'],
    ],
    bossRoom: ['El Trono de Musgo', 'En el centro del bosque reina un champiñón con muchos humos.'],
    pool: [['minion', 2, 0], ['critter', 3, 0], ['bat', 3, 0], ['berserker', 2, 0], ['slime', 3, 0], ['archer', 2, 0], ['warrior', 2, 1], ['bomber', 1, 1], ['kamikaze', 1, 1], ['tank', 1, 2]],
  },
  {
    name: 'El Cementerio Olvidado', biome: 'graveyard',
    rooms: [
      ['Las Tumbas', 'cemetery', 'Un cementerio de noche. ¿Qué podría salir mal?'],
      ['El Huerto de las Calabazas', 'pumpkins', 'Alguien se ha equivocado de fiesta y ha montado Halloween. Ha sido un esqueleto.'],
      ['El Mausoleo', 'mausoleum', 'Aquí descansan los ricos. Con lápida de mármol y todo.'],
    ],
    bossRoom: ['La Torre de la Maga', 'En esa torre vive la Archimaga, la que convierte las uvas en pasas.'],
    pool: [['minion', 3, 0], ['ghost', 3, 0], ['bat', 3, 0], ['pumpkin', 2, 0], ['critter', 2, 0], ['warrior', 2, 0], ['mage', 1, 1], ['kamikaze', 1, 1], ['tank', 1, 1], ['elite', 1, 2]],
  },
  {
    name: 'Las Montañas Nevadas', biome: 'snow',
    rooms: [
      ['El Paso Helado', 'snowfield', 'Hace un frío que hiela los huesos. Los esqueletos no lo notan, claro.'],
      ['La Aldea de los Muñecos', 'snowmen', 'Esos muñecos de nieve os están mirando. Sí, a vosotros.'],
      ['La Pista de Esquí', 'slopes', 'Alguien ha dejado los esquís. Mejor no preguntar de quién eran.'],
    ],
    bossRoom: ['La Cueva del Yeti', 'En esta cueva vive el Yeti. Dicen que es el cuñado de alguien.'],
    pool: [['minion', 2, 0], ['critter', 3, 0], ['bat', 3, 0], ['berserker', 2, 0], ['slime', 2, 0], ['tank', 2, 0], ['kamikaze', 2, 0], ['archer', 2, 1], ['mage', 2, 1], ['elite', 1, 2]],
  },
  {
    name: 'El Pueblo en Fiestas', biome: 'town',
    rooms: [
      ['La Plaza Mayor', 'square', 'El pueblo tenía verbena. Ahora tiene esqueletos. Más o menos lo mismo.'],
      ['El Mercado', 'market', 'Hay de todo menos uvas. Qué casualidad.'],
      ['La Taberna', 'tavern', 'La taberna está llena. De esqueletos borrachos, pero llena.'],
    ],
    bossRoom: ['El Escenario de la Verbena', 'Alguien ha contratado a un demonio de orquesta. Y no sabe tocar.'],
    pool: [['minion', 2, 0], ['critter', 3, 0], ['bat', 3, 0], ['warrior', 2, 0], ['bomber', 2, 0], ['kamikaze', 2, 0], ['mage', 2, 0], ['ghost', 2, 1], ['tank', 2, 1], ['archer', 2, 1], ['elite', 1, 1]],
  },
  {
    name: 'El Castillo en Fiesta', biome: 'castle',
    rooms: [
      ['Las Cocinas del Castillo', 'kitchen', 'Huele a cordero asado. Los esqueletos no pueden comer, pero lo intentan.'],
      ['El Salón del Banquete', 'banquet', 'Mesas puestas, cuñados esqueleto y ni una uva a la vista.'],
      ['El Salón de Baile', 'newyear', 'Música, confeti y esqueletos bailando. Sería bonito si no quisieran mataros.'],
    ],
    bossRoom: ['La Despensa de la Dragona', 'Huele a uva fermentada. Y a dragona con indigestión.'],
    pool: [['minion', 2, 0], ['critter', 2, 0], ['bat', 3, 0], ['kamikaze', 2, 0], ['warrior', 3, 0], ['berserker', 2, 0], ['mage', 2, 0], ['tank', 2, 0], ['bomber', 2, 0], ['slime', 2, 0],
      ['pumpkin', 1, 1], ['ghost', 1, 1], ['elite', 1, 0]],
  },
];

// La sala del jefazo final (después de la sexta Hoguera).
export const FINAL_ROOM = ['El Fin de Año', 'Quedan minutos para las doce. El Último Hueso tiene las uvas.'];

// Lo que dice el narrador al llegar a la Hoguera (sale una al azar… por número de acto).
export const CAMP_LINES = [
  'Una hoguera. Calentaos, comprad algo y gastad los puntos. Cuando estéis listos, cruzad la reja.',
  'Descanso. El mercader esqueleto os hace precio de amigo. De amigo esqueleto.',
  'Hoguera y mercader. Aprovechad: lo que compréis dura hasta la próxima hoguera.',
  'Un respiro junto al fuego. Los esqueletos también descansan. Mentira, os están esperando.',
  'La última tienda antes del castillo. O la penúltima. Ya no me acuerdo.',
  'Última hoguera. Lo siguiente es el jefazo final. Comprad todo lo que podáis.',
];

// Cuántos enemigos tiene una oleada (pensado para 4 jugadores; se escala con scaleCount).
// act: 0-5, room: 0-2, wave: 0-2. El primer acto ya aprieta y cada acto aprieta más.
export const waveSize = (act, room, wave) => Math.round(5 + 2.2 * act + 1.2 * room + 1 * wave);
// Más vida y daño a los enemigos normales según el acto (los jefes llevan su vida en BOSSES).
export const ACT_SCALE = { hp: 0.15, dmg: 0.1 };
export const actScale = (act) => ({ hp: 1 + ACT_SCALE.hp * act, dmg: 1 + ACT_SCALE.dmg * act });

// Reparte `total` enemigos entre los tipos del acto según su peso (siempre igual, sin azar).
function mixWave(pool, room, total) {
  const avail = pool.filter(([, , from]) => room >= from);
  const sum = avail.reduce((a, [, w]) => a + w, 0);
  const out = {};
  let given = 0;
  const rest = [];
  for (const [k, w] of avail) {
    const exact = (total * w) / sum;
    out[k] = Math.floor(exact);
    given += out[k];
    rest.push([exact - out[k], k]);
  }
  rest.sort((x, y) => y[0] - x[0]);
  for (let i = 0; given < total; i++, given++) out[rest[i % rest.length][1]]++;
  for (const k of Object.keys(out)) if (!out[k]) delete out[k];
  return out;
}

// Salas (en orden) y oleadas, generadas a partir de ACTS. Cada sala:
// { name, act, kind: 'waves' | 'boss' | 'camp', biome, theme, label, waves: [números de WAVES] }
export const ROOMS = [];
export const WAVES = [];
{
  let n = 0;
  const addWave = (w) => { WAVES.push({ wave: ++n, ...w }); return n; };
  ACTS.forEach((A, act) => {
    A.rooms.forEach(([name, theme, line], r) => {
      const waves = [0, 1, 2].map((w) => addWave({ act, ...mixWave(A.pool, r, waveSize(act, r, w)) }));
      ROOMS.push({ name, act, kind: 'waves', biome: A.biome, theme, line, label: `${A.name} · Sala ${r + 1} de 3`, waves });
    });
    const boss = BOSSES.find((b) => b.act === act);
    boss.wave = addWave({ act, boss: true, minion: 2 + act });
    ROOMS.push({ name: A.bossRoom[0], act, kind: 'boss', biome: A.biome, theme: 'arena', line: A.bossRoom[1],
      label: `${A.name} · Jefe`, waves: [boss.wave] });
    ROOMS.push({ name: 'La Hoguera', act, kind: 'camp', biome: A.biome, theme: 'camp', line: CAMP_LINES[act],
      label: `${A.name} · Descanso`, waves: [] });
  });
  const final = BOSSES.find((b) => b.act === ACTS.length);
  final.wave = addWave({ act: ACTS.length - 1, boss: true, minion: 4, warrior: 3, mage: 2 });
  ROOMS.push({ name: FINAL_ROOM[0], act: ACTS.length, kind: 'boss', biome: 'throne', theme: 'throne', line: FINAL_ROOM[1],
    label: 'Jefazo final', waves: [final.wave] });
}
// Tamaño de cada sala: la Hoguera es más pequeña que el resto.
export const roomDims = (k) => ROOM_SIZES[k] ?? ({ camp: CAMP_ARENA, boss: BOSS_ARENA }[ROOMS[k]?.kind] ?? ARENA);
// ¿Está el punto (x, z relativo al centro) dentro de la sala k, con un margen?
export function inRoomShape(k, x, z, margin = 0) {
  const A = roomDims(k);
  if (A.round) return Math.hypot(x, z) <= A.width / 2 - margin;
  return Math.abs(x) <= A.width / 2 - margin && Math.abs(z) <= A.depth / 2 - margin;
}
// Primera sala de cada acto (para el modo prueba y la tele).
export const actStart = (act) => ROOMS.findIndex((r) => r.act === act);

// Desde dónde se puede empezar (selector «Empezar en» del menú): el principio o la Hoguera anterior a
// cada acto, para continuar otro día. `level` y `coins` son lo mínimo con lo que entra cada jugador: lo que
// llevan seis jugadores al llegar allí en Normal (medido con bots). Quien ya tenga más, se lo queda.
export const STARTS = [
  { room: 0, label: 'Desde el principio' },
  ...[[5, 40], [8, 60], [12, 75], [15, 85], [19, 100], [21, 100]].map(([level, coins], act) => ({
    room: ROOMS.findIndex((r) => r.act === act && r.kind === 'camp'), level, coins,
    label: ACTS[act + 1]?.name ?? 'Jefazo final',
  })),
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
  // Lo que dice el narrador al entrar en cada sala está en ROOMS[k].line (sale de ACTS, arriba).
  rooms: ROOMS.map((r) => r.line),
  bossIntro: {
    'Huesitos el Portero': 'Con esas zapatillas no entráis. Fiesta privada.',
    'La Archimaga de las Campanadas': 'Doce uvas, doce pasas. ¡Ja, ja, ja!',
    'El Rey Champiñón': 'Bienvenidos a mi reino. Cuidado, que todo es comestible. Más o menos.',
    'El Yeti Cuñado': 'Eso que hacéis con la espada lo estáis haciendo fatal. Mirad, yo os enseño.',
    'Belcebú del Cotillón': 'Matasuegras, gorritos y fuego eterno. ¡Esto sí es una fiesta!',
    'Tragauvas la Dragona': '¿Uvas? ¿Qué uvas? Yo no he visto ninguna uva. ¡Burp!',
    'El Último Hueso del Año': 'Sin campanadas, la fiesta no acaba nunca. ¡Resaca eterna!',
  },
  // Epílogo al ganar: carteles con voz antes del resumen (Esc lo salta). Imágenes en assets/ui/;
  // si no existen, sale el fondo con el dibujo de emojis.
  endingImages: ['final-1.jpg', 'final-2.jpg', 'final-3.jpg', 'final-4.jpg', 'final-5.jpg'],
  endingEmoji: ['💥💀', '🍇✨', '🏃🕛', '🔔🍇', '🎆💃'],
  ending: [
    'El Último Hueso del Año se deshace en mil huesecillos. Huele a cava y a victoria.',
    'Entre sus costillas aparecen las uvas robadas. Todas. Contadas. Y ni una pasa.',
    'Corréis a la plaza del reino con los bolsillos llenos de uvas. Faltan diez segundos.',
    'Doce campanadas, doce uvas, y nadie se atraganta. Bueno, uno. Pero poco.',
    'Fuegos artificiales, abrazos y un esqueleto arrepentido bailando la conga. ¡Feliz año nuevo, héroes!',
  ],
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
