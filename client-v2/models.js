// Modelos de la v2: caballero, esqueleto y Tragauvas (vinish.dev, CC BY 4.0; ver CREDITS.md).
// Misma puerta de entrada que la v1: loadCharacterModel(id) devuelve un grupo con userData.play(acción).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js';
import { canvasTexture, LIENZO, isSafari } from './lienzo.js';
import { share, shareTree } from './limpiar.js';
import { PLAYER, ENEMIES, COMBAT, CLASSES } from '/shared/config.js';
import { ABILITIES } from '/shared/content.js';

const DIR = '/assets/v2/modelos/';
export const GAME_FONT = '"Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif';

// Cada acción: { clip, hit, at, from, speed, len }.
//  hit: segundo del clip en que cae el golpe · at: segundo del juego en que tiene que caer
//  (con eso se calcula la velocidad) · from: por dónde empieza el clip · len: cuánto bloquea el andar.
const wind = (type) => ENEMIES[type]?.windup ?? 0.8;
const tele = (id) => ABILITIES[id]?.telegraphS ?? 1;
const LOOKS = {
  knight: {
    file: 'castle-knight.glb', scale: 1, runSpeed: 3.34, tris: 22000, drop: ['Mouth', 'Eye'],
    dash: true,
    actions: {
      idle: { clip: 'Sword Idle' }, run: { clip: 'Run' },
      attack: [
        { clip: 'Sword Slash', from: 0.3, hit: 0.53, at: COMBAT.attackHitDelay, len: CLASSES.knight.attackCd },
        { clip: 'Sword Thrust', from: 0.24, hit: 0.45, at: COMBAT.attackHitDelay, len: CLASSES.knight.attackCd },
      ],
      dodge: { clip: 'Run', speed: 1.8, len: COMBAT.dodgeTime },
      block: { clip: 'Sword Block', hold: 0.6 },
      hit: { clip: 'Hit', speed: 2.2, len: 0.3 }, death: { clip: 'Death', speed: 1.3 }, spawn: { clip: 'Get Up', speed: 2 },
      emote_dance: { clip: 'Victory' }, emote_taunt: { clip: 'Sword Block' }, emote_fart: { clip: 'Look Around' }, emote_love: { clip: 'Kneel' },
    },
  },
  skeleton_minion: skeleton('skeleton_minion', 1),
  skeleton_warrior: skeleton('skeleton_warrior', 1.18),
  boss_dragon: {
    file: 'fire-dragon.glb', scale: 1.12, runSpeed: 0.765, tris: 34000, flies: true, corpseMs: 7000,
    actions: {
      idle: { clip: 'Idle' }, run: { clip: 'Walk' },
      attack: [{ clip: 'Bite', hit: 0.62, at: wind('boss_dragon') }, { clip: 'Claw Swipe', hit: 0.72, at: wind('boss_dragon') }],
      breath: { clip: 'Breathe Fire', from: 0.35, hit: 1.3, at: tele('breath') },
      tailswipe: { clip: 'Tail Swipe', hit: 0.85, at: tele('tailswipe') },
      puddles: { clip: 'Roar', speed: 1.5 }, bones: { clip: 'Roar', speed: 1.5 },
      embers: { clip: 'Fire From the Air', fade: 0.45 },
      taunt: { clip: 'Roar', speed: 1.4 }, spawn: { clip: 'Land', hit: 2.1, at: 2.4 },
      death: { clip: 'Death' },
    },
    abilities: ['breath', 'tailswipe', 'puddles', 'bones', 'embers'],
  },
};
function skeleton(type, scale) {
  return {
    file: 'skeleton-warrior.glb', scale, runSpeed: 2.258, tris: 11000, corpseMs: 4500,
    actions: {
      idle: { clip: 'Idle' }, run: { clip: 'Run' },
      attack: [{ clip: 'Sword Chop', hit: 0.8, at: wind(type) }, { clip: 'Sword Swing', hit: 0.85, at: wind(type) }],
      hit: { clip: 'Hit', speed: 1.6, len: 0.35 }, death: { clip: 'Death', from: 0.9, speed: 1.4 },
      spawn: { clip: 'Rise Again', from: 0.2, speed: 1.85 }, taunt: { clip: 'Battle Cry' }, cast: { clip: 'Battle Cry' },
    },
  };
}

const loader = new GLTFLoader();
// En Safari las imágenes se cargan como <img> (ver client-host/models.js).
if (isSafari) loader.register((parser) => ({
  name: 'IMG', loadTexture: (i) => parser.loadTextureImage(i, parser.json.textures[i].source, new THREE.TextureLoader()),
}));
const files = new Map();   // archivo -> Promise<{ scene, clips }>

function load(look) {
  if (!files.has(look.file)) files.set(look.file, prepare(look));
  return files.get(look.file);
}

