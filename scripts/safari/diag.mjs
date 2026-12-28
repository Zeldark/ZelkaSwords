// Diagnóstico temporal: qué parte del juego hace que Safari pierda el contexto WebGL.
import { spawn, execSync } from 'node:child_process';
import { startGame, startSpyProxy, webdriver, fakePlayer, observer, info, sleep, screenShot } from './comun.mjs';
const which = process.argv[2];
const game = await startGame(); const srv = await startSpyProxy(4000);
const obs = observer(); await obs.ready; fakePlayer('Ana', 'knight');
const drv = which === 'safari' ? spawn('safaridriver', ['-p', '4444']) : spawn(`${process.env.CHROMEWEBDRIVER}/chromedriver`, ['--port=4444']);
await sleep(2000);
const w = await webdriver('http://127.0.0.1:4444', { browserName: which });
const ANTES = [['/models.js', 'loader.register(', '((x) => x)(']];
const V = {
  conTexturasCompartidas: [],
  antes: ANTES,
  sinCalentar: [['/main.js', '\nwarmUp();', '']],
  sinAsync: [['/main.js', 'if (renderer.compileAsync)', 'if (false)']],
  sinSombras: [['/scene.js', 'renderer.shadowMap.enabled = true', 'renderer.shadowMap.enabled = false']],
  sinAntialias: [['/scene.js', 'antialias: true', 'antialias: false']],
  unaLuz: [['/scene.js', 'const TORCH_POOL = 12', 'const TORCH_POOL = 1']],
  sinCalentarNiSombras: [['/main.js', '\nwarmUp();', ''], ['/scene.js', 'renderer.shadowMap.enabled = true', 'renderer.shadowMap.enabled = false']],
  sinNada: [['/main.js', '\nwarmUp();', ''], ['/scene.js', 'renderer.shadowMap.enabled = true', 'renderer.shadowMap.enabled = false'],
    ['/scene.js', 'antialias: true', 'antialias: false'], ['/scene.js', 'const TORCH_POOL = 12', 'const TORCH_POOL = 1']],
};
for (const [name, patches] of Object.entries(V)) {
  srv.patches = name === 'conTexturasCompartidas' || name === 'antes' ? patches : [...ANTES, ...patches];
  await w.go('http://localhost:4000/shared/config.js'); await sleep(1500);
  await w.go(`http://localhost:4000/?${name}`);
  await sleep(10000);
  info(name, await w.js(() => window.__spy.gl.map((x) => ({ ...x, gl: undefined, ahora: x.gl.isContextLost(), t: Math.round(performance.now()) }))).catch(String));
}
srv.patches = [];
screenShot(`diag-${which}`);
if (which === 'safari') {
  try {
    console.log(execSync(`log show --last 4m --style compact --predicate '(process CONTAINS "WebKit" OR process CONTAINS "Safari" OR process == "kernel") AND (eventMessage CONTAINS[c] "GPU" OR eventMessage CONTAINS[c] "context lost" OR eventMessage CONTAINS[c] "command buffer" OR eventMessage CONTAINS[c] "jetsam" OR eventMessage CONTAINS[c] "WebGL")' | grep -iv "assertion\\|RunningBoard" | cut -c1-400 | awk '!v[substr($0,25)]++' | head -120`, { maxBuffer: 1e8 }).toString());
  } catch (e) { console.log(String(e).slice(0, 500)); }
  try { console.log(execSync('ls -t ~/Library/Logs/DiagnosticReports /Library/Logs/DiagnosticReports | head -20; sysctl hw.memsize').toString()); } catch { /* nada */ }
}
await w.quit(); drv.kill(); game.kill(); process.exit(0);
