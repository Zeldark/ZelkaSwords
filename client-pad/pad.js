// Mando del móvil: pantallas de entrada, joystick virtual y botones.
// Solo envía inputs al servidor; nunca posiciones.
import { SHOP, CLASSES, PLAYER_COLORS, PAD_INPUT_RATE, PAD_HEARTBEAT_MS, PAD_MOVE_MS, PAD_LINK, ELEMENTS } from '/shared/config.js';
import { MSG, encode, decode } from '/shared/protocol.js';
import { STATS, CHARGED, SPECIALS, SPECIAL_MAX, specialStats } from '/shared/skills.js';
import { EMOTES } from '/shared/content.js';
import { COMBOS, getCombo } from '/shared/combos.js';
import { keepAwake } from './wakelock.js';
import { createConnection } from './conexion.js';

const $ = (id) => document.getElementById(id);
const TOKEN_KEY = 'zelkaswords.token';
const SCREENS = ['connecting', 'entry', 'create', 'message', 'pad'];

function show(id) {
  for (const s of SCREENS) $(s).classList.toggle('hidden', s !== id);
}

const vibrate = (ms) => navigator.vibrate?.(ms);   // en iPhone no existe: no hace nada

// iPhone (Safari): evita el zoom con dos dedos y el menú de mantener pulsado.
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('contextmenu', (e) => e.preventDefault());

// ---------- Conexión con reconexión automática ----------
let joined = false;
let wantJoin = null;     // ya ha jugado: al reconectar vuelve a entrar solo

const link = createConnection({
  url: `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`,
  cfg: PAD_LINK, encode, decode,
  onOpen: () => link.send(MSG.HELLO, { role: 'pad', token: localStorage.getItem(TOKEN_KEY), ...link.info }),
  onMessage: handle,
  onDown: () => {
    joined = false;
    if (!wantJoin) show('connecting');
  },
});
const send = link.send;
setInterval(() => { link.check(); showSignal(); }, 100);

// Al volver a la pestaña, desbloquear el móvil o recuperar la wifi: reconecta ya.
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') link.wake(); });
window.addEventListener('pageshow', (e) => { if (e.persisted) link.wake(); });
window.addEventListener('online', () => link.wake());

// Aviso grande si el corte dura más de un suspiro, y 📶 en la cabecera si la wifi va lenta.
let downSince = 0;
function showSignal() {
  const now = performance.now();
  if (joined || !wantJoin) downSince = 0;
  else downSince ||= now;
  $('lost-overlay').classList.toggle('hidden', !downSince || now - downSince < 600);
  $('weak').classList.toggle('hidden', !(joined && link.rtt > PAD_LINK.slowMs));
}

