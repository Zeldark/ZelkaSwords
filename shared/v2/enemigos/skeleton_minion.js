// Esqueleto raso (Skeleton Warrior).
export const esqueleto = (scale) => ({
  file: 'skeleton-warrior.glb', scale, runSpeed: 2.258, tris: 11000, corpseMs: 4500,
  actions: {
    idle: { clip: 'Idle' }, run: { clip: 'Run' },
    attack: [{ clip: 'Sword Chop', hit: 0.8 }, { clip: 'Sword Swing', hit: 0.85 }],
    hit: { clip: 'Hit', speed: 1.6, len: 0.35 }, death: { clip: 'Death', from: 0.9, speed: 1.4 },
    spawn: { clip: 'Rise Again', from: 0.2, speed: 1.85 }, taunt: { clip: 'Battle Cry' }, cast: { clip: 'Battle Cry' },
  },
});
export default {
  id: 'skeleton_minion',
  rules: { hp: 30, speed: 2.4, damage: 8, range: 1.3, windup: 0.75, cooldown: 1.2, radius: 0.45, xp: 5, spawnS: 1.8 },
  look: esqueleto(1),
};
