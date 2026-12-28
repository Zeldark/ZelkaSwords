// Carga de modelos KayKit (personajes, armas y animaciones).
// El resto del juego solo usa loadCharacterModel(id): recibe un THREE.Group con
// userData.mixer y userData.play(accion). Si un modelo no carga, se usa una cápsula.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { CLASSES, PLAYER } from '/shared/config.js';

const BASE = '/assets/kaykit/';
const loader = new GLTFLoader();
// GLTFLoader descodifica con ImageBitmap. En los Macs virtuales de prueba, Safari sube esas imágenes
// en negro y las normales no, así que en Safari se cargan como <img>.
const isSafari = /^((?!chrom|android).)*safari/i.test(navigator.userAgent);
const imageLoader = isSafari ? new THREE.TextureLoader() : null;
// Muchos modelos usan la misma imagen (las piezas de un pack, los esqueletos chibi…), pero GLTFLoader
// crea una textura por modelo. Aquí se comparte: una sola copia por imagen en la memoria de la gráfica.
const textures = new Map();       // imagen (y cómo se muestrea) -> Promise<Texture>
loader.register((parser) => ({
  name: 'TEXTURAS_COMPARTIDAS',
  async loadTexture(index) {
    const def = parser.json.textures[index], img = parser.json.images[def.source];
    // Imagen en archivo aparte: su dirección. Metida en el .glb: una huella de su contenido.
    const id = img.uri ? THREE.LoaderUtils.resolveURL(img.uri, parser.options.path)
      : fingerprint(await parser.getDependency('bufferView', img.bufferView));
    const key = id + JSON.stringify(parser.json.samplers?.[def.sampler] ?? {});
    if (!textures.has(key)) textures.set(key, parser.loadTextureImage(index, def.source, imageLoader ?? parser.textureLoader));
    return textures.get(key);
  },
}));
function fingerprint(buffer) {
  let h = 2166136261;   // FNV-1a
  for (const byte of new Uint8Array(buffer)) h = Math.imul(h ^ byte, 16777619);
  return `${buffer.byteLength}:${h >>> 0}`;
}
const cache = new Map();          // ruta -> Promise<gltf>
let defs = null;                  // shared/models.json
let animMap = null;               // shared/animations.json
let clipsPromise = null;          // Promise<Map(nombre -> AnimationClip)>

