// Prueba de la pantalla de la tele en el Safari de verdad de un Mac (safaridriver).
// Uso (en un Mac): sudo safaridriver --enable && npm ci && node scripts/safari/tele.mjs
// Con argumentos solo prueba esos jefes (p. ej. `tele.mjs 1 2 3`); sin ellos, lobby, intro, combate y pausa.
// Deja capturas y resultados en safari-out/. Lo lanza .github/workflows/safari.yml.
import { spawn } from 'node:child_process';
import { startGame, startSpyProxy, webdriver, fakePlayer, observer, check, info, finish, sleep, READ_PIXELS, readScene, imageControl } from './comun.mjs';

const acts = process.argv.slice(2).map(Number);
const name = acts.length ? `tele-jefes-${acts.join('')}` : 'tele';
const ESC = '\uE00C', DRIVER = 4444, PROXY = 4000;
const game = await startGame();
const proxy = await startSpyProxy(PROXY);
proxy.patches = READ_PIXELS;
const driver = spawn('safaridriver', ['-p', String(DRIVER)], { stdio: 'inherit' });
await sleep(2000);
const obs = observer();
await obs.ready;
const w = await webdriver(`http://127.0.0.1:${DRIVER}`, { browserName: 'safari' });
let code = 1;
const spy = () => w.js(() => ({ ...window.__spy, gl: window.__spy.gl.map((x) => ({ ...x, gl: undefined })), ctx: window.__spy.ctx.map((c) => ({ state: c.state, t: c.currentTime })) }));
// Fotogramas por segundo reales durante unos segundos.
const fps = (s) => w.raw('POST', '/execute/async', {
  script: `const done = arguments[1], t0 = performance.now(); let n = 0, worst = 0, last = t0;
    const f = (t) => { n++; worst = Math.max(worst, t - last); last = t; if (t - t0 < arguments[0] * 1000) requestAnimationFrame(f); else done({ fps: Math.round(n * 1000 / (t - t0)), peorMs: Math.round(worst) }); };
    requestAnimationFrame(f);`, args: [s] });
// La escena se dibuja de verdad (no basta con que haya fotogramas).
const drawn = async (where) => {
  const n = await readScene(w, `escena-${where}`);
  check(`Safari dibuja el 3D (${where})`, n > 1000, `${n} colores`);
};
const until = async (fn, ms) => { for (const end = Date.now() + ms; Date.now() < end; await sleep(200)) if (await fn()) return true; return false; };

