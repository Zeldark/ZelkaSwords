import fs from 'node:fs';
import { spawn } from 'node:child_process';
import { startGame, startSpyProxy, webdriver, fakePlayer, observer, check, info, finish, sleep } from './comun.mjs';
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
  const grab = async (name) => {
    const r = await w.raw('POST', '/execute/async', { script: `const done = arguments[0]; requestAnimationFrame(() => { const c = document.getElementById('scene'); const gl = c.getContext('webgl2');
      const o = document.createElement('canvas'); o.width = 960; o.height = 540; const g = o.getContext('2d'); g.drawImage(c, 0, 0, 960, 540); const d = g.getImageData(0, 0, 960, 540).data; let sum = 0, al = 0; for (let i = 0; i < d.length; i += 4) { sum += d[i] + d[i+1] + d[i+2]; al += d[i+3]; }
      const px = new Uint8Array(4); gl.readPixels(c.width >> 1, c.height >> 1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      done({ media: sum / (960 * 540 * 3), alfa: al / (960 * 540), error: gl.getError(), centro: [...px], attrs: gl.getContextAttributes(), url: o.toDataURL('image/png') }); });`, args: [] });
    fs.writeFileSync('safari-out/lienzo-' + name + '.png', Buffer.from(r.url.split(',')[1], 'base64')); delete r.url; info('Lienzo ' + name, r); await w.shot('captura-' + name); };
  for (const act of acts) {
    await w.key(act); await until(() => obs.snap?.phase === 'fighting', 25000); await sleep(4000);
    const modes = await w.js(() => !!document.getElementById('quality'));
    for (const m of modes ? ['high', 'fast'] : ['viejo']) { if (modes) await mode(m); await sleep(1500); info(m, await fps(4)); await grab(m + act); }
  }
  const s = await w.js(() => window.__spy.errors);
  check('Sin errores de JavaScript', !s.length, s);
  p1.stop(); p2.stop(); code = 0;
} catch (e) { console.error(e); await w.shot('error').catch(() => {}); check('Llega al final', false, String(e)); }
finally { code = finish('aspecto.json') || code; await w.quit(); driver.kill(); game.kill(); }
process.exit(code);
