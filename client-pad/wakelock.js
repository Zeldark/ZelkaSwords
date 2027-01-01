// Mantiene la pantalla del móvil encendida (si se apaga, el móvil corta la conexión).
// 1) Screen Wake Lock API: solo existe en páginas https, y el mando va por http, así que casi nunca está.
// 2) Alternativa: un vídeo en marcha. Android se conforma con uno hecho con un canvas. El iPhone solo deja
//    la pantalla encendida si el vídeo lleva sonido y no está en `loop`: para él, despierto.mp4 (en silencio).
let video = null;
let started = false;

export function keepAwake() {
  if (!started) {
    started = true;
    // El bloqueo y el vídeo se paran al cambiar de app; se recuperan al volver o con el siguiente toque.
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') resume(); });
    document.addEventListener('pointerup', () => { if (video?.paused) resume(); });
  }
  return resume();
}

async function resume() {
  if ('wakeLock' in navigator) {
    try { await navigator.wakeLock.request('screen'); return; } catch {}   // sigue con la alternativa
  }
  video ??= isApple() ? fileVideo() : canvasVideo();
  video?.play().catch(() => {});   // sin un toque previo puede negarse: se repite al tocar
}

const isApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent)
  || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);   // el iPad se hace pasar por Mac

function addVideo() {
  const v = document.createElement('video');
  v.playsInline = true;
  v.setAttribute('playsinline', '');
  v.disableRemotePlayback = true;
  Object.assign(v.style, { position: 'fixed', left: 0, top: 0, width: '2px', height: '2px', opacity: '0.01', pointerEvents: 'none' });
  document.body.append(v);
  return v;
}

function fileVideo() {
  const v = addVideo();
  v.src = 'despierto.mp4';
  // Con `loop` el iPhone apaga la pantalla igual: se rebobina a mano antes del final.
  v.addEventListener('timeupdate', () => { if (v.currentTime > 5) v.currentTime = 0.1; });
  return v;
}

function canvasVideo() {
  const canvas = document.createElement('canvas');
  if (!canvas.captureStream) return fileVideo();
  canvas.width = canvas.height = 2;
  const ctx = canvas.getContext('2d');
  const v = addVideo();
  v.muted = true;
  v.srcObject = canvas.captureStream(1);
  // Cambiar un píxel cada segundo mantiene el vídeo "vivo".
  let on = false;
  setInterval(() => { ctx.fillStyle = (on = !on) ? '#000' : '#010101'; ctx.fillRect(0, 0, 2, 2); }, 1000);
  return v;
}
