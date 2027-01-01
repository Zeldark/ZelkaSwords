// Punto de entrada: servidor web (Express), WebSocket y bucle de simulación.
import { runTestCommand } from './testmode.js';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { WebSocketServer } from 'ws';
import QRCode from 'qrcode';

import {
  DEFAULT_PORT, TICK_RATE, SNAPSHOT_RATE, PAD_STATE_MS, PAD_SILENCE, MAX_PLAYERS, MAX_PLAYERS_LIMIT, PLAYER, CLASSES,
} from '../shared/config.js';
import { MSG, encode, decode } from '../shared/protocol.js';
import { DIFFICULTIES, STARTS } from '../shared/content.js';
import { getLanIps, listenOnFreePort, openBrowser } from './network.js';
import { loadProfiles, getProfile, saveProfile, newToken, DATA_DIR } from './persistence.js';
import { Game } from './game.js';
import { logPad } from './registro.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(ROOT); // data/ siempre relativo a la raíz del proyecto

// ---------- HTTP ----------
const app = express();
app.use('/', express.static(path.join(ROOT, 'client-host')));
app.use('/play', express.static(path.join(ROOT, 'client-pad')));
app.use('/shared', express.static(path.join(ROOT, 'shared')));
app.use('/assets', express.static(path.join(ROOT, 'assets')));
// Lista de audios opcionales que existen, para que el PC no pida archivos que no hay.
// Imágenes de assets/ui que existen (la intro usa sus imágenes solo si están).
app.get('/api/ui', (_req, res) => {
  try { res.json(fs.readdirSync(path.join(ROOT, 'assets', 'ui'))); } catch { res.json([]); }
});
app.get('/api/audio', (_req, res) => {
  let files = [];
  try { files = fs.readdirSync(path.join(ROOT, 'assets', 'audio')).filter((f) => f.endsWith('.mp3')); } catch {}
  res.json(files);
});
// Audios de la voz propia del narrador (assets/audio/voz/<id>.mp3…; lista en shared/voice.js).
app.get('/api/voice', (_req, res) => {
  let files = [];
  try { files = fs.readdirSync(path.join(ROOT, 'assets', 'audio', 'voz')).filter((f) => /\.(mp3|m4a|wav|ogg)$/i.test(f)); } catch {}
  res.json(files);
});
app.use('/vendor/three', express.static(path.join(ROOT, 'node_modules', 'three')));

const server = http.createServer(app);
// noServer: el WebSocket se engancha a mano para que un puerto ocupado no lance errores
// sin capturar (así listenOnFreePort puede probar el siguiente).
const wss = new WebSocketServer({ noServer: true });
server.on('upgrade', (req, socket, head) => {
  if (new URL(req.url, 'http://x').pathname !== '/ws') return socket.destroy();
  wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req));
});

const game = new Game();
loadProfiles();

let port = 0;
let lanIps = [];
let currentIp = '';
let padUrl = '';
let qrDataUrl = '';

// Genera la URL del mando y su QR para una IP de la red local.
async function setNetwork(ip) {
  currentIp = ip;
  padUrl = `http://${ip}:${port}/play`;
  qrDataUrl = await QRCode.toDataURL(padUrl, { margin: 1, width: 360 });
}
const hosts = new Set();

// ---------- WebSocket ----------
function send(ws, type, data) {
  if (ws.readyState === ws.OPEN) ws.send(encode(type, data));
}

function broadcastHosts(type, data) {
  const raw = encode(type, data);
  for (const ws of hosts) if (ws.readyState === ws.OPEN) ws.send(raw);
}

function broadcastLobby() {
  broadcastHosts(MSG.LOBBY, {
    url: padUrl,
    qr: qrDataUrl,
    ip: currentIp,
    ips: lanIps,
    state: game.state,
    maxPlayers: game.options.maxPlayers,
    maxPlayersLimit: MAX_PLAYERS_LIMIT,
    options: game.options,
    players: game.lobbyPlayers(),
  });
}

// Manda a cada móvil su vida y estado, solo si ha cambiado desde la última vez.
function broadcastPadState(force = false) {
  for (const ws of wss.clients) {
    if (ws.role !== 'pad' || !ws.joined) continue;
    const status = game.padStatus(ws.token);
    if (!status) continue;
    if (ws.bufferedAmount > PAD_SILENCE.maxQueued) continue;   // wifi atascada: luego irá el estado más nuevo
    const key = JSON.stringify(status);
    if (!force && key === ws.lastStatus) continue;
    ws.lastStatus = key;
    send(ws, MSG.PAD_STATE, status);
  }
}

