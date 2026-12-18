// Conexión WebSocket de la pantalla del PC, con reconexión automática.
import { MSG, encode, decode } from '/shared/protocol.js';

export function connectHost({ onMessage, onStatus }) {
  let ws;
  let retry = 0;

  function open() {
    const proto = location.protocol === 'https:' ? 'wss' : 'ws';
    ws = new WebSocket(`${proto}://${location.host}/ws`);
    ws.onopen = () => {
      retry = 0;
      onStatus('Conectado');
      ws.send(encode(MSG.HELLO, { role: 'host' }));
    };
    ws.onmessage = (e) => {
      const msg = decode(e.data);
      if (msg) onMessage(msg);
    };
    ws.onclose = () => {
      onStatus('Sin conexión con el servidor, reintentando…');
      setTimeout(open, Math.min(1000 * 2 ** retry++, 5000));
    };
  }
  open();

  return {
    send(type, data) {
      if (ws?.readyState === WebSocket.OPEN) ws.send(encode(type, data));
    },
  };
}
