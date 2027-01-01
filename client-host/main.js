// Pantalla del PC: lobby, partida (interpolando snapshots del servidor), avisos y resumen.
import * as THREE from 'three';
import { PLAYER_COLORS, CLASSES, INTERP_DELAY_MS, SLOWMO, roomCenterZ } from '/shared/config.js';
import { MSG } from '/shared/protocol.js';
import { ROOMS, BOSSES, LINES, AWARDS, STORY, DIFFICULTIES, ROOM_EVENTS, EMOTES, STARTS } from '/shared/content.js';
import { unlockAudio, playSfx, playMusic, stopMusic, toggleMute, speak, stopVoice } from './sfx.js';
import { VOICE_GENERIC } from '/shared/voice.js';
import { createScene, fxSamples, updateTorches, ensureRooms, ambientOf, flareRunes, vistaDe } from './scene.js';
import { initAmbient, updateAmbient } from './ambient.js';
import { updateLoot } from './loot.js';
import { updateTeam } from './team.js';
import { QUALITY_MODES, QUALITY_LABEL } from './quality.js';
import { connectHost } from './net.js';
import { preloadModels, loadCharacterModel, loadProp } from './models.js';
import { updateActors, handleActorEvent, playersOnStage, vestirSombra } from './actors.js';
import { medioGrupo, zoomGrupo } from './encuadre.js';
import { applyShake, shake, slowmo, hitstop } from './juice.js';
import { ponActo, entraFinal, reiniciaFinal } from './final.js';
import { initVfx, burst, updateVfx, comboFx, specialFx, updateZones, zoneHitFx, blinkFx, fireballFx, chargedFx, bombFx, updateBombs, bossEntranceFx } from './vfx.js';

const modelsReady = preloadModels();
document.fonts?.load('40px "Lilita One"').catch(() => {});   // la usan los nombres y números dibujados en la escena

const { renderer, scene, camera, follow, adaptQuality, setQualityMode, draw } = createScene(document.getElementById('scene'));
const $ = (id) => document.getElementById(id);
initVfx(scene);
initAmbient(scene);

// Calentamiento: al abrir la pantalla se compilan una vez los materiales de todos los personajes,
// esqueletos y efectos. Si no, la primera vez que aparece cada uno el juego da un tirón.
async function warmUp() {
  await modelsReady;
  const defs = await fetch('/shared/models.json').then((r) => r.json());
  const group = new THREE.Group();
  group.position.set(0, -3, 0);   // bajo el suelo de la primera sala: se dibuja (y compila) pero no se ve
  const models = await Promise.all(Object.keys(defs.characters).map((id) => loadCharacterModel(id).catch(() => null)));
  for (const m of models) if (m) group.add(m);
  const sombra = await loadCharacterModel('rogue').catch(() => null);   // y el pícaro hecho sombra (otro material)
  if (sombra) { vestirSombra(sombra, true); group.add(sombra); }
  // Y una pieza de escenario de cada pack (las salas de otras zonas se montan durante la partida).
  const props = await Promise.all(['dungeon/floor_dirt_large.gltf', 'dungeon/floor_wood_large.gltf', 'dungeon/wall_window_open.gltf',
    'halloween/fence.gltf', 'halloween/pumpkin_orange.gltf', 'forest/Tree_1_A_Color1.gltf', 'medieval/building_tower_B_blue.gltf',
    'restaurant/fridge_A_decorated.gltf', 'furniture/couch_pillows.gltf', 'holiday/christmas_tree_decorated.gltf',
    'holiday/carpet_round_large.gltf'].map((f) => loadProp(f)));
  for (const m of props) if (m) group.add(m);
  scene.add(group);
  // Una muestra de cada tipo de material de los efectos (anillos y esferas aditivas, transparentes).
  group.add(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), new THREE.MeshBasicMaterial()));
  for (const additive of [true, false]) {
    group.add(new THREE.Mesh(new THREE.SphereGeometry(0.3), new THREE.MeshBasicMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    })));
  }
  group.add(...fxSamples());
  burst(0, -3, 0, { count: 2 });
  try {
    if (renderer.compileAsync) await renderer.compileAsync(scene, camera);
    else renderer.compile(scene, camera);
  } catch (e) { console.warn('Calentamiento', e); }
  // Unos fotogramas de verdad (con sombras) antes de quitarlos.
  for (let i = 0; i < 5; i++) await new Promise(requestAnimationFrame);
  scene.remove(group);
}
warmUp();

// ---------- Red ----------
const snapshots = [];   // { at: hora local equivalente, ...snapshot con Maps por id }
// Reloj: cada snapshot trae la hora del servidor (`st`). Pasamos esa hora a la nuestra con el desfase
// más pequeño visto (el del snapshot que llegó más rápido). Así las fotos quedan a intervalos exactos
// aunque lleguen a trompicones, y el movimiento no da saltitos.
let clockOffset = null;
function localTime(st) {
  const now = performance.now();
  if (st == null) return now;
  const off = now - st;
  // Baja enseguida si llega uno más rápido; sube despacio (por si el reloj de alguno se desvía).
  clockOffset = clockOffset == null || off < clockOffset ? off : clockOffset + (off - clockOffset) * 0.002;
  return st + clockOffset;
}
const toMap = (list) => new Map(list.map((x) => [x.id, x]));
let latest = null;
const net = connectHost({
  onStatus: (s) => { $('status').textContent = s; $('status').classList.toggle('ok', s === 'Conectado'); },
  onMessage(msg) {
    if (msg.t === MSG.LOBBY) renderLobby(msg);
    if (msg.t === MSG.SUMMARY) (msg.result === 'victory' ? showEnding : showSummary)(msg);
    if (msg.t === MSG.SNAPSHOT) {
      const snap = { ...msg, at: localTime(msg.st), players: toMap(msg.players), enemies: toMap(msg.enemies), projectiles: toMap(msg.projectiles) };
      snapshots.push(snap);
      while (snapshots.length > 30) snapshots.shift();
      latest = snap;
      for (const ev of msg.events) onEvent(ev, snap);
      updateHud(snap);
      noticeConnections(msg.players);
    }
  },
});

