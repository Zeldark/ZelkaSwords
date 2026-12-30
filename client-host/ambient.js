// Ambiente de cada zona: partículas que flotan alrededor de la cámara.
// Mazmorra: polvo que flota; cementerio: luciérnagas que parpadean; castillo: nieve cayendo.
// Un solo THREE.Points (un único shader) que cambia de aspecto según la zona.
import * as THREE from 'three';
import { canvasTexture, LIENZO } from './lienzo.js';

const COUNT = 260;
const BOX = { x: 30, y: 7, z: 22 };   // caja alrededor del centro de la sala

const LOOKS = {
  dust:      { color: '#ffe2b8', size: 0.12, opacity: 0.45, additive: true,  fall: 0.05, sway: 0.25, blink: false },
  fireflies: { color: '#d6ff7a', size: 0.22, opacity: 0.95, additive: true,  fall: 0,    sway: 0.6,  blink: true },
  snow:      { color: '#ffffff', size: 0.16, opacity: 0.85, additive: false, fall: 1.1,  sway: 0.4,  blink: false },
  ventisca:  { color: '#ffffff', size: 0.2, opacity: 0.9,  additive: false, fall: 1.5,  sway: 1.5,  blink: false },   // la guarida del Yeti
  // Salas de jefe: ascuas que suben.
  embers:    { color: '#ff8a3a', size: 0.17, opacity: 0.9,  additive: true,  fall: -0.7, sway: 0.5,  blink: true },
  // El Portero: ascuas y ceniza gris, mezcladas.
  forja:     { color: '#ffffff', size: 0.17, opacity: 0.85, additive: false, fall: -0.5, sway: 0.6, blink: false, tints: [[1, 0.5, 0.14], [0.42, 0.37, 0.38], [1, 0.72, 0.25], [0.56, 0.5, 0.5], [0.3, 0.26, 0.28]] },
  // Cada jefe con su ambiente: esporas del bosque, chispas de magia, confeti y oro del jefazo.
  spores:    { color: '#c8ff60', size: 0.2,  opacity: 0.85, additive: true,  fall: -0.25, sway: 0.7, blink: true },
  // El Champiñón: esporas de varios colores que suben despacio y laten.
  dominio:   { color: '#ffffff', size: 0.24, opacity: 0.9,  additive: true,  fall: -0.22, sway: 0.8, blink: true, tints: [[0.75, 1, 0.35], [0.5, 0.95, 0.3], [1, 0.9, 0.45], [0.75, 1, 0.35], [0.8, 0.6, 1]] },
  // La Archimaga: polvo de estrellas violeta, azul y oro. Sutil.
  astral:    { color: '#ffffff', size: 0.17, opacity: 0.8,  additive: true,  fall: -0.18, sway: 0.5, blink: true, tints: [[0.75, 0.5, 1], [0.5, 0.7, 1], [0.75, 0.5, 1], [1, 0.85, 0.5], [1, 1, 1]] },
  arcane:    { color: '#c890ff', size: 0.18, opacity: 0.9,  additive: true,  fall: -0.5, sway: 0.6,  blink: true },
  confetti:  { color: '#ffd84a', size: 0.2,  opacity: 0.95, additive: false, fall: 0.9,  sway: 0.9,  blink: true },
  verbena:   { color: '#ffffff', size: 0.23, opacity: 0.95, additive: false, fall: 0.8,  sway: 1.2,  blink: true, tints: [[1, 0.35, 0.7], [1, 0.85, 0.3], [0.4, 0.8, 1], [0.5, 1, 0.45], [0.75, 0.5, 1]] },   // confeti de colores de Belcebú
  bodega:    { color: '#ffffff', size: 0.17, opacity: 0.85, additive: true,  fall: -0.22, sway: 0.5, blink: true, tints: [[1, 0.75, 0.35], [1, 0.6, 0.25], [0.8, 0.35, 0.8], [1, 0.85, 0.5]] },   // polvo de oro y mosto de Tragauvas
  gold:      { color: '#ffe080', size: 0.16, opacity: 0.95, additive: true,  fall: -0.4, sway: 0.4,  blink: true },
};

let points, mat, pos, seeds, look = null, center = new THREE.Vector3();

// Puntito redondo y suave dibujado en un canvas (sin archivos).
function dotTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d', LIENZO);
  const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.4, 'rgba(255,255,255,0.6)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 32, 32);
  return canvasTexture(c);
}

export function initAmbient(scene) {
  const geo = new THREE.BufferGeometry();
  pos = new Float32Array(COUNT * 3);
  seeds = new Float32Array(COUNT);
  const colors = new Float32Array(COUNT * 3).fill(1);
  for (let i = 0; i < COUNT; i++) {
    pos[i * 3] = (Math.random() - 0.5) * BOX.x;
    pos[i * 3 + 1] = Math.random() * BOX.y;
    pos[i * 3 + 2] = (Math.random() - 0.5) * BOX.z;
    seeds[i] = Math.random() * 100;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  mat = new THREE.PointsMaterial({
    map: dotTexture(), size: 0.15, transparent: true, depthWrite: false, vertexColors: true, sizeAttenuation: true,
  });
  points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 5;
  scene.add(points);
}

function setLook(name) {
  const L = LOOKS[name] ?? LOOKS.dust;
  if (look === L) return;
  look = L;
  mat.color.set(L.color);
  mat.size = L.size;
  mat.opacity = L.opacity;
  mat.blending = L.additive ? THREE.AdditiveBlending : THREE.NormalBlending;
  mat.needsUpdate = true;
}

// Cada fotograma: mueve las partículas y las mantiene dentro de la caja que sigue a la cámara.
export function updateAmbient(dt, time, name, cx, cz) {
  if (!points) return;
  setLook(name);
  center.set(cx, 0, cz);
  const col = points.geometry.attributes.color.array;
  for (let i = 0; i < COUNT; i++) {
    const s = seeds[i];
    let x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
    x += Math.sin(time * 0.7 + s) * look.sway * dt;
    z += Math.cos(time * 0.5 + s * 1.3) * look.sway * dt;
    y -= look.fall * (0.6 + (s % 1) * 0.8) * dt;
    if (look.blink) y += Math.sin(time * 1.1 + s) * 0.3 * dt;
    // Vuelve a entrar por el otro lado de la caja (relativa al centro).
    const rx = x - center.x, rz = z - center.z;
    if (rx > BOX.x / 2) x -= BOX.x; else if (rx < -BOX.x / 2) x += BOX.x;
    if (rz > BOX.z / 2) z -= BOX.z; else if (rz < -BOX.z / 2) z += BOX.z;
    if (y < 0) y += BOX.y; else if (y > BOX.y) y -= BOX.y;
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
    // Las luciérnagas se encienden y apagan; el resto, brillo fijo.
    const b = look.blink ? Math.max(0, Math.sin(time * 2 + s * 7)) ** 2 : 1;
    const c = look.tints?.[i % look.tints.length];
    for (let j = 0; j < 3; j++) col[i * 3 + j] = c ? c[j] * (look.additive ? b : 1) : b;
  }
  points.geometry.attributes.position.needsUpdate = true;
  points.geometry.attributes.color.needsUpdate = true;
}
