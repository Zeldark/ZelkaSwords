// Frases del narrador y de los jefes que se pueden grabar con voz propia.
// Cada una tiene un `id`: su audio va en assets/audio/voz/<id>.mp3 (también vale .m4a, .wav u .ogg).
// Si falta el audio de una frase, la tele la dice con la voz del navegador.
// La lista se saca del contenido (STORY, BOSSES, ROOM_EVENTS): si cambias un texto, vuelve a grabarlo.
import { STORY, ROOMS, ROOM_EVENTS, BOSSES } from './content.js';

// Frases que en pantalla llevan nombres de jugadores: la voz dice esta versión sin nombres.
export const VOICE_GENERIC = {
  points: 'Hay puntos sin gastar: pulsad la estrella del mando para mejorar antes de seguir.',
  lastGrape: '¡Solo queda una uva! Todos contra todos: el último en pie se la come.',
  grapeWin: '¡Ya tenemos dueño de la última uva! ¡Que empiece el año!',
};

const slug = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// [{ id, text, who, when }] en el orden en que suelen sonar. who: 'narrador' o el nombre del jefe.
export function voiceLines() {
  const L = [];
  const add = (id, text, when, who = 'Narrador') => L.push({ id, text, who, when });
  STORY.intro.forEach((t, i) => add(`intro-${i + 1}`, i === 0 ? `${STORY.title}. ${t}` : t, `Intro, cartel ${i + 1}`));
  STORY.rooms.forEach((t, i) => add(`sala-${i + 1}`, t, `Al entrar en la sala ${i + 1} (${ROOMS[i].name})`));
  for (const [name, t] of Object.entries(STORY.bossIntro)) add(`jefe-${slug(name)}`, t, `Aparece el jefe`, name);
  // Transformaciones del jefazo (sus otras formas hablan al aparecer).
  for (const b of BOSSES) for (const f of b.forms ?? []) add(`jefe-${slug(f.name)}`, f.line, `${b.name} se transforma`, f.name);
  for (const [key, e] of Object.entries(ROOM_EVENTS.list)) add(`evento-${key}`, `${e.name} ${e.text}`, `Evento sorpresa: ${e.name}`);
  add('puntos', VOICE_GENERIC.points, 'En la Hoguera, si alguien tiene puntos sin gastar');
  add('uva-ultima', VOICE_GENERIC.lastGrape, 'Empieza la pelea por la última uva');
  add('uva-ganador', VOICE_GENERIC.grapeWin, 'Alguien gana la última uva');
  STORY.ending.forEach((t, i) => add(`epilogo-${i + 1}`, t, `Final al ganar, cartel ${i + 1}`));
  add('final-victoria', STORY.victory, 'Resumen final: habéis ganado');
  STORY.gameover.forEach((t, i) => add(`final-derrota-${i + 1}`, t, 'Resumen final: habéis caído (sale una al azar)'));
  return L;
}