// ---------- Lobby ----------
let gameState = 'lobby';
let testMode = false;
let knownPlayers = new Set();
function renderLobby(msg) {
  // Sonidos: alguien entra o empieza la partida.
  for (const p of msg.players) if (!knownPlayers.has(p.id)) playSfx('join');
  knownPlayers = new Set(msg.players.map((p) => p.id));
  if (gameState === 'lobby' && msg.state === 'playing') playMusic('battle');
  if (gameState !== 'lobby' && msg.state === 'lobby') backToLobby();
  gameState = msg.state;
  if (gameState === 'playing') $('summary').classList.add('hidden');
  $('qr').src = msg.qr;
  $('qr-small').src = msg.qr;
  $('url').textContent = msg.url;
  $('ff').checked = msg.options.friendlyFire;
  $('extra').checked = msg.maxPlayers === msg.maxPlayersLimit;
  testMode = !!msg.options.testMode;
  $('difficulty').value = msg.options.difficulty ?? 'normal';
  $('start-at').value = msg.options.startAt ?? 0;
  $('test').checked = testMode;
  $('test-hud').classList.toggle('hidden', !testMode);
  $('god').textContent = msg.options.god ? 'SÍ' : 'no';
  $('limit').textContent = msg.maxPlayersLimit;
  // Selector de red: solo si el PC tiene más de una IP posible.
  $('net-pick').classList.toggle('hidden', msg.ips.length < 2);
  $('net').replaceChildren(...msg.ips.map((ip) => new Option(ip, ip, false, ip === msg.ip)));
  $('count').textContent = `${msg.players.length}/${msg.maxPlayers}`;
  // Tarjetas de héroe: icono de ataque de su clase, color, nombre, clase y nivel.
  // Las plazas libres salen como huecos «Esperando…» hasta MAX_PLAYERS.
  const cards = msg.players.map((p) => {
    const li = document.createElement('li');
    li.className = 'hero' + (p.connected ? '' : ' off');
    li.style.setProperty('--pc', PLAYER_COLORS[p.colorIndex].hex);
    const ico = document.createElement('img');
    ico.className = 'hero-ico';
    ico.alt = '';
    ico.src = `/assets/ui/btn-attack-${p.cls}.png`;
    const txt = document.createElement('div');
    txt.className = 'hero-txt';
    const name = document.createElement('b');
    name.textContent = p.name;
    const cls = document.createElement('span');
    cls.textContent = (CLASSES[p.cls]?.label ?? p.cls) + (p.level > 1 ? ` · Nv ${p.level}` : '');
    txt.append(name, cls);
    li.append(ico, txt);
    return li;
  });
  for (let i = msg.players.length; i < msg.maxPlayers; i++) {
    const li = document.createElement('li');
    li.className = 'hero empty';
    li.textContent = 'Esperando…';
    cards.push(li);
  }
  $('players').replaceChildren(...cards);
  $('start-btn').disabled = msg.players.length === 0;
  $('lobby').classList.toggle('hidden', gameState !== 'lobby');
  $('corner-join').classList.toggle('hidden', gameState === 'lobby');
  $('hud').classList.toggle('hidden', gameState === 'lobby');
  $('team').classList.toggle('hidden', gameState === 'lobby');
}

// El audio solo puede empezar tras una tecla o un clic del anfitrión.
function onFirstGesture(e) {
  if (e.key === 'Escape') return;   // para los navegadores Esc no cuenta como permiso
  for (const t of ['pointerdown', 'keydown']) window.removeEventListener(t, onFirstGesture);
  unlockAudio();
  if (gameState === 'lobby') playMusic('lobby');
}
window.addEventListener('pointerdown', onFirstGesture);
window.addEventListener('keydown', onFirstGesture);

