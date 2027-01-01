// Jugadores, esqueletos y proyectiles en la escena: crea los modelos, interpola posiciones
// entre snapshots y elige la animación según lo que diga el servidor.
import * as THREE from 'three';
import { canvasTexture, LIENZO, redraw } from './lienzo.js';
import { PLAYER_COLORS, CLASSES, BIG_ENEMY, PLAYER, ENEMIES } from '/shared/config.js';
import { ROOMS, EMOTES, ABILITIES } from '/shared/content.js';
import { loadCharacterModel, makeNameTag, makePlayerRing, makePlayerBadge, GAME_FONT } from './models.js';
import { discard, share } from './limpiar.js';
import { punch, updatePunch, hitstop, shake, animScale } from './juice.js';
import { statusFx, swingArc, burst, chargeTrail } from './vfx.js';
import { velocidadGolpe, embestida, finAnimacion, gestoEspecial, puedeAnimar } from './golpe.js';

// Iconos de los elementos (los de assets/ui) para enseñar la cola encima de cada jugador.
const iconLoader = new THREE.TextureLoader();
const elementIcons = {};
function elementSprite(el) {
  elementIcons[el] ??= share(iconLoader.load(`/assets/ui/icon-${el}.png`));
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: elementIcons[el], depthTest: false }));
  sp.scale.setScalar(0.7);
  sp.renderOrder = 13;
  return sp;
}

// ---------- Barras de vida y números de daño (sprites con canvas) ----------
function makeBar(width, color) {
  const canvas = document.createElement('canvas');
  canvas.width = 128; canvas.height = 16;
  const tex = canvasTexture(canvas, true);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false }));
  sprite.scale.set(width, width / 8, 1);
  sprite.renderOrder = 11;
  let last = -1;
  sprite.userData.set = (frac) => {
    frac = Math.max(0, Math.min(1, frac));
    if (Math.abs(frac - last) < 0.005) return;
    last = frac;
    const ctx = canvas.getContext('2d', LIENZO);
    ctx.clearRect(0, 0, 128, 16);
    // Barra redondeada, con un brillo en la mitad de arriba.
    ctx.fillStyle = 'rgba(12,8,18,0.85)';
    ctx.beginPath(); ctx.roundRect(0, 0, 128, 16, 8); ctx.fill();
    if (frac > 0) {
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.roundRect(2.5, 2.5, Math.max(11, 123 * frac), 11, 5.5); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.beginPath(); ctx.roundRect(5, 4, Math.max(5, 118 * frac), 3, 1.5); ctx.fill();
    }
    redraw(tex);
  };
  sprite.userData.set(1);
  return sprite;
}

