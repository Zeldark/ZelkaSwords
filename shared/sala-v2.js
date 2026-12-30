// Sala de prueba de la v2: una cripta, un caballero, esqueletos y Tragauvas.
// Aquí están TODOS los cambios de números y contenido respecto a la v1. Con la v2 apagada
// nadie llama a estas funciones y el juego queda como estaba.

// Tiempos de los modelos nuevos (segundos dentro de cada animación en que cae el golpe):
// espadazo 0,53 · tajo del esqueleto 0,80-0,85 · mordisco 0,62 · zarpazo 0,72 · fuego 1,25.
// client-v2/models.js acelera cada animación para que el golpe se vea justo cuando cuenta.

export function configV2({ CLASSES, COMBAT, ENEMIES, LOOT, TRAPS, FINALE, BIG_ENEMY }) {
  // Solo hay modelo de caballero. Pega más despacio y más fuerte: mismo daño por segundo que en la v1.
  for (const k of Object.keys(CLASSES)) if (k !== 'knight') delete CLASSES[k];
  Object.assign(CLASSES.knight, { damage: 27, attackCd: 0.42, range: 1.9 });
  COMBAT.attackHitDelay = 0.16;
  Object.assign(ENEMIES.skeleton_minion, { speed: 2.4, windup: 0.75, spawnS: 1.8 });
  Object.assign(ENEMIES.skeleton_warrior, { speed: 2.0, windup: 0.85, spawnS: 1.8 });
  // La dragona mide casi 7 m de largo: más cuerpo, más alcance y paso pesado.
  Object.assign(ENEMIES.boss_dragon, { speed: 1.6, range: 2.9, windup: 0.8, radius: 1.6 });
  BIG_ENEMY.chance = 0.12;
  // Sin cajas ni trampas: aún no tienen modelo nuevo.
  LOOT.breakables.perRoom = 0;
  TRAPS.kegsPerRoom = 0;
  TRAPS.spikesPerRoom = 0;
  FINALE.minPlayers = Infinity;   // sin pelea por la uva: al caer Tragauvas se acaba la prueba
}

export function contentV2({ ROOMS, WAVES, BOSSES, ABILITIES, STORY, ROOM_EVENTS }) {
  ROOMS.length = 0;
  WAVES.length = 0;
  WAVES.push(
    { wave: 1, act: 0, minion: 4 },
    { wave: 2, act: 0, minion: 4, warrior: 2 },
    { wave: 3, act: 0, boss: true, minion: 2 },
  );
  ROOMS.push({ name: 'La Cripta del Cava', act: 0, kind: 'waves', biome: 'dungeon', theme: 'cripta', label: 'Sala de prueba',
    line: 'Bajo el castillo, donde se guardaba el cava, algo muy grande ha vuelto a tener hambre.', waves: [1, 2, 3] });

  ABILITIES.tailswipe = { name: 'Coletazo', as: 'slam', telegraphS: 1.0, damage: 26, radius: 4.6 };
  ABILITIES.bones = { name: 'Rugido de ultratumba', as: 'summon', telegraphS: 1.4, count: 2, enemy: 'skeleton_minion' };
  ABILITIES.breath.telegraphS = 1.1;
  for (const b of BOSSES) b.wave = undefined;
  Object.assign(BOSSES.find((b) => b.model === 'boss_dragon'), {
    wave: 3, hp: 3400, name: 'Tragauvas', title: 'Ha vuelto. Y no ha cenado.',
    attackEvery: 4.2, attacks: ['breath', 'tailswipe', 'puddles'], phase2Attacks: ['embers', 'bones'],
  });

  ROOM_EVENTS.fromRoom = Infinity;
  Object.assign(STORY, {
    title: 'El Retorno de Tragauvas',
    introImages: [], introEmoji: [],
    intro: ['Un año después, las uvas vuelven a desaparecer.', 'Y esta vez, quien se las come no piensa compartir.'],
    rooms: ROOMS.map((r) => r.line),
    ending: [],   // sin epílogo: directo al resumen
    victory: 'Tragauvas cae entre las cubas. Las uvas están a salvo. De momento.',
  });
  STORY.bossIntro.Tragauvas = '¿Uvas? Este año os como a vosotros.';
}