// Enter: empezar en el lobby, reintentar tras perder o volver al lobby tras ganar.
// Esc: salta la intro o el epílogo; si no, pausa (con menú). P: pausa. M: silencio. F: pantalla completa.
// En pausa: R repite la sala y Q vuelve al menú.
const isPaused = () => !$('paused').classList.contains('hidden');
function pauseAction(action) {
  if (!isPaused()) return;
  net.send(MSG.PAUSE_ACTION, { action });
  $('paused').classList.add('hidden');   // el siguiente snapshot lo confirma
}
$('pause-resume').addEventListener('click', () => isPaused() && net.send(MSG.PAUSE));
$('pause-restart').addEventListener('click', () => pauseAction('restart'));
$('pause-lobby').addEventListener('click', () => pauseAction('lobby'));
window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'SELECT') return;
  // Durante los carteles Enter no hace nada (si no, al ganar volvería a empezar debajo del epílogo).
  if (e.key === 'Enter' && gameState !== 'playing' && !slidesOn() && e.target.tagName !== 'BUTTON') net.send(MSG.START);
  const k = e.key.toLowerCase();
  if (e.key === 'Escape' && !endSlides(true) && gameState === 'playing') net.send(MSG.PAUSE);
  if (k === 'p' && gameState === 'playing') net.send(MSG.PAUSE);
  if (k === 'r') pauseAction('restart');
  if (k === 'q') pauseAction('lobby');
  // Atajos del modo prueba (el servidor los ignora si no está activo).
  if (testMode) {
    if (/^[1-7]$/.test(e.key)) net.send(MSG.TEST, { cmd: 'act', room: Number(e.key) - 1 });
    if (k === 'j' || k === 'h') net.send(MSG.TEST, { cmd: 'goto', room: k === 'h' ? 'camp' : 'boss' });
    const cmd = { n: 'skip', g: 'god', b: 'bot', v: 'nobots', x: 'points', e: 'event', k: 'hurtboss' }[k];
    if (cmd) net.send(MSG.TEST, { cmd });
  }
  if (k === 'c') chooseQuality(QUALITY_MODES[(QUALITY_MODES.indexOf($('quality').value) + 1) % QUALITY_MODES.length], true);
  if (k === 'm') $('muted').classList.toggle('hidden', !toggleMute());
  if (k === 'f') {
    // Safari antiguo usa los nombres con "webkit".
    const de = document.documentElement;
    if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen ?? document.webkitExitFullscreen)?.call(document);
    else (de.requestFullscreen ?? de.webkitRequestFullscreen)?.call(de)?.catch?.(() => {});
  }
});
// Selector de dificultad (las opciones salen de shared/content.js).
// El lobby se diseña a 1920×1080: lo escalamos para que quepa entero en cualquier pantalla.
function fitLobby() {
  const el = $('lobby-inner');
  el.style.transform = '';
  const k = Math.min(1.25, (innerWidth * 0.97) / el.offsetWidth, (innerHeight * 0.97) / el.offsetHeight);
  el.style.transform = `scale(${k})`;
}
addEventListener('resize', fitLobby);
new ResizeObserver(fitLobby).observe($('lobby-inner'));

// Calidad gráfica: se elige en el lobby o con la tecla C y se recuerda en este ordenador.
function chooseQuality(mode, tell = false) {
  if (!QUALITY_MODES.includes(mode)) mode = 'auto';
  $('quality').value = mode;
  setQualityMode(mode);
  try { localStorage.setItem('quality', mode); } catch {}
  if (tell) toast(`🎨 Calidad: ${QUALITY_LABEL[mode]}`);
}
$('quality').replaceChildren(...QUALITY_MODES.map((m) => new Option(QUALITY_LABEL[m], m)));
$('quality').addEventListener('change', (e) => chooseQuality(e.target.value));
let savedQuality = null;
try { savedQuality = localStorage.getItem('quality'); } catch {}
chooseQuality(savedQuality ?? 'auto');

// Botón grande de empezar: lo mismo que pulsar Enter.
$('start-btn').addEventListener('click', () => net.send(MSG.START));
$('difficulty').replaceChildren(...Object.entries(DIFFICULTIES).map(([k, d]) => new Option(d.label, k)));
$('difficulty').addEventListener('change', (e) => net.send(MSG.SET_OPTION, { key: 'difficulty', value: e.target.value }));
$('start-at').replaceChildren(...STARTS.map((s, i) => new Option(s.label, i)));
$('start-at').addEventListener('change', (e) => {
  net.send(MSG.SET_OPTION, { key: 'startAt', value: Number(e.target.value) });
  e.target.blur();   // para que Enter vuelva a empezar la partida
});
$('test').addEventListener('change', (e) => net.send(MSG.SET_OPTION, { key: 'testMode', value: e.target.checked }));
$('extra').addEventListener('change', (e) => net.send(MSG.SET_OPTION, { key: 'extraSeat', value: e.target.checked }));
$('net').addEventListener('change', (e) => net.send(MSG.SET_NETWORK, { ip: e.target.value }));
$('ff').addEventListener('change', (e) => {
  net.send(MSG.SET_OPTION, { key: 'friendlyFire', value: e.target.checked });
});

// Desde el menú de pausa se vuelve al lobby: se quita todo lo de la partida.
function backToLobby() {
  stopVoice();
  introRun++; introTimers.forEach(clearTimeout); slidesDone = null;
  lejosHasta = 0;
  for (const id of ['intro', 'narrator', 'summary', 'paused', 'boss-bar', 'todos']) $(id)?.classList.add('hidden');
  playMusic('lobby');
}

// ---------- Avisos (banner grande y mensajes pequeños) ----------
let bannerTimer = 0;
function banner(title, sub = '', ms = 2500) {
  $('banner-title').textContent = title;
  $('banner-sub').textContent = sub;
  $('banner').classList.remove('hidden', 'pop');
  void $('banner').offsetWidth; // reinicia la animación
  $('banner').classList.add('pop');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => $('banner').classList.add('hidden'), ms);
}

const pick = (list) => list[Math.floor(Math.random() * list.length)];

// Avisa cuando un mando se desconecta (su muñeco desaparece y queda solo el anillo) o vuelve.
const wasConnected = new Map();
function noticeConnections(list) {
  for (const p of list) {
    const before = wasConnected.get(p.id);
    if (before === true && !p.connected) toast(`📵 ${p.name} se ha desconectado: abre el mando otra vez para volver`);
    if (before === false && p.connected) toast(`📱 ${p.name} ha vuelto`);
    wasConnected.set(p.id, p.connected);
  }
}
function toast(text) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = text;
  $('toasts').append(el);
  setTimeout(() => el.remove(), 3500);
}

