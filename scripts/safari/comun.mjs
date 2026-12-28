// Piezas comunes de las pruebas en Safari (tele.mjs e iphone.mjs): servidor del juego, proxy espía
// que mete un registro de errores y audio en la página, cliente WebDriver mínimo y jugadores falsos.
// Aquí no hay dependencias nuevas: WebDriver es HTTP normal.
import { spawn, execFileSync } from 'node:child_process';
import http from 'node:http';
import net from 'node:net';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import WebSocket from 'ws';
import { MSG, encode, decode } from '../../shared/protocol.js';

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const OUT = path.resolve(process.env.SAFARI_OUT || 'safari-out');
fs.mkdirSync(OUT, { recursive: true });

// ---------- Resultados ----------
const results = [];
export function check(name, ok, detail = '') {
  results.push({ name, ok: !!ok, detail });
  console.log(`${ok ? '✓' : '✗'} ${name}${detail === '' ? '' : ` — ${typeof detail === 'string' ? detail : JSON.stringify(detail)}`}`);
}
export const info = (name, detail) => console.log(`· ${name}: ${typeof detail === 'string' ? detail : JSON.stringify(detail)}`);
export function finish(file) {
  fs.writeFileSync(path.join(OUT, file), JSON.stringify(results, null, 2));
  const bad = results.filter((r) => !r.ok);
  console.log(`\n${results.length - bad.length}/${results.length} comprobaciones bien`);
  return bad.length ? 1 : 0;
}

// ---------- Servidor del juego ----------
export async function startGame(port = 3000) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'zelka-'));
  const child = spawn(process.execPath, ['server/index.js'], { env: { ...process.env, PORT: String(port), DATA_DIR: dataDir }, stdio: 'inherit' });
  process.on('exit', () => child.kill());   // que no se quede abierto si la prueba falla
  for (let i = 0; i < 300; i++) {   // hasta un minuto: con el simulador recién abierto el Mac va muy lento
    try { if ((await fetch(`http://127.0.0.1:${port}/api/ui`)).ok) return child; } catch { /* aún arranca */ }
    await sleep(200);
  }
  throw new Error('El servidor del juego no arranca');
}

// ---------- Proxy espía ----------
// Se ejecuta en la página antes que el juego. Solo mira: no cambia lo que hace el navegador.
function spy() {
  const S = window.__spy = { errors: [], media: [], ctx: [], decoded: 0, decodeErrors: [], started: 0, loops: 0, voices: 0 };
  const err = (m) => { if (S.errors.length < 50) S.errors.push(String(m).slice(0, 400)); };
  addEventListener('error', (e) => err(e.message ? `${e.message} @${e.filename}:${e.lineno}` : `no carga: ${e.target?.src ?? e.target?.href}`), true);
  addEventListener('unhandledrejection', (e) => err(`promesa: ${e.reason?.stack ?? e.reason}`));
  for (const k of ['error', 'warn']) { const o = console[k]; console[k] = (...a) => { err(`console.${k}: ${a.map(String).join(' ')}`); o.apply(console, a); }; }
  // WebGL: cuántas cosas se dibujan y qué sombreadores no compilan (three.js no siempre lo dice).
  S.gl = [];
  const getCtx = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...a) {
    const gl = getCtx.call(this, type, ...a);
    if (gl && type === 'webgl2' && !S.gl.some((x) => x.gl === gl)) {
      const rec = { gl, draws: 0, programs: 0, bad: [], perdido: [] };   // perdido: ms en que se pierde y vuelve el contexto
      S.gl.push(rec);
      this.addEventListener('webglcontextlost', () => rec.perdido.push(`-${Math.round(performance.now())}`));
      this.addEventListener('webglcontextrestored', () => rec.perdido.push(`+${Math.round(performance.now())}`));
      for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'multiDrawElementsWEBGL']) {
        const o = gl[k];
        if (o) gl[k] = function (...b) { rec.draws++; return o.apply(gl, b); };
      }
      const link = gl.linkProgram;
      gl.linkProgram = function (p) {
        link.call(gl, p); rec.programs++;
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) rec.bad.push(String(gl.getProgramInfoLog(p)).slice(0, 600));
      };
    }
    return gl;
  };
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    const m = { src: (this.currentSrc || this.src).split('/').pop(), at: Math.round(performance.now()), result: 'pendiente' };
    S.media.push(m);
    this.addEventListener('ended', () => { m.ended = Math.round(performance.now()); });
    const p = play.call(this);
    p?.then(() => { m.result = 'ok'; }, (e) => { m.result = e.name; });
    return p;
  };
  const AC = window.AudioContext ?? window.webkitAudioContext;
  if (AC) {
    window.AudioContext = class extends AC { constructor(...a) { super(...a); S.ctx.push(this); } };
    const dec = AC.prototype.decodeAudioData;
    AC.prototype.decodeAudioData = function (...a) {
      const p = dec.apply(this, a);
      p?.then?.(() => { S.decoded++; }, (e) => S.decodeErrors.push(String(e)));
      return p;
    };
    const st = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...a) {
      S.started++;
      if (this.loop) S.loops++;                              // música
      else if (this.buffer?.duration > 2.5) S.voices++;      // frase del narrador o de un jefe
      return st.apply(this, a);
    };
  }
  // Con ?control (audio.mjs): intenta sonar sin permiso y manda este registro al proxy cada medio segundo.
  if (location.search === '?control') {
    new Audio('/assets/audio/sfx-hit.mp3').play().catch(() => {});
    setInterval(() => fetch('/__spy', { method: 'POST', body: JSON.stringify({ ...S, gl: S.gl.map((x) => ({ ...x, gl: undefined })), ctx: S.ctx.map((c) => ({ state: c.state, t: c.currentTime })) }) }), 500);
  }
}

