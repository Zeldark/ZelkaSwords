// Prueba del mando en el Safari de un iPhone simulado (Xcode), con toques de verdad de varios dedos.
// Necesita Appium en marcha (npx appium) con el driver xcuitest y un simulador arrancado (UDID).
// Lo lanza .github/workflows/safari.yml.
import { startGame, startSpyProxy, webdriver, observer, check, info, finish, sleep } from './comun.mjs';
import { ROOMS } from '../../shared/content.js';
import { getLanIp } from '../../server/network.js';

const PROXY = 4000;
const game = await startGame();
await startSpyProxy(PROXY);
const obs = observer();
await obs.ready;
// Appium tarda en arrancar (hasta dos minutos en un Mac de GitHub).
for (let i = 0; i < 120; i++) { if (await fetch('http://127.0.0.1:4723/status').then((r) => r.ok, () => false)) break; await sleep(1000); }
const caps = {
  platformName: 'iOS', browserName: 'Safari', 'appium:automationName': 'XCUITest', 'appium:udid': process.env.UDID,
  'appium:wdaLaunchTimeout': 600000, 'appium:wdaConnectionTimeout': 600000, 'appium:simulatorStartupTimeout': 300000,
  'appium:newCommandTimeout': 600, 'appium:nativeWebTap': true, 'appium:safariInitialUrl': 'about:blank',
  'appium:webviewConnectTimeout': 120000,
};
// La primera vez Safari puede tardar más que Appium: se reintenta (lo lento ya queda compilado).
let w;
for (let i = 1; !w; i++) {
  try { w = await webdriver('http://127.0.0.1:4723', caps); } catch (e) { console.log(`Intento ${i}:`, e.message); if (i === 3) throw e; }
}
let code = 1;
const until = async (fn, ms) => { for (const end = Date.now() + ms; Date.now() < end; await sleep(200)) if (await fn()) return true; return false; };
const web = async () => { const c = await w.raw('GET', '/contexts'); await w.raw('POST', '/context', { name: c.find((x) => x.startsWith('WEBVIEW')) }); };
const native = () => w.raw('POST', '/context', { name: 'NATIVE_APP' });
const visible = (id) => w.js((i) => { const r = document.getElementById(i).getBoundingClientRect(); return r.width > 0 && r.height > 0; }, id);
const me = () => obs.snap?.players[0];