function onEvent(ev, snap) {
  const now = performance.now();
  handleActorEvent(scene, ev, now);
  switch (ev.k) {
    case 'start':
      playSfx('start');
      playMusic(ROOMS[snap.room].kind === 'camp' ? 'camp' : 'battle');   // se puede empezar en una Hoguera
      banner(ROOMS[snap.room].name, ROOMS[snap.room].label);
      narrate(STORY.rooms[snap.room]);
      break;
    case 'intro': showIntro(); break;
    case 'wave':
      if (ev.boss) {
        const boss = BOSSES.find((b) => b.wave === ev.wave);
        playSfx('bossRoar');
        playMusic(ev.wave === BOSSES.at(-1).wave ? 'final' : 'boss');   // el jefazo final tiene su propio tema
        toast(pick(LINES.boss));   // el nombre sale en grande en la presentación (bossIntro)
        // El jefe corta al narrador si aún hablaba: su frase tiene que salir durante la presentación.
        if (boss && STORY.bossIntro[boss.name]) { stopVoice(); narrate(STORY.bossIntro[boss.name], boss.name); }
      } else {
        banner(ev.of ? `Oleada ${ev.n} de ${ev.of}` : `Oleada ${ev.wave}`, pick(LINES.waveStart).replace('{n}', ev.n ?? ev.wave));
      }
      break;
    case 'waveCleared': banner('¡Oleada superada!', 'Respirad un momento…', 2000); break;
    case 'roomCleared': {
      // Si acaba de caer el jefe, espera a que termine la cámara lenta del golpe final.
      const wait = Math.max(0, (bossCam?.until ?? 0) - performance.now());
      const wasBoss = ROOMS[ev.room]?.kind === 'boss';
      setTimeout(() => {
        playMusic('battle'); playSfx('levelUp');
        if (wasBoss && ev.room + 1 < ROOMS.length) banner('¡Jefe derrotado!', 'Cruzad la reja: la Hoguera os espera 🔥', 3500);
        else banner('¡Sala despejada!', 'Recuperáis algo de vida. Seguid hacia la reja', 3000);
      }, wait);
      break;
    }
    case 'buy': playSfx('levelUp', 0.35); toast(`🛒 ${ev.name} compra ${ev.label}`); break;
    case 'camp':
      playMusic('camp');
      setTimeout(() => banner('🔥 La Hoguera', 'Comprad 🪙 y mejorad ★ en el móvil. Cruzad la reja cuando estéis listos', 5000), 2600);
      break;
    case 'potion': playSfx('levelUp', 0.3); toast(`🧪 ${snap?.players.get(ev.id)?.name ?? 'Alguien'} se bebe su poción`); break;
    case 'phoenix': playSfx('levelUp'); toast(`🪶 ¡${ev.name} renace de sus cenizas!`); break;
    case 'roomEnter':
      if (slidesOn()) { stopVoice(); introRun++; }
      introTimers.forEach(clearTimeout);
      slidesDone = null;
      $('intro').classList.add('hidden');
      banner(ROOMS[ev.room].name, ROOMS[ev.room].label);
      // La plaza final: las puertas se cierran a la espalda y los faroles se apagan uno a uno.
      if (ev.room === ROOMS.length - 1) { reiniciaFinal(); setTimeout(() => { entraFinal(); playSfx('clang', 0.9); shake(0.5); }, 700); }
      // La Hoguera tiene su propio tema, lento y melancólico; en el resto, la de batalla.
      playMusic(ROOMS[ev.room].kind === 'camp' ? 'camp' : 'battle');
      // Evento sorpresa: se anuncia después del nombre de la sala.
      if (ev.roomEvent) {
        const re = ROOM_EVENTS.list[ev.roomEvent];
        setTimeout(() => { banner(`⚡ ${re.name}`, re.text, 3500); playSfx('bossRoar', 0.25); }, 2700);
      }
      if (ROOMS[ev.room].kind === 'camp') narrate(STORY.rooms[ev.room]);
      else narrateRoom([STORY.rooms[ev.room], ev.roomEvent && `${ROOM_EVENTS.list[ev.roomEvent].name} ${ROOM_EVENTS.list[ev.roomEvent].text}`]);
      break;
    case 'locate': playSfx('join', 0.5); break;   // «¿dónde estoy?»: el haz de luz lo pone actors.js
    case 'emote': {
      const sfx = { dance: 'start', taunt: 'join', fart: 'fart', love: 'revive' }[ev.emote];
      playSfx(sfx, 0.5);
      break;
    }
    case 'attack': if (!['mage', 'ranger'].includes(snap?.players.get(ev.id)?.cls)) playSfx('swing', 0.35); break;
    case 'shoot': playSfx(ev.kind === 'fireball' ? 'fire' : 'dodge', ev.kind === 'fireball' ? 0.3 : 0.25); break;
    case 'explode': fireballFx(ev); shake(ev.big ? 0.35 : 0.06); playSfx(ev.big ? 'earth' : 'fire', ev.big ? 0.6 : 0.35); break;
    case 'bossIntro': {
      bossCam = { x: ev.x, z: ev.z, until: performance.now() + ev.s * 1000 };
      document.body.classList.add('cinema');
      $('boss-card-name').textContent = ev.name;
      $('boss-card-title').textContent = ev.title ?? '';
      $('boss-card').classList.remove('hidden');
      bossEntranceFx(ev);
      flareRunes(ev.s);
      shake(0.25);
      setTimeout(() => { shake(0.9); playSfx('bossRoar'); }, ev.s * 1000 * 0.6);
      setTimeout(() => { document.body.classList.remove('cinema'); $('boss-card').classList.add('hidden'); }, ev.s * 1000);
      break;
    }
    case 'bomb': bombFx(ev); playSfx('dodge', 0.3); break;
    case 'ethereal': break;
    case 'miss': playSfx('dodge', 0.25); break;
    case 'fuse': playSfx('fire', 0.4); break;   // se enciende la mecha del kamikaze
    case 'spikes': playSfx('block', 0.25); break;
    case 'charged':
      chargedFx(ev);
      shake(ev.kind === 'slam' ? 0.45 : 0.2);
      playSfx({ spin: 'swing', slam: 'earth', bigFireball: 'fire', volley: 'dodge', knives: 'swing' }[ev.kind] ?? 'hit', 0.8);
      break;
    case 'element': playSfx(ev.el, 0.25); break;
    case 'combo':
      comboFx(ev);
      shake(0.2);
      // Sonido según el efecto
      playSfx({ burn: 'fire', slow: 'ice', freeze: 'ice', chain: 'lightning', knockback: 'earth', blind: 'fire',
        explosion: 'fire', lava_wave: 'earth', ice_spikes: 'ice', shockwave: 'earth' }[ev.effect] ?? 'hit', 0.6);
      if (ev.effect === 'explosion' || ev.effect === 'chain') playSfx('lightning', 0.4);
      break;
    case 'hit': playSfx('hit', 0.4); break;
    case 'block': playSfx('block'); break;
    case 'shieldBreak': playSfx('block', 1); playSfx('hit', 0.6); break;
    case 'shieldBlock': playSfx('block', 0.5); break;
    case 'bossAttack':
      if (ev.boss && !ev.quiet) { toast(`⚠ ${ev.name}`); playSfx('bossRoar', 0.35); }
      break;
    case 'bossEvolve': {
      // El jefazo se transforma y todos se quedan clavados (trance): campanada, la cámara se acerca,
      // luego se aleja para ver romperse la plaza, y al final sale su nombre nuevo.
      bossCam = { x: ev.x, z: ev.z, until: performance.now() + ev.s * 1000 * 0.42 };
      clearTimeout(narrateTimer); $('narrator').classList.add('hidden');   // que no tape la escena
      document.body.classList.add('cinema');
      destello();
      playSfx('bell', 1);
      bossEntranceFx(ev);
      flareRunes(ev.s);
      shake(0.6);
      // Última forma: se hace el silencio y, al romperse la plaza, entra su música.
      const ultima = ev.form >= (BOSSES.at(-1).forms?.length ?? 0);
      if (ultima) stopMusic();
      evolveTimers = [
        setTimeout(() => { shake(0.8); playSfx('earth', 0.9); playSfx('bossRoar'); if (ultima) playMusic('last'); }, ev.s * 1000 * 0.4),
        setTimeout(() => {
          destello(); shake(0.9); playSfx('bossRoar');
          $('boss-card-name').textContent = ev.name; $('boss-card-title').textContent = ev.line ?? '';
          $('boss-card').classList.remove('hidden');
          speak(ev.line, { who: 'boss', interrupt: true });
        }, ev.s * 1000 * 0.6),
      ];
      break;
    }
    case 'tranceEnd': finTrance(); playSfx('bell', 1); destello(); shake(0.5); break;
    case 'bossPhase':
      playSfx('bossRoar');
      shake(0.5);
      banner(`${ev.name} se enfada`, ev.line ?? pick(LINES.phase2), 3000);
      break;
    case 'zoneHit': zoneHitFx(ev); shake(0.35); playSfx('earth', 0.5); break;
    case 'blink': blinkFx(ev); playSfx('lightning', 0.4); break;
    case 'levelUp': playSfx('levelUp', 0.6); toast(`⭐ ${ev.name} sube a nivel ${ev.level}`); break;
    case 'unspent': {
      const who = ev.names.length === 1 ? `${ev.names[0]}, tienes` : `${ev.names.slice(0, -1).join(', ')} y ${ev.names.at(-1)}, tenéis`;
      narrate(`${who} puntos sin gastar: pulsa la ★ del mando para mejorar.`, '⭐ Mejoras', VOICE_GENERIC.points);
      break;
    }
    case 'special':
      specialFx(ev);
      shake(ev.small ? 0.08 : ev.kind === 'shockwave' ? 0.6 : ev.kind === 'cutEnd' ? 0.4 : ev.kind === 'cut' ? 0.18 : 0.25);
      if (ev.kind === 'shockwave') hitstop(130);
      if (ev.kind === 'shadow' && ev.s) { const v = $('velo'); v.style.setProperty('--s', `${ev.s + 0.5}s`); v.classList.remove('va'); void v.offsetWidth; v.classList.add('va'); }
      // Al lanzar la versión de nivel 5, su nombre aparece en la tele.
      if (ev.level >= 5 && ev.name) toast(`✨ ${ev.name}`);
      playSfx({ charge: 'rush', whirlwind: 'swing', meteor: 'fire', shadow: 'vanish', rain: 'dodge', shockwave: 'slam', shadowBurst: 'slash', cut: 'slash', cutEnd: 'slashEnd' }[ev.kind] ?? 'hit', ev.small ? 0.35 : 0.7);
      if (ev.kind === 'meteor' && !ev.small) playSfx('earth', 0.5);
      break;
    case 'dodge': playSfx('dodge', 0.4); break;
    case 'death':
      playSfx('enemyDeath', 0.4);
      // Golpe final al jefe: cámara lenta acercándose a él, con el nombre de quien lo remató.
      if (ev.boss && snap.phase !== 'finale') {
        bossCam = { x: ev.x, z: ev.z, until: performance.now() + SLOWMO.durationS * 1000 };
        slowmo(SLOWMO.durationS * 1000, SLOWMO.factor);
        document.body.classList.add('cinema');
        setTimeout(() => document.body.classList.remove('cinema'), SLOWMO.durationS * 1000);
        banner('💥 ¡Golpe final!', ev.by ? `${ev.by} remata a ${lastBossName ?? 'el jefe'}` : `Adiós, ${lastBossName ?? 'jefe'}`, SLOWMO.durationS * 1000 + 800);
        playSfx('bossRoar', 0.6);
      }
      // Huesos que saltan: partículas color hueso con gravedad (sin brillo aditivo).
      burst(ev.x, 0.8, ev.z, { count: ev.boss ? 40 : 18, color: '#e8dcc0', speed: ev.boss ? 6 : 4, up: 4, life: 0.9, size: 0.35, gravity: -12, spread: 0.6, additive: false });
      shake(ev.boss ? 0.5 : 0.08);
      break;
    // Pelea por la última uva: tras el último jefe, todos contra todos.
    case 'finale':
      playMusic('boss');
      playSfx('bossRoar');
      shake(0.6);
      // La cámara se aleja, todo parpadea en rojo y sale el cartel; luego el zoom vuelve a su sitio.
      bossCam = null;
      lejosHasta = performance.now() + ev.intro * 1000 * 0.72;
      $('banner').classList.add('hidden');
      $('todos').style.setProperty('--s', `${ev.intro}s`);
      $('todos').classList.remove('hidden');
      clearTimeout(todosTimer);
      todosTimer = setTimeout(() => $('todos').classList.add('hidden'), ev.intro * 1000);
      narrate(VOICE_GENERIC.lastGrape);
      break;
    case 'grapeWin':
      playSfx('levelUp');
      banner(`🍇 ${ev.name} se come la última uva`, '¡Que empiece el año!', 3500);
      speak(`${ev.name} se come la última uva`, { interrupt: true, say: VOICE_GENERIC.grapeWin });
      break;
    case 'down': playSfx('playerDown'); toast(pick(LINES.fall).replace('{name}', ev.name)); break;
    case 'revive': playSfx('revive'); toast(pick(LINES.revive).replace('{name}', ev.name)); break;
  }
}

