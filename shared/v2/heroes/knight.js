// Caballero (Castle Knight). Pega más despacio y más fuerte que en la v1: mismo daño por segundo.
export default {
  id: 'knight',
  rules: { damage: 27, attackCd: 0.42, range: 1.9 },
  look: {
    file: 'castle-knight.glb', scale: 1, runSpeed: 3.34, tris: 22000, drop: ['Mouth', 'Eye'],
    dash: true, dye: ['Outfit', 'Armour'],
    actions: {
      idle: { clip: 'Sword Idle' }, run: { clip: 'Run' },
      attack: [{ clip: 'Sword Slash', from: 0.3, hit: 0.53 }, { clip: 'Sword Thrust', from: 0.24, hit: 0.45 }],
      dodge: { clip: 'Run', speed: 1.8, len: 0.2 },
      block: { clip: 'Sword Block', hold: 0.6 },
      hit: { clip: 'Hit', speed: 2.2, len: 0.3 }, death: { clip: 'Death', speed: 1.3 }, spawn: { clip: 'Get Up', speed: 2 },
      emote_dance: { clip: 'Victory' }, emote_taunt: { clip: 'Sword Block' }, emote_fart: { clip: 'Look Around' }, emote_love: { clip: 'Kneel' },
    },
  },
};
