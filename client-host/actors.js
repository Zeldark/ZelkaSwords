// Jugadores, esqueletos y proyectiles en la escena: crea los modelos, interpola posiciones
// entre snapshots y elige la animación según lo que diga el servidor.
import * as THREE from 'three';
import { PLAYER_COLORS } from '/shared/config.js';
import { loadCharacterModel, makeColorRing, makeNameTag } from './models.js';

// ---------- Barras de vida y números de daño (sprites con canvas) ----------
function makeBar(width, color) {
  const canvas = document.createElement('canvas');
  canvas.width = 128; canvas.height = 16;
  const tex = new THREE.CanvasTexture(canvas);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false }));
  sprite.scale.set(width, width / 8, 1);
  sprite.renderOrder = 11;
  let last = -1;
  sprite.userData.set = (frac) => {
    frac = Math.max(0, Math.min(1, frac));
    if (Math.abs(frac - last) < 0.005) return;
    last = frac;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, 128, 16);
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(0, 0, 128, 16);
    ctx.fillStyle = color;
    ctx.fillRect(2, 2, 124 * frac, 12);
    tex.needsUpdate = true;
  };
  sprite.userData.set(1);
  return sprite;
}

const floaters = []; // números que suben y se desvanecen
function floatText(scene, text, color, x, y, z, size = 0.9) {
  const canvas = document.createElement('canvas');
  canvas.width = 128; canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(0,0,0,0.85)';
  ctx.strokeText(text, 64, 32);
  ctx.fillStyle = color;
  ctx.fillText(text, 64, 32);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), depthTest: false, transparent: true }));
  sprite.scale.set(size * 2, size, 1);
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

function makeActor(scene, key, extras) {
  const root = new THREE.Group();
  const actor = { root, key, model: null, lockUntil: 0, speed: 0, ...extras };
  loadCharacterModel(key).then((model) => {
    actor.model = model;
    root.add(model);
    model.userData.play(actor.initialAnim ?? 'idle', { once: !!actor.initialAnim });
  });
  scene.add(root);
  return actor;
}

// Reproduce una animación de una vez y bloquea las de movimiento mientras dura.
function playOnce(actor, action, now, hold = false) {
  const d = actor.model?.userData.play(action, { once: true }) ?? 0;
  actor.lockUntil = hold ? Infinity : now + d * 0.85;
}

function ensurePlayer(scene, p) {
  let a = players.get(p.id);
  if (a && a.key === p.cls) return a;
  if (a) scene.remove(a.root);
  const hex = PLAYER_COLORS[p.colorIndex].hex;
  a = makeActor(scene, p.cls, { kind: 'player' });
  const tag = makeNameTag(p.name, hex);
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
  a.root.add(makeColorRing(hex), tag, a.bar, a.reviveRing);
  players.set(p.id, a);
  return a;
}