// Fogonazo blanco a pantalla completa.
function destello() { const d = $('destello'); d.classList.remove('va'); void d.offsetWidth; d.classList.add('va'); }
let evolveTimers = [];
function finTrance() { evolveTimers.forEach(clearTimeout); evolveTimers = []; document.body.classList.remove('cinema'); $('boss-card').classList.add('hidden'); }

let lejosHasta = 0, todosTimer = 0;   // presentación de la última uva: cámara alejada y cartel
let bossCam = null;   // { x, z, until }: presentación del jefe y golpe final
let lastBossName = null;   // para el cartel del golpe final

// ---------- Marcador de arriba ----------
function updateHud(snap) {
  $('paused').classList.toggle('hidden', !snap.paused);
  if (snap.state === 'lobby') return;
  const alive = snap.enemies.size;
  const R = ROOMS[snap.room];
  updateTeam($('team'), snap.players);
  let name = snap.roomName;
  let text = R?.label ?? '';
  const waveN = R?.waves.indexOf(snap.wave) ?? -1;
  if (R?.kind === 'waves' && waveN >= 0) text += ` · Oleada ${waveN + 1}/${R.waves.length}`;
  if (snap.phase === 'camp') { name = '🔥 La Hoguera'; text = `${R?.label ?? ''} · Comprad y mejorad en el móvil`; }
  if (snap.phase === 'fighting') text += ` · ☠ ${alive}`;
  if (snap.phase === 'finale') { name = '🍇 Última uva'; text = `Todos contra todos · ${Math.ceil(snap.phaseTimer)} s`; }
  if (snap.phase === 'intermission') text += ` · Siguiente oleada en ${Math.ceil(snap.phaseTimer)}`;
  if (snap.doorOpen) text += ' · ¡Reja abierta!';
  if (snap.roomEvent) text += ` · ⚡ ${ROOM_EVENTS.list[snap.roomEvent]?.name ?? ''}`;
  $('hud-room').textContent = name;
  $('hud-text').textContent = text;
  // Barra del jefe
  const boss = [...snap.enemies.values()].find((e) => e.boss);
  $('boss-bar').classList.toggle('hidden', !boss);
  document.body.classList.toggle('boss-fight', !!boss);   // viñeta roja que late (host.css)
  if (boss) {
    lastBossName = boss.name;
    // El jefazo no dice cuántas fases tiene (sorpresa): solo su nombre, que cambia al transformarse.
    $('boss-name').textContent = boss.forms ? boss.name : boss.phase2 ? `${boss.name} · ¡Furioso!` : boss.name;
    $('boss-fill').style.width = `${(100 * boss.hp) / boss.maxHp}%`;
    $('boss-bar').classList.toggle('phase2', !!boss.phase2);
  }
}