// Aligera un modelo al cargarlo: junta las piezas del mismo material (30 llamadas de dibujo pasan
// a 4) y quita triángulos que desde la cámara no se distinguen. El archivo se queda entero.
async function prepare(look) {
  const [gltf] = await Promise.all([loader.loadAsync(DIR + look.file), MeshoptSimplifier.ready]);
  const byMat = new Map();
  let total = 0;
  gltf.scene.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    byMat.set(o.material, [...(byMat.get(o.material) ?? []), o]);
    total += o.geometry.index.count / 3;
  });
  const ratio = Math.min(1, look.tris / total);
  for (const [mat, meshes] of byMat) {
    const first = meshes[0];
    const parent = first.parent;
    for (const m of meshes) m.removeFromParent();
    if (look.drop?.includes(mat.name)) continue;
    const geos = meshes.map((m) => { const g = m.geometry.clone(); g.morphAttributes = {}; return g; });
    const geo = simplify(geos.length > 1 ? mergeGeometries(geos) : geos[0], mat.name === 'Eye' ? 0.3 : ratio);
    // Los huesos son los mismos para todas las piezas: vale el esqueleto de la primera.
    const mesh = new THREE.SkinnedMesh(geo, mat);
    mesh.name = mat.name;
    mesh.bind(first.skeleton, first.bindMatrix);
    mesh.castShadow = mat.name !== 'Breath';
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;   // la caja en reposo no vale al volar o caer; son pocos y siempre se ven
    parent.add(mesh);
    for (const k of ['map', 'normalMap', 'roughnessMap']) if (mat[k]) mat[k].anisotropy = 4;
    if (mat.name === 'Armour') mat.envMapIntensity = 1.6;
    if (mat.name === 'Breath') { mat.depthWrite = false; mat.emissiveIntensity = 5; mat.blending = THREE.AdditiveBlending; }
    if (mat.name === 'Eye' && mat.emissiveIntensity > 1) mat.emissiveIntensity = 9;
  }
  shareTree(gltf.scene);
  // Los gestos de la cara se han quitado: sus pistas de animación también.
  for (const c of gltf.animations) c.tracks = c.tracks.filter((t) => !t.name.includes('morphTarget'));
  return { scene: gltf.scene, clips: new Map(gltf.animations.map((c) => [c.name, c])) };
}

function simplify(geo, ratio) {
  if (ratio >= 0.95) return geo;
  const idx = new Uint32Array(geo.index.array);
  const target = Math.floor((idx.length * ratio) / 3) * 3;
  const p = geo.attributes.position, pos = new Float32Array(p.count * 3);   // puede venir entrelazado
  for (let i = 0; i < p.count; i++) pos.set([p.getX(i), p.getY(i), p.getZ(i)], i * 3);
  const [out] = MeshoptSimplifier.simplify(idx, pos, 3, target, 0.02);
  geo.setIndex(new THREE.BufferAttribute(out, 1));
  return geo;
}

export function preloadModels() {
  return Promise.all(Object.values(LOOKS).map(load)).catch((e) => console.warn('No se pudieron cargar los modelos', e));
}

// Tela azul del caballero -> color del jugador (capa, penacho y escudo), conservando pliegues y desgaste.
function dye(mat, hex) {
  const m = mat.clone();
  const tint = { value: new THREE.Color(hex) };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.tint = tint;
    sh.fragmentShader = `uniform vec3 tint;\n${sh.fragmentShader}`.replace('#include <map_fragment>', `#include <map_fragment>
      { vec3 c = diffuseColor.rgb;
        float azul = smoothstep(0.12, 0.4, (c.b - max(c.r, c.g * 0.9)) / max(c.b, 0.004));
        float l = dot(c, vec3(0.25, 0.45, 0.3));
        diffuseColor.rgb = mix(c, tint * min(l * 5.0, 0.9), azul); }`);
  };
  m.customProgramCacheKey = () => 'dye';
  return m;
}