function ensureEnemy(scene, e) {
  let a = enemies.get(e.id);
  if (a) return a;
  a = makeActor(scene, e.type, { kind: 'enemy', boss: e.boss, initialAnim: 'spawn' });
  a.bar = makeBar(e.boss ? 3 : 1.2, e.boss ? '#ff5050' : '#e04848');
  a.bar.position.y = e.boss ? 3.4 : 2.3;
  // Aviso de golpe: círculo rojo bajo los pies durante el "windup".
  a.warn = new THREE.Mesh(
    new THREE.CircleGeometry(e.boss ? 2.2 : 1.1, 32),
    new THREE.MeshBasicMaterial({ color: '#ff2a2a', transparent: true, opacity: 0.35, depthWrite: false }),
  );
  a.warn.rotation.x = -Math.PI / 2;
  a.warn.position.y = 0.04;
  a.warn.visible = false;
  a.root.add(a.bar, a.warn);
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

// Coloca un actor entre dos estados (a, b) y elige correr/quieto según cuánto se mueve.
function moveActor(a, sa, sb, t, dt) {
  const nx = lerp(sa.x, sb.x, t), nz = lerp(sa.z, sb.z, t);
  const moved = Math.hypot(nx - a.root.position.x, nz - a.root.position.z);
  a.speed = a.speed * 0.8 + (moved / Math.max(dt, 1e-3)) * 0.2;
  a.root.position.set(nx, 0, nz);
  if (a.model) a.model.rotation.y = lerpAngle(sa.r, sb.r, t);
}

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
    if (pb.down && !av.wasDown) playOnce(av, 'death', now, true);
    if (!pb.down && av.wasDown) { av.lockUntil = 0; playOnce(av, 'spawn', now); }
    av.wasDown = pb.down;
    if (pb.act === 'block' && now >= av.lockUntil) av.model?.userData.play('block');
    else if (now >= av.lockUntil && !pb.down) av.model?.userData.play(av.speed > 0.8 ? 'run' : 'idle');
    // Desconectado: se oculta el modelo (los materiales se comparten entre clones, así que no
    // se puede hacer transparente uno solo) y queda su anillo y su nombre.
    if (av.model) av.model.visible = pb.connected;
  }
  for (const [id, av] of players) if (!b.players.has(id)) { scene.remove(av.root); players.delete(id); }

  // Esqueletos
  for (const [id, eb] of b.enemies) {
    const ea = a.enemies.get(id) ?? eb;
    const av = ensureEnemy(scene, eb);
    moveActor(av, ea, eb, t, dt);
    av.bar.userData.set(eb.hp / eb.maxHp);
    av.warn.visible = eb.state === 'windup';
    if (av.warn.visible) av.warn.material.opacity = 0.25 + 0.2 * Math.sin(now / 60);
    if (eb.state === 'windup' && av.lastState !== 'windup') playOnce(av, 'attack', now);
    av.lastState = eb.state;
    if (now >= av.lockUntil && eb.state !== 'spawn') av.model?.userData.play(av.speed > 0.5 ? 'run' : 'idle');
  }
  for (const [id, av] of enemies) {
    if (!b.enemies.has(id)) {
      // Ha muerto: animación de muerte y se queda un momento en el suelo.
      enemies.delete(id);
      av.bar.visible = false;
      av.warn.visible = false;
      playOnce(av, 'death', now, true);
      dying.push({ av, until: now + 1800 });
    }
  }
  for (let i = dying.length - 1; i >= 0; i--) {
    const d = dying[i];
    if (now > d.until) { scene.remove(d.av.root); dying.splice(i, 1); }
    else if (now > d.until - 500) d.av.root.position.y -= dt * 0.8; // se hunde en el suelo
  }

  // Proyectiles de los magos
  for (const [id, pb] of b.projectiles) {
    let m = projectiles.get(id);
    if (!m) {
      m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), new THREE.MeshBasicMaterial({ color: '#b26bff' }));
      m.add(new THREE.PointLight('#b26bff', 2, 3));
      scene.add(m);
      projectiles.set(id, m);
    }
    const pa = a.projectiles.get(id) ?? pb;
    m.position.set(lerp(pa.x, pb.x, t), 1.1, lerp(pa.z, pb.z, t));
  }
  for (const [id, m] of projectiles) if (!b.projectiles.has(id)) { scene.remove(m); projectiles.delete(id); }

  // Números flotantes
  for (let i = floaters.length - 1; i >= 0; i--) {
    const f = floaters[i];
    f.life -= dt;
    f.sprite.position.y += dt * 1.2;
    f.sprite.material.opacity = Math.max(0, f.life / 0.9);
    if (f.life <= 0) { scene.remove(f.sprite); floaters.splice(i, 1); }
  }

  for (const av of [...players.values(), ...enemies.values(), ...dying.map((d) => d.av)]) av.model?.userData.mixer?.update(dt);
}

// Sucesos puntuales del servidor: golpes, ataques, esquivas…
export function handleActorEvent(scene, ev, now) {
  const p = players.get(ev.id), e = enemies.get(ev.id);
  switch (ev.k) {
    case 'attack': if (p) playOnce(p, 'attack', now); break;
    case 'dodge': if (p) playOnce(p, 'dodge', now); break;
    case 'hurt':
      if (p) {
        floatText(scene, `-${ev.amount}`, '#ff6b6b', p.root.position.x, 2.4, p.root.position.z, 0.7);
        if (now >= p.lockUntil) playOnce(p, 'hit', now);
      }
      break;
    case 'hit':
      if (e) {
        floatText(scene, `${ev.amount}`, '#ffe066', e.root.position.x, e.boss ? 3.6 : 2.5, e.root.position.z);
        if (!e.boss && now >= e.lockUntil) playOnce(e, 'hit', now);
      }
      break;
  }
}

// Posición media de los jugadores vivos (para la cámara).
export function playersCentroid() {
  let x = 0, z = 0, n = 0;
  for (const av of players.values()) {
    if (av.wasDown) continue;
    x += av.root.position.x; z += av.root.position.z; n++;
  }
  return n ? { x: x / n, z: z / n } : null;
}