// ---------- Historia ----------
// Narrador: un cuadro abajo con la frase de la sala o del jefe.
let narrateTimer = 0;
// say: lo que dice la voz si es distinto del texto (para no decir nombres de jugadores).
// onend: se llama cuando acaba de hablar (o tras el tiempo de leerlo si no hay voz).
function narrate(text, who = 'Narrador', say = null, onend = null) {
  if (!text) { onend?.(); return; }
  const show = () => {
    $('narrator-who').textContent = who;
    $('narrator-text').textContent = text;
    $('narrator').classList.remove('hidden');
    clearTimeout(narrateTimer);
  };
  const hideLater = (ms) => { clearTimeout(narrateTimer); narrateTimer = setTimeout(() => $('narrator').classList.add('hidden'), ms); };
  // El cartel sale cuando empieza a decirlo (si va en cola, espera su turno) y se quita al acabar.
  // Los jefes hablan con voz grave; el narrador, normal.
  const talks = speak(text, {
    who: who === 'Narrador' || who.startsWith('⭐') ? 'narrator' : 'boss', say,
    onstart: show,
    onend: () => { hideLater(1800); onend?.(); },
  });
  if (!talks) {
    show();
    const ms = 1500 + text.length * 55;   // tiempo de leerlo
    hideLater(ms);
    if (onend) setTimeout(onend, ms - 1000);
  }
}
// Frases de la sala una detrás de otra; al acabar avisa al servidor para que salga la oleada.
function narrateRoom(lines) {
  const todo = lines.filter(Boolean);
  const next = () => (todo.length ? narrate(todo.shift(), 'Narrador', null, next) : net.send(MSG.INTRO_DONE));
  next();
}