export async function loadCharacterModel(id, opts = {}) {
  const look = LOOKS[id];
  if (!look) throw new Error(`La v2 aún no tiene modelo para ${id}`);
  const { scene, clips } = await load(look);
  const model = cloneSkinned(scene);
  if (opts.outline) model.traverse((o) => { if (o.isMesh && /Outfit|Armour/.test(o.material.name)) o.material = dye(o.material, opts.outline); });
  const group = new THREE.Group();
  group.scale.setScalar(look.scale);
  group.add(model);

  const mixer = new THREE.AnimationMixer(model);
  const stride = look.runSpeed * look.scale;   // metros por segundo a los que los pies no patinan
  const base = CLASSES[id] ? PLAYER.speed : ENEMIES[id].speed;
  let current = null, turn = 0;
  Object.assign(group.userData, { mixer, flies: look.flies, dash: look.dash, corpseMs: look.corpseMs });
  if (look.abilities) group.userData.abilityAction = (a) => (look.abilities.includes(a) ? a : null);
  // Misma función que en la v1: reproduce una acción y devuelve los segundos que dura.
  group.userData.play = (action, { once = false, fade = 0.15, speed = 1 } = {}) => {
    let a = look.actions[action];
    if (Array.isArray(a)) a = a[turn++ % a.length];   // va alternando golpes
    const clip = a && clips.get(a.clip);
    if (!clip) return 0;
    const from = a.from ?? 0;
    const rate = action === 'run' ? (speed * base) / stride : a.at ? (a.hit - from) / a.at : a.speed ?? 1;
    // Cada golpe es una acción nueva aunque se repita el clip; el resto se reutiliza.
    const next = mixer.clipAction(clip);
    if (current === next && !once) {
      next.timeScale = a.hold && next.time >= a.hold ? 0 : rate;   // defensa: se queda con el escudo en alto
      return clip.duration / rate;
    }
    next.reset();
    next.time = from;
    next.timeScale = rate;
    next.setLoop(once || a.hold ? THREE.LoopOnce : THREE.LoopRepeat);
    next.clampWhenFinished = true;
    next.play();
    if (current && current !== next) current.crossFadeTo(next, a.fade ?? (once ? Math.min(fade, 0.1) : 0.18), false);
    current = next;
    return a.len ? a.len / 0.85 : (clip.duration - from) / rate;
  };
  group.userData.play('idle');
  mixer.update(Math.random() * 2);   // que no respiren todos a la vez
  return group;
}

// ---------- Objetos sueltos (botín) ----------
export async function loadProp(path) {
  const make = { coin: makeCoin, bottle_A_labeled_green: makePotion }[path.split('/').pop().split('.')[0]];
  return make ? make() : null;
}
const coinGeo = share(new THREE.CylinderGeometry(0.16, 0.16, 0.03, 20));
const coinMat = new THREE.MeshStandardMaterial({ color: '#d9a13a', metalness: 1, roughness: 0.3, emissive: '#6b4208', emissiveIntensity: 0.6 });
function makeCoin() { const g = new THREE.Group(); const m = new THREE.Mesh(coinGeo, coinMat); m.castShadow = true; g.add(m); return g; }
const flaskGeo = share(new THREE.LatheGeometry([[0, 0], [0.16, 0.02], [0.2, 0.12], [0.16, 0.26], [0.06, 0.34], [0.06, 0.46], [0.08, 0.48]].map(([x, y]) => new THREE.Vector2(x, y)), 18));
const flaskMat = new THREE.MeshStandardMaterial({ color: '#7a0f14', roughness: 0.08, emissive: '#c01018', emissiveIntensity: 0.9 });
function makePotion() { const g = new THREE.Group(); const m = new THREE.Mesh(flaskGeo, flaskMat); m.castShadow = true; g.add(m); return g; }

// ---------- Carteles y anillos ----------
function ring(r0, r1, color, opacity) {
  const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 48), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity,
    depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  m.rotation.x = -Math.PI / 2;
  return m;
}
export function makeColorRing(hex) { const m = ring(0.5, 0.6, hex, 1); m.position.y = 0.03; return m; }
export function makePlayerRing(hex) {
  const g = new THREE.Group();
  const halo = ring(0.74, 0.8, hex, 0.45);
  g.add(ring(0.58, 0.68, hex, 0.95), halo);
  g.position.y = 0.04;
  g.userData.halo = halo;
  return g;
}

function textSprite(text, { size, color, w, h, y, order }) {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const c = canvas.getContext('2d', LIENZO);
  c.font = `bold ${size}px ${GAME_FONT}`;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.lineJoin = 'round'; c.lineWidth = size / 5; c.strokeStyle = 'rgba(0,0,0,0.9)';
  c.strokeText(text, w / 2, h / 2);
  c.fillStyle = color;
  c.fillText(text, w / 2, h / 2);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTexture(canvas, true), depthTest: false }));
  s.scale.set(2.3, (2.3 * h) / w, 1);
  s.position.y = y;
  s.renderOrder = order;
  return s;
}
// Nombre del jugador, aclarado hacia blanco para que se lea sobre lo oscuro.
export function makePlayerBadge(num, name, hex) {
  const color = `#${new THREE.Color(hex).lerp(new THREE.Color('#ffffff'), 0.35).getHexString()}`;
  return textSprite(name, { size: 64, color, w: 512, h: 96, y: 2.55, order: 12 });
}
export const makeNameTag = (text, hex) => textSprite(text, { size: 52, color: hex, w: 512, h: 96, y: 2.5, order: 10 });
