// Efectos de sonido sintetizados con Web Audio: no hacen falta archivos ni licencias.
// Si más adelante metes sonidos de Kenney o freesound en assets/audio/sfx-<nombre>.mp3
// (por ejemplo sfx-hit.mp3), se usan esos en lugar del sintetizado.
// Y la música: assets/audio/music-lobby.mp3 (menú y Hoguera), music-battle.mp3 y music-boss.mp3 (ver CREDITS.md).
import { voiceLines } from '/shared/voice.js';

let ctx = null;
const files = new Map(); // nombre -> AudioBuffer | null
// Archivos de assets/audio que existen de verdad (lo dice el servidor).
const available = fetch('/api/audio').then((r) => r.json()).then((l) => new Set(l)).catch(() => new Set());

// Todo suena por el mismo AudioContext, también la música y las voces. Con etiquetas <audio> sueltas,
// Safari pide un clic para cada una; así basta con el primero.
const buffers = new Map(); // url -> promesa de AudioBuffer (null si no existe o no se puede leer)
function loadBuffer(url) {
  if (!buffers.has(url)) {
    buffers.set(url, fetch(url).then((r) => (r.ok ? r.arrayBuffer() : null)).then((b) => b && ctx.decodeAudioData(b)).catch(() => null));
  }
  return buffers.get(url);
}

// Los navegadores solo dejan sonar audio tras un clic o una tecla: llama a esto entonces.
export function unlockAudio() {
  if (!ctx) {
    ctx = new (window.AudioContext ?? window.webkitAudioContext)();
    // Si el sistema corta el audio (o el primer gesto no valió), el siguiente clic o tecla lo recupera.
    const wake = () => { if (ctx.state !== 'running' && !muted) ctx.resume().catch(() => {}); };
    for (const ev of ['pointerdown', 'pointerup', 'click', 'keydown']) window.addEventListener(ev, wake);
    if (wantedMusic) playMusic(wantedMusic);
  }
  if (ctx.state !== 'running' && !muted) ctx.resume().catch(() => {});
  for (const name of Object.keys(SYNTH)) tryLoad(name);
}

async function tryLoad(name) {
  if (files.has(name)) return;
  files.set(name, null);
  if ((await available).has(`sfx-${name}.mp3`)) files.set(name, await loadBuffer(`/assets/audio/sfx-${name}.mp3`));
}

export function playSfx(name, volume = 0.5) {
  if (!ctx) return;
  if (speaking) volume *= 0.45;   // mientras habla el narrador, los golpes suenan más bajo
  const buf = files.get(name);
  if (buf) {
    const src = ctx.createBufferSource();
    const g = ctx.createGain();
    g.gain.value = volume;
    src.buffer = buf;
    src.connect(g).connect(ctx.destination);
    src.start();
    return;
  }
  SYNTH[name]?.(volume);
}