// Carteles con imagen y voz, al ritmo de la voz (cada cartel espera a que acabe de hablar):
// la intro al empezar y el epílogo al ganar. Escape los salta. Al acabar se llama a su onDone.
let introTimers = [];
let introRun = 0;        // para ignorar los avisos de unos carteles anteriores
let slidesDone = null;   // qué hacer al acabar los carteles que se están viendo
const introImgOk = new Map();
const uiFiles = fetch('/api/ui').then((r) => r.json()).catch(() => []);
async function slideImage(file) {
  if (!file || !(await uiFiles).includes(file)) return null;
  if (!introImgOk.has(file)) {
    introImgOk.set(file, new Promise((res) => {
      const img = new Image();
      img.onload = () => res(`/assets/ui/${file}`);
      img.onerror = () => res(null);
      img.src = `/assets/ui/${file}`;
    }));
  }
  return introImgOk.get(file);
}
[...STORY.introImages, ...(STORY.endingImages ?? [])].forEach(slideImage);   // se cargan antes de empezar
const slidesOn = () => !$('intro').classList.contains('hidden');

// firstSay: lo que dice la voz en el primer cartel, si no es el texto tal cual.
function playSlides({ title, lines, images = [], emoji = [], firstSay = null, onDone = null }) {
  introTimers.forEach(clearTimeout);
  const run = ++introRun;
  slidesDone = onDone;
  $('narrator').classList.add('hidden');
  $('intro-title').textContent = title;
  $('intro').classList.remove('hidden');
  stopVoice();
  const card = async (i) => {
    if (run !== introRun) return;
    if (i >= lines.length) return endSlides();
    const line = lines[i];
    const src = await slideImage(images[i]);
    if (run !== introRun) return;
    // Imagen del cartel (o el fondo con un dibujo de emojis si aún no hay imagen).
    $('intro-pic').style.backgroundImage = `url('${src ?? (i % 2 ? '/assets/ui/summary-bg.jpg' : '/assets/ui/lobby-bg.jpg')}')`;
    $('intro-emoji').textContent = src ? '' : (emoji[i] ?? '');
    for (const id of ['intro-pic', 'intro-text']) { $(id).classList.remove('pop'); void $(id).offsetWidth; $(id).classList.add('pop'); }
    $('intro-text').textContent = line;
    const next = () => introTimers.push(setTimeout(() => card(i + 1), 700));
    // Con voz: pasa al acabar de hablar. Sin voz: tiempo según lo largo que sea el texto.
    if (!speak(i === 0 && firstSay ? firstSay : line, { onend: next })) {
      introTimers.push(setTimeout(() => card(i + 1), 1800 + line.length * 55));
    }
  };
  card(0);
}

// Cierra los carteles (skipped: con Escape, corta la voz). Devuelve false si no había ninguno.
function endSlides(skipped = false) {
  if (!slidesOn()) return false;
  introRun++;
  introTimers.forEach(clearTimeout);
  if (skipped) stopVoice();
  $('intro').classList.add('hidden');
  const done = slidesDone;
  slidesDone = null;
  done?.();
  return true;
}

function showIntro() {
  playSlides({
    title: STORY.title, lines: STORY.intro, images: STORY.introImages, emoji: STORY.introEmoji,
    firstSay: `${STORY.title}. ${STORY.intro[0]}`,
    onDone: () => narrateRoom([STORY.rooms[0]]),   // al acabar la frase de la primera sala, llega la oleada
  });
}

// Al ganar: el epílogo y después el resumen con las puntuaciones.
function showEnding(msg) {
  playMusic('victory');   // en bucle durante el epílogo y el resumen, hasta volver al lobby
  if (!STORY.ending?.length) return showSummary(msg);
  playSlides({ title: '¡Lo habéis conseguido!', lines: STORY.ending, images: STORY.endingImages, emoji: STORY.endingEmoji,
    onDone: () => showSummary(msg, true) });
}

// ---------- Resumen final ----------
const AWARD_ICONS = { damage: '🪓', kills: '💀', revives: '💋', falls: '🧹', friendlyFire: '🤦', combos: '🧪',
  blocks: '🛡', dodges: '🧼', xp: '📚', level: '👴', coins: '🐀', bestChain: '👍' };
