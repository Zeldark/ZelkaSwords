// Mantiene la pantalla del móvil encendida.
// 1) Screen Wake Lock API (Chrome Android, Safari 16.4+).
// 2) Alternativa: un vídeo silencioso en bucle, que la mayoría de navegadores respetan.
let lock = null;
let video = null;

export async function keepAwake() {
  if ('wakeLock' in navigator) {
    try {
      lock = await navigator.wakeLock.request('screen');
      // El bloqueo se pierde al cambiar de app; se vuelve a pedir al regresar.
      document.addEventListener('visibilitychange', async () => {
        if (document.visibilityState === 'visible') {
          try { lock = await navigator.wakeLock.request('screen'); } catch {}
        }
      });
      return;
    } catch {
      // Sigue con la alternativa.
    }
  }
  startVideoFallback();
}

function startVideoFallback() {
  if (video) return;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 2;
  const ctx = canvas.getContext('2d');
  if (!canvas.captureStream) return;
  video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.setAttribute('playsinline', '');
  video.srcObject = canvas.captureStream(1);
  Object.assign(video.style, { position: 'fixed', width: '1px', height: '1px', opacity: '0.01', pointerEvents: 'none' });
  document.body.append(video);
  // Cambiar un píxel cada segundo mantiene el vídeo "vivo".
  let on = false;
  setInterval(() => { ctx.fillStyle = (on = !on) ? '#000' : '#010101'; ctx.fillRect(0, 0, 2, 2); }, 1000);
  video.play().catch(() => {});
}
