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
    setInterval(() => fetch('/__spy', { method: 'POST', body: JSON.stringify({ ...S, estado: document.getElementById('status')?.textContent, gl: S.gl.map((x) => ({ ...x, gl: undefined })), ctx: S.ctx.map((c) => ({ state: c.state, t: c.currentTime })) }) }), 500);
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

// En los Macs virtuales de GitHub, Safari no enseña ningún <canvas> (ni uno 2D) y drawImage se queda
// colgado. Por eso el proxy añade al juego este trozo, que lee los píxeles justo después de dibujar.
export const READ_PIXELS = [['/main.js', '  draw(timer.getElapsed());', `  draw(timer.getElapsed());
  if (window.__leer) { const listo = window.__leer; window.__leer = null; const gl = renderer.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, p = new Uint8Array(W * H * 4);
    const t0 = performance.now(); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, p); const ms = performance.now() - t0, err = gl.getError();
    let t = ''; for (let i = 0; i < p.length; i += 30000) t += String.fromCharCode.apply(null, p.subarray(i, i + 30000));
    listo({ W, H, ms, err, px: btoa(t) }); }
  window.__memoria = () => ({ ...renderer.info.memory, programas: renderer.info.programs.length });`]];

// Guarda en <name>.png lo que el juego acaba de dibujar y devuelve cuántos colores distintos hay.
export async function readScene(w, name) {
  const r = await w.raw('POST', '/execute/async', { args: [], script: 'window.__leer = arguments[0];' });
  const px = Buffer.from(r.px, 'base64');
  savePixels(name, r.W, r.H, px);
  const colors = new Set();
  for (let i = 0; i < px.length; i += 4) colors.add(px.readUInt32LE(i));
  return colors.size;
}

// ¿Llegan bien a la gráfica las imágenes? Sube una roja desde <img>, ImageBitmap y bytes, sin nada del
// juego, y lee el color. En un Mac virtual las dos primeras salen negras: ahí las texturas no cuentan.
export async function imageControl(w) {
  return w.raw('POST', '/execute/async', { args: [], script: `const done = arguments[0]; (async () => {
    const svg = '/assets/ui/btn-block.png', img = new Image(); img.src = svg; await img.decode();
    const g = document.createElement('canvas').getContext('webgl2'), out = {};
    const read = (W, H, up) => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); up(); const f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f);
      g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); const p = new Uint8Array(W * H * 4); g.readPixels(0, 0, W, H, g.RGBA, g.UNSIGNED_BYTE, p); return new Set(new Uint32Array(p.buffer)).size + ' colores'; };
    out.img = read(img.width, img.height, () => g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, img));
    const bmp = await createImageBitmap(await (await fetch(svg)).blob());
    out.imageBitmap = read(bmp.width, bmp.height, () => g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, bmp));
    const raw = new Uint8Array(64 * 64 * 4).map((_, i) => i % 251);
    out.bytes = read(64, 64, () => g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 64, 64, 0, g.RGBA, g.UNSIGNED_BYTE, raw));
    for (const [name, opt] of [['canvas', undefined], ['canvasEnMemoria', { willReadFrequently: true }]]) {
      const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d', opt);
      for (let i = 0; i < 64; i++) { x.fillStyle = 'rgb(' + i * 4 + ',90,200)'; x.fillRect(i, 0, 1, 64); }
      out[name] = read(64, 64, () => g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, c));
      if (opt) { const px = new Uint8Array(x.getImageData(0, 0, 64, 64).data.buffer);
        out[name + 'Leido'] = read(64, 64, () => g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 64, 64, 0, g.RGBA, g.UNSIGNED_BYTE, px)); }
    }
    done(out);
  })().catch((e) => done(String(e)));` });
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