// ---------- Piezas del sintetizador ----------
function tone(type, f0, f1, dur, vol, delay = 0) {
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise(dur, vol, { freq = 1000, q = 1, type = 'bandpass', sweepTo = null, delay = 0 } = {}) {
  const t = ctx.currentTime + delay;
  const len = Math.ceil(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(freq, t);
  if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(f).connect(g).connect(ctx.destination);
  src.start(t);
}

const SYNTH = {
  join: (v) => { tone('triangle', 523, 523, 0.12, v * 0.5); tone('triangle', 784, 784, 0.18, v * 0.5, 0.1); },
  start: (v) => { [392, 523, 659, 784].forEach((f, i) => tone('square', f, f, 0.15, v * 0.25, i * 0.09)); },
  swing: (v) => noise(0.18, v * 0.6, { freq: 600, sweepTo: 3000, q: 2 }),
  hit: (v) => { noise(0.08, v * 0.8, { freq: 2500, q: 0.8 }); tone('sine', 180, 60, 0.12, v * 0.7); },
  block: (v) => { tone('square', 900, 700, 0.12, v * 0.25); tone('triangle', 1400, 1100, 0.2, v * 0.2); },
  dodge: (v) => noise(0.22, v * 0.5, { freq: 300, sweepTo: 1500, q: 1.5 }),
  fire: (v) => noise(0.5, v * 0.6, { freq: 400, sweepTo: 150, type: 'lowpass' }),
  ice: (v) => { [1800, 2400, 3100].forEach((f, i) => tone('sine', f, f * 0.98, 0.25, v * 0.2, i * 0.04)); },
  lightning: (v) => { noise(0.25, v * 0.7, { freq: 5000, sweepTo: 800, q: 0.5, type: 'highpass' }); tone('sawtooth', 120, 40, 0.3, v * 0.3); },
  earth: (v) => { tone('sine', 90, 35, 0.45, v * 0.9); noise(0.3, v * 0.4, { freq: 200, type: 'lowpass' }); },
  enemyDeath: (v) => { [600, 450, 300].forEach((f, i) => tone('square', f, f * 0.9, 0.06, v * 0.2, i * 0.05)); },
  playerDown: (v) => tone('triangle', 440, 110, 0.6, v * 0.4),
  revive: (v) => { [330, 440, 554, 659].forEach((f, i) => tone('triangle', f, f, 0.12, v * 0.35, i * 0.07)); },
  levelUp: (v) => { [523, 659, 784, 1047].forEach((f, i) => tone('square', f, f, 0.12, v * 0.2, i * 0.08)); },
  // Pedo de las burlas: ruido grave que tiembla.
  fart: (v) => { tone('sawtooth', 95, 60, 0.45, v * 0.35); tone('square', 70, 50, 0.45, v * 0.15, 0.03); noise(0.4, v * 0.3, { freq: 160, type: 'lowpass' }); },
  bossRoar: (v) => { tone('sawtooth', 110, 55, 1.0, v * 0.4); noise(1.0, v * 0.3, { freq: 300, type: 'lowpass' }); },
};

// ---------- Música (opcional) ----------
const MUSIC_VOL = 0.35, DUCK_VOL = 0.06;
let wantedMusic = null;   // la que toca, aunque aún no se pueda oír
let nowMusic = null;      // { which, src, gain, from }: la que suena
const musicPos = {};      // por dónde iba cada una, para seguir ahí cuando vuelva
export async function playMusic(which) {
  if (!ctx) { wantedMusic = which; return; }
  if (!(await available).has(`music-${which}.mp3`)) return;
  wantedMusic = which;
  const buffer = await loadBuffer(`/assets/audio/music-${which}.mp3`);
  if (!buffer || wantedMusic !== which || nowMusic?.which === which) return;   // ya suena, o han pedido otra
  if (nowMusic) {
    musicPos[nowMusic.which] = (ctx.currentTime - nowMusic.from) % nowMusic.src.buffer.duration;
    nowMusic.src.stop();
  }
  const src = ctx.createBufferSource(), gain = ctx.createGain(), pos = musicPos[which] ?? 0;
  src.buffer = buffer;
  src.loop = true;
  gain.gain.value = speaking ? DUCK_VOL : MUSIC_VOL;
  src.connect(gain).connect(ctx.destination);
  src.start(0, pos);
  nowMusic = { which, src, gain, from: ctx.currentTime - pos };
}

// Silencio (tecla M): para efectos y música. Devuelve si queda silenciado.
let muted = false;
export function toggleMute() {
  muted = !muted;
  if (ctx) muted ? ctx.suspend() : ctx.resume();
  if (muted) {
    // Lo que se estaba diciendo se da por dicho: si no, la intro o la sala se quedarían esperando.
    const cut = [voiceNow, ...voiceQueue];
    stopVoice();
    for (const v of cut) v?.onend?.();
  }
  return muted;
}

// ---------- Voz del narrador ----------
// Usa la voz en español que traiga el navegador (Windows/Edge tiene voces "naturales" muy buenas).
// Sin archivos: si no hay voz en español, no dice nada y el texto sigue en pantalla.
let voice = null;
function pickVoice() {
  const all = window.speechSynthesis?.getVoices() ?? [];
  const es = all.filter((v) => v.lang?.toLowerCase().startsWith('es'));
  // Preferencia: español de España y voz de calidad (Edge: "Natural/Online"; Mac/Safari: "Premium",
  // "Mejorada"/"Enhanced", como Mónica o Jorge) > español de España > cualquier español.
  const lang = (v) => v.lang.toLowerCase().replace('_', '-');
  const score = (v) => (lang(v) === 'es-es' ? 2 : 0) + (/natural|online|neural|premium|mejorada|enhanced|siri/i.test(v.name) ? 3 : 0)
    + (/google|m[oó]nica|jorge/i.test(v.name) ? 1 : 0);
  voice = es.sort((a, b) => score(b) - score(a))[0] ?? null;
}
if (window.speechSynthesis) {
  pickVoice();
  speechSynthesis.addEventListener?.('voiceschanged', pickVoice);
}

let speaking = 0;
// Baja la música mientras habla alguien, para que se entienda.
function duck(on) {
  nowMusic?.gain.gain.setTargetAtTime(on ? DUCK_VOL : MUSIC_VOL, ctx.currentTime, 0.05);
}

// ---------- Voz grabada ----------
// Si existe assets/audio/voz/<id>.<ext> para una frase de shared/voice.js, suena el audio en vez
// de la voz del navegador. Las frases grabadas van en cola, una detrás de otra.
const voiceById = new Map(voiceLines().map((l) => [l.text, l.id]));   // texto -> id
const voiceFiles = fetch('/api/voice').then((r) => r.json()).catch(() => []).then((list) => {
  const m = new Map();
  for (const f of list) { const id = f.replace(/\.[^.]+$/, ''); if (!m.has(id) || f.endsWith('.mp3')) m.set(id, f); }
  return m;
});
let recorded = new Map();
voiceFiles.then((m) => { recorded = m; });
let voiceQueue = [];      // [{ file, readMs, onstart, onend }]
let voiceNow = null;      // la que suena ahora (con su `src` cuando ya ha cargado)

async function playNextRecorded() {
  if (voiceNow || !voiceQueue.length) return;
  const v = voiceNow = voiceQueue.shift();
  speaking++; duck(true);
  v.onstart?.();
  const done = () => {
    if (voiceNow !== v) return;
    voiceNow = null;
    speaking = Math.max(0, speaking - 1); if (!speaking) duck(false);
    v.onend?.();
    playNextRecorded();
  };
  const buffer = await loadBuffer(`/assets/audio/voz/${encodeURIComponent(v.file)}`);
  // Justo tras el primer clic el audio tarda un poco en arrancar.
  for (let i = 0; i < 20 && ctx.state !== 'running'; i++) await new Promise((r) => setTimeout(r, 100));
  if (voiceNow !== v) return;   // la han cortado mientras cargaba
  // Si no puede sonar, se deja el tiempo de leer el texto.
  if (!buffer || ctx.state !== 'running') { setTimeout(done, v.readMs); return; }
  v.src = ctx.createBufferSource();
  v.src.buffer = buffer;
  v.src.connect(ctx.destination);
  v.src.onended = done;
  v.src.start();
  setTimeout(done, buffer.duration * 1000 + 3000);   // por si el sistema corta el audio a media frase
}

// Corta lo que se esté diciendo (voz grabada y del navegador).
export function stopVoice() {
  voiceQueue = [];
  if (voiceNow) {
    const v = voiceNow;
    voiceNow = null;
    v.src?.stop();
    speaking = Math.max(0, speaking - 1); if (!speaking) duck(false);
  }
  window.speechSynthesis?.cancel();
}

// who: 'narrator' (voz normal) o 'boss' (más grave y lenta). interrupt: corta lo que estuviera diciendo.
// onend: se llama al terminar (o enseguida si no hay voz). Devuelve si va a hablar.
// say: lo que se dice si es distinto de lo que sale en pantalla (frases con nombres de jugadores).
export function speak(text, { who = 'narrator', interrupt = false, onend = null, onstart = null, say = null } = {}) {
  const spoken = say ?? text;
  if (!spoken || muted) return false;
  const id = voiceById.get(spoken);
  if (id && recorded.has(id) && ctx) {
    if (interrupt) stopVoice();
    voiceQueue.push({ file: recorded.get(id), readMs: 1500 + spoken.length * 55, onend, onstart });
    playNextRecorded();
    return true;
  }
  if (!window.speechSynthesis || !voice) return false;
  if (interrupt) stopVoice();
  text = spoken;
  // Símbolos que se ven en pantalla, dichos con palabras.
  const said = text.replace(/★|⭐/gu, 'estrella').replace(/[⚔👑⚠]/gu, '').replace(/…/g, '...');
  const u = new SpeechSynthesisUtterance(said);
  u.voice = voice;
  u.lang = voice.lang;
  u.rate = who === 'boss' ? 0.9 : 1.05;
  u.pitch = who === 'boss' ? 0.5 : 1;
  u.volume = 1;
  u.onstart = () => { speaking++; duck(true); onstart?.(); };
  u.onend = u.onerror = () => { speaking = Math.max(0, speaking - 1); if (!speaking) duck(false); onend?.(); };
  speechSynthesis.speak(u);
  return true;
}