// afterEnding: viene del epílogo (la voz ya ha dicho el final, no lo repite).
function showSummary(msg, afterEnding = false) {
  const win = msg.result === 'victory';
  playSfx(win ? 'levelUp' : 'playerDown');
  $('summary-title').textContent = win ? '¡Feliz año nuevo, héroes!' : '¡Habéis caído!';
  const ending = win ? STORY.victory : pick(STORY.gameover);   // lo que dice la voz
  $('summary-sub').textContent = win
    ? (msg.grape ? `🍇 ${msg.grape} se come la última uva. ` : '') + ending
    : `${ending} (llegasteis a ${ROOMS[msg.room].name}, sala ${msg.room + 1})`;
  // Premios: el que más tiene de cada cosa (si es más de 0), agrupados por jugador.
  const awardsOf = new Map();
  for (const a of AWARDS) {
    const [best, second] = [...msg.players].sort((x, y) => (y[a.stat] ?? 0) - (x[a.stat] ?? 0));
    // Solo si hay un ganador claro (si empatan todos, no tiene gracia).
    if (best && best[a.stat] > 0 && (best[a.stat] ?? 0) > (second?.[a.stat] ?? 0)) awardsOf.set(best.id, [...(awardsOf.get(best.id) ?? []), a]);
  }
  // Tarjetas: el que más daño hizo, primero y con corona.
  const ordered = [...msg.players].sort((a, b) => (b.damage ?? 0) - (a.damage ?? 0));
  const el = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls, textContent: text ?? '' });
  const cards = ordered.map((p, i) => {
    const mvp = i === 0 && (p.damage ?? 0) > 0;
    const card = el('div', mvp ? 'card mvp' : 'card');
    card.style.setProperty('--pc', PLAYER_COLORS[p.colorIndex].hex);
    card.style.animationDelay = `${0.15 + i * 0.12}s`;
    if (mvp) card.append(el('div', 'crown', '👑'));
    if (win && msg.grape === p.name) card.append(el('div', 'grape', '🍇'));
    card.append(el('div', 'card-name', p.name));
    card.append(el('div', 'card-class', `${CLASSES[p.cls]?.label ?? ''} · Nv ${p.level ?? 1}`));
    const stats = el('div', 'card-stats');
    for (const [ico, label, v] of [['⚔', 'Daño', p.damage], ['💀', 'Esqueletos', p.kills], ['✨', 'Combos', p.combos],
      ['🔥', 'Mejor racha', p.bestChain], ['🪙', 'Monedas', p.coins], ['🤝', 'Revividos', p.revives], ['🪦', 'Caídas', p.falls], ['⭐', 'XP', `+${p.xp ?? 0}`]]) {
      const row = el('div', 'stat');
      row.append(el('span', 'stat-ico', ico), el('span', 'stat-label', label), el('b', '', String(v ?? 0)));
      stats.append(row);
    }
    card.append(stats);
    const badges = el('div', 'card-awards');
    for (const a of awardsOf.get(p.id) ?? []) badges.append(el('div', 'badge', `${AWARD_ICONS[a.stat] ?? '🏅'} ${a.title}`));
    card.append(badges);
    return card;
  });
  $('summary-cards').replaceChildren(...cards);
  $('summary-hint').textContent = win ? 'Pulsa Enter para volver a la pantalla de unirse' : 'Pulsa Enter (o Reintentar en el móvil) para repetir la sala';
  $('summary').classList.remove('hidden');
  if (!afterEnding) speak($('summary-sub').textContent, { interrupt: true, say: ending });
}

// ---------- Interpolación y bucle ----------
function interpolate(dt, now) {
  if (!snapshots.length) return;
  const renderAt = now - INTERP_DELAY_MS;
  let a = snapshots[0], b = snapshots[snapshots.length - 1];
  for (let i = snapshots.length - 1; i > 0; i--) {
    if (snapshots[i - 1].at <= renderAt) { a = snapshots[i - 1]; b = snapshots[i]; break; }
  }
  const span = b.at - a.at;
  const t = span > 0 ? Math.min(Math.max((renderAt - a.at) / span, 0), 1) : 1;
  updateActors(scene, a, b, t, dt, now);
}

const timer = new THREE.Timer();
ensureRooms(scene, 0, false);
renderer.setAnimationLoop((time) => {
  timer.update(time);
  const dt = Math.min(timer.getDelta(), 0.1);
  const now = performance.now();
  interpolate(dt, now);
  if (latest) {
    // La plaza final cambia con la forma del jefe; fuera de ella, vuelve a estar entera.
    if (latest.room === ROOMS.length - 1) { for (const e of latest.enemies.values()) if (e.forms > 1) ponActo(e.form ?? 0); }
    else reiniciaFinal();
    if (evolveTimers.length && !latest.trance) finTrance();   // también si la partida se corta a medias
    ensureRooms(scene, latest.room, latest.doorOpen, ROOM_EVENTS.list[latest.roomEvent]?.dim ?? 1);
    // Cámara: centro de la sala; con la reja abierta, entre el primero y el último, para que no se quede nadie fuera.
    const grupo = latest.doorOpen ? playersOnStage(latest) : [];
    let fz = roomCenterZ(latest.room);
    if (grupo.length) fz = medioGrupo(grupo, fz, roomCenterZ(latest.room + 1));
    // Presentación del jefe: la cámara se acerca a él unos segundos.
    if (bossCam && now < bossCam.until) follow(bossCam.x, bossCam.z, dt, 1.7);
    else if (now < lejosHasta) follow(0, roomCenterZ(latest.room), dt, 0.46);
    // En la Hoguera (más pequeña) la cámara se acerca un poco: más recogido.
    // Las salas de jefe grandes tienen su encuadre (vistaDe), hasta que el grupo sale por la reja.
    else {
      const fuera = grupo.length > 0 && fz < roomCenterZ(latest.room) - 5, v = vistaDe(fuera ? -1 : latest.room);
      const zoom = ROOMS[latest.room]?.kind === 'camp' && !fuera ? 1.2 : v.zoom;
      follow(-v.sube, fz - v.sube, dt, zoomGrupo(grupo, -v.sube, fz - v.sube, innerWidth / innerHeight, zoom));
    }
    updateAmbient(dt, timer.getElapsed(), ambientOf(latest.room), 0, fz);
  }
  updateBombs(dt);
  applyShake(camera, dt);
  if (latest) updateZones(latest.zones, (now - latest.at) / 1000);
  updateLoot(scene, latest, timer.getElapsed());
  updateVfx(dt);
  updateTorches(timer.getElapsed());
  draw(timer.getElapsed());
  if (!document.hidden) adaptQuality(dt);
});