// Rutas relativas a /assets/kaykit/; las que empiezan por '/' son absolutas (chibi, limos, dragón).
function load(path) {
  if (!cache.has(path)) cache.set(path, loader.loadAsync(path.startsWith('/') ? path : BASE + path));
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

// Elige el aspecto de un enemigo según la zona: models.json `variants[zona][tipo]` es una lista de
// modelos; `seed` (el id del enemigo) decide cuál, así cada uno sale siempre igual.
// La variante hereda del tipo base lo que no defina (armas…) y su escala se multiplica.
function resolveDef(d, id, zone, seed) {
  const base = d.characters[id];
  const list = zone && d.variants?.[zone]?.[id];
  if (!list?.length) return base;
  const pick = list[Math.abs(seed | 0) % list.length];
  if (pick === id || !d.characters[pick]) return base;
  const v = d.characters[pick];
  return { ...base, ...v, scale: (base?.scale ?? 1) * (v.scale ?? 1) };
}

// Devuelve un THREE.Group con el personaje (clase de jugador o tipo de enemigo).
// opts.zone / opts.seed: para que los enemigos cambien de aspecto según la zona (ver resolveDef).
export async function loadCharacterModel(id, opts = {}) {
  try {
    const d = await loadDefs();
    const def = resolveDef(d, id, opts.zone, opts.seed);
    if (!def) throw new Error(`Sin modelo para ${id}`);
    // Los modelos con `ownAnims` (chibi, limos, dragón) traen sus propias animaciones.
    const [gltf, shared] = await Promise.all([load(def.file), def.ownAnims ? null : loadClips()]);
    const clips = shared ?? new Map(gltf.animations.map((c) => [c.name, c]));
    const model = cloneSkinned(gltf.scene);
    // Los personajes no proyectan sombra real (cara de calcular con tantos); llevan una sombra redonda.
    enableShadows(model, false);

    // Armas en las manos.
    for (const [side, bone] of [['right', 'handslot.r'], ['left', 'handslot.l']]) {
      if (!def[side]) continue;
      // three.js quita los puntos de los nombres al cargar ('handslot.r' → 'handslotr').
      const slot = model.getObjectByName(bone) ?? model.getObjectByName(bone.replace('.', ''));
      if (!slot) continue;
      const weapon = (await load(def[side])).scene.clone();
      if (def[`${side}Scale`]) weapon.scale.setScalar(def[`${side}Scale`]);   // p. ej. la bomba, que es grande
      enableShadows(weapon, false);
      slot.add(weapon);
    }

    // Cabeza de recambio (calabaza…): se quita la cabeza original y se pone la pieza en el hueso 'head'.
    for (const name of def.hide ?? []) { const o = model.getObjectByName(name); if (o) o.visible = false; }
    if (def.head) {
      const slot = model.getObjectByName('head');
      if (slot) {
        const head = (await load(def.head)).scene.clone();
        enableShadows(head, false);
        head.scale.setScalar(def.headScale ?? 1);
        head.position.y = def.headY ?? 0.35;
        slot.add(head);
      }
    }
    // Fantasma: materiales propios, azulados y semitransparentes (actors.js cambia la opacidad).
    const ghostMats = [];
    if (def.ghost) {
      model.traverse((o) => {
        if (!o.isMesh) return;
        o.material = o.material.clone();
        Object.assign(o.material, { transparent: true, opacity: 0.55, depthWrite: false });
        o.material.color?.set('#b9e4ff');
        if (o.material.emissive) { o.material.emissive.set('#3a7bd5'); o.material.emissiveIntensity = 0.6; }
        ghostMats.push(o.material);
      });
    }

    const group = new THREE.Group();
    group.userData.ghostMats = ghostMats;
    group.scale.setScalar(d.scale.character * (def.scale ?? 1));
    // Voladores: el modelo flota `lift` metros por encima del suelo (la sombra se queda abajo).
    if (def.lift) model.position.y = def.lift / group.scale.y;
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
      if (current === next && !once) { next.timeScale = speed; return clip.duration / speed; }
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

// Anillo grueso del jugador en el suelo, con un halo exterior que late (updateFinder en
// actors.js). Respeta la profundidad: queda debajo del personaje, nunca pintado encima.
export function makePlayerRing(hex) {
  const g = new THREE.Group();
  const mat = (o) => new THREE.MeshBasicMaterial({ color: hex, side: THREE.DoubleSide, transparent: true, opacity: o, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });   // gana al suelo, no al modelo
  const inner = new THREE.Mesh(new THREE.RingGeometry(PLAYER.radius * 1.1, PLAYER.radius * 1.8, 40), mat(1));
  const halo = new THREE.Mesh(new THREE.RingGeometry(PLAYER.radius * 1.85, PLAYER.radius * 2.4, 40), mat(0.45));
  for (const m of [inner, halo]) { m.rotation.x = -Math.PI / 2; g.add(m); }
  g.position.y = 0.04;
  g.userData.halo = halo;
  return g;
}

// Placa del jugador encima de la cabeza: «J3 Zel» sobre fondo de su color, con una flecha
// hacia abajo. Se dibuja siempre por encima de todo para encontrarse entre la multitud.
export function makePlayerBadge(num, name, hex) {
  const canvas = document.createElement('canvas');
  canvas.width = 384; canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const text = `J${num} ${name}`.slice(0, 16);
  ctx.font = 'bold 44px system-ui, sans-serif';
  const w = Math.min(372, ctx.measureText(text).width + 44), x0 = (384 - w) / 2;
  // Fondo redondeado del color del jugador con borde oscuro, y flecha debajo.
  ctx.fillStyle = hex; ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(x0, 8, w, 70, 22);
  ctx.moveTo(192 - 20, 76); ctx.lineTo(192, 112); ctx.lineTo(192 + 20, 76);
  ctx.fill(); ctx.stroke();
  ctx.fillRect(192 - 17, 70, 34, 8);   // tapa la línea entre placa y flecha
  // Texto: blanco con borde negro (en amarillo o cian, negro para que se lea).
  const light = /^#(ffe1|42d4|f582)/i.test(hex);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 5; ctx.strokeStyle = light ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.75)';
  ctx.strokeText(text, 192, 44);
  ctx.fillStyle = light ? '#111' : '#fff';
  ctx.fillText(text, 192, 44);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), depthTest: false }));
  sprite.scale.set(3.6, 1.2, 1);
  sprite.position.y = 2.95;
  sprite.renderOrder = 11;
  return sprite;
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
