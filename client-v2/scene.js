// Escena de la v2: cámara, luces, calidad y cambio de sala. El decorado de cada sala está en
// client-v2/salas/<theme>.js y se construye con las piezas de kit.js.
// Exporta lo mismo que client-host/scene.js, así que main.js no nota la diferencia.
import * as THREE from 'three';
import { createPost } from './post.js';
import { initialQuality, nextQuality } from './quality.js';
import { discard } from './limpiar.js';
import { W, D, time, faceCamera, seeded, solid, flameGeo, flameMat } from './kit.js';
import { CAMERA_YAW_DEG, roomCenterZ } from '/shared/config.js';
import { ROOMS } from '/shared/content.js';

export const DUNGEON_SCALE = 1;
const VIEW_HEIGHT = 17.5;           // metros que se ven de alto a la distancia del grupo
const FOV = 26;                     // teleobjetivo: casi isométrica, pero con perspectiva
const PITCH = 41 * Math.PI / 180;   // inclinación de la cámara

// Luz de serie. Cada sala puede cambiar lo que quiera exportando `mood` con estas mismas claves.
const BASE = { ambient: 'embers', moon: ['#9db8ff', 2.3], sky: ['#3b4a70', '#2a160c', 0.9], group: ['#ffb46b', 95], fire: '#ff8a3c', back: '#020203' };
const MAX_LIGHTS = 6;               // antorchas con luz a la vez: cambiarlo recompila los materiales

const torches = [];                 // luces de verdad, que se reparten entre las antorchas de la sala
const rooms = new Map();            // k -> sala construida
const active = { k: 0, open: false, focusZ: 0 };
let flareUntil = 0, moon = null, hero = null, sky = null, post = null, eyes = 1;

export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  const maxRatio = Math.min(window.devicePixelRatio, 1.5);
  let quality = initialQuality('auto', maxRatio);
  renderer.setPixelRatio(quality.ratio);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;   // lo hace post.js
  post = createPost(renderer);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(BASE.back);
  scene.environment = darkEnvironment(renderer);
  scene.environmentIntensity = 0.5;

  const camera = new THREE.PerspectiveCamera(FOV, 1, 5, 120);
  const dist = VIEW_HEIGHT / 2 / Math.tan((FOV * Math.PI) / 360);
  const yaw = (CAMERA_YAW_DEG * Math.PI) / 180;
  const offset = new THREE.Vector3(Math.sin(yaw) * Math.cos(PITCH), Math.sin(PITCH), Math.cos(yaw) * Math.cos(PITCH)).multiplyScalar(dist);
  camera.position.copy(offset);
  camera.lookAt(0, 0.8, 0);
  faceCamera.copy(camera.quaternion);

  // Luna por el techo roto: la única luz con sombras de los personajes (caben todos en su caja).
  moon = new THREE.DirectionalLight(...BASE.moon);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  Object.assign(moon.shadow.camera, { left: -19, right: 19, top: 17, bottom: -17, near: 2, far: 50 });
  moon.shadow.bias = -0.0006;
  moon.shadow.normalBias = 0.03;
  scene.add(moon, moon.target);
  sky = new THREE.HemisphereLight(...BASE.sky);
  scene.add(sky);
  // Halo cálido que acompaña al grupo, como el radio de luz de Diablo.
  hero = new THREE.PointLight(...BASE.group, 19, 1.7);
  hero.position.set(2, 5.5, 2);
  scene.add(hero);
  for (let i = 0; i < MAX_LIGHTS; i++) {
    const light = new THREE.PointLight(BASE.fire, 0, 13, 1.7);
    scene.add(light);
    torches.push({ light, base: 0, seed: i * 7.3 });
  }

  function resize() {
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  const focus = new THREE.Vector3();
  function follow(x, z, dt, zoom = 1) {
    const k = 1 - Math.exp(-dt * 3);
    focus.x += (THREE.MathUtils.clamp(x, -W + 4, W - 4) - focus.x) * k;
    // Dentro de la sala actual; con la reja abierta, también hasta la siguiente.
    const cz = roomCenterZ(active.k), far = active.open ? roomCenterZ(active.k + 1) : cz;
    focus.z += (THREE.MathUtils.clamp(z, far - D + 3, cz + D - 3) - focus.z) * k;
    active.focusZ = focus.z;
    camera.zoom += (zoom - camera.zoom) * (1 - Math.exp(-dt * 2));
    camera.updateProjectionMatrix();
    camera.position.copy(offset).add(focus);
    // vfx.js calcula el tamaño de las partículas con top y bottom (la cámara de la v1 es ortográfica).
    camera.top = VIEW_HEIGHT / 2 / camera.zoom; camera.bottom = -camera.top;
    hero.position.set(focus.x + 1.5, 5.5, focus.z + 1.5);
    // La luna y sus sombras acompañan de sala en sala.
    const mz = THREE.MathUtils.clamp(focus.z, far, cz);
    moon.position.set(-9, 20, mz - 5); moon.target.position.set(0, 0, mz);
    updateRooms(scene, dt);
  }
  follow(0, 0, 0);

  let acc = 0, frames = 0;
  function adaptQuality(dt) {
    acc += dt; frames++;
    if (acc < 2) return;
    const avg = acc / frames;
    acc = 0; frames = 0;
    setQuality(nextQuality(quality, avg, maxRatio));
  }
  function setQuality(next) {
    if (Math.abs(next.ratio - quality.ratio) > 0.01) renderer.setPixelRatio(next.ratio);
    quality = next;
  }
  function setQualityMode(mode) { acc = 0; frames = 0; setQuality(initialQuality(mode, maxRatio)); }
  const draw = (t) => post(scene, camera, t, quality.post, eyes);
  return { renderer, scene, camera, follow, adaptQuality, setQualityMode, draw, getQuality: () => quality };
}

