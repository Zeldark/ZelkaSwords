// Tabla de combos elementales (se usa a partir de la Fase 3). Ajusta aquí los valores.
// Clave: elementos ordenados alfabéticamente y unidos con '+'. Un solo elemento = su nombre.

export const COMBOS = {
  // Un elemento
  fire:      { name: 'Quemadura',      effect: 'burn',       damage: 10, dps: 4, duration: 3 },
  ice:       { name: 'Escarcha',       effect: 'slow',       damage: 10, slow: 0.5, duration: 2 },
  lightning: { name: 'Cadena',         effect: 'chain',      damage: 12, jumps: 2, range: 4 },
  earth:     { name: 'Empujón',        effect: 'knockback',  damage: 12, force: 6, stun: 0.6 },

  // Dos iguales: versión potenciada
  'fire+fire':           { name: 'Incendio',        effect: 'burn',      damage: 16, dps: 8, duration: 4 },
  'ice+ice':             { name: 'Ventisca',        effect: 'slow',      damage: 16, slow: 0.75, duration: 3 },
  'lightning+lightning': { name: 'Tormenta',        effect: 'chain',     damage: 18, jumps: 4, range: 5 },
  'earth+earth':         { name: 'Terremoto',       effect: 'knockback', damage: 18, force: 10, stun: 1.2 },

  // Mezclas
  'fire+ice':        { name: 'Nube de vapor',    effect: 'blind',      damage: 8,  radius: 3, duration: 3 },
  'fire+lightning':  { name: 'Explosión',        effect: 'explosion',  damage: 24, radius: 3 },
  'earth+fire':      { name: 'Ola de lava',      effect: 'lava_wave',  damage: 20, length: 6, width: 2 },
  'ice+lightning':   { name: 'Congelación',      effect: 'freeze',     damage: 10, duration: 2, frozenBonus: 1.5 },
  'earth+ice':       { name: 'Pinchos de hielo', effect: 'ice_spikes', damage: 18, length: 7 },
  'earth+lightning': { name: 'Onda de choque',   effect: 'shockwave',  damage: 16, radius: 4, force: 5 },
};

// Devuelve la clave del combo para una cola de elementos (0, 1 o 2 elementos).
export function comboKey(elements) {
  return [...elements].sort().join('+');
}

export function getCombo(elements) {
  return elements.length ? COMBOS[comboKey(elements)] ?? null : null;
}
