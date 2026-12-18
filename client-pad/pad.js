// Mando del móvil: pantallas de entrada, joystick virtual y botones.
// Solo envía inputs al servidor; nunca posiciones.
import { CLASSES, PLAYER_COLORS, PAD_INPUT_RATE, PAD_HEARTBEAT_MS, ELEMENTS } from '/shared/config.js';
import { MSG, encode, decode } from '/shared/protocol.js';
import { keepAwake } from './wakelock.js';

const $ = (id) => document.getElementById(id);
const TOKEN_KEY = 'zelkaswords.token';
const SCREENS = ['connecting', 'entry', 'create', 'message', 'pad'];

function show(id) {
  for (const s of SCREENS) $(s).classList.toggle('hidden', s !== id);
}

const vibrate = (ms) => navigator.vibrate?.(ms);

// ---------- Conexión con reconexión automática ----------
let ws = null;
let joined = false;
let wantJoin = null;     // último JOIN enviado, para repetirlo al reconectar
let retry = 0;

function connect() {
  const proto = location.protocol === 'https:' ? 'wss' : 'ws';
  ws = new WebSocket(`${proto}://${location.host}/ws`);
  ws.onopen = () => {
    retry = 0;
    ws.send(encode(MSG.HELLO, { role: 'pad', token: localStorage.getItem(TOKEN_KEY) }));
  };
  ws.onmessage = (e) => handle(decode(e.data));
  ws.onclose = () => {
    joined = false;
    $('pad-status').textContent = 'Reconectando…';
    if (!wantJoin) show('connecting');
    setTimeout(connect, Math.min(500 * 2 ** retry++, 4000));
  };
}

function send(type, data) {
  if (ws?.readyState === WebSocket.OPEN) ws.send(encode(type, data));
}

function handle(msg) {
  if (!msg) return;
  switch (msg.t) {
    case MSG.WELCOME:
      localStorage.setItem(TOKEN_KEY, msg.token);
      // Si ya estábamos jugando, volvemos a entrar solos con el mismo personaje.
      if (wantJoin) return send(MSG.JOIN, { mode: 'continue' });
      if (msg.profile) {
        $('btn-continue').textContent = `Continuar: ${msg.profile.name} (${CLASSES[msg.profile.cls]?.label ?? ''}, nv. ${msg.profile.level})`;
        $('btn-continue').classList.remove('hidden');
      }
      show('entry');
      break;
    case MSG.JOINED:
      joined = true;
      wantJoin = true;
      $('me').textContent = msg.name;
      $('me').style.color = PLAYER_COLORS[msg.colorIndex].hex;
      $('pad-status').textContent = '';
      show('pad');
      vibrate(60);
      break;
    case MSG.PAD_STATE:
      $('pad-status').textContent = { lobby: 'Esperando a que empiece…', gameover: 'Fin: mirad la tele', victory: '¡Victoria!' }[msg.state] ?? '';
      updateHealth(msg);
      renderQueue(msg.elements);
      break;
    case MSG.REJECTED:
      wantJoin = null;
      $('message').textContent = msg.reason;
      show('message');
      break;
  }
}

// ---------- Vida ----------
let lastHp = null;
function updateHealth({ hp, maxHp, down }) {
  if (hp == null) return;
  const frac = hp / maxHp;
  $('hpfill').style.width = `${Math.max(0, frac) * 100}%`;
  $('hpfill').classList.toggle('low', frac < 0.3);
  $('down-overlay').classList.toggle('hidden', !down);
  // Te han dado: vibración y destello rojo.
  if (lastHp !== null && hp < lastHp) {
    vibrate(down ? [200, 80, 200] : 70);
    document.body.classList.remove('hurt');
    void document.body.offsetWidth;
    document.body.classList.add('hurt');
  }
  lastHp = hp;
}

// ---------- Pantallas de entrada ----------
let selectedClass = 'knight';
$('classes').append(...Object.entries(CLASSES).map(([key, c]) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = c.label;
  b.dataset.cls = key;
  if (key === selectedClass) b.classList.add('sel');
  b.addEventListener('click', () => {
    selectedClass = key;
    for (const x of $('classes').children) x.classList.toggle('sel', x === b);
  });
  return b;
}));

