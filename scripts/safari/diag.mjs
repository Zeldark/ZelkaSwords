// Diagnóstico temporal: ¿enseña este Mac virtual algún lienzo WebGL? ¿Y qué dibuja el juego de verdad?
import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { startGame, startSpyProxy, webdriver, fakePlayer, observer, info, sleep, screenShot, OUT } from './comun.mjs';
const game = await startGame(); const srv = await startSpyProxy(4000);
const obs = observer(); await obs.ready; fakePlayer('Ana', 'knight'); fakePlayer('Beto', 'mage');
const drv = spawn('safaridriver', ['-p', '4444']);
await sleep(2500);
const w = await webdriver('http://127.0.0.1:4444', { browserName: 'safari' });
info('versión', `${w.caps.browserVersion} ${execSync('sw_vers -productVersion')}`.trim());
await w.raw('POST', '/timeouts', { script: 25000 });

// 1) Lienzos sueltos, a la vista: 2D verde, WebGL puro que solo borra en rojo, y un cubo de three.js.
await w.go('http://localhost:4000/play');
info('cubo', await w.raw('POST', '/execute/async', { args: [], script: `const done = arguments[0]; (async () => {
  document.documentElement.innerHTML = '<body style="margin:0;background:#fff;position:static"></body>';
  const mk = () => { const c = document.createElement('canvas'); c.width = 300; c.height = 300; c.style = 'width:300px;height:300px;margin:8px;border:2px solid blue'; document.body.append(c); return c; };
  const a = mk().getContext('2d'); a.fillStyle = 'lime'; a.fillRect(0, 0, 300, 300);
  const g = mk().getContext('webgl2', { antialias: false });
  const T = await import('/vendor/three/build/three.module.js');
  const c3 = mk(), r = new T.WebGLRenderer({ canvas: c3, antialias: true }), s = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, 0.1, 50);
  r.setSize(300, 300, false); s.background = new T.Color('orange'); cam.position.z = 4;
  const m = new T.Mesh(new T.BoxGeometry(), new T.MeshNormalMaterial()); s.add(m);
  let n = 0, px;
  const f = () => { g.clearColor(1, 0, 0, 1); g.clear(g.COLOR_BUFFER_BIT); m.rotation.x += 0.02; m.rotation.y += 0.03; r.render(s, cam);
    if (++n === 60) { const gl = r.getContext(), b = new Uint8Array(4); gl.readPixels(150, 150, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b); const b2 = new Uint8Array(4); g.readPixels(5, 5, 1, 1, g.RGBA, g.UNSIGNED_BYTE, b2); done({ cubo: [...b], rojo: [...b2] }); }
    requestAnimationFrame(f); }; f();
})().catch((e) => done(String(e)));` }).catch(String));
await sleep(1500); screenShot('1-lienzos');
info('drawImage', await w.raw('POST', '/execute/async', { args: [], script: `const done = arguments[0]; requestAnimationFrame(() => { const o = document.createElement('canvas'); o.width = o.height = 10; const x = o.getContext('2d');
  done([...document.querySelectorAll('canvas')].map((c) => { x.clearRect(0,0,10,10); x.drawImage(c, 0, 0, 10, 10); return [...x.getImageData(5, 5, 1, 1).data]; })); });` }).catch(String));

// 2) El juego: se copian los píxeles con readPixels justo después de dibujar y se guarda la imagen.
srv.patches = [['/main.js', '  renderer.render(scene, camera);', `  renderer.render(scene, camera);
  if (window.__leer) { const listo = window.__leer; window.__leer = null; const gl = renderer.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, p = new Uint8Array(W * H * 4);
    const t0 = performance.now(); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, p); const ms = performance.now() - t0, err = gl.getError();
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), d = x.createImageData(W, H);
    for (let y = 0; y < H; y++) d.data.set(p.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
    x.putImageData(d, 0, 0); listo({ W, H, ms, err, jpg: c.toDataURL('image/jpeg', 0.8) }); }`]];
obs.send('set_option', { key: 'testMode', value: true }); obs.send('start', {}); await sleep(200);
obs.send('test', { cmd: 'god' }); for (let i = 0; i < 4; i++) obs.send('test', { cmd: 'bot' });
await w.go('http://localhost:4000/');
const read = async (name) => {
  const r = await w.raw('POST', '/execute/async', { args: [], script: 'window.__leer = arguments[0];' }).catch(String);
  if (r.jpg) { fs.writeFileSync(path.join(OUT, `${name}.jpg`), Buffer.from(r.jpg.split(',')[1], 'base64')); delete r.jpg; }
  info(name, { ...(typeof r === 'string' ? { r } : r), gl: await w.js(() => window.__spy.gl.map((x) => `${x.perdido.join(' ')} programas ${x.programs} malos ${x.bad.length}`)).catch(String) });
};
await sleep(12000); obs.send('intro_done', {}); await sleep(4000);
await read('juego-sala'); await sleep(3000); await read('juego-sala-2');
for (const a of [1, 4, 6]) { obs.send('test', { cmd: 'act', room: a - 1 }); await sleep(600); obs.send('test', { cmd: 'goto', room: 'boss' }); await sleep(9000); await read(`juego-jefe-${a}`); }
screenShot('9-pantalla-final');
info('errores', await w.js(() => window.__spy.errors).catch(String));
await w.quit(); drv.kill(); game.kill(); process.exit(0);