export async function startSpyProxy(port, target = 3000, host = '0.0.0.0') {
  const srv = http.createServer((req, res) => {
    if (req.url.startsWith('/__vacio')) { res.setHeader('content-type', 'text/html'); res.end('<!DOCTYPE html><body style="margin:0;background:#ddd"><h1>Texto normal</h1>'); return; }
    if (req.url === '/__spy') {
      let body = '';
      req.on('data', (c) => { body += c; });
      req.on('end', () => { srv.report = JSON.parse(body); res.end(); });
      return;
    }
    const { 'if-none-match': _n, 'if-modified-since': _i, ...reqHeaders } = req.headers;
    const up = http.request({ port: target, host: '127.0.0.1', path: req.url, method: req.method, headers: { ...reqHeaders, 'accept-encoding': 'identity' } }, (r) => {
      // Cambios de prueba en el código que se sirve: srv.patches = [[archivo, texto, texto nuevo]]
      const patches = (srv.patches ?? []).filter(([f]) => req.url.split('?')[0].endsWith(f));
      if (patches.length) {
        const js = [];
        r.on('data', (c) => js.push(c));
        r.on('end', () => {
          let t = Buffer.concat(js).toString();
          for (const [f, a, b] of patches) { if (!t.includes(a)) console.log('OJO: no encuentro', a, 'en', f); t = t.replaceAll(a, b); }
          res.writeHead(200, { 'content-type': r.headers['content-type'], 'cache-control': 'no-store' });
          res.end(t);
        });
        return;
      }
      if (!/text\/html/.test(r.headers['content-type'] ?? '')) { res.writeHead(r.statusCode, r.headers); r.pipe(res); return; }
      const parts = [];
      r.on('data', (c) => parts.push(c));
      r.on('end', () => {
        const html = Buffer.concat(parts).toString().replace('<head>', `<head><script>(${spy})()</script>`);
        const { 'content-length': _l, etag: _e, 'last-modified': _m, ...headers } = r.headers;
        res.writeHead(r.statusCode, { ...headers, 'cache-control': 'no-store' });
        res.end(html);
      });
    });
    up.on('error', () => res.destroy());
    req.pipe(up);
  });
  // WebSocket: se reenvía tal cual.
  srv.on('upgrade', (req, sock, head) => {
    const up = net.connect(target, '127.0.0.1', () => {
      up.write(`${req.method} ${req.url} HTTP/1.1\r\n${Object.entries(req.headers).map(([k, v]) => `${k}: ${v}`).join('\r\n')}\r\n\r\n`);
      up.write(head);
      up.pipe(sock).pipe(up);
    });
    up.on('error', () => sock.destroy());
    sock.on('error', () => up.destroy());
  });
  await new Promise((r) => srv.listen(port, host, r));
  return srv;
}

