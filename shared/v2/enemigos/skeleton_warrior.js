// Esqueleto veterano: el mismo modelo, más grande, más duro y más lento.
import { esqueleto } from './skeleton_minion.js';
export default {
  id: 'skeleton_warrior',
  rules: { hp: 75, speed: 2.0, damage: 15, range: 1.5, windup: 0.85, cooldown: 1.6, radius: 0.55, xp: 12, spawnS: 1.8 },
  look: esqueleto(1.18),
};
