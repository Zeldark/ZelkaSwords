// Tragauvas, la dragona de fuego (Fire Dragon). Mide casi 7 m: mucho cuerpo, mucho alcance y paso pesado.
export default {
  id: 'boss_dragon',
  rules: { hp: 900, speed: 1.6, damage: 20, range: 2.9, windup: 0.8, cooldown: 1.6, radius: 1.6, xp: 90 },
  boss: {
    name: 'Tragauvas', title: 'Ha vuelto. Y no ha cenado.',
    hp: 3400, attackEvery: 4.2,
    attacks: ['breath', 'tailswipe', 'puddles'], phase2Attacks: ['embers', 'bones'],
    phaseLine: '¡Me sientan fatal las uvas! ¡BUUURP!',
    intro: '¿Uvas? Este año os como a vosotros.',
  },
  // Ataques nuevos, o cambios a los de la v1 (ABILITIES en shared/content.js).
  abilities: {
    breath: { telegraphS: 1.1 },
    tailswipe: { name: 'Coletazo', as: 'slam', telegraphS: 1.0, damage: 26, radius: 4.6 },
    bones: { name: 'Rugido de ultratumba', as: 'summon', telegraphS: 1.4, count: 2, enemy: 'skeleton_minion' },
  },
  look: {
    file: 'fire-dragon.glb', scale: 1.12, runSpeed: 0.765, tris: 34000, flies: true, corpseMs: 7000,
    actions: {
      idle: { clip: 'Idle' }, run: { clip: 'Walk' },
      attack: [{ clip: 'Bite', hit: 0.62 }, { clip: 'Claw Swipe', hit: 0.72 }],
      // Con el nombre de una habilidad: se ve ese clip y el golpe cae al acabar su aviso (telegraphS).
      breath: { clip: 'Breathe Fire', from: 0.35, hit: 1.3 },
      tailswipe: { clip: 'Tail Swipe', hit: 0.85 },
      puddles: { clip: 'Roar', speed: 1.5 }, bones: { clip: 'Roar', speed: 1.5 },
      embers: { clip: 'Fire From the Air', fade: 0.45 },
      taunt: { clip: 'Roar', speed: 1.4 }, spawn: { clip: 'Land', hit: 2.1, at: 2.4 },
      death: { clip: 'Death' },
    },
  },
};