// Lo que reflejan las armaduras y el suelo mojado: oscuridad, un hueco de luna y varias llamas.
function darkEnvironment(renderer) {
  const s = new THREE.Scene();
  const box = (color, k, x, y, z, w, h, d) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(x, y, z); s.add(m);
  };
  box('#141a28', 1, 0, 0, 0, 20, 12, 20);
  box('#2a1a10', 0.8, 0, -5.8, 0, 19, 0.2, 19);
  box('#a9c0ff', 9, -3, 5.6, -2, 5, 0.2, 4);
  for (const [x, z] of [[-9, -5], [9, -5], [-5, 9], [6, 9], [-9, 5]]) box('#ff8a3a', 14, x, 0.5, z, 0.8, 2, 0.8);
  const gen = new THREE.PMREMGenerator(renderer);
  const tex = gen.fromScene(s, 0.03).texture;
  gen.dispose();
  return tex;
}

// ---------- Salas ----------
// Llamada en cada fotograma: prepara la sala actual y la siguiente, y quita las que ya no hacen falta.
export function ensureRooms(scene, current, doorOpen) {
  if (current !== active.k) eyes = 0.25;   // al cruzar, la vista tarda un momento en acostumbrarse
  active.k = current; active.open = doorOpen;
  for (const k of [current, current + 1]) {
    if (k >= ROOMS.length || rooms.has(k)) continue;
    const sala = createRoom(k);
    rooms.set(k, sala);
    scene.add(sala.g);
    import(`./salas/${ROOMS[k].theme}.js`).then((theme) => {
      if (sala.gone) return;
      theme.build(sala);
      sala.mood = { ...BASE, ...theme.mood };
      sala.ready = true;
    }).catch((e) => console.warn('No se pudo montar la sala', ROOMS[k].theme, e));
  }
  for (const [k, sala] of rooms) if (k < current || k > current + 1) { sala.gone = true; discard(sala.g); rooms.delete(k); }
}

function createRoom(k) {
  const g = new THREE.Group(), norte = new THREE.Group(), gate = new THREE.Group();
  g.position.z = roomCenterZ(k);
  g.add(norte, gate);
  const add = (geos, mat, opts = {}) => solid(opts.norte ? norte : g, geos, mat, opts);
  return { k, g, norte, gate, add, rnd: seeded(20261231 + k * 97), luces: [], primera: k === 0, ultima: k === ROOMS.length - 1, mood: BASE, ready: false };
}

const color = new THREE.Color();
function updateRooms(scene, dt) {
  const near = (a, b, s) => a + (b - a) * (1 - Math.exp(-dt * s));
  eyes = near(eyes, 1, 2.5);
  for (const [k, sala] of rooms) {
    const open = k === active.k && active.open;
    sala.g.visible = k === active.k || active.open;
    sala.gate.position.y = near(sala.gate.position.y, open ? 4.7 : 0, 3);
    // El muro del fondo baja cuando el grupo se acerca a la puerta: si no, taparía la sala siguiente.
    const pass = open && active.focusZ < roomCenterZ(k) - D * 0.45;
    sala.norte.scale.y = near(sala.norte.scale.y, pass ? 0.06 : 1, 4);
    sala.gate.visible = sala.norte.scale.y > 0.5;
  }
  // Las luces están donde esté el grupo.
  const here = rooms.get(active.open && active.focusZ < roomCenterZ(active.k) - D ? active.k + 1 : active.k) ?? rooms.get(active.k);
  if (!here) return;
  const m = here.mood;
  torches.forEach((t, i) => {
    const l = here.luces[i];
    t.base = l?.base ?? 0;
    if (l) t.light.position.set(l.x, l.y, l.z + here.g.position.z);
    t.light.color.set(l?.color ?? m.fire);
  });
  const mix = (target, hex) => target.lerp(color.set(hex), 1 - Math.exp(-dt * 2));
  mix(moon.color, m.moon[0]); moon.intensity = near(moon.intensity, m.moon[1], 2);
  mix(sky.color, m.sky[0]); mix(sky.groundColor, m.sky[1]); sky.intensity = near(sky.intensity, m.sky[2], 2);
  mix(hero.color, m.group[0]); hero.intensity = near(hero.intensity, m.group[1], 2);
  mix(scene.background, m.back);
}

export const ambientOf = (k) => rooms.get(k)?.mood.ambient ?? BASE.ambient;
export function flareRunes(s) { flareUntil = performance.now() + s * 1000; }   // al llegar un jefe, las antorchas se avivan
export const fxSamples = () => [new THREE.Mesh(flameGeo, flameMat)];

export function updateTorches(t) {
  time.value = t;
  const flare = 1 + Math.min(1, Math.max(0, (flareUntil - performance.now()) / 1000)) * 1.1;
  for (const { light, base, seed } of torches) {
    light.intensity = base * flare * (1 + Math.sin(t * 9 + seed) * 0.1 + Math.sin(t * 23 + seed * 2.3) * 0.07 + Math.sin(t * 4.1 + seed) * 0.06);
  }
}