// El gesto de «atrás» (deslizar desde el borde, justo donde está el joystick) cerraba el mando.
let backGuard = false;
function guardBack() {
  if (backGuard) return;
  backGuard = true;
  history.pushState({ mando: true }, '');
  window.addEventListener('popstate', () => history.pushState({ mando: true }, ''));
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
      $('me').textContent = `J${msg.colorIndex + 1} ${msg.name}`;
      $('pad').style.setProperty('--pc', PLAYER_COLORS[msg.colorIndex].hex);   // color del jugador en el mando
      $('lvl').title = CLASSES[msg.cls]?.label ?? '';
      setClassIcons(msg.cls);
      myCls = msg.cls;
      $('pad-status').textContent = '';
      show('pad');
      vibrate(60);
      break;
    case MSG.PAD_STATE:
      $('pad-status').textContent = msg.paused ? '⏸ Pausa'
        : { lobby: 'Esperando a que empiece…', gameover: 'Fin: mirad la tele', victory: '¡Victoria!' }[msg.state] ?? '';
      $('btn-retry').classList.toggle('hidden', msg.state !== 'gameover');
      updateHealth(msg);
      renderQueue(msg.elements);
      updateProgress(msg);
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
  $('hptext').textContent = `${Math.max(0, Math.round(hp))} / ${maxHp}`;
  $('hpfill').classList.toggle('low', frac < 0.3);
  // Sin barra grande: con poca vida el borde de la pantalla palpita en rojo (se nota sin mirar el móvil)
  document.body.classList.toggle('lowhp', frac > 0 && frac < 0.3);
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

// ---------- Nivel, mejoras y habilidad especial ----------
let lastStatus = null;
let lastLevel = null;
let lastTrance = false;
let lastPoints = null;
let lastCd = Infinity;   // espera de la especial en el último aviso (si sube, se acaba de usar)
function updateProgress(st) {
  if (st.level == null) return;
  lastStatus = st;
  $('lvl').textContent = `Nv ${st.level}`;
  $('xpfill').style.width = `${Math.min(1, st.xp / st.xpNext) * 100}%`;
  $('points').textContent = st.points;
  $('btn-skills').classList.toggle('hidden', st.points <= 0);
  $('btn-skills').classList.toggle('pulse', st.points > 0);
  // El jefazo se transforma: nadie se puede mover. Dos campanadas en la mano, al empezar y al soltarse.
  if (!!st.trance !== lastTrance) { lastTrance = !!st.trance; if (lastTrance) $('trance-text').textContent = st.trance === 'uva' ? '¡Todos contra todos! Mira la tele' : 'El jefe se transforma: mira la tele'; $('trance-overlay').classList.toggle('hidden', !lastTrance); vibrate(lastTrance ? [400, 120, 400] : 250); }
  if (lastPoints !== null && st.points > lastPoints) vibrate([40, 30, 40]);   // punto nuevo
  lastPoints = st.points;
  if (lastLevel !== null && st.level > lastLevel) vibrate([60, 40, 60, 40, 120]);
  lastLevel = st.level;
  $('special-name').textContent = st.special ?? 'Especial';
  document.querySelector('.act.attack').dataset.charged = `⚡ ${st.charged ?? 'Ataque cargado'}: suelta`;
  // Las especiales que embisten se notan también en la mano.
  if (st.specialCd > lastCd && ['knight', 'rogue'].includes(myCls)) vibrate(myCls === 'knight' ? [40, 180, 180] : [25, 60, 25, 60, 25, 60, 60]);
  lastCd = st.specialCd ?? 0;
  $('special-cd').textContent = st.specialCd > 0 ? st.specialCd : '';
  // Aguante del escudo: anillo alrededor del botón Bloquear; gris si está roto.
  const blockBtn = document.querySelector('.act.block');
  blockBtn.style.setProperty('--sh', st.shield ?? 1);
  if (st.shieldBroken && !blockBtn.classList.contains('broken')) vibrate([40, 40, 80]);
  blockBtn.classList.toggle('broken', !!st.shieldBroken);
  document.querySelector('.special').classList.toggle('shadow', !!st.shadow);
  if (!$('skills').classList.contains('hidden')) renderSkills();
  // Tienda: monedas y aviso cuando el mercader abre.
  $('wallet').textContent = st.wallet ?? 0;
  $('btn-shop').classList.toggle('open', !!st.shop);
  if (st.shop && !lastShop) vibrate([30, 30, 30]);
  lastShop = !!st.shop;
  if (!$('shop').classList.contains('hidden')) renderShop();
}

// Iconos de Atacar y Especial según la clase (assets/ui/icons/atk-<clase>.svg y sp-<clase>.svg).
// Si existe un PNG hecho a mano (assets/ui/btn-attack-<clase>.png o btn-special-<clase>.png), se usa ese.
function setClassIcons(cls) {
  for (const [btn, svg, png] of [['attack', 'atk', 'btn-attack'], ['special', 'sp', 'btn-special']]) {
    const ico = document.querySelector(`.act.${btn} .ico`);
    ico.style.backgroundImage = `url('/assets/ui/icons/${svg}-${cls}.svg')`;
    const img = new Image();
    img.onload = () => { ico.style.backgroundImage = `url('${img.src}')`; };
    img.src = `/assets/ui/${png}-${cls}.png`;
  }
}

let lastShop = false;
function renderShop() {
  const st = lastStatus;
  if (!st) return;
  $('shop-wallet').textContent = `${st.wallet ?? 0} 🪙`;
  $('shop-hint').textContent = st.shop
    ? '¡Hoguera! Lo que compres dura hasta la próxima hoguera. Cuando acabes, cruza la reja.'
    : 'El mercader solo abre en la Hoguera, después de cada jefe. Ve juntando monedas.';
  const cards = Object.entries(SHOP).map(([key, it]) => {
    // Lo que ya llevas no se puede repetir (pociones: hasta 2; pluma: una).
    const full = (key === 'heal' && (st.potions ?? 0) >= 2) || (key === 'phoenix' && st.phoenix);
    const can = st.shop && (st.wallet ?? 0) >= it.price && !full;
    return makeCard({
      img: `shop-${key}`, emoji: SHOP_EMOJI[key], title: it.label, desc: it.desc,
      meter: `${it.price} 🪙`, button: full ? 'Ya lo llevas' : 'Comprar', enabled: can, owned: full,
      onClick: () => { send(MSG.BUY, { item: key }); vibrate(30); },
    });
  });
  $('shop-list').replaceChildren(...cards);
}
$('btn-shop').addEventListener('click', () => { $('shop').classList.remove('hidden'); renderShop(); });

// Burlas: un botón por cada una de EMOTES (content.js). Se ven y se oyen en la tele.
for (const [key, em] of Object.entries(EMOTES.list)) {
  const b = document.createElement('button');
  b.textContent = em.emoji;
  b.setAttribute('aria-label', em.label);
  b.addEventListener('click', (ev) => { ev.stopPropagation(); send(MSG.EMOTE, { emote: key }); vibrate(20); $('emotes').classList.add('hidden'); });
  $('emotes').append(b);
}
// ¿Dónde estoy?: tu personaje se marca en la tele con un haz de luz de tu color.
$('btn-ping').addEventListener('click', (ev) => { ev.stopPropagation(); send(MSG.LOCATE, {}); vibrate(25); });

// Tras perder: repetir la sala desde el móvil.
$('btn-retry').addEventListener('click', (ev) => { ev.stopPropagation(); $('btn-retry').classList.add('hidden'); send(MSG.RETRY, {}); });
$('btn-emote').addEventListener('click', (ev) => { ev.stopPropagation(); $('emotes').classList.toggle('hidden'); });
document.addEventListener('pointerdown', (ev) => { if (!$('emotes').contains(ev.target) && ev.target !== $('btn-emote')) $('emotes').classList.add('hidden'); });
$('shop-close').addEventListener('click', () => $('shop').classList.add('hidden'));

let myCls = null;   // clase del jugador (para la carta de su habilidad especial)

function renderSkills() {
  const st = lastStatus;
  if (!st) return;
  $('skills-points').textContent = `${st.points} punto${st.points === 1 ? '' : 's'}`;
  $('skills-hint').textContent = st.canSpend
    ? 'Cada nivel da un punto. Gástalos aquí antes de seguir.'
    : 'Los puntos se gastan en la Hoguera, después de cada jefe. Ve guardándolos.';
  const cards = Object.entries(STATS).map(([key, s]) => {
    const rank = st.skills?.[key] ?? 0;
    const maxed = rank >= s.max;
    // La habilidad especial lleva el dibujo y el nombre de la de su clase, y su nivel (1 a 5).
    const sp = key === 'special' && SPECIALS[myCls];
    return makeCard({
      img: sp ? `btn-special-${myCls}` : `upg-${key}`, emoji: STAT_LOOK[key]?.emoji,
      title: sp ? `${sp.name} · Nv ${rank + 1}` : s.label,
      desc: sp ? specialDesc(myCls, rank + 1)
        : STAT_LOOK[key]?.desc(Math.round(s.per * 100)) ?? `+${Math.round(s.per * 100)} %`,
      meter: sp ? '●'.repeat(rank + 1) + '○'.repeat(SPECIAL_MAX - rank - 1) : '●'.repeat(rank) + '○'.repeat(s.max - rank), pips: true,
      button: maxed ? 'Al máximo' : 'Mejorar ★', enabled: !maxed && st.points > 0 && st.canSpend, owned: maxed,
      onClick: () => { send(MSG.SPEND, { skill: key }); vibrate(30); },
    });
  });
  $('skills-list').replaceChildren(...cards);
}

// Aspecto de las cartas de mejoras y tienda. Si existe assets/ui/<img>.png (hecho con ChatGPT)
// se usa ese dibujo; si no, el emoji.
const STAT_LOOK = {
  hp:       { emoji: '❤️', desc: (p) => `+${p} % de vida máxima` },
  damage:   { emoji: '👊', desc: (p) => `+${p} % de daño` },
  speed:    { emoji: '👟', desc: (p) => `+${p} % de velocidad` },
  special:  { emoji: '✨' },
};

// Qué gana la especial al subir del nivel `lv` al siguiente (o «al máximo»).
function specialDesc(cls, lv) {
  if (lv >= SPECIAL_MAX) return `Al máximo: ${specialStats(cls, SPECIAL_MAX).name}`;
  if (lv + 1 >= SPECIAL_MAX) return `Nivel 5: ${SPECIALS[cls].top.name}`;
  return cls === 'rogue' ? 'Un tajo más, más daño y más tiempo en la sombra' : 'Más daño y más alcance';
}
const SHOP_EMOJI = { heal: '🧪', maxhp: '🫀', sharpen: '🗡️', phoenix: '🪶' };
const cardArt = {};   // nombre -> 'ok' | 'none' (para no pedir la imagen cada vez)
function makeCard({ img, emoji, title, desc, meter, pips, button, enabled, owned, onClick }) {
  const card = document.createElement('div');
  card.className = 'card' + (owned ? ' owned' : '') + (enabled ? ' can' : '');
  const art = document.createElement('div');
  art.className = 'card-art';
  art.textContent = emoji ?? '';
  if (cardArt[img] !== 'none') {
    const im = new Image();
    im.onload = () => { cardArt[img] = 'ok'; art.textContent = ''; art.style.backgroundImage = `url('${im.src}')`; };
    im.onerror = () => { cardArt[img] = 'none'; };
    im.src = `/assets/ui/${img}.png`;
  }
  const t = document.createElement('b'); t.className = 'card-title'; t.textContent = title;
  const d = document.createElement('span'); d.className = 'card-desc'; d.textContent = desc;
  const m = document.createElement('span'); m.className = 'card-meter' + (pips ? ' pips' : ''); m.textContent = meter;
  const b = document.createElement('button');
  b.textContent = button;
  b.disabled = !enabled;
  b.addEventListener('click', onClick);
  card.append(art, t, d, m, b);
  return card;
}

$('btn-skills').addEventListener('click', () => { $('skills').classList.remove('hidden'); renderSkills(); });
$('skills-close').addEventListener('click', () => $('skills').classList.add('hidden'));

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
  guardBack();
}