$('btn-continue').addEventListener('click', () => { enterGameMode(); send(MSG.JOIN, { mode: 'continue' }); });
$('btn-new').addEventListener('click', () => { show('create'); $('name').focus(); });
$('create').addEventListener('submit', (e) => {
  e.preventDefault();
  $('name').blur();
  enterGameMode();
  send(MSG.JOIN, { mode: 'new', name: $('name').value, cls: selectedClass });
});

// Pantalla completa, horizontal y pantalla siempre encendida (requiere un toque del usuario).
function enterGameMode() {
  const el = document.documentElement;
  (el.requestFullscreen?.({ navigationUI: 'hide' }) ?? el.webkitRequestFullscreen?.())
    ?.then?.(() => screen.orientation?.lock?.('landscape'))
    .catch(() => {});
  keepAwake();
}

// ---------- Joystick virtual (flotante: aparece donde pones el dedo) ----------
const input = { mx: 0, my: 0, attack: false, dodge: false, block: false, special: false };
const zone = $('stick-zone'), base = $('stick-base'), knob = $('stick-knob');
const RADIUS = 60;
let stickPointer = null, cx = 0, cy = 0;

zone.addEventListener('pointerdown', (e) => {
  if (stickPointer !== null) return;
  stickPointer = e.pointerId;
  zone.setPointerCapture(e.pointerId);
  const r = zone.getBoundingClientRect();
  cx = e.clientX; cy = e.clientY;
  base.style.left = `${e.clientX - r.left}px`;
  base.style.top = `${e.clientY - r.top}px`;
  moveStick(e);
});
zone.addEventListener('pointermove', (e) => { if (e.pointerId === stickPointer) moveStick(e); });
const endStick = (e) => {
  if (e.pointerId !== stickPointer) return;
  stickPointer = null;
  input.mx = input.my = 0;
  knob.style.transform = '';
};
zone.addEventListener('pointerup', endStick);
zone.addEventListener('pointercancel', endStick);

function moveStick(e) {
  let dx = e.clientX - cx, dy = e.clientY - cy;
  const len = Math.hypot(dx, dy);
  if (len > RADIUS) { dx = (dx / len) * RADIUS; dy = (dy / len) * RADIUS; }
  knob.style.transform = `translate(${dx}px, ${dy}px)`;
  const dead = 0.12;
  const nx = dx / RADIUS, ny = -dy / RADIUS; // y hacia arriba
  const mag = Math.hypot(nx, ny);
  input.mx = mag < dead ? 0 : +nx.toFixed(3);
  input.my = mag < dead ? 0 : +ny.toFixed(3);
}

// ---------- Botones (multitouch: cada botón sigue su propio dedo) ----------
for (const b of document.querySelectorAll('[data-btn]')) {
  const key = b.dataset.btn;
  const down = (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); input[key] = true; b.classList.add('down'); vibrate(20); };
  const up = () => { input[key] = false; b.classList.remove('down'); };
  b.addEventListener('pointerdown', down);
  b.addEventListener('pointerup', up);
  b.addEventListener('pointercancel', up);
}

// Elementos: el móvil solo avisa de la pulsación; la cola la lleva el servidor (máximo 2)
// y vuelve en PAD_STATE. Al atacar se vacía y la espada sale con ese combo.
for (const b of document.querySelectorAll('[data-el]')) {
  b.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    b.classList.add('down');
    vibrate(15);
    send(MSG.ELEMENT, { el: b.dataset.el });
  });
  const up = () => b.classList.remove('down');
  b.addEventListener('pointerup', up);
  b.addEventListener('pointercancel', up);
}
function renderQueue(elements = []) {
  $('queue').replaceChildren(...elements.map((el) => {
    const img = document.createElement('img');
    img.src = `/assets/ui/icon-${el}.png`;
    img.alt = ELEMENTS[el].label;
    return img;
  }));
  for (const b of document.querySelectorAll('[data-el]')) b.classList.toggle('queued', elements.includes(b.dataset.el));
}

// Evita menús contextuales y zoom por doble toque.
document.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault());

// ---------- Envío de inputs ----------
let seq = 0, lastSent = '', lastSentAt = 0;
setInterval(() => {
  if (!joined) return;
  const key = JSON.stringify(input);
  const now = performance.now();
  if (key === lastSent && now - lastSentAt < PAD_HEARTBEAT_MS) return;
  lastSent = key; lastSentAt = now;
  send(MSG.INPUT, { seq: ++seq, ...input });
}, 1000 / PAD_INPUT_RATE);

connect();