try {
  info('Navegador', `${w.caps.browserName} ${w.caps.browserVersion} (${w.caps.platformName})`);
  await w.raw('POST', '/timeouts', { script: 60000 });
  await w.raw('POST', '/window/rect', { x: 0, y: 0, width: 1600, height: 1000 }).catch(() => {});
  await w.go(`http://localhost:${PROXY}/__vacio`);
  info('Imágenes en la gráfica, sin el juego', await imageControl(w).catch(String));
  await w.go(`http://localhost:${PROXY}/`);
  check('La tele se conecta al servidor', await until(async () => (await w.js(() => document.getElementById('qr').src)).startsWith('data:image'), 15000));
  info('Pantalla', await w.js(() => ({ w: innerWidth, h: innerHeight, dpr: devicePixelRatio })));
  info('Gráfica', await w.js(() => {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return 'sin WebGL2';
    const x = gl.getExtension('WEBGL_debug_renderer_info');
    return gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
  }));
  // Control: antes de tocar nada Safari debe bloquear el sonido. Si no, la prueba de audio no vale.
  await w.js(() => { window.__antes = 'pendiente'; new Audio('/assets/audio/sfx-hit.mp3').play().then(() => { window.__antes = 'ok'; }, (e) => { window.__antes = e.name; }); });
  await sleep(1500);
  const control = await w.js(() => window.__antes);
  info('Sonido antes del primer clic (automatizado no cuenta; ver audio.mjs)', control);

  // Lobby: entra un jugador, modo prueba y a jugar con el botón grande.
  const p1 = fakePlayer('Ana', 'knight'), p2 = fakePlayer('Beto', 'mage');
  await until(() => obs.lobby?.players.length === 2, 8000);
  await sleep(4000);
  await w.shot('tele-1-lobby');
  await w.click('#test + .sw');
  check('La casilla de modo prueba funciona', await until(() => obs.lobby?.options.testMode, 4000));
  await sleep(2500);
  info('Audio en el lobby', await spy());
  await w.click('#start-btn');
  check('El botón A JUGAR empieza la partida', await until(() => obs.lobby?.state === 'playing', 4000));
  if (!acts.length) {
    // Intro: las cuatro tarjetas van al ritmo de la voz.
    await sleep(4000);
    await w.shot('tele-2-intro');
    const cards = [];
    await until(async () => {
      const c = await w.js(() => (document.getElementById('intro').classList.contains('hidden') ? null : document.getElementById('intro-text').textContent));
      if (c && cards.at(-1)?.c !== c) cards.push({ c, at: Date.now() });
      return !c;
    }, 60000);
    const secs = cards.slice(1).map((c, i) => +((c.at - cards[i].at) / 1000).toFixed(1));
    check('La intro va al ritmo de la voz (nadie se la salta)', cards.length === 4 && secs.every((s) => s > 2.5), secs);
    await until(() => obs.snap?.phase === 'fighting', 20000);
  }
  await sleep(2000);
  await w.key('g');
  for (let i = 0; i < 4; i++) await w.key('b');   // 2 mandos falsos + 4 bots = 6, como en la fiesta
  if (!acts.length) {
    await sleep(3000);
    await w.shot('tele-3-combate');
    await drawn('combate');
    info('Fluidez en combate', await fps(6));

  }
  // Un salto por cada acto y su jefe.
  for (const act of acts) {
    await w.key(String(act));
    await sleep(2500);
    if (act < 7) await w.key('j');
    const boss = await until(() => obs.snap?.enemies.some((e) => e.boss), 45000);
    check(`Acto ${act}: sale el jefe`, boss, obs.snap?.enemies.find((e) => e.boss)?.name ?? '');
    await sleep(7000);
    await w.shot(`tele-4-jefe-${act}`);
    await drawn(`jefe-${act}`);
    info(`Fluidez con el jefe ${act}`, await fps(4));
  }
  if (!acts.length) {
    await w.key('h');
    await sleep(5000);
    await w.shot('tele-5-hoguera');

    // Pausa y pantalla completa.
    await w.key('p');
    check('P pone la pausa', await until(() => obs.snap?.paused, 3000));
    await w.shot('tele-6-pausa');
    await w.key(ESC);
    check('Esc quita la pausa', await until(() => !obs.snap?.paused, 3000));
    await w.key('f');
    await sleep(2500);
    const full = () => w.js(() => !!(document.fullscreenElement ?? document.webkitFullscreenElement));
    check('F pone pantalla completa', await full());
    await w.key('p');
    check('En pantalla completa el teclado sigue funcionando', await until(() => obs.snap?.paused, 3000));
    await w.key('p');
    await w.key('f');
  }

  // Audio de toda la sesión.
  const s = await spy();
  info('Audio al final', s);
  check('El motor de sonido está en marcha', s.ctx.some((c) => c.state === 'running' && c.t > 5), s.ctx);
  check('Se decodifican los efectos', s.decoded >= 10 && !s.decodeErrors.length, s.decoded);
  // La última puede seguir cargándose cuando se mira: eso no es un bloqueo.
  const blocked = s.media.filter((m, i) => m.at > 0 && m.src !== 'sfx-hit.mp3' && !['ok', 'AbortError'].includes(m.result) && !(m.result === 'pendiente' && i === s.media.length - 1));
  check('Safari no bloquea ninguna voz ni música', !blocked.length, blocked.map((m) => `${m.src}: ${m.result}`));
  check('Sin errores de JavaScript', !s.errors.length, s.errors);
  check('El 3D sigue vivo (contexto WebGL no perdido)', await w.js(() => !document.getElementById('scene').getContext('webgl2')?.isContextLost()));
  p1.stop(); p2.stop();
  code = 0;
} catch (e) {
  console.error(e);
  await w.shot('tele-error').catch(() => {});
  check('La prueba llega hasta el final', false, String(e));
} finally {
  code = finish(`${name}.json`) || code;
  await w.quit();
  driver.kill(); game.kill();
}
process.exit(code);