// ---------- Joystick virtual (flotante: aparece donde pones el dedo) ----------
const input = { mx: 0, my: 0, attack: false, dodge: false, block: false, special: false };
// Toques muy rápidos: el botón se suelta antes del siguiente envío. Se manda "pulsado" igual
// y se suelta justo después.
const unsent = new Set(), releaseAfterSend = new Set();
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
// En iPhone, deslizar desde el borde izquierdo vuelve a la página anterior: aquí es mover el joystick.
zone.addEventListener('touchstart', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
const endStick = (e) => {
  if (e.pointerId !== stickPointer) return;
  stickPointer = null;
  input.mx = input.my = 0;
  knob.style.transform = '';
  // El joystick vuelve a su sitio de siempre.
  base.style.left = '';
  base.style.top = '';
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

// ---------- Ataque cargado ----------
// Solo es la barra del botón: el servidor mide el tiempo de verdad. Al llenarse, vibra.
let chargeStart = 0, chargeRaf = 0;
function startCharge(b) {
  chargeStart = performance.now();
  cancelAnimationFrame(chargeRaf);
  const step = () => {
    const held = (performance.now() - chargeStart) / 1000;
    const k = Math.min(1, Math.max(0, (held - CHARGED.startS) / (CHARGED.holdS - CHARGED.startS)));
    b.style.setProperty('--charge', k.toFixed(3));
    b.classList.toggle('charging', held >= CHARGED.startS);
    if (k >= 1 && !b.classList.contains('ready')) { b.classList.add('ready'); vibrate([30, 40, 80]); }
    chargeRaf = requestAnimationFrame(step);
  };
  chargeRaf = requestAnimationFrame(step);
}
function stopCharge(b) {
  cancelAnimationFrame(chargeRaf);
  b.classList.remove('charging', 'ready');
  b.style.setProperty('--charge', '0');
}

// ---------- Botones (multitouch: cada botón sigue su propio dedo) ----------
for (const b of document.querySelectorAll('[data-btn]')) {
  const key = b.dataset.btn;
  const down = (e) => {
    e.preventDefault();
    try { b.setPointerCapture(e.pointerId); } catch {}
    input[key] = true;
    unsent.add(key);   // aunque sueltes enseguida, este "pulsado" se envía al menos una vez
    b.classList.add('down');
    vibrate(20);
    if (key === 'attack') startCharge(b);
  };
  const up = () => {
    b.classList.remove('down');
    if (key === 'attack') stopCharge(b);
    if (unsent.has(key)) releaseAfterSend.add(key);
    else input[key] = false;
  };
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
  // Qué saldrá al pulsar Atacar, para que se entienda la mecánica.
  if (elements.length) {
    const tip = document.createElement('span');
    tip.className = 'combo-tip';
    tip.textContent = `${getCombo(elements)?.name ?? ''} → ⚔`;
    $('queue').append(tip);
  }
  for (const b of document.querySelectorAll('[data-el]')) b.classList.toggle('queued', elements.includes(b.dataset.el));
}

// Evita menús contextuales y zoom por doble toque.
document.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault());

// ---------- Envío de inputs ----------
let seq = 0, lastSent = '', lastButtons = '', lastSentAt = 0;
setInterval(() => {
  if (!joined) return;
  const key = JSON.stringify(input);
  const now = performance.now();
  if (key === lastSent && now - lastSentAt < PAD_HEARTBEAT_MS) return;
  // Un botón, o soltar el joystick, sale al momento; moverlo, como mucho cada PAD_MOVE_MS.
  const buttons = `${input.attack}${input.dodge}${input.block}${input.special}${!input.mx && !input.my}`;
  if (buttons === lastButtons && now - lastSentAt < PAD_MOVE_MS) return;
  // Con la wifi atascada no se encola: se prueba en el siguiente turno, y los toques no se pierden.
  if (!send(MSG.INPUT, { seq: seq + 1, ...input }, { fresh: true })) return;
  seq++;
  lastSent = key; lastButtons = buttons; lastSentAt = now;
  unsent.clear();
  for (const k of releaseAfterSend) input[k] = false;
  releaseAfterSend.clear();
}, 1000 / PAD_INPUT_RATE);

link.open();
