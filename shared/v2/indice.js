// Lista de todo lo que hay en la v2. Para añadir algo: crea su archivo y suma aquí su línea.
// Cada archivo lleva sus números (rules) y su aspecto (look); el formato está en docs/v2-plan.md.
// Una línea por ficha y cada grupo en su bloque, para que dos personas puedan añadir a la vez.

// ---------- Héroes ----------
import knight from './heroes/knight.js';

export const HEROES = [
  knight,
];

// ---------- Enemigos ----------
import skeleton_minion from './enemigos/skeleton_minion.js';
import skeleton_warrior from './enemigos/skeleton_warrior.js';

export const ENEMIGOS = [
  skeleton_minion,
  skeleton_warrior,
];

// ---------- Jefes ----------
import boss_dragon from './jefes/boss_dragon.js';

export const JEFES = [
  boss_dragon,
];

// ---------- Salas ----------
import cripta from './salas/cripta.js';

export const SALAS = [
  cripta,
];

// ---------- Partida ----------
// Los actos, en orden, con los ids de sus salas. Lo que no esté aquí existe pero no sale en la partida.
export const ACTOS = [
  { name: 'Sala de prueba', rooms: ['cripta'] },
];
