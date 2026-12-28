// Diagnóstico temporal: qué pieza de la escena deja colgado el proceso gráfico de Safari.
// No lee el lienzo (eso bloquea a Safari): mira la pantalla de verdad y la pila del proceso gráfico.
import { spawn, execSync } from 'node:child_process';
import { startGame, startSpyProxy, webdriver, fakePlayer, observer, info, sleep, screenShot } from './comun.mjs';
const which = process.argv[2];
const sh = (c) => { try { return execSync(c, { maxBuffer: 1e8, timeout: 40000 }).toString(); } catch (e) { return `(${c}: ${String(e.message).slice(0, 200)})`; } };
const game = await startGame(); const srv = await startSpyProxy(4000);
const obs = observer(); await obs.ready; fakePlayer('Ana', 'knight');
const drv = which === 'safari' ? spawn('safaridriver', ['-p', '4444']) : spawn(`${process.env.CHROMEWEBDRIVER}/chromedriver`, ['--port=4444']);
await sleep(2500);
obs.send('set_option', { key: 'testMode', value: true }); obs.send('start', {}); obs.send('intro_done', {});
await sleep(300); obs.send('test', { cmd: 'god' }); obs.send('test', { cmd: 'bot' });
const w = await webdriver('http://127.0.0.1:4444', { browserName: which });
info('versión', `${w.caps.browserVersion} ${sh('sw_vers -productVersion').trim()} ${sh('sysctl -n machdep.cpu.brand_string').trim()}`);
await w.raw('POST', '/timeouts', { script: 15000 });

// Cada fotograma: window.__f(scene) esconde lo que diga la variante.
const HOOK = ['/main.js', '  renderer.render(scene, camera);', '  window.__f?.(scene, THREE); renderer.render(scene, camera); window.__n = (window.__n ?? 0) + 1;'];
const WARM = ['/main.js', '\nwarmUp();', ''];
const hide = (cond) => `(s) => s.traverse((o) => { if (${cond}) o.visible = false; })`;
const V = {
  todo: [],
  soloSuelo: [WARM, hide('o.isMesh && o !== s.userData.ground || o.isPoints || o.isSprite')],
  materialBasico: [WARM, '(s, T) => { s.overrideMaterial ??= new T.MeshBasicMaterial({ color: "#8a8" }); }'],
  sinPersonajes: [WARM, hide('o.isSkinnedMesh')],
  sinInstancias: [WARM, hide('o.isInstancedMesh')],
  sinParticulas: [WARM, hide('o.isPoints || o.isSprite')],
  sinSombras: [WARM, ['/scene.js', 'renderer.shadowMap.enabled = true', 'renderer.shadowMap.enabled = false']],
  sinAntialias: [WARM, ['/scene.js', 'antialias: true', 'antialias: false']],
  pequeno: [WARM, ['/scene.js', 'const maxRatio = Math.min(window.devicePixelRatio, 1.5)', 'const maxRatio = 0.3']],
  unaLuz: [WARM, ['/scene.js', 'const TORCH_POOL = 12', 'const TORCH_POOL = 1']],
};
for (const [name, list] of Object.entries(V)) {
  const f = list.find((x) => typeof x === 'string');
  srv.patches = [HOOK, ...list.filter(Array.isArray)];
  if (f) srv.patches.push(['/main.js', '\nwarmUp', `\nwindow.__f = ${f};\nwarmUp`]);
  if (f && list.includes(WARM)) srv.patches = [HOOK, ['/main.js', '\nwarmUp();', `\nwindow.__f = ${f};`]];
  if (which === 'safari') sh('pkill -f com.apple.WebKit.GPU');   // proceso gráfico limpio para cada una
  await w.go(`http://localhost:4000/?${name}`);
  await w.js(() => { const s = document.createElement('style'); s.textContent = 'body > *:not(canvas) { display: none !important }'; document.head.append(s); });
  await sleep(name === 'todo' ? 20000 : 10000);
  screenShot(`${which}-${name}`);
  info(name, { fotogramas: await w.js(() => window.__n).catch(String), errores: await w.js(() => window.__spy.errors.slice(0, 4)).catch(String),
    cpu: sh("ps -Ao pcpu,comm | grep -iE 'WebKit|MTLCompiler|WindowServer|Chrome Helper' | sort -rn | head -5").trim().split('\n').map((l) => l.trim().replace(/\/.*\//, '')) });
  if (which === 'safari' && ['todo', 'soloSuelo'].includes(name)) {
    const out = sh('sudo sample $(pgrep -f com.apple.WebKit.GPU | tail -1) 2 -mayDie 2>/dev/null');
    console.log(out.split('\n').filter((l) => /Thread_|ANGLE|gl::|rx::|Metal|IOGPU|MTL|Paravirt|semaphore|wait|WebCore|WebGL/.test(l)).map((l) => l.slice(0, 190)).slice(0, 90).join('\n'));
  }
}
await w.quit(); drv.kill(); game.kill(); process.exit(0);
