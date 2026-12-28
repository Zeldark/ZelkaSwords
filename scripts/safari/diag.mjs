// Diagnóstico temporal: ¿enseña este Mac virtual algún lienzo WebGL? ¿Y qué dibuja el juego de verdad?
import { spawn, execSync } from 'node:child_process';
import { startGame, startSpyProxy, webdriver, fakePlayer, observer, info, sleep, screenShot, savePixels } from './comun.mjs';
const game = await startGame(); const srv = await startSpyProxy(4000);
const obs = observer(); await obs.ready; fakePlayer('Ana', 'knight'); fakePlayer('Beto', 'mage');
const drv = spawn('safaridriver', ['-p', '4444']);
await sleep(2500);
const w = await webdriver('http://127.0.0.1:4444', { browserName: 'safari' });
info('versión', `${w.caps.browserVersion} ${execSync('sw_vers -productVersion')}`.trim());
await w.raw('POST', '/timeouts', { script: 25000 });

// 1) Páginas mínimas, un lienzo en cada una, sin nada del juego.
for (const [name, code] of Object.entries({
  'lienzo-2d': "const x = c.getContext('2d'); x.fillStyle = 'lime'; x.fillRect(0, 0, 300, 300);",
  'lienzo-webgl': "const g = c.getContext('webgl2', { antialias: false }); const f = () => { g.clearColor(1, 0, 0, 1); g.clear(g.COLOR_BUFFER_BIT); requestAnimationFrame(f); }; f();",
  'lienzo-webgl1-un-fotograma': "const g = c.getContext('webgl', { preserveDrawingBuffer: true }); g.clearColor(1, 0, 0, 1); g.clear(g.COLOR_BUFFER_BIT);",
})) {
  await w.go('http://localhost:4000/__vacio');
  await w.raw('POST', '/execute/sync', { args: [], script: `const c = document.createElement('canvas'); c.width = c.height = 300; c.style.border = '4px solid blue'; document.body.append(c); ${code}` });
  await sleep(3000); screenShot(`1-${name}`);
}

// 2) El juego: se copian los píxeles con readPixels justo después de dibujar y se guarda la imagen.
srv.patches = [['/main.js', '  renderer.render(scene, camera);', `  renderer.render(scene, camera);
  if (window.__leer) { const listo = window.__leer; window.__leer = null; const gl = renderer.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, p = new Uint8Array(W * H * 4);
    const t0 = performance.now(); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, p); const ms = performance.now() - t0, err = gl.getError();
    let t = ''; for (let i = 0; i < p.length; i += 30000) t += String.fromCharCode.apply(null, p.subarray(i, i + 30000));
    listo({ W, H, ms, err, px: btoa(t) }); }`]];
obs.send('set_option', { key: 'testMode', value: true }); obs.send('start', {}); await sleep(200);
obs.send('test', { cmd: 'god' }); for (let i = 0; i < 4; i++) obs.send('test', { cmd: 'bot' });
await w.go('http://localhost:4000/');
const read = async (name) => {
  const r = await w.raw('POST', '/execute/async', { args: [], script: 'window.__leer = arguments[0];' }).catch(String);
  if (r.px) { const px = Buffer.from(r.px, 'base64'); savePixels(name, r.W, r.H, px); delete r.px; r.colores = new Set(new Uint32Array(px.buffer, px.byteOffset & ~3, (px.length >> 2) - 1)).size; }
  info(name, { ...(typeof r === 'string' ? { r } : r), gl: await w.js(() => window.__spy.gl.map((x) => `${x.perdido.join(' ')} programas ${x.programs} malos ${x.bad.length}`)).catch(String) });
};
await sleep(12000); obs.send('intro_done', {}); await sleep(4000);
await read('juego-sala'); await sleep(3000); await read('juego-sala-2');
for (const a of [1, 4, 6]) { obs.send('test', { cmd: 'act', room: a - 1 }); await sleep(600); obs.send('test', { cmd: 'goto', room: 'boss' }); await sleep(9000); await read(`juego-jefe-${a}`); }
screenShot('9-pantalla-final');
info('errores', await w.js(() => window.__spy.errors).catch(String));
await w.quit(); drv.kill(); game.kill(); process.exit(0);
