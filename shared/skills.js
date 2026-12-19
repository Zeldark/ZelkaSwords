// Progresión: experiencia, niveles, mejoras que se compran con puntos y habilidad especial de cada clase.
// Todos los números del juego que tienen que ver con subir de nivel están aquí.

// ---------- Experiencia y niveles ----------
export const PROGRESSION = {
  waveXpBase: 10,       // XP para todos al acabar una oleada…
  waveXpPerWave: 1,     // …más esto por el número de oleada (la 30 da 10 + 30)
  pointsPerLevel: 1,    // puntos de mejora por cada nivel
  maxLevel: 30,
};

// XP que hace falta para pasar del nivel `level` al siguiente.
export function xpToNext(level) {
  // Más lento que antes (19 dic): unos 3 niveles por acto, sin subir dos de golpe.
  return 55 + 38 * (level - 1);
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
  ranger:    { name: 'Lluvia de flechas', cooldown: 12, kind: 'rain', damage: 30, distance: 5, radius: 2.8, slow: 2.5, slowFactor: 0.5 },
};

// ---------- Ataque cargado ----------
// Mantén Atacar: a partir de `startS` el personaje empieza a cargar y, si sueltas tras `holdS`
// segundos desde que pulsaste, sale el golpe fuerte de su clase. Mejora con cada nivel.
export const CHARGED = {
  holdS: 2,          // segundos manteniendo el botón hasta que el golpe está listo
  startS: 0.35,      // antes de esto es un toque normal (no se ve carga)
  moveFactor: 0.5,   // mientras carga anda más despacio
  perLevel: 0.12,    // +12 % de daño por cada nivel por encima del 1
  knight:    { name: 'Tajo circular',  kind: 'spin',   damage: 30, radius: 2.8, radiusPerLevel: 0.1, force: 1.5 },
  barbarian: { name: 'Golpe sísmico',  kind: 'slam',   damage: 42, distance: 1.8, radius: 2.6, radiusPerLevel: 0.12, stun: 1.2 },
  mage:      { name: 'Bola de fuego gigante', kind: 'bigFireball', damage: 40, radius: 3, radiusPerLevel: 0.12, speed: 9, range: 12, burn: 3, burnDps: 6 },
  ranger:    { name: 'Multiflecha',    kind: 'volley', damage: 12, arrows: 5, arrowsPerLevel: 0.5, maxArrows: 11, spreadDeg: 60, pierce: 2 },
  // Pícaro: dagas lanzadas en círculo a su alrededor (`arrows` es cuántas).
  rogue:     { name: 'Abanico de cuchillos', kind: 'knives', damage: 14, arrows: 8, arrowsPerLevel: 0.5, maxArrows: 14, range: 6, speed: 18, pierce: 1 },
};

// Valores del ataque cargado de una clase a un nivel: daño, radio y flechas suben con el nivel.
export function chargedStats(cls, level = 1) {
  const base = CHARGED[cls];
  if (!base) return null;
  const up = Math.max(0, level - 1);
  return {
    ...base,
    damage: Math.round(base.damage * (1 + CHARGED.perLevel * up)),
    radius: base.radius != null ? +(base.radius + (base.radiusPerLevel ?? 0) * up).toFixed(2) : undefined,
    arrows: base.arrows != null ? Math.min(base.maxArrows, base.arrows + Math.floor((base.arrowsPerLevel ?? 0) * up)) : undefined,
  };
}