wss.on('connection', (ws, req) => {
  ws.role = null;
  ws.lastSeen = performance.now();
  ws.agent = req.headers['user-agent'];
  ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });

  ws.on('message', (raw) => {
    ws.lastSeen = performance.now();
    ws.isAlive = true;
    ws.still = false;
    const msg = decode(raw);
    if (!msg) return;

    if (msg.t === MSG.PING) {
      if (Number.isFinite(msg.rtt)) { ws.rtt = msg.rtt; ws.rttMax = Math.max(ws.rttMax ?? 0, msg.rtt); }
      return send(ws, MSG.PONG, { c: msg.c });
    }

    // Primer mensaje: identifica si es la pantalla del PC o un móvil.
    if (!ws.role) {
      if (msg.t !== MSG.HELLO) return;
      if (msg.role === 'host') {
        ws.role = 'host';
        hosts.add(ws);
        broadcastLobby();
      } else {
        ws.role = 'pad';
        ws.drops = Number(msg.drops) || 0;
        ws.why = String(msg.why ?? '').slice(0, 40);
        // Si el móvil ya tenía token lo reutilizamos; si no, se le da uno nuevo.
        ws.token = typeof msg.token === 'string' && /^[a-f0-9]{32}$/.test(msg.token) ? msg.token : newToken();
        const profile = getProfile(ws.token);
        send(ws, MSG.WELCOME, {
          token: ws.token,
          // Nivel: el de la partida en curso si sigue (o acaba de caducar); si no, el guardado.
          profile: profile && { name: profile.name, cls: profile.cls,
            level: game.players.get(ws.token)?.prog.level ?? game.retired.get(ws.token)?.prog.level ?? profile.level ?? 1 },
        });
      }
      return;
    }

    if (ws.role === 'host') {
      if (msg.t === MSG.INTRO_DONE) game.introDone();
      if (msg.t === MSG.START) {
        game.pressStart();
        broadcastLobby();
        broadcastPadState(true);
      }
      if (msg.t === MSG.SET_OPTION && msg.key === 'friendlyFire') {
        game.options.friendlyFire = !!msg.value;
        broadcastLobby();
      }
      // Plaza extra: de MAX_PLAYERS a MAX_PLAYERS_LIMIT (los que ya están no se echan).
      if (msg.t === MSG.SET_OPTION && msg.key === 'extraSeat') {
        game.options.maxPlayers = msg.value ? MAX_PLAYERS_LIMIT : MAX_PLAYERS;
        broadcastLobby();
      }
      if (msg.t === MSG.SET_OPTION && msg.key === 'difficulty' && DIFFICULTIES[msg.value]) {
        game.options.difficulty = msg.value;
        broadcastLobby();
      }
      // Empezar a mitad (índice de STARTS): para continuar otro día.
      if (msg.t === MSG.SET_OPTION && msg.key === 'startAt' && Number.isInteger(msg.value) && STARTS[msg.value]) {
        game.options.startAt = msg.value;
        broadcastLobby();
      }
      // Modo prueba: atajos para probar solo (ver server/testmode.js).
      if (msg.t === MSG.SET_OPTION && msg.key === 'testMode') {
        game.options.testMode = !!msg.value;
        if (!game.options.testMode) { game.options.god = false; game.removeBots(); }
        broadcastLobby();
      }
      if (msg.t === MSG.TEST && runTestCommand(game, msg.cmd, msg.room)) {
        broadcastLobby();
        broadcastPadState(true);
      }
      if (msg.t === MSG.PAUSE_ACTION) {
        if (msg.action === 'restart') game.restartRoom();
        if (msg.action === 'lobby') game.toLobby();
        broadcastLobby();
        broadcastPadState(true);
      }
      if (msg.t === MSG.PAUSE) {
        game.setPaused(!game.paused);
        broadcastPadState(true);
      }
      if (msg.t === MSG.SET_NETWORK) {
        lanIps = getLanIps(); // por si ha cambiado la wifi desde que arrancó
        if (lanIps.includes(msg.ip)) setNetwork(msg.ip).then(broadcastLobby);
      }
      return;
    }

    // ----- Móvil -----
    if (msg.t === MSG.JOIN) {
      let name, cls, progress, reset = false;
      const profile = getProfile(ws.token);
      if (msg.mode === 'continue' && profile) {
        ({ name, cls } = profile);
        progress = profile;   // nivel, XP, puntos y mejoras guardados
      } else {
        reset = true;
        name = String(msg.name ?? '').trim().slice(0, PLAYER.maxNameLength) || 'Jugador';
        cls = CLASSES[msg.cls] ? msg.cls : 'knight';
        saveProfile(ws.token, { name, cls, level: 1, xp: 0, skillPoints: 0, skills: {}, unlocks: [] });
      }
      // Si el mismo móvil tenía otra pestaña abierta, la sustituimos.
      for (const other of wss.clients) {
        if (other !== ws && other.role === 'pad' && other.token === ws.token && other.joined) {
          other.joined = false;
          send(other, MSG.REJECTED, { reason: 'Tu personaje se ha abierto en otra pestaña.' });
          other.close();
          logPad('sustituida', other, game.players.get(ws.token)?.name);
        }
      }
      const p = game.addPlayer(ws.token, { name, cls, progress, reset });
      if (!p) return send(ws, MSG.REJECTED, { reason: `La partida está llena (${game.options.maxPlayers} jugadores).` });
      ws.joined = true;
      ws.joinedAt = performance.now();
      logPad('entra', ws, p.name);
      send(ws, MSG.JOINED, { id: p.id, colorIndex: p.colorIndex, name: p.name, cls: p.cls });
      ws.lastStatus = null;
      broadcastPadState();
      broadcastLobby();
      return;
    }

    if (!ws.joined) return;
    if (msg.t === MSG.INPUT) game.applyInput(ws.token, msg);
    if (msg.t === MSG.ELEMENT) game.addElement(ws.token, msg.el);
    if (msg.t === MSG.SPEND && game.spend(ws.token, msg.skill)) broadcastPadState();
    if (msg.t === MSG.BUY && game.buy(ws.token, msg.item)) broadcastPadState();
    if (msg.t === MSG.EMOTE) game.emote(ws.token, msg.emote);
    if (msg.t === MSG.LOCATE) game.locate(ws.token);
    // Reintentar desde el móvil: solo tras perder (tras ganar se vuelve a empezar desde el PC).
    if (msg.t === MSG.RETRY && game.state === 'gameover') {
      game.retry();
      broadcastLobby();
      broadcastPadState(true);
    }
  });

  ws.on('close', (code) => {
    if (ws.role === 'host') hosts.delete(ws);
    if (ws.role === 'pad' && ws.joined) {
      logPad(ws.silent ? 'sin señal' : 'se va', ws, game.players.get(ws.token)?.name, code);
      game.setDisconnected(ws.token);
      broadcastLobby();
    }
  });
});

