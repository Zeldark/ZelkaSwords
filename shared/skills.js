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
  // Habilidad especial: empieza en el nivel 1 y cada punto la sube uno (hasta el 5).
  // `per` es lo que baja su espera por nivel. Lo que gana en cada nivel está en SPECIALS.
  special:  { label: 'Habilidad especial', per: 0.06, max: 4 },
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
    cooldown: 1,                                  // (ya no hay mejora de enfriamiento general)
    special: 1 - STATS.special.per * rank('special'),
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
// Nivel 1 de partida; cada punto de «Habilidad especial» la sube un nivel hasta SPECIAL_MAX.
// `base` es el nivel 1, `per` lo que gana cada nivel y `top` lo que añade el nivel 5 (la versión
// espectacular: varios meteoros, triple torbellino, onda al acabar la carga...).
export const SPECIAL_MAX = 5;
export const SPECIALS = {
  // Caballero: arrolla a todos los que pilla, se los lleva por delante y al frenar revienta el suelo.
  // `width` es el ancho del arrollón, `shockR` el radio del golpe final y `shockDamage` su parte del daño.
  knight: { name: 'Carga', cooldown: 12, kind: 'charge',
    base: { damage: 40, length: 6, width: 2.4, stun: 1.5, shockR: 2.6, shockDamage: 0.6, speed: 24 },
    per: { damage: 12, length: 0.5, stun: 0.25, shockR: 0.2 },
    top: { name: 'Carga del Campeón', shockR: 4.5, shockDamage: 1 } },          // el golpe final coge media sala
  barbarian: { name: 'Torbellino', cooldown: 12, kind: 'whirlwind',
    base: { damage: 22, radius: 2.2, force: 1.5 }, per: { damage: 8, radius: 0.3 },
    top: { name: 'Torbellino Infernal', pulses: 3, pulseS: 0.35 } },             // tres vueltas seguidas
  mage: { name: 'Meteoro', cooldown: 14, kind: 'meteor',
    base: { damage: 30, distance: 4, radius: 1.6, burn: 2, burnDps: 4 }, per: { damage: 10, radius: 0.3, burn: 0.5, burnDps: 0.5 },
    top: { name: 'Lluvia de meteoros', meteors: 6, area: 3.8, meteorDamage: 0.6, stepS: 0.18, distance: 5 } },
  rogue: { name: 'Sombra', cooldown: 12, kind: 'shadow',
    // Salta de enemigo en enemigo (`cuts` tajos a los que estén a `reach`) sin que le puedan dar, vuelve a
    // su sitio y se queda en la sombra: no lo ven ni le pueden dar y su siguiente golpe pega
    // `strikeMultiplier` veces más. Al darlo aún le quedan hasta `escapeS` segundos de sombra para apartarse.
    base: { damage: 24, cuts: 4, reach: 6, cutS: 0.16, duration: 2.5, escapeS: 0.8, strikeMultiplier: 4 },
    per: { damage: 5, cuts: 1, duration: 0.25, strikeMultiplier: 0.5 },
    top: { name: 'Danza de sombras', cuts: 10, strikeRadius: 2.8 } },           // diez tajos, y el golpe de sombra da a todos alrededor
  ranger: { name: 'Lluvia de flechas', cooldown: 12, kind: 'rain',
    base: { damage: 18, distance: 5, radius: 1.8, slow: 2, slowFactor: 0.5 }, per: { damage: 6, radius: 0.3, slow: 0.3 },
    top: { name: 'Tormenta de flechas', volleys: 3, volleyS: 0.4, step: 1.5 } },   // tres lluvias que avanzan
};

// Valores de la especial de una clase a un nivel (1 a SPECIAL_MAX).
export function specialStats(cls, level = 1) {
  const sp = SPECIALS[cls];
  if (!sp) return null;
  const lv = Math.max(1, Math.min(SPECIAL_MAX, level));
  const out = { name: sp.name, cooldown: sp.cooldown, kind: sp.kind, level: lv };
  for (const [k, v] of Object.entries(sp.base)) out[k] = +(v + (sp.per[k] ?? 0) * (lv - 1)).toFixed(2);
  if (lv >= SPECIAL_MAX) Object.assign(out, sp.top, { top: true });
  return out;
}

// Nivel de la especial según los puntos gastados.
export const specialLevel = (prog) => 1 + Math.min(STATS.special.max, prog?.skills?.special ?? 0);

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
