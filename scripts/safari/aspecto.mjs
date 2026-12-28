import fs from 'node:fs';
import { spawn } from 'node:child_process';
import { startGame, startSpyProxy, webdriver, fakePlayer, observer, check, info, finish, sleep, screenShot, sceneColors } from './comun.mjs';
const acts = process.argv.slice(2);
const game = await startGame(); await startSpyProxy(4000);
const driver = spawn('safaridriver', ['-p', '4444'], { stdio: 'inherit' }); await sleep(2000);
const obs = observer(); await obs.ready;
const w = await webdriver('http://127.0.0.1:4444', { browserName: 'safari' });
const until = async (fn, ms) => { for (const end = Date.now() + ms; Date.now() < end; await sleep(200)) if (await fn()) return true; return false; };
const fps = (s) => w.raw('POST', '/execute/async', { script: `const done = arguments[1], t0 = performance.now(); let n = 0, worst = 0, last = t0;
  const f = (t) => { n++; worst = Math.max(worst, t - last); last = t; if (t - t0 < arguments[0] * 1000) requestAnimationFrame(f); else done({ fps: Math.round(n * 1000 / (t - t0)), peorMs: Math.round(worst), lienzo: document.getElementById('scene').width }); }; requestAnimationFrame(f);`, args: [s] });
let code = 1;
const mode = (m) => w.js((m) => { const q = document.getElementById('quality'); q.value = m; q.dispatchEvent(new Event('change')); }, m);
try {
  await w.raw('POST', '/timeouts', { script: 60000 });
  await w.raw('POST', '/window/rect', { x: 0, y: 0, width: 1920, height: 1080 }).catch(() => {});
  await w.go('http://localhost:4000/');
  const p1 = fakePlayer('Ana', 'knight'), p2 = fakePlayer('Beto', 'mage');
  await until(() => obs.lobby?.players.length === 2, 8000); await sleep(3000);
  info('Gráfica', await w.js(() => { const gl = document.createElement('canvas').getContext('webgl2'); const x = gl.getExtension('WEBGL_debug_renderer_info'); return [gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER), innerWidth, innerHeight, devicePixelRatio]; }));
  await w.click('#test + .sw'); await sleep(1500); await w.click('#start-btn');
  await until(() => obs.lobby?.state === 'playing', 4000); await sleep(2000); await w.key('\uE00C'); await sleep(1000);
  await w.key('g'); for (let i = 0; i < 4; i++) await w.key('b');
  const grab = async (name) => { screenShot('pantalla-' + name);
    info('Colores ' + name, String(await w.raw('POST', '/execute/async', { script: `(${sceneColors})(arguments[0])`, args: [] }).catch((e) => e)));
    info('Error GL ' + name, String(await w.js(() => document.getElementById('scene').getContext('webgl2')?.getError())));
    info('Avisos', await w.js(() => window.__spy.errors)); };
  for (const act of acts) {
    await w.key(act); await until(() => obs.snap?.phase === 'fighting', 25000); await sleep(4000);
    await grab('previa' + act);
    const modes = await w.js(() => !!document.getElementById('quality'));
    for (const m of modes ? ['high', 'fast'] : ['viejo']) { if (modes) await mode(m); await sleep(1500); info(m, await fps(4)); await grab(m + act); }
    if (modes) { await w.key('j'); await sleep(14000); await mode('high'); await sleep(1500); info('jefe', await fps(4)); await grab('jefe' + act); }
  }
  const s = await w.js(() => window.__spy.errors);
  check('Sin errores de JavaScript', !s.length, s);
  p1.stop(); p2.stop(); code = 0;
} catch (e) { console.error(e); await w.shot('error').catch(() => {}); check('Llega al final', false, String(e)); }
finally { code = finish('aspecto.json') || code; await w.quit(); driver.kill(); game.kill(); }
process.exit(code);
