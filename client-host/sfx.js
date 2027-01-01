// Efectos de sonido sintetizados con Web Audio: no hacen falta archivos ni licencias.
// Si más adelante metes sonidos de Kenney o freesound en assets/audio/sfx-<nombre>.mp3
// (por ejemplo sfx-hit.mp3), se usan esos en lugar del sintetizado.
// Y la música: assets/audio/music-lobby.mp3 (menú), music-camp.mp3 (Hoguera), music-battle.mp3,
// music-boss.mp3 (jefes) y music-final.mp3 (jefazo final), music-last.mp3 (su última forma) y music-victory.mp3 (al ganar). Ver CREDITS.md. Volúmenes en AUDIO (config.js).
import { voiceLines } from '/shared/voice.js';
import { AUDIO } from '/shared/config.js';

let ctx = null;
const files = new Map(); // nombre -> AudioBuffer | null
// Archivos de assets/audio que existen de verdad (lo dice el servidor).
const available = fetch('/api/audio').then((r) => r.json()).then((l) => new Set(l)).catch(() => new Set());

// Los navegadores solo dejan sonar audio tras un clic o una tecla: llama a esto entonces.
export function unlockAudio() {
  ctx ??= new (window.AudioContext ?? window.webkitAudioContext)();
  if (ctx.state === 'suspended' && !muted) ctx.resume();
  // Si el Mac cambia de altavoz (al conectar la tele) puede parar el sonido: se vuelve a poner en marcha.
  ctx.onstatechange ??= () => { if (ctx.state !== 'running' && !muted) ctx.resume().catch(() => {}); };
  // Safari da permiso a cada reproductor por separado y solo durante el clic: se crean todos ahora, porque
  // luego la partida dura una hora sin que nadie toque el teclado y uno nuevo saldría mudo.
  for (const name of MUSIC) musicEl(name);
  for (const name of Object.keys(SYNTH)) tryLoad(name);
}

async function tryLoad(name) {
  if (files.has(name)) return;
  files.set(name, null);
  if (!(await available).has(`sfx-${name}.mp3`)) return;
  try {
    const res = await fetch(`/assets/audio/sfx-${name}.mp3`);
    if (res.ok) files.set(name, await ctx.decodeAudioData(await res.arrayBuffer()));
  } catch { /* sin archivo: se usa el sintetizado */ }
}

const lastAt = {};   // cuándo sonó por última vez cada golpe
export function playSfx(name, volume = 0.5) {
  if (!ctx) return;
  const golpe = AUDIO.combat[name];
  if (golpe) {
    const now = performance.now();
    if (now - (lastAt[name] ?? -1e9) < AUDIO.gapMs) return;
    lastAt[name] = now;
    volume *= golpe;
  }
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
  // Especiales: arrancada y porrazo del caballero; tajo y desaparición del pícaro.
  rush: (v) => { noise(0.4, v * 0.8, { freq: 250, sweepTo: 2200, q: 1.2 }); tone('sawtooth', 70, 160, 0.35, v * 0.3); },
  slam: (v) => { tone('sine', 120, 28, 0.7, v * 1.2); noise(0.5, v * 0.9, { freq: 900, sweepTo: 90, type: 'lowpass' }); tone('triangle', 420, 380, 0.5, v * 0.25); tone('triangle', 690, 640, 0.35, v * 0.15); },
  slash: (v) => { noise(0.14, v * 0.9, { freq: 6500, sweepTo: 1800, q: 1.5 }); tone('triangle', 2300, 1500, 0.12, v * 0.25); tone('sine', 150, 60, 0.1, v * 0.5); },
  slashEnd: (v) => { [0, 0.05, 0.1].forEach((d) => noise(0.3, v * 0.7, { freq: 7000, sweepTo: 900, q: 1.2, delay: d })); tone('sine', 140, 35, 0.5, v); tone('triangle', 1800, 900, 0.4, v * 0.2); },
  vanish: (v) => { noise(0.45, v * 0.6, { freq: 2200, sweepTo: 200, q: 1 }); tone('sine', 420, 90, 0.4, v * 0.35); },
  enemyDeath: (v) => { [600, 450, 300].forEach((f, i) => tone('square', f, f * 0.9, 0.06, v * 0.2, i * 0.05)); },
  playerDown: (v) => tone('triangle', 440, 110, 0.6, v * 0.4),
  revive: (v) => { [330, 440, 554, 659].forEach((f, i) => tone('triangle', f, f, 0.12, v * 0.35, i * 0.07)); },
  levelUp: (v) => { [523, 659, 784, 1047].forEach((f, i) => tone('square', f, f, 0.12, v * 0.2, i * 0.08)); },
  // Pedo de las burlas: ruido grave que tiembla.
  fart: (v) => { tone('sawtooth', 95, 60, 0.45, v * 0.35); tone('square', 70, 50, 0.45, v * 0.15, 0.03); noise(0.4, v * 0.3, { freq: 160, type: 'lowpass' }); },
  // Campanada grave de reloj y portazo de hierro.
  bell: (v) => { for (const [f, d, k] of [[110, 3.2, 0.5], [220, 2.6, 0.4], [263, 2, 0.28], [330, 1.6, 0.2], [554, 1, 0.12]]) tone('sine', f, f * 0.995, d, v * k); },
  clang: (v) => { noise(0.35, v * 0.6, { freq: 220, type: 'lowpass' }); for (const [f, d] of [[92, 0.9], [311, 1.1], [523, 0.8], [817, 0.5]]) tone('triangle', f, f * 0.98, d, v * 0.28); },
  bossRoar: (v) => { tone('sawtooth', 110, 55, 1.0, v * 0.4); noise(1.0, v * 0.3, { freq: 300, type: 'lowpass' }); },
};

