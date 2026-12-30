// Convierte las fichas de shared/v2/ (indice.js) en la configuración que entiende el juego.
// Con la v2 apagada nadie llama a estas funciones y la v1 queda como estaba.
import { HEROES, ENEMIGOS, JEFES, SALAS, ACTOS } from './indice.js';

export function configV2({ CLASSES, COMBAT, ENEMIES, LOOT, TRAPS, FINALE, BIG_ENEMY }) {
  // Solo se pueden elegir los héroes que ya tienen modelo. `rules` cambia lo que haga falta de la v1.
  const old = { ...CLASSES };
  for (const k of Object.keys(CLASSES)) delete CLASSES[k];
  for (const h of HEROES) CLASSES[h.id] = { ...old[h.id], ...h.rules };
  // Enemigos y jefes van completos: no heredan nada de la v1.
  for (const k of Object.keys(ENEMIES)) delete ENEMIES[k];
  for (const e of [...ENEMIGOS, ...JEFES]) ENEMIES[e.id] = { ...e.rules };

  COMBAT.attackHitDelay = 0.16;
  BIG_ENEMY.chance = 0.12;
  // Sin cajas ni trampas: aún no tienen modelo nuevo.
  LOOT.breakables.perRoom = 0;
  TRAPS.kegsPerRoom = 0;
  TRAPS.spikesPerRoom = 0;
  FINALE.minPlayers = Infinity;   // sin pelea por la uva: al caer el último jefe se acaba la partida
}

// Especiales y ataques cargados propios de cada héroe (los que no digan nada usan los de la v1).
export function skillsV2({ SPECIALS, CHARGED }) {
  for (const h of HEROES) {
    if (h.special) SPECIALS[h.id] = { ...SPECIALS[h.id], ...h.special };
    if (h.charged) CHARGED[h.id] = { ...CHARGED[h.id], ...h.charged };
  }
}

export function contentV2({ ROOMS, WAVES, BOSSES, ABILITIES, ACTS, STORY, ROOM_EVENTS }) {
  for (const src of [...ENEMIGOS, ...JEFES]) {
    for (const [id, a] of Object.entries(src.abilities ?? {})) ABILITIES[id] = { ...ABILITIES[id], ...a };
  }
  ROOMS.length = WAVES.length = BOSSES.length = ACTS.length = 0;
  STORY.bossIntro = {};
  ACTOS.forEach((acto, act) => {
    ACTS.push({ name: acto.name, rooms: acto.rooms });
    acto.rooms.forEach((id, i) => {
      const sala = SALAS.find((s) => s.id === id);
      if (!sala) throw new Error(`Falta la sala ${id} en shared/v2/indice.js`);
      const waves = sala.waves.map(({ boss, ...mix }) => {
        const wave = WAVES.length + 1;
        WAVES.push({ wave, act, ...mix, ...(boss && { boss: true }) });
        if (boss) {
          const jefe = JEFES.find((j) => j.id === boss);
          if (!jefe) throw new Error(`Falta el jefe ${boss} en shared/v2/indice.js`);
          const { intro, ...def } = jefe.boss;
          BOSSES.push({ act, wave, model: jefe.id, ...def });
          STORY.bossIntro[def.name] = intro;
        }
        return wave;
      });
      ROOMS.push({ name: sala.name, act, kind: 'waves', theme: sala.theme ?? id, line: sala.line, waves,
        label: acto.rooms.length > 1 ? `${acto.name} · Sala ${i + 1} de ${acto.rooms.length}` : acto.name });
    });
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
}
