// Carga de modelos KayKit (personajes, armas y animaciones).
// El resto del juego solo usa loadCharacterModel(id): recibe un THREE.Group con
// userData.mixer y userData.play(accion). Si un modelo no carga, se usa una cápsula.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { CLASSES, PLAYER } from '/shared/config.js';

const BASE = '/assets/kaykit/';
const loader = new GLTFLoader();
const cache = new Map();          // ruta -> Promise<gltf>
let defs = null;                  // shared/models.json
let animMap = null;               // shared/animations.json
let clipsPromise = null;          // Promise<Map(nombre -> AnimationClip)>

function load(path) {
  if (!cache.has(path)) cache.set(path, loader.loadAsync(BASE + path));
  return cache.get(path);
}

async function loadDefs() {
  if (!defs) {
    [defs, animMap] = await Promise.all([
      fetch('/shared/models.json').then((r) => r.json()),
      fetch('/shared/animations.json').then((r) => r.json()),
    ]);
  }
  return defs;
}

// Todas las animaciones de los archivos Rig_Medium, por nombre. Sirven para todos los
// personajes KayKit porque comparten esqueleto.
function loadClips() {
  clipsPromise ??= loadDefs().then(async (d) => {
    const clips = new Map();
    for (const gltf of await Promise.all(d.animationFiles.map(load))) {
      for (const clip of gltf.animations) if (!clips.has(clip.name)) clips.set(clip.name, clip);
    }
    return clips;
  });
  return clipsPromise;
}

// Empieza a descargar todo lo de los jugadores mientras se ve el lobby.
export function preloadModels() {
  return loadDefs().then((d) => Promise.all([
    loadClips(),
    ...Object.values(d.characters).flatMap((c) => [c.file, c.right, c.left].filter(Boolean).map(load)),
  ])).catch((e) => console.warn('No se pudieron precargar los modelos', e));
}

function enableShadows(root, cast = true) {
  root.traverse((o) => { if (o.isMesh) { o.castShadow = cast; o.receiveShadow = true; } });
}

// Devuelve un THREE.Group con el personaje (clase de jugador o tipo de enemigo).
export async function loadCharacterModel(id) {
  try {
    const d = await loadDefs();
    const def = d.characters[id];
    if (!def) throw new Error(`Sin modelo para ${id}`);
    const [gltf, clips] = await Promise.all([load(def.file), loadClips()]);
    const model = cloneSkinned(gltf.scene);
    // Los personajes no proyectan sombra real (cara de calcular con tantos); llevan una sombra redonda.
    enableShadows(model, false);

    // Armas en las manos.
    for (const [side, bone] of [['right', 'handslot.r'], ['left', 'handslot.l']]) {
      if (!def[side]) continue;
      const slot = model.getObjectByName(bone);
      if (!slot) continue;
      const weapon = (await load(def[side])).scene.clone();
      enableShadows(weapon, false);
      slot.add(weapon);
    }

    const group = new THREE.Group();
    group.scale.setScalar(d.scale.character * (def.scale ?? 1));
    group.add(model);

    // Animaciones: el conjunto del personaje hereda de 'default'.
    const names = { ...animMap.default, ...(animMap[def.animSet] ?? {}) };
    const mixer = new THREE.AnimationMixer(model);
    let current = null;
    group.userData.mixer = mixer;
    // Devuelve la duración de la animación en segundos (0 si no existe).
    // speed: velocidad de la animación (los espadazos de los jugadores van acelerados).
    group.userData.play = (action, { once = false, fade = 0.15, speed = 1 } = {}) => {
      const clip = clips.get(names[action]);
      if (!clip) return 0;
      const next = mixer.clipAction(clip);
      if (current === next && !once) return clip.duration;
      next.reset();
      next.timeScale = speed;
      next.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat);
      next.clampWhenFinished = once;
      next.play();
      if (current && current !== next) current.crossFadeTo(next, fade, false);
      current = next;
      return clip.duration / speed;
    };
    group.userData.play('idle');
    return group;
  } catch (e) {
    console.warn(`Usando cápsula para ${id}:`, e.message);
    return capsule(id);
  }
}

// Cápsula de color: plan B si falta un modelo.
function capsule(id) {
  const group = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(PLAYER.radius * 0.8, 0.9, 6, 12),
    new THREE.MeshStandardMaterial({ color: CLASSES[id]?.tint ?? '#cccccc', roughness: 0.6 }),
  );
  body.position.y = 0.85;
  body.castShadow = true;
  group.add(body);
  group.userData.mixer = null;
  group.userData.play = () => 0;
  return group;
}

// Carga un objeto estático del escenario (sin animaciones). Devuelve null si falla.
export async function loadProp(path) {
  try {
    const obj = (await load(path)).scene.clone();
    enableShadows(obj);
    return obj;
  } catch {
    return null;
  }
}

// Anillo de color bajo los pies de cada jugador.
export function makeColorRing(hex) {
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(PLAYER.radius * 0.9, PLAYER.radius * 1.25, 32),
    new THREE.MeshBasicMaterial({ color: hex, side: THREE.DoubleSide }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.03;
  return ring;
}

// Nombre flotante encima del personaje (sprite con textura de canvas).
export function makeNameTag(text, hex) {
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.font = 'bold 36px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(0,0,0,0.8)';
  ctx.strokeText(text, 128, 32);
  ctx.fillStyle = hex;
  ctx.fillText(text, 128, 32);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(canvas), depthTest: false,
  }));
  sprite.scale.set(3, 0.75, 1);
  sprite.position.y = 2.5;
  sprite.renderOrder = 10;
  return sprite;
}