// ---------- Música (opcional) ----------
const MUSIC = Object.keys(AUDIO.music);
let ducked = false;
const musicVol = (name) => AUDIO.music[name] * (ducked ? AUDIO.duck : 1);
const music = {};
function musicEl(name) {
  if (!music[name]) {
    const el = music[name] = new Audio();
    el.loop = true;
    el.volume = musicVol(name);
    el.load();   // sin canción todavía: solo guarda el permiso (ver unlockAudio)
  }
  return music[name];
}
export async function playMusic(which) {
  if (!ctx || !(await available).has(`music-${which}.mp3`)) return;
  if (music[which] && !music[which].paused) return;   // ya está sonando
  for (const [name, el] of Object.entries(music)) if (name !== which) el.pause();
  const el = musicEl(which);
  if (!el.src) el.src = `/assets/audio/music-${which}.mp3`;
  el.play().catch(() => {});
}
// Silencio dramático: para la música hasta la próxima playMusic.
export function stopMusic() { for (const el of Object.values(music)) el.pause(); }

// Silencio (tecla M): para efectos y música. Devuelve si queda silenciado.
let muted = false;
export function toggleMute() {
  muted = !muted;
  if (ctx) muted ? ctx.suspend() : ctx.resume();
  for (const el of Object.values(music)) el.muted = muted;
  if (muted) {
    // Lo que se estaba diciendo se da por dicho: si no, la intro se quedaría esperando a la voz.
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
  ducked = on;
  for (const [name, el] of Object.entries(music)) el.volume = musicVol(name);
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
let voiceQueue = [];      // [{ file, onend }]
let voiceNow = null;      // la frase que suena ahora

function playNextRecorded() {
  if (voiceNow || !voiceQueue.length) return;
  const line = voiceNow = voiceQueue.shift();
  speaking++; duck(true);
  line.onstart?.();
  const done = () => {
    if (voiceNow !== line) return;   // ya terminó, o la cortó otra
    voiceNow = null;
    speaking = Math.max(0, speaking - 1); if (!speaking) duck(false);
    line.onend?.();
    playNextRecorded();
  };
  sayRecorded(line, done);
}

// Por Web Audio, como los efectos: Safari lo deja sonar toda la partida con un solo clic al principio.
async function sayRecorded(line, done) {
  const buf = ctx && await fetch(`/assets/audio/voz/${encodeURIComponent(line.file)}`)
    .then((r) => r.arrayBuffer()).then((b) => ctx.decodeAudioData(b)).catch(() => null);
  if (voiceNow !== line) return;     // la han cortado mientras cargaba
  if (!buf) { done(); return; }
  line.src = ctx.createBufferSource();
  line.src.buffer = buf;
  line.src.connect(ctx.destination);
  line.src.onended = done;
  line.src.start();
  setTimeout(done, buf.duration * 1000 + 1500);   // por si el navegador no avisa: la partida no se queda esperando
}

// Corta lo que se esté diciendo (voz grabada y del navegador).
export function stopVoice() {
  voiceQueue = [];
  if (voiceNow) { const { src } = voiceNow; voiceNow = null; src?.stop(); speaking = Math.max(0, speaking - 1); if (!speaking) duck(false); }
  window.speechSynthesis?.cancel();
}

// who: 'narrator' (voz normal) o 'boss' (más grave y lenta). interrupt: corta lo que estuviera diciendo.
// onend: se llama al terminar (o enseguida si no hay voz). Devuelve si va a hablar.
// say: lo que se dice si es distinto de lo que sale en pantalla (frases con nombres de jugadores).
export function speak(text, { who = 'narrator', interrupt = false, onend = null, onstart = null, say = null } = {}) {
  const spoken = say ?? text;
  if (!spoken || muted) return false;
  const id = voiceById.get(spoken);
  if (id && recorded.has(id)) {
    if (interrupt) stopVoice();
    voiceQueue.push({ file: recorded.get(id), onend, onstart });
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
