// Conexión del mando con el juego, pensada para wifis flojas.
// El navegador puede tardar minutos en avisar de que la wifi se ha caído (y el iPhone, a veces, ni avisa).
// Por eso el móvil pregunta cada poco «¿sigues ahí?» y, si nadie contesta, abre una conexión nueva él solo.

// `encode` y `decode` llegan de shared/protocol.js; `Socket` y `now` se cambian en los tests.
export function createConnection({ url, cfg, encode, decode, onOpen, onMessage, onDown, Socket = WebSocket, now = () => performance.now() }) {
  let ws = null;
  let openedAt = 0;      // cuándo se empezó a abrir la conexión actual
  let lastSeen = 0;      // última vez que llegó algo del servidor
  let lastPing = 0;
  let retryAt = null;    // cuándo toca volver a probar (null: no hay nada pendiente)
  let retry = 0;
  let rtt = null;        // ida y vuelta media, en ms
  let drops = 0;         // cortes desde que se abrió el mando
  let why = '';          // motivo del último corte (se lo cuenta al servidor para el registro)

  const isOpen = () => ws?.readyState === 1;

  function open() {
    retryAt = null;
    openedAt = now();
    const sock = new Socket(url);
    ws = sock;
    // Cada aviso comprueba que sigue siendo la conexión buena: los de una abandonada no cuentan.
    sock.onopen = () => {
      if (ws !== sock) return;
      lastSeen = lastPing = now();
      onOpen();
    };
    sock.onmessage = (e) => {
      if (ws !== sock) return;
      lastSeen = now();
      retry = 0;
      const msg = decode(e.data);
      if (!msg) return;
      if (msg.t === 'pong') {
        const ms = now() - msg.c;
        if (ms >= 0) rtt = rtt === null ? ms : rtt * 0.7 + ms * 0.3;
        return;
      }
      onMessage(msg);
    };
    sock.onclose = (e) => { if (ws === sock) lost(`cerrada ${e?.code ?? ''}`.trim()); };
  }

  // La conexión ya no vale: se suelta sin esperar a que el navegador la cierre.
  function lost(reason) {
    const old = ws;
    ws = null;
    if (old && old.readyState < 2) { try { old.close(); } catch {} }
    drops++;
    why = reason;
    rtt = null;
    retryAt = now() + Math.min(cfg.retryMs * 2 ** retry++, cfg.retryMaxMs);
    onDown(reason);
  }

  // Revisión periódica: la llama un temporizador y también al volver a la pestaña.
  function check() {
    const t = now();
    if (!ws) { if (retryAt !== null && t >= retryAt) open(); return; }
    if (!isOpen()) { if (t - openedAt > cfg.openMs) lost('no abre'); return; }
    if (t - lastSeen > cfg.deadMs) return lost('sin respuesta');
    if (t - lastPing >= cfg.pingMs) {
      lastPing = t;
      // Con datos atascados no se manda otro: solo haría más cola.
      if (!busy()) ws.send(encode('ping', { c: t, rtt: rtt === null ? undefined : Math.round(rtt) }));
    }
  }

  // Al desbloquear el móvil o recuperar la wifi: no esperar al siguiente intento.
  function wake() {
    retry = 0;
    if (ws && isOpen() && now() - lastSeen > cfg.pingMs * 1.5) lost('vuelta a la pestaña');
    else if (ws && !isOpen() && now() - openedAt > cfg.pingMs) lost('vuelta a la pestaña');
    if (!ws) open();
  }

  const busy = () => (ws?.bufferedAmount ?? 0) > cfg.maxQueued;

  return {
    open, check, wake,
    // `fresh`: solo sirve si llega ya (el joystick). Si hay cola no se manda. Devuelve si se ha enviado.
    send(type, data, { fresh = false } = {}) {
      if (!isOpen() || (fresh && busy())) return false;
      ws.send(encode(type, data));
      return true;
    },
    get rtt() { return rtt; },
    get info() { return { drops, why }; },
  };
}
