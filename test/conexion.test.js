// El mando debe darse cuenta él solo de que la wifi se ha caído y volver a entrar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createConnection } from '../client-pad/conexion.js';
import { encode, decode } from '../shared/protocol.js';
import { PAD_LINK, PAD_SILENCE, PAD_HEARTBEAT_MS } from '../shared/config.js';
import { Game } from '../server/game.js';

// Reloj y WebSocket de mentira: `alive` dice si al otro lado contesta alguien.
function setup() {
  const s = { t: 0, alive: true, socks: [], got: [], downs: [], opens: 0 };
  class Fake {
    constructor() { this.readyState = 0; this.bufferedAmount = 0; this.sent = []; s.socks.push(this); }
    send(raw) {
      this.sent.push(decode(raw));
      const m = decode(raw);
      if (s.alive && m.t === 'ping') this.onmessage({ data: encode('pong', { c: m.c }) });
    }
    close() { this.readyState = 2; }   // como un móvil real: sin red, el aviso de cierre no llega
  }
  s.link = createConnection({
    url: 'ws://x', cfg: PAD_LINK, encode, decode, Socket: Fake, now: () => s.t,
    onOpen: () => s.opens++, onMessage: (m) => s.got.push(m), onDown: (r) => s.downs.push(r),
  });
  s.run = (ms) => {
    for (const end = s.t + ms; s.t < end;) {
      s.t += 50;
      const last = s.socks.at(-1);
      if (s.alive && last.readyState === 0) { last.readyState = 1; last.onopen(); }
      s.link.check();
    }
  };
  s.link.open();
  return s;
}

test('con la wifi bien no se corta nunca', () => {
  const s = setup();
  s.run(60_000);
  assert.equal(s.socks.length, 1);
  assert.deepEqual(s.downs, []);
});

test('si la wifi se cae sin avisar, lo nota enseguida y vuelve en cuanto hay red', () => {
  const s = setup();
  s.run(5000);
  s.alive = false;
  s.run(PAD_LINK.deadMs + 100);
  assert.equal(s.downs[0], 'sin respuesta');
  s.run(20_000);
  s.alive = true;
  s.run(PAD_LINK.openMs + PAD_LINK.retryMaxMs);
  assert.equal(s.opens, 2);
  assert.equal(s.link.send('input', {}), true);
});

test('los avisos tardíos de una conexión abandonada no molestan a la nueva', () => {
  const s = setup();
  s.run(1000);
  const old = s.socks[0];
  s.alive = false; s.run(PAD_LINK.deadMs + 100);
  s.alive = true; s.run(3000);
  const { length } = s.downs;
  old.onmessage({ data: encode('rejected', { reason: 'otra pestaña' }) });
  old.onclose({ code: 1006 });
  assert.equal(s.got.length, 0);
  assert.equal(s.downs.length, length);
});

test('al desbloquear el móvil reconecta sin esperar', () => {
  const s = setup();
  s.run(1000);
  s.t += 30_000;   // el móvil dormido: ni temporizadores ni avisos
  s.link.wake();
  assert.equal(s.socks.length, 2);
});

test('con la wifi atascada el joystick no hace cola', () => {
  const s = setup();
  s.run(100);
  s.socks[0].bufferedAmount = PAD_LINK.maxQueued + 1;
  assert.equal(s.link.send('input', {}, { fresh: true }), false);
  assert.equal(s.link.send('buy', {}), true);
});

test('un mando callado deja quieto a su héroe y no suelta el ataque cargado', () => {
  const g = new Game();
  const p = g.addPlayer('t', { name: 'P', cls: 'knight' });
  g.applyInput('t', { mx: 1, my: 0, attack: true });
  p.holdT = 5;
  g.releaseInput('t');
  assert.deepEqual([p.input.mx, p.input.attack, p.holdT], [0, false, 0]);
  assert.ok(PAD_SILENCE.stillMs > PAD_HEARTBEAT_MS * 2, 'un latido perdido no basta');
});