// Detecta conexiones muertas (móvil bloqueado, wifi caída).
setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.isAlive) { ws.terminate(); continue; }
    ws.isAlive = false;
    ws.ping();
  }
}, 5000);

// Mandos callados: el móvil manda algo al menos cada PAD_HEARTBEAT_MS mientras juega.
setInterval(() => {
  const now = performance.now();
  for (const ws of wss.clients) {
    if (ws.role !== 'pad' || !ws.joined) continue;
    const quiet = now - ws.lastSeen;
    if (quiet > PAD_SILENCE.goneMs) { ws.silent = true; ws.terminate(); }
    else if (quiet > PAD_SILENCE.stillMs && !ws.still) { ws.still = true; game.releaseInput(ws.token); }
  }
}, 250);

// ---------- Bucles de simulación y snapshots ----------
let lastTick = performance.now();
let lastPlayerCount = 0;
let tickCount = 0;
// Cada cuántos ticks se manda un snapshot (con TICK_RATE = SNAPSHOT_RATE, en todos).
const SNAP_EVERY = Math.max(1, Math.round(TICK_RATE / SNAPSHOT_RATE));
setInterval(() => {
  const now = performance.now();
  const dt = Math.min((now - lastTick) / 1000, 0.1);
  lastTick = now;
  game.tick(dt);
  // El snapshot sale justo después del tick que retrata, con la hora del servidor (`st`):
  // así la tele coloca cada foto en su momento real aunque el temporizador o la wifi vayan a trompicones.
  if (++tickCount % SNAP_EVERY === 0) sendSnapshot(now);
  // Guarda en disco el progreso de quien haya ganado XP o gastado puntos.
  for (const p of game.players.values()) {
    if (!p.dirty) continue;
    p.dirty = false;
    // Los bots no se guardan, y en modo prueba tampoco (los puntos regalados no cuentan).
    if (p.bot || game.options.testMode) continue;
    saveProfile(p.token, game.progressOf(p));
  }
  // Si alguien caducó tras desconectarse, actualizamos el lobby.
  if (game.players.size !== lastPlayerCount) {
    lastPlayerCount = game.players.size;
    broadcastLobby();
  }
}, 1000 / TICK_RATE);

let lastState = game.state;
let lastPadState = 0;
function sendSnapshot(now) {
  const snap = game.snapshot();
  snap.st = Math.round(now * 10) / 10;
  if (hosts.size) broadcastHosts(MSG.SNAPSHOT, snap);
  if (now - lastPadState >= PAD_STATE_MS - 2) { lastPadState = now; broadcastPadState(); }
  // Al perder o ganar: resumen para la pantalla y aviso al lobby.
  if (game.state !== lastState) {
    if (game.state === 'gameover' || game.state === 'victory') {
      broadcastHosts(MSG.SUMMARY, { result: game.state, room: game.room, players: game.summary(), grape: game.grapeWinner ?? undefined });
    }
    lastState = game.state;
    broadcastLobby();
  }
}

// ---------- Arranque ----------
const requestedPort = Number(process.env.PORT) || DEFAULT_PORT;
port = await listenOnFreePort(server, requestedPort);
lanIps = getLanIps();
await setNetwork(lanIps[0]);

console.log('');
console.log('  ZelkaSwords listo');
console.log(`  Pantalla (PC/tele): http://localhost:${port}`);
console.log(`  Mando (móviles):    ${padUrl}`);
if (lanIps.length > 1) console.log(`  Otras redes:        ${lanIps.slice(1).join(', ')}`);
console.log(`  Jugadores máximos:  ${MAX_PLAYERS} (hasta ${MAX_PLAYERS_LIMIT} con la plaza extra del lobby)`);
console.log(`  Personajes en:      ${DATA_DIR}`);
console.log('');

if (process.env.ABRIR === '1') openBrowser(`http://localhost:${port}`);
