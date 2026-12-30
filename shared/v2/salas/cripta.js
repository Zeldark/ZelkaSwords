// La sala de prueba con la que empezó la v2. Su decorado está en client-v2/salas/cripta.js.
export default {
  id: 'cripta',
  name: 'La Cripta del Cava',
  line: 'Bajo el castillo, donde se guardaba el cava, algo muy grande ha vuelto a tener hambre.',
  // Cada oleada: { tipo de enemigo: cuántos (para 4 jugadores) }. `boss`: id del jefe que sale.
  waves: [
    { skeleton_minion: 4 },
    { skeleton_minion: 4, skeleton_warrior: 2 },
    { boss: 'boss_dragon', skeleton_minion: 2 },
  ],
};