try {
  info('Dispositivo', { ios: w.caps.platformVersion, nombre: w.caps.deviceName });
  // Con la IP de la wifi, como hará el QR: http sin candado, igual que en la fiesta.
  await w.go(`http://${getLanIp()}:${PROXY}/play`);
  check('El mando se conecta', await until(() => visible('entry'), 20000));
  await w.shot('iphone-1-vertical');
  check('En vertical pide girar el móvil', await visible('rotate'));
  await w.raw('POST', '/orientation', { orientation: 'LANDSCAPE' });
  await sleep(2500);
  await w.shot('iphone-2-entrada');
  info('Pantalla', await w.js(() => ({ w: innerWidth, h: innerHeight, dpr: devicePixelRatio, segura: isSecureContext, wakeLock: 'wakeLock' in navigator, fullscreen: 'requestFullscreen' in document.documentElement })));
  await w.click('#btn-new');
  await sleep(1500);
  await w.shot('iphone-3-crear');
  const el = Object.values(await w.raw('POST', '/element', { using: 'css selector', value: '#name' }))[0];
  await w.raw('POST', `/element/${el}/value`, { text: 'Iphone' });
  await w.shot('iphone-4-teclado');
  await w.js(() => document.querySelector('[data-cls=mage]').click());
  await w.js(() => document.querySelector('#create [type=submit]').click());
  check('Entra en la partida', await until(() => obs.lobby?.players.length === 1, 8000), obs.lobby?.players[0] ?? '');
  await sleep(2000);
  await w.shot('iphone-5-mando');

  // Todo cabe en pantalla y nada se tapa.
  const boxes = await w.js(() => Object.fromEntries([...document.querySelectorAll('.act'), document.getElementById('stick-base'), document.getElementById('btn-shop'), document.getElementById('btn-emote')]
    .map((e) => { const r = e.getBoundingClientRect(); const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      return [e.dataset.btn ?? e.id, { x: r.x, y: r.y, w: r.width, h: r.height, dentro: r.x >= 0 && r.y >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, libre: e.contains(top) || e === top }]; })));
  check('Joystick y botones caben y no se tapan', Object.values(boxes).every((b) => b.dentro && b.libre), boxes);

  // Empieza la partida y se juega con dos dedos a la vez.
  obs.send('set_option', { key: 'testMode', value: true });
  obs.send('start', {});
  await sleep(500);
  obs.send('test', { cmd: 'god' });
  obs.send('intro_done', {});
  await sleep(2500);
  // De coordenadas de la página a las de la pantalla: Safari tiene barras alrededor de la página.
  await native();
  const src = await w.raw('GET', '/source');
  const m = src.match(/<XCUIElementTypeWebView[^>]*?x="(-?\d+)" y="(-?\d+)" width="(\d+)" height="(\d+)"/);
  info('Zona web en pantalla', m?.slice(1) ?? 'no encontrada');
  await web();
  const page = await w.js(() => ({ w: innerWidth, h: innerHeight }));
  // Un simulador recién arrancado va a tirones y junta los toques: se espera a que vaya fluido
  // y se apunta cuándo llega cada toque a la página, para distinguir un tirón de un fallo del juego.
  await w.js(() => {
    window.__tirones = []; window.__toques = [];
    let last = window.__inicio = performance.now();
    (function step(now) { if (now - last > 100) __tirones.push([Math.round(now), Math.round(now - last)]); last = now; requestAnimationFrame(step); })(last);
    for (const k of ['pointerdown', 'pointerup', 'pointercancel']) addEventListener(k, (e) => __toques.push([k.slice(7), e.target.id || e.target.closest('[data-btn]')?.dataset.btn, Math.round(e.timeStamp), Math.round(performance.now())]), true);
  });
  const calm = await until(() => w.js(() => performance.now() - (__tirones.at(-1)?.[0] ?? __inicio) > 5000), 120000);
  info('El simulador va fluido', { calm, tirones: await w.js(() => __tirones.length) });
  await native();
  const ox = m ? +m[1] + Math.max(0, (+m[3] - page.w) / 2) : 0, oy = m ? +m[2] + Math.max(0, +m[4] - page.h) : 0;
  const at = (b, dx = 0, dy = 0) => ({ x: Math.round(ox + b.x + b.w / 2 + dx), y: Math.round(oy + b.y + b.h / 2 + dy) });
  const finger = (id, actions) => ({ type: 'pointer', id, parameters: { pointerType: 'touch' }, actions });
  const move = (p, duration = 0) => ({ type: 'pointerMove', duration, ...p });
  const down = { type: 'pointerDown', button: 0 }, up = { type: 'pointerUp', button: 0 }, wait = (duration) => ({ type: 'pause', duration });
  const from = { ...me() };
  obs.events.length = 0;
  const taps = [];
  for (let i = 0; i < 5; i++) taps.push(down, wait(80), up, wait(220));
  await w.raw('POST', '/actions', { actions: [
    finger('izq', [move(at(boxes['stick-base'])), down, move(at(boxes['stick-base'], 45, 0), 150), wait(1800), up]),
    finger('der', [move(at(boxes.attack)), wait(300), ...taps]),
  ] });
  await sleep(500);
  const to = me();
  check('El joystick mueve al personaje', Math.hypot(to.x - from.x, to.z - from.z) > 1, { de: [from.x, from.z], a: [to.x, to.z] });
  const shots = obs.events.filter((e) => e.k === 'shoot').length;
  check('Ataca con el otro dedo a la vez que se mueve', shots >= 2, `${shots} disparos`);
  // Al soltar se para (nada de personajes que siguen andando solos).
  const a = { ...me() }; await sleep(700); const b = me();
  check('Al soltar el joystick se para', Math.hypot(a.x - b.x, a.z - b.z) < 0.3);
  // Mantener pulsado: ataque cargado, sin menú de copiar ni lupa.
  obs.events.length = 0;
  await w.raw('POST', '/actions', { actions: [finger('der', [move(at(boxes.attack)), down, wait(2600), up])] });
  await sleep(600);
  check('Mantener pulsado hace el ataque cargado', obs.events.some((e) => e.k === 'charged'));
  // Doble toque rápido: no debe hacer zoom.
  await w.raw('POST', '/actions', { actions: [finger('der', [move(at(boxes.dodge)), down, wait(40), up, wait(60), down, wait(40), up])] });
  await web();
  info('Toques en la página [tipo, dónde, dado, recibido] (ms)', await w.js(() => __toques));
  info('Tirones [cuándo, cuánto] (ms)', await w.js(() => __tirones.slice(-30)));
  check('El doble toque no hace zoom', await w.js(() => (visualViewport?.scale ?? 1) === 1 && scrollX === 0 && scrollY === 0));
  await w.shot('iphone-6-jugando');

  // Tienda y mejoras.
  obs.send('test', { cmd: 'points' });
  obs.send('test', { cmd: 'goto', room: 'camp' });
  await sleep(2500);
  await w.click('#btn-shop');
  await sleep(1200);
  await w.shot('iphone-7-tienda');
  await w.js(() => document.getElementById('shop-close').click());
  await w.js(() => document.getElementById('btn-skills').click());
  await sleep(1200);
  await w.shot('iphone-8-mejoras');
  await w.js(() => document.getElementById('skills-close').click());

  // El jefe final se transforma: nadie se puede mover y el móvil lo avisa.
  obs.send('test', { cmd: 'room', room: ROOMS.length - 1 });
  await until(() => obs.snap?.enemies.some((e) => e.boss && e.state !== 'spawn'), 45000);
  check('El jefe final cambia de forma', await until(async () => { if (obs.snap?.trance) return true; obs.send('test', { cmd: 'hurtboss' }); await sleep(300); }, 20000));
  check('El móvil avisa: «¡No puedes moverte!»', await until(() => visible('trance-overlay'), 3000));
  await w.shot('iphone-10-trance');
  check('El aviso se quita al acabar', await until(async () => !(await visible('trance-overlay')), 10000));
  obs.send('test', { cmd: 'room', room: 4 });

  // Salir de Safari y volver: se reconecta solo.
  await w.raw('POST', '/execute/sync', { script: 'mobile: backgroundApp', args: [{ seconds: 12 }] });
  await sleep(1000);
  await web();
  check('Al volver a Safari se reconecta solo', await until(() => me()?.connected, 10000));
  // Girar a vertical y volver.
  await w.raw('POST', '/orientation', { orientation: 'PORTRAIT' });
  await sleep(1500);
  await w.raw('POST', '/orientation', { orientation: 'LANDSCAPE' });
  await sleep(2000);
  await w.shot('iphone-9-tras-girar');
  // Con monedas y puntos a la vez, los botones de arriba siguen en una línea y el especial no los tapa.
  check('Monedas y puntos se ven enteros', await w.js(() => ['wallet', 'points'].every((id) => {
    const e = document.getElementById(id), r = e.getBoundingClientRect();
    return r.width > 0 && r.right <= innerWidth && document.elementFromPoint(r.x + r.width / 2, r.bottom - 1)?.closest('button') === e.closest('button');
  })));
  const s = await w.js(() => window.__spy.errors);
  check('Sin errores de JavaScript', !s.length, s);
  code = 0;
} catch (e) {
  console.error(e);
  await w.shot('iphone-error').catch(() => {});
  check('La prueba llega hasta el final', false, String(e));
} finally {
  code = finish('iphone.json') || code;
  await w.quit();
  game.kill();
}
process.exit(code);
