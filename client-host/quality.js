// Calidad gráfica: decide sola qué quitar si la tele va lenta. Lógica pura (se prueba en test/quality.test.js).
// Modos: 'auto' (baja y sube sola), 'high' (efectos siempre) y 'fast' (sin efectos y a menos resolución).
export const QUALITY_MODES = ['auto', 'high', 'fast'];
export const QUALITY_LABEL = { auto: 'Automática', high: 'Alta', fast: 'Rápida' };
const SLOW = 1 / 45, SMOOTH = 1 / 58;   // segundos por fotograma
const MIN_RATIO = 0.6;
const RETRY_AFTER = 30;                 // medidas fluidas seguidas (~1 min) antes de volver a probar los efectos

export function initialQuality(mode, maxRatio) {
  return { mode, post: mode !== 'fast', ratio: mode === 'fast' ? Math.min(1, maxRatio) : maxRatio, smooth: 0, retried: false };
}

// q: estado actual; avg: duración media de los últimos fotogramas. Devuelve el estado siguiente.
// Al ir lento: primero baja la resolución hasta 1, después quita los efectos y solo al final baja de 1.
export function nextQuality(q, avg, maxRatio) {
  const down = (min) => Math.max(min, +(q.ratio - 0.2).toFixed(2));
  if (avg > SLOW) {
    const n = { ...q, smooth: 0 };
    if (q.post && q.mode === 'auto') {
      if (q.ratio > 1) n.ratio = down(1);
      else n.post = false;
    } else n.ratio = down(MIN_RATIO);
    return n;
  }
  if (avg > SMOOTH) return { ...q, smooth: 0 };
  const n = { ...q, smooth: q.smooth + 1 };
  const cap = q.mode === 'fast' ? Math.min(1, maxRatio) : maxRatio;
  if (q.ratio < cap) n.ratio = Math.min(cap, +(q.ratio + 0.1).toFixed(2));
  // Los efectos solo se vuelven a probar una vez: si tampoco puede, se quedan quitados.
  else if (q.mode === 'auto' && !q.post && !q.retried && n.smooth >= RETRY_AFTER) { n.post = true; n.retried = true; n.ratio = Math.min(1, maxRatio); n.smooth = 0; }
  return n;
}