// ---------- WebDriver ----------
export async function webdriver(base, capabilities) {
  async function call(method, url, body) {
    // Con http y no fetch: fetch se rinde a los 5 minutos y abrir el iPhone simulado puede tardar más.
    const { ok, text } = await new Promise((res, rej) => {
      const data = body && JSON.stringify(body);
      const q = http.request(base + url, { method, headers: { 'content-type': 'application/json', ...(data && { 'content-length': Buffer.byteLength(data) }) } }, (r) => {
        const parts = [];
        r.on('data', (c) => parts.push(c));
        r.on('end', () => res({ ok: r.statusCode < 300, text: Buffer.concat(parts).toString() }));
      });
      q.on('error', rej);
      q.end(data);
    });
    const { value } = JSON.parse(text);
    if (!ok) throw new Error(`${method} ${url}: ${value?.error} ${value?.message}`);
    return value;
  }
  const { sessionId, capabilities: caps } = await call('POST', '/session', { capabilities: { alwaysMatch: capabilities } });
  const s = `/session/${sessionId}`;
  const ELEM = 'element-6066-11e4-a52e-4f735466cecf';
  return {
    caps,
    raw: (method, url, body) => call(method, s + url, body),
    go: (url) => call('POST', `${s}/url`, { url }),
    // Función de JavaScript que se ejecuta en la página.
    js: (fn, ...args) => call('POST', `${s}/execute/sync`, { script: `return (${fn}).apply(null, arguments)`, args }),
    async click(css) {
      const el = await call('POST', `${s}/element`, { using: 'css selector', value: css });
      await call('POST', `${s}/element/${el[ELEM]}/click`, {});
    },
    async key(k) {
      await call('POST', `${s}/actions`, { actions: [{ type: 'key', id: 'kb', actions: [{ type: 'keyDown', value: k }, { type: 'keyUp', value: k }] }] });
    },
    async shot(name) {
      fs.writeFileSync(path.join(OUT, `${name}.png`), Buffer.from(await call('GET', `${s}/screenshot`), 'base64'));
    },
    quit: () => call('DELETE', s).catch(() => {}),
  };
}

// Copia la pantalla del Mac tal como se ve (la captura de WebDriver puede no incluir el lienzo 3D).
export function screenShot(name) {
  try { execFileSync('screencapture', ['-x', path.join(OUT, `${name}.png`)]); } catch { /* sin captura */ }
}

// Se ejecuta en la página: ¿cuántos colores distintos hay en un fotograma recién dibujado del juego?
// Un lienzo vacío da 1; una escena de verdad, cientos.
export function sceneColors(done) {
  const c = document.getElementById('scene'), small = document.createElement('canvas');
  small.width = 160; small.height = 90;
  const x = small.getContext('2d', { willReadFrequently: true });
  let best = 0, n = 0;
  const f = () => {
    x.drawImage(c, 0, 0, 160, 90);
    const d = x.getImageData(0, 0, 160, 90).data, set = new Set();
    for (let i = 0; i < d.length; i += 4) set.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]);
    best = Math.max(best, set.size);
    if (++n < 5) requestAnimationFrame(f); else done(best);
  };
  requestAnimationFrame(f);
}

// Guarda como PNG unos píxeles RGBA leídos con readPixels (vienen de abajo arriba).
export function savePixels(name, W, H, rgba) {
  const raw = Buffer.alloc(H * (W * 3 + 1));
  for (let y = 0, o = 0; y < H; y++) {
    raw[o++] = 0;
    for (let x = 0, i = (H - 1 - y) * W * 4; x < W; x++, i += 4) { raw[o++] = rgba[i]; raw[o++] = rgba[i + 1]; raw[o++] = rgba[i + 2]; }
  }
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]), len = Buffer.alloc(4), crc = Buffer.alloc(4);
    len.writeUInt32BE(data.length); crc.writeUInt32BE(zlib.crc32(body));
    return Buffer.concat([len, body, crc]);
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(W, 0); head.writeUInt32BE(H, 4); head[8] = 8; head[9] = 2;
  fs.writeFileSync(path.join(OUT, `${name}.png`), Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}

// ---------- Jugador falso y observador ----------
export function fakePlayer(name, cls, port = 3000) {
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`);
  let seq = 0, ang = 0, timer = null;
  ws.on('open', () => ws.send(encode(MSG.HELLO, { role: 'pad' })));
  ws.on('message', (raw) => {
    const m = decode(raw);
    if (m?.t === MSG.WELCOME) ws.send(encode(MSG.JOIN, { mode: 'new', name, cls }));
    if (m?.t === MSG.JOINED) {
      timer = setInterval(() => {
        ang += (Math.random() - 0.5) * 0.5;
        ws.send(encode(MSG.INPUT, { seq: ++seq, mx: +Math.cos(ang).toFixed(3), my: +Math.sin(ang).toFixed(3),
          attack: Math.random() < 0.3, dodge: Math.random() < 0.02, block: false, special: Math.random() < 0.05 }));
      }, 50);
    }
  });
  return { stop: () => { clearInterval(timer); ws.close(); } };
}

// Se conecta como otra tele y guarda el último snapshot: así se ve qué le llega de verdad al servidor.
export function observer(port = 3000) {
  const o = { snap: null, lobby: null, events: [], send: (t, d) => ws.send(encode(t, d)) };
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`);
  o.ready = new Promise((r) => ws.on('open', () => { ws.send(encode(MSG.HELLO, { role: 'host' })); r(); }));
  ws.on('message', (raw) => {
    const m = decode(raw);
    if (m?.t === MSG.SNAPSHOT) { o.snap = m; o.events.push(...m.events); }
    if (m?.t === MSG.LOBBY) o.lobby = m;
  });
  o.close = () => ws.close();
  return o;
}
