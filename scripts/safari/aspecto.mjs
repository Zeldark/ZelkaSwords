import { spawn } from 'node:child_process';
import { startGame, startSpyProxy, webdriver, fakePlayer, observer, check, info, finish, sleep, READ_PIXELS, readScene, imageControl } from './comun.mjs';
const LINE = '  draw(timer.getElapsed());';
const game = await startGame(); const proxy = await startSpyProxy(4000);
proxy.patches = READ_PIXELS.map(([f, a, b]) => [f, LINE, b.replace('  renderer.render(scene, camera);', LINE)]);
const driver = spawn('safaridriver', ['-p', '4444'], { stdio: 'inherit' }); await sleep(2000);
const obs = observer(); await obs.ready;
const w = await webdriver('http://127.0.0.1:4444', { browserName: 'safari' });
const until = async (fn, ms) => { for (const end = Date.now() + ms; Date.now() < end; await sleep(200)) if (await fn()) return true; return false; };
const mode = (m) => w.js((m) => { const q = document.getElementById('quality'); q.value = m; q.dispatchEvent(new Event('change')); }, m);
let code = 1;
try {
  await w.raw('POST', '/timeouts', { script: 60000 });
  await w.raw('POST', '/window/rect', { x: 0, y: 0, width: 1280, height: 800 }).catch(() => {});
  await w.go('http://localhost:4000/');
  const p1 = fakePlayer('Ana', 'knight'), p2 = fakePlayer('Beto', 'mage');
  await until(() => obs.lobby?.players.length === 2, 8000); await sleep(3000);
  info('Control de imágenes', await imageControl(w));
  await w.click('#test + .sw'); await sleep(1500); await w.click('#start-btn');
  await until(() => obs.lobby?.state === 'playing', 4000); await sleep(2000); await w.key('\uE00C'); await sleep(1000);
  await w.key('g'); for (let i = 0; i < 4; i++) await w.key('b');
  const see = async (where) => { for (const m of ['high', 'fast']) { await mode(m); await sleep(1500); const n = await readScene(w, `${where}-${m}`); check(`Se dibuja ${where} ${m}`, n > 1000, `${n} colores`); } };
  await w.key('1'); await until(() => obs.snap?.phase === 'fighting', 25000); await sleep(4000); await see('sala');
  await w.key('j'); await until(() => obs.snap?.enemies.some((e) => e.boss), 45000); await sleep(8000); await see('jefe');
  const s = await w.js(() => window.__spy.errors); check('Sin errores de JavaScript', !s.length, s);
  p1.stop(); p2.stop(); code = 0;
} catch (e) { console.error(e); check('Llega al final', false, String(e)); }
finally { code = finish('aspecto.json') || code; await w.quit(); driver.kill(); game.kill(); }
process.exit(code);
