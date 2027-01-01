// El golpe de los enemigos, solo lo que se ve: el servidor manda el aviso ('windup') y hace el daño al acabarlo.
// Aquí se ajusta la animación para que el arma caiga justo en ese momento, sea el aviso largo o corto.

// En qué parte de la animación cae el arma (medido fotograma a fotograma), según el conjunto de animaciones.
const IMPACTO = { chibi: 0.46, chibiCaster: 0.46, slime: 0.4, slimeFlying: 0.4, bigMonster: 0.45, flyer: 0.45, dragon: 0.45 };
export const impacto = (animSet) => IMPACTO[animSet] ?? 0.56;

// Velocidad a la que hay que reproducirla para que el impacto coincida con el final del aviso.
export const velocidadGolpe = (dura, parte, aviso) => (dura > 0 && aviso > 0 ? Math.min(2.4, Math.max(0.45, (dura * parte) / aviso)) : 1);

// Hasta cuándo (ms) manda una animación de una vez sobre las de andar y estar quieto. `ahora` va en milisegundos
// y `dura` en segundos: si se mezclan, el golpe se corta nada más empezar.
export const finAnimacion = (ahora, dura) => ahora + dura * 0.85 * 1000;

// Quien ha caído se queda en el suelo: la única animación que admite es la de morir.
export const puedeAnimar = (caido, accion) => !caido || accion === 'death';

// Ataques especiales que son un porrazo con el cuerpo; el resto (campanadas, rayos, ondas…) son un conjuro.
const PORRAZOS = ['slam', 'stomp', 'quake', 'charge', 'spin'];
export const gestoEspecial = (id, a) => (PORRAZOS.includes(a?.as ?? id) ? 'attack' : 'cast');

// Cuánto se adelanta el cuerpo (en metros): se echa atrás mientras avisa, salta al golpear y vuelve a su sitio.
export function embestida(t, aviso) {
  if (t < 0) return 0;
  if (t < aviso) return -0.22 * Math.sin((t / aviso) * Math.PI * 0.5);
  const k = t - aviso;
  if (k < 0.08) return -0.22 + (k / 0.08) * 0.77;
  return k < 0.38 ? 0.55 * (1 - (k - 0.08) / 0.3) : 0;
}
