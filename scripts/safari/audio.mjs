// ¿Deja Safari sonar la música y las voces? Con safaridriver no vale: automatizado no aplica el bloqueo
// de sonido. Aquí se abre Safari normal y se pulsa Enter de verdad (System Events), como en la fiesta.
// La página cuenta lo que pasa mandando su registro al proxy (POST /__spy).
import { execFileSync } from 'node:child_process';
import { MSG } from '../../shared/protocol.js';
import { screenShot, startGame, startSpyProxy, fakePlayer, observer, check, info, finish, sleep } from './comun.mjs';

const PROXY = 4000;
const game = await startGame();
const srv = await startSpyProxy(PROXY);
const obs = observer();
await obs.ready;
const osa = (s) => { try { return execFileSync('osascript', ['-e', s], { timeout: 20000 }).toString().trim(); } catch (e) { return `error: ${e.stderr}`; } };
const shot = screenShot;
const until = async (fn, ms) => { for (const end = Date.now() + ms; Date.now() < end; await sleep(200)) if (await fn()) return true; return false; };
const media = (re) => (srv.report?.media ?? []).filter((m) => re.test(m.src));
const ok = (l) => l.length > 0 && l.every((m) => ['ok', 'AbortError'].includes(m.result)) && l.some((m) => m.result === 'ok');

const p = fakePlayer('Ana', 'knight');
execFileSync('open', ['-a', 'Safari', `http://localhost:${PROXY}/?control`]);
check('La página carga en Safari sin automatizar', await until(() => srv.report, 40000));
await until(() => media(/hit/).length && media(/hit/)[0].result !== 'pendiente', 8000);
check('Control: Safari bloquea el sonido antes de tocar nada', media(/hit/)[0]?.result === 'NotAllowedError', media(/hit/)[0]?.result ?? '');
await until(() => obs.lobby?.players.length === 1 && srv.report.estado === 'Conectado', 20000);
shot('audio-1-antes');
info('Enter', osa('tell application "Safari" to activate\ndelay 1\ntell application "System Events" to key code 36') || 'pulsado');
check('Enter empieza la partida', await until(() => obs.lobby?.state === 'playing', 5000));
await until(() => media(/intro-2/).some((m) => m.result !== 'pendiente') || srv.report.voices >= 2, 25000);
shot('audio-2-intro');
info('Registro', srv.report);
check('La música suena', ok(media(/^music/)) || srv.report.loops > 0, media(/^music/));
check('Las voces suenan sin tocar nada más', ok(media(/^intro/)) || srv.report.voices >= 2, media(/^intro|^sala/));
check('El motor de efectos está en marcha', srv.report.ctx.some((c) => c.state === 'running' && c.t > 1), srv.report.ctx);
// Se salta la intro y se mira la sala tal como sale en pantalla.
osa('tell application "System Events" to key code 53');
obs.send(MSG.INTRO_DONE);
await sleep(6000);
shot('audio-3-combate');
p.stop();
const code = finish('audio.json');
game.kill();
process.exit(code);
