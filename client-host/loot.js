// Botín en el suelo (monedas, pociones, potenciadores) y cajas/barriles que se rompen.
// El servidor manda las listas en cada snapshot; aquí solo se dibujan.
import * as THREE from 'three';
import { canvasTexture, LIENZO } from './lienzo.js';
import { discard, share } from './limpiar.js';
import { loadProp } from './models.js';
import { DUNGEON_SCALE } from './scene.js';

const PROP = {
  coin: 'dungeon/coin.gltf',
  potion: 'dungeon/bottle_A_labeled_green.gltf',
  barrel: 'dungeon/barrel_small.gltf',
  crate: 'dungeon/box_small.gltf',
  keg: 'dungeon/keg_decorated.gltf',      // barril explosivo (trampa)
  spikes: 'dungeon/floor_tile_big_spikes.gltf',
};
// Anillo rojo bajo los barriles explosivos, para que se vea que son peligrosos.
const kegRingMat = new THREE.MeshBasicMaterial({ color: '#ff3b3b', transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
const kegRingGeo = share(new THREE.RingGeometry(0.55, 0.75, 24));
const spikes = new Map();   // id -> { root, y }
// Altura de los pinchos según su estado: escondidos bajo el suelo, asomando (aviso) o fuera.
const SPIKE_Y = { down: -0.55, warn: -0.32, up: 0 };
// Potenciadores: icono flotante con un anillo del color.
const BUFF_LOOK = { rage: ['💪', '#ff4d4d'], haste: ['👟', '#7fffd4'], shield: ['🛡️', '#6fb7ff'] };

const items = new Map();       // id -> { obj, kind }
const boxes = new Map();
const ringGeo = share(new THREE.RingGeometry(0.35, 0.5, 24));
const iconTex = new Map();

function icon(emoji) {
  if (!iconTex.has(emoji)) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d', LIENZO);
    g.font = '48px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(emoji, 32, 36);
    iconTex.set(emoji, share(canvasTexture(c)));
  }
  return iconTex.get(emoji);
}

// Orbe de vida: bola verde con brillo (sprite, sin luces: no recompila materiales).
const heartGeo = share(new THREE.SphereGeometry(0.16, 12, 8));
const heartMat = new THREE.MeshBasicMaterial({ color: '#5dff7a' });
const glowTex = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d', LIENZO);
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,0.9)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return share(canvasTexture(c));
})();
const heartGlowMat = new THREE.SpriteMaterial({ map: glowTex, color: '#5dff7a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });

function makeItem(it) {
  const root = new THREE.Group();
  if (it.kind === 'heart') {
    const m = new THREE.Mesh(heartGeo, heartMat);
    m.position.y = 0.7;
    const glow = new THREE.Sprite(heartGlowMat);
    glow.scale.setScalar(1.1);
    m.add(glow);
    root.add(m);
  } else if (BUFF_LOOK[it.kind]) {
    const [emoji, color] = BUFF_LOOK[it.kind];
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: icon(emoji), transparent: true }));
    s.scale.setScalar(0.9);
    s.position.y = 0.8;
    root.add(s);
    const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.06;
    root.add(ring);
  } else {
    loadProp(PROP[it.kind]).then((o) => {
      if (!o) return;
      o.scale.setScalar(DUNGEON_SCALE * (it.kind === 'coin' ? 1.6 : 1.3));
      o.position.y = it.kind === 'coin' ? 0.5 : 0.1;
      if (it.kind === 'coin') o.rotation.x = Math.PI / 2;   // de canto, para que gire como una moneda
      root.add(o);
    });
  }
  return root;
}

export function updateLoot(scene, snap, time) {
  if (!snap) return;
  // Objetos en el suelo: aparecen, giran, flotan y parpadean antes de desaparecer.
  const seen = new Set();
  for (const it of snap.pickups ?? []) {
    seen.add(it.id);
    let e = items.get(it.id);
    if (!e) { e = { obj: makeItem(it) }; items.set(it.id, e); scene.add(e.obj); e.obj.scale.setScalar(0.01); }
    e.obj.position.set(it.x, Math.sin(time * 3 + it.id) * 0.12, it.z);
    e.obj.rotation.y = time * 2.5 + it.id;
    e.obj.scale.setScalar(Math.min(1, e.obj.scale.x + 0.08));   // sale con un "pop"
    e.obj.visible = !it.blink || Math.floor(time * 8) % 2 === 0;
  }
  for (const [id, e] of items) if (!seen.has(id)) { discard(e.obj); items.delete(id); }

  // Cajas y barriles.
  const seenB = new Set();
  for (const b of snap.breakables ?? []) {
    seenB.add(b.id);
    if (boxes.has(b.id)) continue;
    const root = new THREE.Group();
    root.position.set(b.x, 0, b.z);
    root.rotation.y = (b.id * 1.7) % Math.PI;
    loadProp(PROP[b.kind]).then((o) => { if (o) { o.scale.setScalar(DUNGEON_SCALE * (b.kind === 'keg' ? 1.1 : 1.4)); root.add(o); } });
    if (b.kind === 'keg') {
      const ring = new THREE.Mesh(kegRingGeo, kegRingMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.04;
      root.add(ring);
    }
    scene.add(root);
    boxes.set(b.id, root);
  }
  for (const [id, root] of boxes) if (!seenB.has(id)) { discard(root); boxes.delete(id); }

  // Pinchos: suben y bajan con suavidad; en aviso tiemblan.
  const seenT = new Set();
  for (const t of snap.traps ?? []) {
    seenT.add(t.id);
    let e = spikes.get(t.id);
    if (!e) {
      const root = new THREE.Group();
      root.position.set(t.x, SPIKE_Y.down, t.z);
      loadProp(PROP.spikes).then((o) => { if (o) { o.scale.setScalar(DUNGEON_SCALE); root.add(o); } });
      scene.add(root);
      e = { root, y: SPIKE_Y.down };
      spikes.set(t.id, e);
    }
    const target = SPIKE_Y[t.state] ?? SPIKE_Y.down;
    e.y += (target - e.y) * (t.state === 'up' ? 0.6 : 0.15);
    const shake = t.state === 'warn' ? Math.sin(time * 60) * 0.03 : 0;
    e.root.position.set(t.x + shake, e.y, t.z);
  }
  for (const [id, e] of spikes) if (!seenT.has(id)) { discard(e.root); spikes.delete(id); }
}
