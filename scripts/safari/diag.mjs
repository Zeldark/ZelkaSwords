// Diagnóstico: ¿qué parte del 3D no se dibuja? Pruebas de three.js de menos a más, y el juego.
// Uso: node scripts/safari/diag.mjs safari|chrome
import { spawn } from 'node:child_process';
import { startGame, startSpyProxy, webdriver, fakePlayer, observer, sceneColors, info, sleep, screenShot } from './comun.mjs';
const which = process.argv[2];
const game = await startGame(); await startSpyProxy(4000);
const obs = observer(); await obs.ready;
const drv = which === 'safari' ? spawn('safaridriver', ['-p', '4444']) : spawn(`${process.env.CHROMEWEBDRIVER}/chromedriver`, ['--port=4444']);
await sleep(2000);
const w = await webdriver('http://127.0.0.1:4444', { browserName: which });
await w.raw('POST', '/timeouts', { script: 50000 });
await w.go('http://localhost:4000/shared/models.json');
const stages = await w.raw('POST', '/execute/async', { args: [], script: `const done = arguments[0];
(async () => {
  const T = await import('/vendor/three/build/three.module.js');
  const out = {};
  const gl0 = document.createElement('canvas').getContext('webgl2');
  for (const k of ['MAX_TEXTURE_IMAGE_UNITS','MAX_VERTEX_TEXTURE_IMAGE_UNITS','MAX_FRAGMENT_UNIFORM_VECTORS','MAX_VERTEX_UNIFORM_VECTORS','MAX_VARYING_VECTORS','MAX_TEXTURE_SIZE','MAX_SAMPLES']) out[k] = gl0.getParameter(gl0[k]);
  const test = (name, { mat = 'MeshStandardMaterial', points = 0, shadow = false, aa = true, sun = true, map = false, prec }) => {
    const c = document.createElement('canvas'); c.width = 160; c.height = 90;
    const r = new T.WebGLRenderer({ canvas: c, antialias: aa, preserveDrawingBuffer: true, ...(prec && { precision: prec }) });
    const logs = []; const oe = console.error; console.error = (...a) => logs.push(a.join(' ').slice(0, 1500));
    r.setSize(160, 90, false); r.shadowMap.enabled = shadow;
    const s = new T.Scene(); s.background = new T.Color('#141018');
    const cam = new T.OrthographicCamera(-8, 8, 4.5, -4.5, 0.1, 100); cam.position.set(10, 10, 10); cam.lookAt(0, 0, 0);
    s.add(new T.HemisphereLight('#fff', '#222', 1));
    if (sun) { const d = new T.DirectionalLight('#fff', 1.6); d.position.set(5, 10, 2); d.castShadow = shadow; d.shadow.mapSize.set(2048, 2048); s.add(d); }
    for (let i = 0; i < points; i++) { const p = new T.PointLight('#fa5', 5, 8, 1.6); p.position.set(i - 5, 1, 0); s.add(p); }
    const m = new T[mat]({ color: '#c84' });
    if (map) { const cc = document.createElement('canvas'); cc.width = cc.height = 64; const x = cc.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0,0,64,64); x.fillStyle = '#888'; x.fillRect(0,0,32,32); m.map = new T.CanvasTexture(cc); }
    const b = new T.Mesh(new T.SphereGeometry(2), m); b.castShadow = b.receiveShadow = shadow; s.add(b);
    const f = new T.Mesh(new T.PlaneGeometry(400, 400), m); f.rotation.x = -Math.PI / 2; f.position.y = -2; f.receiveShadow = shadow; s.add(f);
    r.render(s, cam); r.render(s, cam);
    const gl = r.getContext(), px = new Uint8Array(160 * 90 * 4); gl.readPixels(0, 0, 160, 90, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const set = new Set(); for (let i = 0; i < px.length; i += 4) set.add(px[i] * 65536 + px[i+1] * 256 + px[i+2]);
    out[name] = { colores: set.size, llamadas: r.info.render.calls, err: gl.getError(), logs };
    console.error = oe; r.dispose(); r.forceContextLoss();
  };
  test('basico', { mat: 'MeshBasicMaterial' });
  test('basico sin antialias', { mat: 'MeshBasicMaterial', aa: false });
  test('standard', {});
  test('standard con textura', { map: true });
  test('standard + 12 luces', { points: 12 });
  test('standard + sombra', { shadow: true });
  test('todo', { points: 12, shadow: true, map: true });
  test('todo sin antialias', { points: 12, shadow: true, map: true, aa: false });
  done(out);
})().catch((e) => done(String(e.stack ?? e)));` });
console.log(JSON.stringify(stages, null, 1));

// El juego
await w.go('http://localhost:4000/');
fakePlayer('Ana', 'knight'); await sleep(3000);
const colors = () => w.raw('POST', '/execute/async', { script: `(${sceneColors})(arguments[0])`, args: [] });
const gls = () => w.js(() => { const g = window.__spy.gl; const r = g.map((x) => ({ ...x, gl: undefined, err: x.gl.getError(), perdido: x.gl.isContextLost(), w: x.gl.drawingBufferWidth, h: x.gl.drawingBufferHeight, fb: x.gl.checkFramebufferStatus(x.gl.FRAMEBUFFER) })); for (const x of g) x.draws = 0; return r; });
for (const [what, act] of [['lobby', null], ['intro', 'start'], ['sala', 'intro_done'], ['sala +5 s', null]]) {
  if (act) obs.send(act, {});
  if (act === 'intro_done') await w.key('\uE00C');
  await sleep(4000); await gls(); await sleep(1000);
  info(`Juego: ${what}`, { colores: await colors(), gl: await gls(), errores: await w.js(() => window.__spy.errors) });
}
screenShot(`diag-${which}`);
await w.quit(); drv.kill(); game.kill(); process.exit(0);
