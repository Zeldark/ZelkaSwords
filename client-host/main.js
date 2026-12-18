// Pantalla del PC: muestra el lobby y dibuja a los jugadores interpolando los snapshots.
import * as THREE from 'three';
import { PLAYER_COLORS, CLASSES, INTERP_DELAY_MS } from '/shared/config.js';
import { MSG } from '/shared/protocol.js';
import { unlockAudio, playSfx, playMusic } from './sfx.js';
import { createScene, updateTorches } from './scene.js';
import { connectHost } from './net.js';
import { loadCharacterModel, makeColorRing, makeNameTag, preloadModels } from './models.js';

preloadModels();

const { renderer, scene, camera } = createScene(document.getElementById('scene'));
const $ = (id) => document.getElementById(id);

// ---------- Red ----------
const snapshots = [];   // { at: tiempo local de llegada, players: Map(id -> estado) }
const net = connectHost({
  onStatus: (s) => { $('status').textContent = s; },
  onMessage(msg) {
    if (msg.t === MSG.LOBBY) renderLobby(msg);
    if (msg.t === MSG.SNAPSHOT) {
      snapshots.push({ at: performance.now(), players: new Map(msg.players.map((p) => [p.id, p])) });
      while (snapshots.length > 30) snapshots.shift();
    }
  },
});

// ---------- Lobby ----------
let gameState = 'lobby';
let knownPlayers = new Set();
function renderLobby(msg) {
  // Sonidos: alguien entra o empieza la partida.
  for (const p of msg.players) if (!knownPlayers.has(p.id)) playSfx('join');
  knownPlayers = new Set(msg.players.map((p) => p.id));
  if (gameState === 'lobby' && msg.state === 'playing') { playSfx('start'); playMusic('battle'); }
  gameState = msg.state;
  $('qr').src = msg.qr;
  $('qr-small').src = msg.qr;
  $('url').textContent = msg.url;
  $('ff').checked = msg.options.friendlyFire;
  // Selector de red: solo si el PC tiene más de una IP posible.
  $('net-pick').classList.toggle('hidden', msg.ips.length < 2);
  $('net').replaceChildren(...msg.ips.map((ip) => new Option(ip, ip, false, ip === msg.ip)));
  $('count').textContent = `${msg.players.length}/${msg.maxPlayers}`;
  $('players').replaceChildren(...msg.players.map((p) => {
    const li = document.createElement('li');
    if (!p.connected) li.className = 'off';
    const chip = document.createElement('span');
    chip.className = 'chip';
    chip.style.background = PLAYER_COLORS[p.colorIndex].hex;
    const cls = document.createElement('span');
    cls.className = 'cls';
    cls.textContent = CLASSES[p.cls]?.label ?? p.cls;
    li.append(chip, ` ${p.name} `, cls);
    return li;
  }));
  $('lobby').classList.toggle('hidden', gameState !== 'lobby');
  $('corner-join').classList.toggle('hidden', gameState === 'lobby');
}

// El audio solo puede empezar tras una tecla o un clic del anfitrión.
function onFirstGesture() {
  unlockAudio();
  if (gameState === 'lobby') playMusic('lobby');
}
window.addEventListener('pointerdown', onFirstGesture, { once: true });
window.addEventListener('keydown', onFirstGesture, { once: true });

window.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && gameState === 'lobby') net.send(MSG.START);
});
$('net').addEventListener('change', (e) => net.send(MSG.SET_NETWORK, { ip: e.target.value }));
$('ff').addEventListener('change', (e) => {
  net.send(MSG.SET_OPTION, { key: 'friendlyFire', value: e.target.checked });
});

// ---------- Avatares ----------
const avatars = new Map(); // id -> { root, cls, loading }

function ensureAvatar(p) {
  let a = avatars.get(p.id);
  if (a && a.cls === p.cls) return a;
  if (a) { scene.remove(a.root); }
  const root = new THREE.Group();
  const hex = PLAYER_COLORS[p.colorIndex].hex;
  root.add(makeColorRing(hex), makeNameTag(p.name, hex));
  a = { root, cls: p.cls, connected: true };
  loadCharacterModel(p.cls).then((model) => { a.model = model; root.add(model); });
  avatars.set(p.id, a);
  scene.add(root);
  return a;
}

// Un jugador desconectado se ve semitransparente hasta que vuelve o caduca su hueco.
function setFaded(av, faded) {
  av.connected = !faded;
  av.root.traverse((o) => {
    if (!o.material) return;
    o.material.transparent = faded || o.isSprite;
    o.material.opacity = faded ? 0.35 : 1;
    o.material.needsUpdate = true;
  });
}

function lerpAngle(a, b, t) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

// Busca los dos snapshots que rodean (ahora - retraso) e interpola entre ellos.
function interpolate() {
  if (!snapshots.length) return;
  const renderAt = performance.now() - INTERP_DELAY_MS;
  let a = snapshots[0], b = snapshots[snapshots.length - 1];
  for (let i = snapshots.length - 1; i > 0; i--) {
    if (snapshots[i - 1].at <= renderAt) { a = snapshots[i - 1]; b = snapshots[i]; break; }
  }
  const span = b.at - a.at;
  const t = span > 0 ? Math.min(Math.max((renderAt - a.at) / span, 0), 1) : 1;

  for (const [id, pb] of b.players) {
    const pa = a.players.get(id) ?? pb;
    const av = ensureAvatar(pb);
    const nx = pa.x + (pb.x - pa.x) * t, nz = pa.z + (pb.z - pa.z) * t;
    // Corre o está quieto según lo que se ha movido desde el último fotograma.
    const moved = Math.hypot(nx - av.root.position.x, nz - av.root.position.z);
    av.speed = (av.speed ?? 0) * 0.8 + (moved / Math.max(frameDt, 1e-3)) * 0.2;
    av.model?.userData.play(av.speed > 0.8 ? 'run' : 'idle');
    av.root.position.set(nx, 0, nz);
    if (av.model) av.model.rotation.y = lerpAngle(pa.r, pb.r, t);
    if (av.connected !== pb.connected && av.model) setFaded(av, !pb.connected);
  }
  // Quita a los que ya no están.
  for (const [id, av] of avatars) {
    if (!b.players.has(id)) { scene.remove(av.root); avatars.delete(id); }
  }
}

// ---------- Bucle ----------
const timer = new THREE.Timer();
let frameDt = 1 / 60;
renderer.setAnimationLoop((time) => {
  timer.update(time);
  const dt = timer.getDelta();
  frameDt = dt;
  interpolate();
  updateTorches(timer.getElapsed());
  for (const av of avatars.values()) av.model?.userData.mixer?.update(dt);
  renderer.render(scene, camera);
});