const floaters = []; // números que suben y se desvanecen
// Las texturas de los textos se guardan y se reutilizan (los números se repiten mucho al machacar).
const textTex = new Map();
function textTexture(text, color) {
  const key = color + text;
  let tex = textTex.get(key);
  if (!tex) {
    const canvas = document.createElement('canvas');
    canvas.width = 256; canvas.height = 64;
    const ctx = canvas.getContext('2d', LIENZO);
    ctx.font = `48px ${GAME_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(0,0,0,0.85)';
    ctx.strokeText(text, 128, 32, 246);   // (los nombres largos se estrechan para no salir cortados)
    ctx.fillStyle = color;
    ctx.fillText(text, 128, 32, 246);
    tex = share(canvasTexture(canvas, true));
    if (textTex.size > 300) { const [k, old] = textTex.entries().next().value; old.dispose(); textTex.delete(k); }
    textTex.set(key, tex);
  }
  return tex;
}
function floatText(scene, text, color, x, y, z, size = 0.9) {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: textTexture(text, color), depthTest: false, transparent: true }));
  sprite.scale.set(size * 4, size, 1);
  sprite.position.set(x + (Math.random() - 0.5) * 0.4, y, z);
  sprite.renderOrder = 12;
  scene.add(sprite);
  floaters.push({ sprite, life: 0.9 });
}

// ---------- Actores ----------
const players = new Map();   // id -> actor
const enemies = new Map();
const dying = [];            // esqueletos muertos que aún se ven caer
const projectiles = new Map();

const blobGeo = share(new THREE.CircleGeometry(1, 24));
const blobMat = new THREE.MeshBasicMaterial({
  color: '#000000', transparent: true, opacity: 0.35, depthWrite: false,
  alphaMap: (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d', LIENZO);
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, '#fff'); grad.addColorStop(0.6, '#999'); grad.addColorStop(1, '#000');
    g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
    return canvasTexture(c);
  })(),
});

function makeActor(scene, key, extras, look = {}) {
  const root = new THREE.Group();
  const actor = { root, key, model: null, lockUntil: 0, speed: 0, ...extras };
  loadCharacterModel(key, look).then((model) => {
    actor.model = model;
    root.add(model);
    // Sombra redonda bajo los pies, del tamaño del personaje.
    const size = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
    const blob = new THREE.Mesh(blobGeo, blobMat);
    blob.rotation.x = -Math.PI / 2;
    blob.position.y = 0.04;
    blob.scale.setScalar(Math.max(0.5, Math.min(3.6, Math.max(size.x, size.z) * 0.45)));
    blob.renderOrder = 1;
    root.add(blob);
    // Si cayó mientras cargaba el modelo, aparece ya tumbado.
    const inicial = actor.caido ? 'death' : actor.initialAnim;
    model.userData.play(inicial ?? 'idle', { once: !!inicial });
  });
  scene.add(root);
  return actor;
}

// Reproduce una animación de una vez y bloquea las de movimiento mientras dura.
// Un caído no hace gestos: una burla desde el móvil o un golpe retrasado de su especial lo pondrían de pie.
function playOnce(actor, action, now, hold = false, speed = 1) {
  if (!puedeAnimar(actor.caido, action)) return;
  const d = actor.model?.userData.play(action, { once: true, speed, fade: speed > 1 ? 0.05 : 0.15 }) ?? 0;
  actor.lockUntil = hold ? Infinity : finAnimacion(now, d);
  actor.gesto = !hold && /^(emote|spawn|taunt|cast)/.test(action);
}
// ¿Puede volver a andar o a estar quieto? Las burlas y demás gestos se cortan si echa a andar, para que no patine.
const libre = (a, now) => now >= a.lockUntil || (a.gesto && a.speed > 1 && a.lockUntil !== Infinity);

// Golpe de un enemigo: el arma cae cuando el servidor hace el daño, con una embestida y un tajo rojo.
function golpear(av, eb, now) {
  const u = av.model?.userData, def = ENEMIES[eb.type] ?? {}, aviso = def.windup ?? 0;
  if (eb.state === 'windup' && av.lastState !== 'windup') {
    const accion = def.ranged && eb.type.startsWith('skeleton_') ? 'cast' : 'attack';   // los que disparan apuntan, no dan un hachazo
    playOnce(av, accion, now, false, velocidadGolpe(u?.dura?.(accion) ?? 0, u?.impacto ?? 0.5, aviso));
    av.golpe = now;
  }
  if (av.golpe == null) return;
  const t = (now - av.golpe) / 1000;
  if (eb.state !== 'windup' && av.lastState === 'windup') {
    if (t < aviso * 0.8) av.golpe = null;   // le han cortado el golpe a medias
    else if (!def.ranged) swingArc(av.root.position.x, av.root.position.z, eb.r, null, !!eb.boss || !!eb.big, '#ff5a3c');
  }
  if (av.model) {   // hacia donde mira
    const d = av.golpe == null || def.ranged ? 0 : embestida(t, aviso) * (eb.boss ? 1.6 : 1);
    av.model.position.x = d * Math.sin(av.model.rotation.y); av.model.position.z = d * Math.cos(av.model.rotation.y);
  }
  if (t > aviso + 0.5) av.golpe = null;
}

function ensurePlayer(scene, p) {
  let a = players.get(p.id);
  if (a && a.key === p.cls) return a;
  if (a) discard(a.root);
  const hex = PLAYER_COLORS[p.colorIndex].hex;
  a = makeActor(scene, p.cls, { kind: 'player' }, { outline: hex });
  const tag = makePlayerBadge(p.colorIndex + 1, p.name, hex);
  a.ring = makePlayerRing(hex);
  a.bar = makeBar(1.4, '#5ee36a');
  a.bar.position.y = 2.15;
  // Anillo de revivir: se llena mientras un aliado está al lado.
  a.reviveRing = new THREE.Mesh(
    new THREE.RingGeometry(0.75, 0.95, 32, 1, 0, Math.PI * 2),
    new THREE.MeshBasicMaterial({ color: '#7dff8a', side: THREE.DoubleSide, transparent: true, opacity: 0.85 }),
  );
  a.reviveRing.rotation.x = -Math.PI / 2;
  a.reviveRing.position.y = 0.05;
  a.reviveRing.visible = false;
  a.orbs = new THREE.Group();
  a.orbs.position.y = 3.0;
  a.orbKey = '';
  // Ataque cargado: arco dorado en el suelo que se va cerrando, y «¡LISTO!» encima al completarse.
  a.chargeRing = new THREE.Mesh(new THREE.BufferGeometry(),
    new THREE.MeshBasicMaterial({ color: '#ffd23f', side: THREE.DoubleSide, transparent: true, opacity: 0.9, depthWrite: false }));
  a.chargeRing.rotation.x = -Math.PI / 2;
  a.chargeRing.position.y = 0.06;
  a.chargeRing.visible = false;
  a.chargeStep = -1;
  a.readyTag = makeNameTag('¡LISTO!', '#ffe680');
  a.readyTag.position.y = 3.5;
  a.readyTag.scale.multiplyScalar(1.3);
  a.readyTag.visible = false;
  // Escudo (Defender): burbuja azul alrededor del personaje mientras defiende.
  a.bubble = new THREE.Mesh(new THREE.SphereGeometry(1.05, 24, 16),
    new THREE.MeshBasicMaterial({ color: '#6fc3ff', transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending }));
  a.bubble.position.y = 0.9;
  a.bubble.visible = false;
  a.blinkT = 0;
  a.root.add(a.ring, tag, a.bar, a.reviveRing, a.orbs, a.chargeRing, a.readyTag, a.bubble);
  players.set(p.id, a);
  return a;
}

// Para encontrarse: el halo del anillo late suave siempre, y al pulsar 📍 en el móvil sale
// un haz de luz de su color durante PING_MS (el halo late fuerte).
const PING_MS = 2200;
function updateFinder(av, now) {
  const pinging = av.pingUntil > now;
  const halo = av.ring.userData.halo;
  halo.scale.setScalar(pinging ? 1 + ((now % 500) / 500) * 1.2 : 1 + Math.sin(now / 300) * 0.06);
  halo.material.opacity = pinging ? 0.8 * (1 - (now % 500) / 500) : 0.45;
  if (pinging && !av.beam) {
    const color = av.ring.children[0].material.color;
    av.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.8, 14, 20, 1, true),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    av.beam.position.y = 7;
    av.root.add(av.beam);
  }
  if (av.beam) {
    av.beam.visible = pinging;
    if (pinging) av.beam.material.opacity = 0.5 + 0.25 * Math.sin(now / 90);
  }
}

// Anillo del ataque cargado: el arco crece con la carga (en 20 pasos, para no rehacer la
// geometría cada fotograma). Lleno: late, cambia a blanco dorado y sale «¡LISTO!» encima.
function updateChargeRing(av, charge, now) {
  const on = charge > 0;
  av.chargeRing.visible = on;
  const ready = charge >= 1;
  av.readyTag.visible = ready;
  if (!on) { av.chargeStep = -1; return; }
  const step = Math.ceil(charge * 20);
  if (step !== av.chargeStep) {
    av.chargeStep = step;
    av.chargeRing.geometry.dispose();
    av.chargeRing.geometry = new THREE.RingGeometry(1.05, 1.4, 48, 1, Math.PI / 2, -(step / 20) * Math.PI * 2);
  }
  const pulse = ready ? 1 + Math.sin(now / 70) * 0.12 : 1;
  av.chargeRing.scale.setScalar(pulse);
  av.chargeRing.material.color.set(ready ? (Math.floor(now / 120) % 2 ? '#ffffff' : '#ffd23f') : '#ffd23f');
  if (ready) av.readyTag.position.y = 3.5 + Math.sin(now / 150) * 0.12;
}

// Voltereta al esquivar: el pack de animaciones no trae una, así que giramos el modelo una
// vuelta entera hacia delante (sobre su cintura) mientras dura, con un pequeño salto.
const ROLL_MS = 380, ROLL_PIVOT = 0.65;
function updateRoll(av, now) {
  if (!av.model) return;
  av.model.rotation.order = 'YXZ';   // primero hacia dónde mira, luego la voltereta sobre su eje
  const k = av.rollStart ? (now - av.rollStart) / ROLL_MS : 1;
  if (k >= 1) {
    if (av.rollStart) { av.model.rotation.x = 0; av.model.position.set(0, 0, 0); av.rollStart = 0; }
    return;
  }
  const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;   // suave al empezar y al acabar
  const th = e * Math.PI * 2;
  av.model.rotation.x = th;
  // Girar alrededor de la cintura (no de los pies) y un saltito.
  av.model.position.y = ROLL_PIVOT - ROLL_PIVOT * Math.cos(th) + Math.sin(k * Math.PI) * 0.25;
  const back = -ROLL_PIVOT * Math.sin(th);   // compensa que la cabeza se adelanta al girar
  av.model.position.x = back * Math.sin(av.model.rotation.y);
  av.model.position.z = back * Math.cos(av.model.rotation.y);
}

// Burbuja del escudo: fija mientras le queda bastante aguante; por debajo del 60 % parpadea,
// y cuanto menos queda, más rápido (de 2 a 14 parpadeos por segundo). Se tiñe hacia rojo.
function updateBubble(av, shield, dt) {
  const on = shield !== undefined;
  av.bubble.visible = on;
  if (!on) return;
  const low = Math.max(0, Math.min(1, (0.6 - shield) / 0.6));   // 0 = lleno, 1 = vacío
  let alpha = 0.42;
  if (low > 0) {
    av.blinkT += dt * (2 + low * 12);
    alpha = Math.sin(av.blinkT * Math.PI * 2) > 0 ? 0.45 : 0.08;
  }
  av.bubble.material.opacity = alpha;
  av.bubble.material.color.setRGB(0.44 + low * 0.56, 0.76 - low * 0.4, 1 - low * 0.6);
  av.bubble.scale.setScalar(0.92 + shield * 0.12);
}

// Especiales que se notan en el propio personaje: el caballero embiste inclinado tras el escudo, con
// una burbuja dorada y estela; el pícaro, mientras está en la sombra, va envuelto en una violeta.
function updateAura(av, pb, now) {
  const carga = !pb.down && pb.fx?.includes('charge'), sombra = !pb.down && (pb.fx?.includes('shadow') || pb.fx?.includes('cuts'));
  if (av.model && !av.rollStart && (carga || av.leaning)) { av.model.rotation.order = 'YXZ'; av.model.rotation.x = carga ? 0.4 : 0; av.leaning = carga; }
  if (carga) chargeTrail(av.root.position.x, av.root.position.z, pb.r);
  if (av.model) vestirSombra(av.model, sombra);
  updateShadowRing(av, sombra ? pb.shadow : undefined, now);
  if (av.bubble.visible || (!carga && !sombra)) return;   // (si defiende, manda la burbuja del escudo)
  av.bubble.visible = true;
  av.bubble.material.color.set(carga ? '#ffd23f' : '#8a3ffc');
  av.bubble.material.opacity = carga ? 0.5 : 0.45 + Math.sin(now / 90) * 0.2;
  av.bubble.scale.setScalar(carga ? 1.05 : 1.25);
}

// En la sombra el personaje entero se vuelve una silueta violeta medio transparente (el filo de su
// color se queda, para reconocerlo). Se cambia el material y luego se le devuelve el suyo.
const sombraMat = new THREE.MeshBasicMaterial({ color: '#5a1fb0', transparent: true, opacity: 0.45, depthWrite: false });
export function vestirSombra(model, on) {
  if (!!model.userData.sombra === on) return;
  model.userData.sombra = on;
  model.traverse((o) => {
    if (!o.isMesh || o.material.side === THREE.BackSide) return;   // el filo no se toca
    if (on) { o.userData.suyo = o.material; o.material = sombraMat; }
    else if (o.userData.suyo) { o.material = o.userData.suyo; o.userData.suyo = null; }
  });
}

// Lo que le queda escondido: aro violeta en el suelo que se vacía, y «¡OCULTO!» encima.
function updateShadowRing(av, left, now) {
  const on = left > 0;
  if (!av.shadowRing) {
    if (!on) return;
    av.shadowRing = new THREE.Mesh(new THREE.BufferGeometry(),
      new THREE.MeshBasicMaterial({ color: '#c77dff', side: THREE.DoubleSide, transparent: true, opacity: 0.95, depthWrite: false }));
    av.shadowRing.rotation.x = -Math.PI / 2;
    av.shadowRing.position.y = 0.07;
    av.hiddenTag = makeNameTag('¡OCULTO!', '#d9a8ff');
    av.hiddenTag.scale.multiplyScalar(1.3);
    av.root.add(av.shadowRing, av.hiddenTag);
  }
  av.shadowRing.visible = av.hiddenTag.visible = on;
  if (!on) { av.shadowStep = -1; return; }
  const step = Math.ceil(left * 30);
  if (step !== av.shadowStep) {
    av.shadowStep = step;
    av.shadowRing.geometry.dispose();
    av.shadowRing.geometry = new THREE.RingGeometry(1.45, 1.85, 48, 1, Math.PI / 2, -(step / 30) * Math.PI * 2);
  }
  av.hiddenTag.position.y = 4.3 + Math.sin(now / 150) * 0.12;
}

function ensureEnemy(scene, e, room) {
  let a = enemies.get(e.id);
  // El jefazo cambia de forma (otro modelo): se quita el viejo y se crea el nuevo en su sitio.
  if (a && a.key !== e.type) {
    discard(a.root);
    enemies.delete(e.id);
    const b = ensureEnemy(scene, e, room);
    b.root.position.copy(a.root.position);
    b.root.rotation.copy(a.root.rotation);
    return b;
  }
  if (a) return a;
  // El aspecto depende de la zona de la sala (esqueletos chibi, limos…).
  a = makeActor(scene, e.type, { kind: 'enemy', boss: e.boss, initialAnim: 'spawn' },
    { zone: ROOMS[room]?.biome, seed: e.id });
  a.bar = makeBar(e.boss ? 3 : 1.2, e.boss ? '#ff5050' : '#e04848');
  a.bar.position.y = e.boss ? 3.4 : 2.3;
  // Aviso de golpe: círculo rojo bajo los pies durante el "windup".
  a.warn = new THREE.Mesh(
    new THREE.CircleGeometry(e.boss ? 3 : 1.1, 32),
    new THREE.MeshBasicMaterial({ color: '#ff2a2a', transparent: true, opacity: 0.35, depthWrite: false }),
  );
  a.warn.rotation.x = -Math.PI / 2;
  a.warn.position.y = 0.04;
  a.warn.visible = false;
  a.root.add(a.bar, a.warn);
  // Gigante: todo más grande (modelo, barra y aviso).
  if (e.big) a.root.scale.setScalar(BIG_ENEMY.scale);
  enemies.set(e.id, a);
  return a;
}

const lerp = (a, b, t) => a + (b - a) * t;
function lerpAngle(a, b, t) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

const ORB_COLORS = { fire: '#ff6a00', ice: '#7fdbff', seed: '#ffb000' };   // seed: semilla del calabacero
const orbGeo = new THREE.SphereGeometry(0.24, 12, 8);
const glowTex = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d', LIENZO);
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,0.9)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return canvasTexture(c);
})();
const arrowGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.8, 6).rotateX(Math.PI / 2);
const arrowMat = new THREE.MeshBasicMaterial({ color: '#d9c7a0' });

function makeProjectile(pb) {
  if (pb.kind === 'arrow') {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(arrowGeo, arrowMat));
    return g;
  }
  const color = ORB_COLORS[pb.el] ?? '#b26bff';
  const m = new THREE.Mesh(orbGeo, new THREE.MeshBasicMaterial({ color }));
  // Brillo con un sprite, no con una luz: añadir o quitar luces recompila todos los materiales (tirón).
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  glow.scale.setScalar(1.4);
  m.add(glow);
  if (pb.big) m.scale.setScalar(2.6);   // bola de fuego cargada
  return m;
}

// Coloca un actor entre dos estados (a, b) y elige correr/quieto según cuánto se mueve.
function moveActor(a, sa, sb, t, dt) {
  // Teletransporte: desaparece de un sitio y aparece en el otro, sin deslizarse por el suelo.
  const salta = a.blinkAt && performance.now() - a.blinkAt < 600 && Math.hypot(sb.x - sa.x, sb.z - sa.z) > 1.5;
  const nx = salta ? sb.x : lerp(sa.x, sb.x, t), nz = salta ? sb.z : lerp(sa.z, sb.z, t);
  if (salta) { a.root.position.set(nx, 0, nz); a.speed = 0; }
  const moved = Math.hypot(nx - a.root.position.x, nz - a.root.position.z);
  a.speed = a.speed * 0.8 + (moved / Math.max(dt, 1e-3)) * 0.2;
  a.root.position.set(nx, 0, nz);
  // Giro suave: aunque el servidor cambie de golpe hacia dónde mira, el modelo gira en unos fotogramas.
  if (a.model) {
    const target = lerpAngle(sa.r, sb.r, t);
    a.model.rotation.y = a.turned ? lerpAngle(a.model.rotation.y, target, 1 - Math.exp(-dt * TURN_RATE)) : target;
    a.turned = true;
  }
}
let trance = 0;   // hasta cuándo dura la transformación del jefazo
const TURN_RATE = 22;   // cuanto más alto, antes encara (22 ≈ 0,1 s para girar del todo)

// ---------- Lo que se llama cada fotograma ----------

export function updateActors(scene, a, b, t, dt, now) {
  // Jugadores
  for (const [id, pb] of b.players) {
    const pa = a.players.get(id) ?? pb;
    const av = ensurePlayer(scene, pb);
    moveActor(av, pa, pb, t, dt);
    av.bar.userData.set(pb.hp / pb.maxHp);
    av.reviveRing.visible = pb.down;
    if (pb.down) av.reviveRing.scale.setScalar(0.4 + pb.revive * 0.6);
    // Parpadeo mientras es invulnerable (al revivir o al empezar).
    av.root.visible = !pb.invuln || Math.floor(now / 100) % 2 === 0 || pb.down;
    av.caido = pb.down;
    if (pb.down && !av.wasDown) playOnce(av, 'death', now, true);
    if (!pb.down && av.wasDown) { av.lockUntil = 0; playOnce(av, 'spawn', now); }
    av.wasDown = pb.down;
    // Cola de elementos encima de la cabeza.
    const key = (pb.elements ?? []).join('+');
    if (key !== av.orbKey) {
      av.orbKey = key;
      av.orbs.clear();
      (pb.elements ?? []).forEach((el, i, all) => {
        const sp = elementSprite(el);
        sp.position.x = (i - (all.length - 1) / 2) * 0.75;
        av.orbs.add(sp);
      });
    }
    av.ring.scale.setScalar(now < trance ? 1.45 + Math.sin(now / 90) * 0.2 : 1);   // clavados en el sitio: el aro late
    statusFx(av, pb.fx, dt);   // quemado / lento por los magos elementales
    updateChargeRing(av, pb.charge, now);
    updateFinder(av, now);
    updateRoll(av, now);
    updateBubble(av, pb.shield, dt);
    updateAura(av, pb, now);
    if ((pb.act === 'block' || pb.fx?.includes('charge')) && !pb.down) av.model?.userData.play('block');
    // Al correr, los pies van al ritmo de lo que se mueve (más lento defendiendo o atacando: no patina).
    else if (libre(av, now) && !pb.down) {
      av.model?.userData.play(av.speed > 0.8 ? 'run' : 'idle', { speed: av.speed > 0.8 ? Math.min(1.3, Math.max(0.6, av.speed / PLAYER.speed)) : 1 });
    }
    // Desconectado: se oculta el modelo (los materiales se comparten entre clones, así que no
    // se puede hacer transparente uno solo) y queda su anillo y su nombre.
    if (av.model) av.model.visible = pb.connected;
  }
  for (const [id, av] of players) if (!b.players.has(id)) { discard(av.root); players.delete(id); }

  // Esqueletos
  for (const [id, eb] of b.enemies) {
    const ea = a.enemies.get(id) ?? eb;
    // Mientras se transforma se ve la forma vieja, hasta el fogonazo; luego ya la nueva.
    const muda = mudando.get(id), km = muda ? Math.min(1, (now - muda.start) / muda.ms) : 1;
    const av = (km < 0.6 && enemies.get(id)) || ensureEnemy(scene, eb, b.room);
    moveActor(av, ea, eb, t, dt);
    // Jefe surgiendo: sube desde debajo del suelo con un temblor.
    const rise = rising.get(id);
    if (rise) {
      const k = Math.min(1, (now - rise.start) / rise.ms);
      av.root.position.y = -4.8 * (1 - k) ** 2;
      av.root.position.x += Math.sin(now / 25) * 0.06 * (1 - k);
      av.bar.visible = false;
      if (k >= 1) rising.delete(id);
    }
    if (muda) {   // se eleva temblando, se hincha y cae ya cambiado
      const sube = km < 0.6 ? km / 0.6 : (1 - km) / 0.4;
      av.root.position.y = 2.2 * sube * (2 - sube);
      av.root.position.x += Math.sin(now / 22) * 0.07 * sube;
      av.root.scale.setScalar(km < 0.6 ? 1 + 0.35 * sube * sube : 1 + 0.45 * sube);
      if (km >= 1) { av.root.position.y = 0; av.root.scale.setScalar(1); mudando.delete(id); }
    }
    av.bar.userData.set(eb.hp / eb.maxHp);
    // La barra solo sale cuando ya le han dado: con 6 jugadores y muchos enemigos se despeja la pantalla.
    // La del jefe va arriba, en grande.
    if (!rise) av.bar.visible = !eb.boss && eb.hp < eb.maxHp;
    av.warn.visible = eb.state === 'windup';
    if (av.warn.visible) av.warn.material.opacity = 0.25 + 0.2 * Math.sin(now / 60);
    golpear(av, eb, now);
    av.lastState = eb.state;
    statusFx(av, eb.fx, dt);
    if (libre(av, now) && eb.state !== 'spawn') av.model?.userData.play(av.speed > 0.5 ? 'run' : 'idle');
  }
  for (const [id, av] of enemies) {
    if (!b.enemies.has(id)) {
      // Ha muerto: animación de muerte y se queda un momento en el suelo.
      enemies.delete(id);
      av.bar.visible = false;
      av.warn.visible = false;
      if (av.ice) av.ice.visible = false;
      if (av.model?.userData.mixer) av.model.userData.mixer.timeScale = 1;
      av.caido = true;
      playOnce(av, 'death', now, true);
      dying.push({ av, until: now + 1800 });
    }
  }
  for (let i = dying.length - 1; i >= 0; i--) {
    const d = dying[i];
    if (now > d.until) { discard(d.av.root); dying.splice(i, 1); }
    else if (now > d.until - 500) d.av.root.position.y -= dt * 0.8; // se hunde en el suelo
  }

  // Proyectiles: virotes de los arqueros y bolas de los magos (color según el elemento)
  for (const [id, pb] of b.projectiles) {
    let m = projectiles.get(id);
    if (!m) {
      m = makeProjectile(pb);
      scene.add(m);
      projectiles.set(id, m);
    }
    const pa = a.projectiles.get(id) ?? pb;
    m.position.set(lerp(pa.x, pb.x, t), 1.1, lerp(pa.z, pb.z, t));
    if (pb.kind === 'arrow' && (pb.x !== pa.x || pb.z !== pa.z)) m.rotation.y = Math.atan2(pb.x - pa.x, pb.z - pa.z);
  }
  for (const [id, m] of projectiles) if (!b.projectiles.has(id)) { scene.remove(m); m.traverse((o) => { if (o.material && o.material !== arrowMat) o.material.dispose(); }); projectiles.delete(id); }

  // Números flotantes
  for (let i = floaters.length - 1; i >= 0; i--) {
    const f = floaters[i];
    f.life -= dt;
    f.sprite.position.y += dt * 1.2;
    f.sprite.material.opacity = Math.max(0, f.life / 0.9);
    if (f.life <= 0) { scene.remove(f.sprite); f.sprite.material.dispose(); floaters.splice(i, 1); }
  }

  const k = animScale(now);   // parón al golpear
  for (const av of [...players.values(), ...enemies.values(), ...dying.map((d) => d.av)]) {
    av.model?.userData.mixer?.update(dt * k);
    updatePunch(av, dt);
  }
}

// Sucesos puntuales del servidor: golpes, ataques, esquivas…
// Jefes que están surgiendo del suelo: id -> { start, ms }.
const rising = new Map();
const mudando = new Map();   // jefazo que se está transformando: id -> { start, ms }

export function handleActorEvent(scene, ev, now) {
  if (ev.k === 'locate') { const av = players.get(ev.id); if (av) av.pingUntil = now + PING_MS; return; }
  if (ev.k === 'bossEvolve') { mudando.set(ev.id, { start: now, ms: ev.s * 1000 }); trance = now + ev.s * 1000; }
  if (ev.k === 'finale') trance = now + ev.intro * 1000;
  if (ev.k === 'tranceEnd') trance = 0;
  if (ev.k === 'bossIntro') rising.set(ev.id, { start: now, ms: ev.s * 1000 * 0.6 });
  const p = players.get(ev.id), e = enemies.get(ev.id);
  switch (ev.k) {
    case 'attack':
      if (p) {
        // Los de distancia (maga, arquero) disparan: sin arco de espadazo y animación menos acelerada.
        const ranged = CLASSES[p.key]?.attack === 'fireball' || CLASSES[p.key]?.attack === 'arrow';
        playOnce(p, 'attack', now, false, ranged ? 1.8 : p.key === 'barbarian' ? 1.8 : 2.5);
        if (!ranged) swingArc(p.root.position.x, p.root.position.z, p.model?.rotation.y ?? 0, ev.combo, p.key === 'barbarian');
      }
      break;
    case 'dodge': if (p) { playOnce(p, 'dodge', now); p.rollStart = now; } break;
    // Volador que esquiva el golpe.
    case 'miss': if (e) floatText(scene, '¡Fallo!', '#cfd8ff', e.root.position.x, 2.4, e.root.position.z, 0.55); break;
    case 'hurt':
      if (p && !ev.dot) { punch(p, 0.7); shake(0.12); }
      if (p) {
        floatText(scene, `-${ev.amount}`, ev.dot ? '#ff9a3c' : '#ff6b6b', p.root.position.x, 2.4, p.root.position.z, ev.dot ? 0.5 : 0.7);
        if (!ev.dot && now >= p.lockUntil) playOnce(p, 'hit', now, false, 1.6);
      }
      break;
    // Burla desde el móvil: emoji grande encima y una animación.
    case 'emote':
      if (p) {
        floatText(scene, EMOTES.list[ev.emote]?.emoji ?? '❓', '#ffffff', p.root.position.x, 3.0, p.root.position.z, 1.4);
        playOnce(p, `emote_${ev.emote}`, now);
      }
      break;
    case 'levelUp':
      if (p) floatText(scene, `¡Nivel ${ev.level}!`, '#ffd166', p.root.position.x, 3.0, p.root.position.z, 1.1);
      break;
    case 'pickup': {
      const look = { coin: ['+1 🪙', '#ffd166'], potion: ['+Vida', '#7dff8a'], heart: ['+♥', '#5dff7a'], rage: ['¡FURIA!', '#ff4d4d'],
        haste: ['¡PRISA!', '#7fffd4'], shield: ['¡ESCUDO!', '#6fb7ff'] }[ev.kind] ?? ['+', '#fff'];
      const small = ev.kind === 'coin' || ev.kind === 'heart';
      if (p) floatText(scene, look[0], look[1], p.root.position.x, 2.6, p.root.position.z, small ? 0.55 : 0.8);
      burst(ev.x, 0.6, ev.z, { count: small ? 6 : 14, color: look[1], speed: 2.5, up: 2.5, life: 0.5, size: 0.35 });
      break;
    }
    case 'break':
      burst(ev.x, 0.6, ev.z, { count: 16, color: '#a0703c', speed: 4, up: 4, life: 0.7, size: 0.35, gravity: -10, additive: false });
      shake(0.06);
      break;
    case 'chain':
      if (p) floatText(scene, `x${ev.n}!`, ev.n >= 20 ? '#ff4dd2' : '#ffd166', p.root.position.x, 3.1, p.root.position.z, 0.7 + Math.min(ev.n, 30) / 60);
      break;
    case 'chainEnd':
      if (p) floatText(scene, `Racha x${ev.n} · +${ev.xp} XP`, '#ffd166', p.root.position.x, 2.9, p.root.position.z, 0.55);
      break;
    case 'shieldBreak':
      if (p) {
        floatText(scene, '¡Escudo roto!', '#ff8a96', p.root.position.x, 2.9, p.root.position.z, 0.75);
        burst(p.root.position.x, 1.1, p.root.position.z, { count: 18, color: '#9fd8ff', speed: 5, up: 2, life: 0.45, size: 0.35 });
      }
      break;
    case 'shielded':
      if (p) burst(p.root.position.x, 1.1, p.root.position.z, { count: 8, color: '#6fb7ff', speed: 3, up: 1, life: 0.3, size: 0.4 });
      break;
    case 'xp':
      if (p) floatText(scene, `+${ev.amount} XP`, '#9be7a0', p.root.position.x, 2.7, p.root.position.z, 0.6);
      break;
    case 'comboLocked':
      if (p) floatText(scene, '🔒 Combo bloqueado', '#c9d6e3', p.root.position.x, 2.7, p.root.position.z, 0.6);
      break;
    case 'special':
      if (p) {
        // Los golpes extra del nivel 5 (meteoros pequeños, vueltas, ráfagas) llegan sin nombre: no se rotulan.
        if (ev.name) floatText(scene, ev.name, '#d8b4ff', p.root.position.x, 2.8, p.root.position.z, 0.8);
        // Los tajos del pícaro aparecen de sitio en sitio, sin deslizarse por el suelo.
        if (ev.kind === 'cut' || ev.kind === 'cutEnd') p.blinkAt = now;
        // Cargando va con el escudo por delante (updateActors); al volver de los tajos no da otro golpe.
        if (ev.kind === 'charge') p.lockUntil = now;
        else if (ev.kind !== 'cutEnd') playOnce(p, 'attack', now, false, ev.kind === 'cut' ? 3 : ev.kind === 'shockwave' ? 1.6 : 1);
      }
      break;
    case 'bossPhase':
      if (e) playOnce(e, 'taunt', now);
      break;
    case 'weak':
      if (e) floatText(scene, '¡Débil!', '#ffd166', e.root.position.x, 5, e.root.position.z, 0.9);
      break;
    case 'resist':
      if (e) floatText(scene, 'Resiste', '#a0a8b8', e.root.position.x, 5, e.root.position.z, 0.7);
      break;
    case 'blink': if (e) { e.blinkAt = now; punch(e, 1); } break;
    case 'bossAttack':
      if (e) {
        if (!ev.boss) floatText(scene, ev.name, '#ff8a8a', e.root.position.x, 3.0, e.root.position.z, 0.8);
        // El gesto acaba en golpe justo cuando se cumple el aviso del suelo.
        const a = ABILITIES[ev.ability], gesto = gestoEspecial(ev.ability, a), u = e.model?.userData;
        playOnce(e, gesto, now, false, velocidadGolpe(u?.dura?.(gesto) ?? 0, u?.impacto ?? 0.5, a?.telegraphS ?? 0));
      }
      break;
    case 'shieldBlock':
      if (e) floatText(scene, '¡Escudo!', '#c9d6e3', e.root.position.x, 2.6, e.root.position.z, 0.7);
      break;
    case 'hit':
      if (e && !ev.dot) {
        punch(e, e.boss ? 0.5 : 1);
        burst(e.root.position.x, 1.1, e.root.position.z, { count: 7, color: '#fff3c4', speed: 5, up: 1.5, life: 0.25, size: 0.35 });
        hitstop(e.boss ? 35 : 45);
        shake(0.05);
      }
      if (e) {
        // El daño de la quemadura sale en naranja y pequeño, sin animación de golpe.
        floatText(scene, `${ev.amount}`, ev.dot ? '#ff9a3c' : '#ffe066', e.root.position.x, e.boss ? 4.8 : 2.5, e.root.position.z, ev.dot ? 0.6 : 0.9);
        if (!ev.dot && !e.boss && now >= e.lockUntil) playOnce(e, 'hit', now, false, 1.6);
      }
      break;
  }
}

// Posición media de los jugadores vivos (para la cámara).
// Dónde está cada jugador en pie y conectado (`snap`: último estado del servidor), para encuadrarlos a todos.
export function playersOnStage(snap) {
  return [...players].filter(([id, av]) => !av.wasDown && snap.players.get(id)?.connected !== false).map(([, av]) => av.root.position);
}
