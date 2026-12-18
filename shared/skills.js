// Progresión: experiencia, niveles, mejoras que se compran con puntos y habilidad especial de cada clase.
// Todos los números del juego que tienen que ver con subir de nivel están aquí.

// ---------- Experiencia y niveles ----------
export const PROGRESSION = {
  waveXpBase: 10,       // XP para todos al acabar una oleada…
  waveXpPerWave: 2,     // …más esto por el número de oleada (la 10 da 10 + 20)
  pointsPerLevel: 1,    // puntos de mejora por cada nivel
  maxLevel: 30,
};

// XP que hace falta para pasar del nivel `level` al siguiente.
export function xpToNext(level) {
  return 40 + 30 * (level - 1);
}

// XP de una oleada para cada jugador (la de matar va aparte, para quien mata).
export function waveXp(wave) {
  return PROGRESSION.waveXpBase + PROGRESSION.waveXpPerWave * wave;
}

// Suma XP y sube los niveles que toque. Devuelve cuántos niveles ha subido.
export function addXp(prog, amount) {
  let ups = 0;
  prog.xp += amount;
  while (prog.level < PROGRESSION.maxLevel && prog.xp >= xpToNext(prog.level)) {
    prog.xp -= xpToNext(prog.level);
    prog.level++;
    prog.skillPoints += PROGRESSION.pointsPerLevel;
    ups++;
  }
  if (prog.level >= PROGRESSION.maxLevel) prog.xp = 0;
  return ups;
}

// ---------- Mejoras (se gastan desde el móvil entre oleadas) ----------
// `per` es cuánto mejora cada punto (0.1 = +10 %). `max` es el tope de puntos.
export const STATS = {
  hp:       { label: 'Vida',          per: 0.10, max: 5 },
  damage:   { label: 'Daño',          per: 0.10, max: 5 },
  speed:    { label: 'Velocidad',     per: 0.05, max: 5 },
  cooldown: { label: 'Enfriamiento',  per: 0.07, max: 5 },   // menos espera de ataque, esquiva y especial
};

// Combos de dos elementos distintos que hay que desbloquear (1 punto cada uno).
// Los que no están aquí se tienen desde el principio. Claves como en shared/combos.js.
export const LOCKED_COMBOS = ['fire+lightning', 'earth+fire', 'earth+ice'];
export const UNLOCK_COST = 1;

// Multiplicadores que salen de las mejoras compradas.
export function statMultipliers(skills = {}) {
  const rank = (k) => Math.min(STATS[k].max, skills[k] ?? 0);
  return {
    hp: 1 + STATS.hp.per * rank('hp'),
    damage: 1 + STATS.damage.per * rank('damage'),
    speed: 1 + STATS.speed.per * rank('speed'),
    cooldown: 1 - STATS.cooldown.per * rank('cooldown'),
  };
}

// ¿Puede gastar un punto en `skill`? (una stat de STATS o 'combo:<clave>')
export function canBuy(prog, skill) {
  if (STATS[skill]) return prog.skillPoints >= 1 && (prog.skills[skill] ?? 0) < STATS[skill].max;
  if (skill.startsWith('combo:')) {
    const key = skill.slice(6);
    return LOCKED_COMBOS.includes(key) && !prog.unlocks.includes(key) && prog.skillPoints >= UNLOCK_COST;
  }
  return false;
}

// Gasta el punto. Devuelve true si se pudo.
export function buy(prog, skill) {
  if (!canBuy(prog, skill)) return false;
  if (STATS[skill]) {
    prog.skills[skill] = (prog.skills[skill] ?? 0) + 1;
    prog.skillPoints -= 1;
  } else {
    prog.unlocks.push(skill.slice(6));
    prog.skillPoints -= UNLOCK_COST;
  }
  return true;
}

export function comboUnlocked(prog, key) {
  return !LOCKED_COMBOS.includes(key) || prog.unlocks.includes(key);
}

// ---------- Habilidad especial de cada clase (botón Especial) ----------
export const SPECIALS = {
  knight:    { name: 'Carga',      cooldown: 12, kind: 'charge',    damage: 30, length: 5, width: 1.6, stun: 1.5 },
  barbarian: { name: 'Torbellino', cooldown: 12, kind: 'whirlwind', damage: 35, radius: 3, force: 2 },
  mage:      { name: 'Meteoro',    cooldown: 14, kind: 'meteor',    damage: 45, distance: 4, radius: 2.8, burn: 3, burnDps: 6 },
  rogue:     { name: 'Sombra',     cooldown: 12, kind: 'shadow',    duration: 4, strikeMultiplier: 3 },
};
