// Diagnóstico temporal: qué parte del juego hace que Safari pierda el contexto WebGL.
import { spawn, execSync } from 'node:child_process';
import { startGame, startSpyProxy, webdriver, fakePlayer, observer, info, sleep, screenShot, sceneColors } from './comun.mjs';
const which = process.argv[2];
const game = await startGame(); const srv = await startSpyProxy(4000);
const obs = observer(); await obs.ready; fakePlayer('Ana', 'knight');
const drv = which === 'safari' ? spawn('safaridriver', ['-p', '4444']) : spawn(`${process.env.CHROMEWEBDRIVER}/chromedriver`, ['--port=4444']);
await sleep(2000);
const w = await webdriver('http://127.0.0.1:4444', { browserName: which });
const ANTES = [['/models.js', 'loader.register(', '((x) => x)(']];
const SIN_CALENTAR = [['/main.js', '\nwarmUp();', '']], SIN_SOMBRAS = [['/scene.js', 'renderer.shadowMap.enabled = true', 'renderer.shadowMap.enabled = false']];
const V = { nuevo: [], antes: ANTES, antesSinCalentar: [...ANTES, ...SIN_CALENTAR], antesSinSombras: [...ANTES, ...SIN_SOMBRAS], nuevoOtraVez: [] };
await w.raw('POST', '/timeouts', { script: 15000 });
for (const [name, patches] of Object.entries(V)) {
  srv.patches = patches;
  const t0 = Date.now();
  const look = async (what) => {
    const colores = await w.raw('POST', '/execute/async', { script: `(${sceneColors})(arguments[0])`, args: [] }).catch((e) => String(e).slice(-60));
    const gl = await w.js(() => window.__spy.gl.map((x) => `perdido ahora ${x.gl.isContextLost()} ${x.perdido.join(' ')} err ${x.gl.getError()} dibujos ${x.draws} malos ${x.bad.length} ${x.gl.drawingBufferWidth}x${x.gl.drawingBufferHeight}`)).catch(String);
    info(`${name} ${((Date.now() - t0) / 1000).toFixed(0)} s ${what}`, { colores, gl, heroes: await w.js(() => document.getElementById('count').textContent), servidor: obs.lobby?.players.length, estado: obs.lobby?.state });
  };
  await w.go(`http://localhost:4000/?${name}`);
  await sleep(1500); await look('lobby'); await sleep(3000); await look('lobby'); await sleep(4000); await look('lobby');
  obs.send('set_option', { key: 'testMode', value: true }); obs.send('start', {}); await sleep(1500);
  await w.key('\uE00C'); await sleep(3000); await look('sala');
  await sleep(4000); await look('sala'); screenShot(`diag-${name}-sala`);
  await w.key('5'); await sleep(1000); await w.key('j'); await sleep(8000); await look('jefe'); screenShot(`diag-${name}-jefe`);
  info(`${name} errores`, await w.js(() => window.__spy.errors));
  obs.send('pause', {}); await sleep(300); obs.send('pause_action', { action: 'lobby' }); await sleep(500);
}
srv.patches = [];
if (which === 'safari') {
  try {
    console.log(execSync(`log show --last 7m --style compact --predicate '(process CONTAINS "WebKit" OR process CONTAINS "Safari" OR process == "kernel") AND (eventMessage CONTAINS[c] "GPU" OR eventMessage CONTAINS[c] "context lost" OR eventMessage CONTAINS[c] "command buffer" OR eventMessage CONTAINS[c] "jetsam" OR eventMessage CONTAINS[c] "WebGL") AND NOT (eventMessage CONTAINS "duplicate report")' | grep -iv "assertion\\|RunningBoard" | cut -c1-400 | awk '!v[substr($0,25)]++' | head -120`, { maxBuffer: 1e8 }).toString());
  } catch (e) { console.log(String(e).slice(0, 500)); }
  try { console.log(execSync('ls -t ~/Library/Logs/DiagnosticReports /Library/Logs/DiagnosticReports | head -20; sysctl hw.memsize').toString()); } catch { /* nada */ }
}
await w.quit(); drv.kill(); game.kill(); process.exit(0);
