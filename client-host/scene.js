// Escena 3D: cámara isométrica ortográfica, luz y sala de mazmorra provisional.
import * as THREE from 'three';
import { canvasTexture, LIENZO } from './lienzo.js';
import { suelo, materialSuelo } from './suelos.js';
import { materialPueblo, materialFiesta, Guirnalda, PUEBLO } from './pueblo.js';
import { discard, share } from './limpiar.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CAMERA_YAW_DEG, ROOM_SPACING, DOOR_HALF_WIDTH, roomCenterZ } from '/shared/config.js';
import { ROOMS, roomDims } from '/shared/content.js';
import { loadProp } from './models.js';
import { createPost } from './post.js';
import { initialQuality, nextQuality } from './quality.js';

// Escala de las piezas de la mazmorra (shared/models.json).
export const DUNGEON_SCALE = await fetch('/shared/models.json').then((r) => r.json()).then((d) => d.scale.dungeon).catch(() => 0.5);

// Unidades del mundo que se ven en vertical. Ajusta para acercar o alejar la cámara.
const VIEW_HEIGHT = 20;
const FOCUS_SHIFT = 1;

// Renderizador (para pedir que se recalculen las sombras cuando cambia la sala).
let R = null;
let scenePost = null;                        // acabado de la imagen (post.js)
const faceCamera = new THREE.Quaternion();   // giro para que un plano mire a la cámara (que nunca rota)
const GROUND_TILE = 400 / 60;                // tamaño de la textura del terreno, en unidades del mundo
const refreshShadows = () => { if (R) R.shadowMap.needsUpdate = true; };

export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  R = renderer;
  // Resolución: empieza moderada y se ajusta sola según lo fluido que vaya (ver adaptQuality).
  const maxRatio = Math.min(window.devicePixelRatio, 1.5);
  let quality = initialQuality('auto', maxRatio);
  renderer.setPixelRatio(quality.ratio);
  const post = createPost(renderer);
  scenePost = post;
  renderer.shadowMap.enabled = true;
  // Las sombras solo son de la sala (quieta): el mapa se recalcula solo cuando algo cambia.
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#141018');

  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
  // Isométrica: 45° alrededor del eje vertical (CAMERA_YAW_DEG) y ~35° hacia abajo.
  const yaw = (CAMERA_YAW_DEG * Math.PI) / 180;
  const dist = 40;
  camera.position.set(Math.sin(yaw) * dist, dist * 0.68, Math.cos(yaw) * dist); // ~34° hacia abajo
  // Un poco hacia el fondo (noroeste) para que se vean enteros los muros y la reja.
  camera.position.add(new THREE.Vector3(-FOCUS_SHIFT, 0, -FOCUS_SHIFT));
  camera.lookAt(-FOCUS_SHIFT, 0, -FOCUS_SHIFT);
  faceCamera.copy(camera.quaternion);

  const hemi = new THREE.HemisphereLight('#ffe8d0', '#2a2030', 1.0);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffffff', 1.6);
  sun.position.set(10, 20, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22 });
  scene.add(sun);
  scene.add(sun.target);
  scene.userData.lights = { hemi, sun };   // ensureRooms cambia su color según la zona

  // Luces de antorchas y farolillos: un número fijo, creado al principio y reutilizado sala a sala.
  // Si el número de luces cambia, three.js recompila todos los materiales (tirón al cambiar de sala).
  for (let i = 0; i < TORCH_POOL; i++) {
    const l = new THREE.PointLight('#ffad5c', 0, 9, 1.6);
    l.userData = { room: null, base: 0 };
    scene.add(l);
    torchLights.push(l);
  }

  // Terreno exterior bajo y alrededor de las salas (en vez del vacío negro). Su color cambia con la zona.
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(400, 400),
    new THREE.MeshStandardMaterial({ color: '#3b3340', map: noiseTexture(), roughness: 1 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -0.3, 0);
  ground.receiveShadow = true;
  scene.add(ground);
  scene.userData.ground = ground;


  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    const aspect = w / h;
    camera.left = (-VIEW_HEIGHT * aspect) / 2;
    camera.right = (VIEW_HEIGHT * aspect) / 2;
    camera.top = VIEW_HEIGHT / 2;
    camera.bottom = -VIEW_HEIGHT / 2;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  // Seguir un punto del suelo (centro de la sala o del grupo) suavemente.
  const camOffset = camera.position.clone();
  const focus = new THREE.Vector3(0, 0, 0);
  // `zoom` > 1 acerca la cámara (presentación de los jefes).
  function follow(x, z, dt, zoom = 1) {
    const k = 1 - Math.exp(-dt * 3);
    focus.x += (x - focus.x) * k;
    focus.z += (z - focus.z) * k;
    if (Math.abs(camera.zoom - zoom) > 0.001) {
      camera.zoom += (zoom - camera.zoom) * (1 - Math.exp(-dt * 4));
      camera.updateProjectionMatrix();
    }
    camera.position.copy(camOffset).add(focus);
    // El terreno acompaña a la cámara (a saltos de una baldosa de su textura, para que no se note).
    ground.position.z = Math.round(focus.z / GROUND_TILE) * GROUND_TILE;
    // El sol (y su caja de sombras) sigue a la cámara: hay sombras en todas las salas, no solo en la primera.
    if (Math.abs(sun.target.position.z - focus.z) > 0.05 || Math.abs(sun.target.position.x - focus.x) > 0.05) {
      sun.position.set(focus.x + 10, 20, focus.z + 8);
      sun.target.position.set(focus.x, 0, focus.z);
      renderer.shadowMap.needsUpdate = true;
    }
  }

  // Calidad automática: si los fotogramas tardan (portátil, Mac con pantalla retina), baja la resolución
  // y quita los efectos; si va sobrado, vuelve a subir (quality.js). Mide medias de 2 segundos para no dar saltos.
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
  // Modo elegido en el lobby o con la tecla C: 'auto', 'high' o 'fast'.
  function setQualityMode(mode) { acc = 0; frames = 0; setQuality(initialQuality(mode, maxRatio)); }

  function draw(time) {
    renderer.render(scene, camera);
    if (quality.post) post.render(camera, time);
  }

  return { renderer, scene, camera, follow, adaptQuality, setQualityMode, draw, getQuality: () => quality };
}

// Textura de "ruido" (manchas suaves) para que el terreno no sea un color plano. Se tiñe con el color.
function noiseTexture() {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d', LIENZO);
  ctx.fillStyle = '#d8d8d8';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 500; i++) {
    const v = 190 + Math.floor(Math.random() * 65);   // poco contraste: manchas suaves
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    const r = 1 + Math.random() * 4;
    ctx.beginPath();
    ctx.arc(Math.random() * size, Math.random() * size, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = canvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(400 / GROUND_TILE, 400 / GROUND_TILE);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Salas con piezas KayKit. Cada sala es un THREE.Group colocado en roomCenterZ(k);
// se montan la actual y la siguiente, y se quitan las que quedan atrás.
// Ojo: los objetos son decoración; el servidor no los conoce, así que van pegados a los muros.
const rooms = new Map(); // índice -> { group, gate: [objetos de la reja] }

// Zonas del viaje: cada una con su suelo, muros, reja, luz y color de fondo.
// La zona de cada sala la dice ROOMS[k].biome (shared/content.js).
const BIOMES = {
  dungeon: {
    floor: 'dungeon/floor_tile_large.gltf', wall: () => 'dungeon/wall.gltf', gate: 'dungeon/wall_gated.gltf',
    corner: 'dungeon/pillar.gltf', near: 'dungeon/column.gltf', lights: 'torch',
    bg: '#141018', sky: '#aeb4ec', ground: '#33243a', hemiI: 1.15, sun: '#ffe2b8', sunI: 1.45,
    terrain: '#4a4048',   // roca de la montaña donde está excavada la mazmorra
    outside: ['dungeon/rubble_half.gltf', 'forest/Rock_1_A_Color1.gltf', 'forest/Rock_3_E_Color1.gltf', 'forest/Rock_2_C_Color1.gltf'],
    outsideScale: 0.6,
    floorAlt: ['dungeon/floor_tile_large_rocks.gltf'],
    // Cosas pequeñas por el suelo (no estorban: el servidor no las conoce).
    clutter: ['dungeon/coin_stack_small.gltf', 'dungeon/coin.gltf', 'halloween/bone_A.gltf', 'halloween/bone_C.gltf',
      'dungeon/candle_melted.gltf', 'dungeon/bottle_A_brown.gltf', 'halloween/skull.gltf'],
    ambient: 'dust',
  },
  // Cementerio en el bosque, de noche: valla, tierra, árboles fuera y farolillos.
  graveyard: {
    floor: 'dungeon/floor_dirt_large.gltf', wall: () => 'halloween/fence.gltf', gate: 'halloween/fence_gate.gltf',
    corner: 'halloween/fence_pillar.gltf', near: 'halloween/fence_pillar.gltf', lights: 'lantern',
    bg: '#0b1020', sky: '#9fb2ff', ground: '#1a1a2a', hemiI: 0.85, sun: '#b8c8ff', sunI: 1.3,
    terrain: '#35553a',   // hierba de noche
    outside: ['forest/Grass_1_A_Color1.gltf', 'forest/Grass_2_B_Color1.gltf', 'forest/Bush_1_A_Color1.gltf',
      'forest/Rock_1_A_Color1.gltf', 'halloween/pumpkin_orange_small.gltf', 'halloween/gravemarker_A.gltf'],
    floorAlt: ['dungeon/floor_dirt_large_rocky.gltf'],
    fill: 1.15,
    grade: { shade: [0.86, 0.96, 1.2], light: [1.0, 1.02, 1.02], clouds: 0.14 },
    floorTint: '#9cc08f',   // tierra con musgo, para que no parezca baldosa gris
    clutter: ['forest/Grass_1_A_Color1.gltf', 'forest/Grass_2_B_Color1.gltf', 'halloween/bone_B.gltf',
      'halloween/candle_melted.gltf', 'halloween/pumpkin_orange_small.gltf', 'halloween/skull.gltf'],
    ambient: 'fireflies',
  },
  // Castillo en fiesta: suelo de madera, ventanales y estandartes de colores.
  castle: {
    floor: 'dungeon/floor_wood_large.gltf',
    wall: (i) => (i % 2 ? 'dungeon/wall_window_open.gltf' : 'dungeon/wall.gltf'),
    gate: 'dungeon/wall_gated.gltf', corner: 'dungeon/pillar_decorated.gltf', near: 'dungeon/column.gltf', lights: 'torch',
    bg: '#1c0f14', sky: '#ffe0c0', ground: '#3a2028', hemiI: 1.1, sun: '#ffe6cc', sunI: 1.5,
    terrain: '#dfe6f0',   // patio del castillo nevado (es Nochevieja)
    outside: ['holiday/snowball_pile.gltf', 'holiday/snowman_A.gltf', 'holiday/present_A_red.gltf',
      'forest/Rock_1_A_Color1.gltf', 'holiday/snowball_pile.gltf'],
    floorChecker: 'dungeon/floor_wood_large_dark.gltf',   // tablero de madera clara y oscura
    clutter: ['holiday/present_A_red.gltf', 'holiday/present_B_green.gltf', 'holiday/present_B_yellow.gltf',
      'holiday/candycane_small.gltf', 'dungeon/plate_small.gltf', 'dungeon/coin_stack_small.gltf'],
    ambient: 'snow',
  },
  // Bosque de día: tierra con hierba, valla de madera, árboles verdes y farolillos.
  forest: {
    floor: 'dungeon/floor_dirt_large.gltf', wall: () => 'halloween/fence.gltf', gate: 'halloween/fence_gate.gltf',
    corner: 'halloween/fence_pillar.gltf', near: 'halloween/fence_pillar.gltf', lights: 'lantern',
    bg: '#6f9fc4', sky: '#fff4dc', ground: '#3d5a2c', hemiI: 1.15, sun: '#fff2d0', sunI: 2.0,
    terrain: '#4f8a3c',
    trees: ['forest/Tree_1_A_Color1.gltf', 'forest/Tree_2_B_Color1.gltf', 'forest/Tree_3_A_Color1.gltf', 'forest/Tree_4_A_Color1.gltf'],
    outside: ['forest/Grass_1_A_Color1.gltf', 'forest/Grass_2_B_Color1.gltf', 'forest/Bush_1_A_Color1.gltf',
      'forest/Bush_2_C_Color1.gltf', 'forest/Rock_1_A_Color1.gltf', 'resource/Wood_Log_A.gltf'],
    floorAlt: ['dungeon/floor_dirt_large_rocky.gltf'],
    floorTint: '#c0ea84', floorBoost: 1.3,
    grade: { shade: [0.9, 1.0, 1.06], light: [1.08, 1.04, 0.9], clouds: 0.16 },
    clutter: ['forest/Grass_1_A_Color1.gltf', 'forest/Grass_2_B_Color1.gltf', 'forest/Grass_1_A_Color1.gltf',
      'forest/Rock_1_A_Color1.gltf', 'resource/Wood_Log_B.gltf'],
    ambient: 'fireflies',
  },
  // Montañas nevadas: suelo blanco, pinos y muñecos de nieve.
  snow: {
    floor: 'dungeon/floor_dirt_large.gltf', wall: () => 'halloween/fence.gltf', gate: 'halloween/fence_gate.gltf',
    corner: 'halloween/fence_pillar.gltf', near: 'halloween/fence_pillar.gltf', lights: 'lantern',
    bg: '#9db4cc', sky: '#f0f6ff', ground: '#8090a8', hemiI: 1.2, sun: '#ffffff', sunI: 1.7,
    terrain: '#eef3fa',
    trees: ['holiday/christmas_tree.gltf', 'halloween/tree_pine_yellow_medium.gltf', 'holiday/christmas_tree.gltf'],
    outside: ['holiday/snowball_pile.gltf', 'holiday/snowman_B.gltf', 'forest/Rock_1_A_Color1.gltf', 'forest/Rock_3_E_Color1.gltf'],
    floorAlt: ['dungeon/floor_dirt_large_rocky.gltf'],
    floorTint: '#dcebff', floorBoost: 2.5,   // la baldosa de tierra es gris: se aclara para que parezca nieve pisada
    grade: { shade: [0.86, 0.96, 1.16], light: [0.99, 1.0, 1.02], clouds: 0.1 },
    clutter: ['holiday/snowball_pile.gltf', 'forest/Rock_1_A_Color1.gltf', 'holiday/candycane_small.gltf'],
    ambient: 'snow',
  },
  // Pueblo en fiestas: adoquines, casas detrás de la valla y banderines.
  town: {
    zona: PUEBLO,   // suelo pintado y decorado propios (pueblo.js); lo monta buildZona
    floor: 'dungeon/floor_tile_large.gltf', gate: 'halloween/fence_gate.gltf', corner: 'halloween/fence_pillar.gltf',
    bg: '#1c1a34', sky: '#c9c4f0', ground: '#4a3440', hemiI: 1.05, sun: '#ffd2a0', sunI: 1.55,
    terrain: '#5f7a48',
    grade: { shade: [0.86, 0.88, 1.16], light: [1.1, 1.03, 0.9], clouds: 0.08 },
    // Fuera, al este y al sur.
    outside: ['dungeon/barrel_small.gltf', 'forest/Bush_1_A_Color1.gltf', 'forest/Grass_1_A_Color1.gltf', 'forest/Grass_2_B_Color1.gltf'],
    floorTint: '#ecdcc0', floorBoost: 1.15,
    ambient: 'fireflies',
  },
};
// Sala del jefazo final: el castillo, pero con suelo de piedra y todo en rojo.
BIOMES.throne = { ...BIOMES.castle, floor: 'dungeon/floor_tile_large.gltf', floorChecker: null, floorTint: '#d8b8b0',
  bg: '#200810', sky: '#ffc8b0', hemiI: 0.95, sunI: 1.3 };

// La Hoguera: un claro del bosque de noche, con la luz del fuego. Igual en todas las zonas,
// para que se note que es un sitio aparte (y más pequeño: CAMP_ARENA).
BIOMES.camp = {
  floor: 'dungeon/floor_dirt_large.gltf', wall: () => 'resource/Wood_Log_A.gltf', gate: 'halloween/fence_gate.gltf',
  corner: 'forest/Rock_1_A_Color1.gltf', near: 'forest/Rock_3_E_Color1.gltf', lights: 'lantern',
  bg: '#070814', sky: '#6a7ab0', ground: '#2a2030', hemiI: 0.9, sun: '#8090d0', sunI: 0.9,
  terrain: '#1f3a24',
  trees: ['forest/Tree_1_A_Color1.gltf', 'forest/Tree_3_A_Color1.gltf', 'halloween/tree_pine_yellow_medium.gltf', 'forest/Tree_4_A_Color1.gltf'],
  treeStep: 1.4,
  outside: ['forest/Bush_1_A_Color1.gltf', 'forest/Bush_2_C_Color1.gltf', 'forest/Grass_2_B_Color1.gltf'],   // nada alto: taparía a los jugadores
  floorTint: '#d8b080', floorBoost: 1.2,
  ambient: 'fireflies',
};

const biomeOf = (k) => (ROOMS[k]?.kind === 'camp' ? BIOMES.camp : BIOMES[ROOMS[k]?.biome] ?? BIOMES.dungeon);
// Luz de cada sala: la de su zona, más roja en las salas de jefe y más cálida en la Hoguera.
const LIGHT_BY_KIND = {
  boss: { bg: '#140608', sky: '#ff9c88', sun: '#ff8a70', sunI: 0.9, hemiI: 0.6, ambient: 'embers' },
};
const ambienceOf = (k) => ({ ...biomeOf(k), ...(LIGHT_BY_KIND[ROOMS[k]?.kind] ?? {}),
  // En las salas de jefe, más relleno: el suelo es oscuro y hay que ver a los seis.
  ...(ROOMS[k]?.kind === 'boss' ? { ...bossLookOf(k).light, fill: 1.5 } : {}) });
export const ambientOf = (k) => ambienceOf(k).ambient;

// dim: multiplica la luz general (1 normal; menos en el apagón de los eventos sorpresa).
export function ensureRooms(scene, current, doorOpen, dim = 1) {
  for (const k of [current, current + 1]) {
    if (k < ROOMS.length && !rooms.has(k)) {
      const group = new THREE.Group();
      group.position.z = roomCenterZ(k);
      scene.add(group);
      const room = { group, gate: [] };
      rooms.set(k, room);
      buildRoom(room, k).catch((e) => console.warn('No se pudo montar la sala', k, e));
    }
  }
  for (const [k, room] of rooms) {
    // También las de delante que sobran al volver atrás (reintentar, partida nueva).
    if (k < current - 1 || k > current + 1) { room.gone = true; soltarSuelos(room); discard(room.group); releaseLights(room); rooms.delete(k); refreshShadows(); }
    // Reja de la sala actual: abierta cuando se limpia (las salas ya pasadas, siempre abiertas).
    const open = k < current || (k === current && doorOpen);
    for (const g of room.gate) if (g.visible === open) { g.visible = !open; refreshShadows(); }
  }
  setAmbience(scene, ambienceOf(current), dim);
  setFocus(current, doorOpen);
  assignLights([rooms.get(current), rooms.get(current + 1)].filter(Boolean));
}

// Los suelos pintados llevan su propia imagen: se libera con la sala.
function soltarSuelos(room) {
  for (const o of room.group.children) for (const t of o.userData.texturas ?? []) t.dispose();
}

// Fondo y luces de la zona, con un fundido suave al cambiar.
const tmpColor = new THREE.Color();
const FILL = 0.8, KEY = 1.3;   // menos luz de relleno y más de sol: los muñecos ganan volumen
function setAmbience(scene, b, dim = 1) {
  const L = scene.userData.lights;
  if (!L) return;
  const k = dim < 1 ? 0.12 : 0.05;   // el apagón entra rápido
  scene.background.lerp(tmpColor.set(b.bg).multiplyScalar(dim < 1 ? 0.35 : 1), k);
  L.hemi.color.lerp(tmpColor.set(b.sky), k);
  L.hemi.groundColor.lerp(tmpColor.set(b.ground), k);
  L.hemi.intensity += (b.hemiI * (b.fill ?? FILL) * dim - L.hemi.intensity) * k;
  L.sun.color.lerp(tmpColor.set(b.sun), k);
  L.sun.intensity += (b.sunI * KEY * dim - L.sun.intensity) * k;
  scene.userData.ground?.material.color.lerp(tmpColor.set(b.terrain), k);
}

// Le dice al acabado qué salas van iluminadas (la actual y, con la reja abierta, la siguiente) y el tono de la zona.
const litRooms = new Map();   // sala -> 0..1, con fundido
const tmpVec = new THREE.Vector3();
function setFocus(current, doorOpen) {
  const U = scenePost?.uniforms;
  if (!U) return;
  for (let i = 0; i < 3; i++) {
    const k = current - 1 + i;
    const want = k === current || (k === current + 1 && doorOpen) ? 1 : 0;
    const now = (litRooms.get(k) ?? 0) + (want - (litRooms.get(k) ?? 0)) * 0.06;
    litRooms.set(k, now);
    const exists = k >= 0 && k < ROOMS.length;
    const { width, depth } = exists ? roomDims(k) : { width: 0, depth: 0 };
    U.rooms.value[i].set(0, roomCenterZ(k), width / 2, depth / 2);
    U.roomInfo.value[i].set(exists ? now : 0, ROOMS[k]?.kind === 'boss' ? 1 : 0);
  }
  for (const k of litRooms.keys()) if (Math.abs(k - current) > 1) litRooms.delete(k);
  const look = ambienceOf(current).grade ?? GRADE;
  U.shade.value.lerp(tmpVec.fromArray(look.shade), 0.05);
  U.light.value.lerp(tmpVec.fromArray(look.light), 0.05);
  U.clouds.value += ((look.clouds ?? 0) - U.clouds.value) * 0.05;
}
// Tono por defecto: sombras algo azuladas y luces algo cálidas. Cada zona puede traer el suyo (`grade`);
// `clouds`: cuánto se notan las sombras que pasan por el suelo.
const GRADE = { shade: [0.92, 0.94, 1.12], light: [1.06, 1.02, 0.96] };

// Pone una pieza dentro de la sala. x, z relativos al centro de la sala; rot en grados.
// Material teñido compartido por color (se crea una vez por color y material original).
const tinted = new Map();
function tintMaterial(m, color, boost = 1) {
  const key = m.uuid + color + boost;
  if (!tinted.has(key)) { const c = m.clone(); c.color.multiply(new THREE.Color(color)).multiplyScalar(boost); tinted.set(key, c); }
  return tinted.get(key);
}

async function place(room, file, x, z, { rot = 0, y = 0, scale = 1, tint = null, boost = 1 } = {}) {
  const obj = await loadProp(file);
  if (!obj) return null;
  if (tint) obj.traverse((o) => { if (o.isMesh) o.material = tintMaterial(o.material, tint, boost); });
  obj.scale.setScalar(DUNGEON_SCALE * scale);
  obj.position.set(x, y, z);
  obj.rotation.y = (rot * Math.PI) / 180;
  room.group.add(obj);
  return obj;
}

// Llama hecha a mano (un plano que mira a la cámara): para hogueras y braseros. Se anima en updateTorches.
const fxTime = { value: 0 };   // reloj de llamas y fosos (updateTorches)
const NOISE = `
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y);
  }`;
const FLAME_GEO = share(new THREE.PlaneGeometry(1.7, 2.3).translate(0, 0.8, 0));
// Llama de dibujos: tres franjas de color con el borde que ondula hacia arriba.
const flameMats = new Map();   // un material por pareja de colores (cada jefe tiene su fuego)
function flameMatFor([outer, inner]) {
  const key = outer + inner;
  if (!flameMats.has(key)) {
    flameMats.set(key, new THREE.ShaderMaterial({
      uniforms: { time: fxTime, outer: { value: new THREE.Color(outer) }, inner: { value: new THREE.Color(inner) } },
      vertexShader: `varying vec2 vUv; varying float vSeed;
        void main() { vUv = uv; vSeed = modelMatrix[3].x * 1.7 + modelMatrix[3].z; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform float time; uniform vec3 outer, inner; varying vec2 vUv; varying float vSeed; ${NOISE}
        void main() {
          float y = vUv.y;
          float x = (vUv.x - 0.5) * 2.0 + (noise(vec2(vSeed, y * 2.5 - time * 2.2)) - 0.5) * y * 0.9;
          float wide = 0.62 * sqrt(max(0.0, min(1.0, y * 5.0))) * (1.0 - y);
          float f = wide - abs(x) + (noise(vec2(x * 4.0 + vSeed, y * 4.0 - time * 3.2)) - 0.45) * 0.42 * smoothstep(0.05, 0.5, y) * (1.0 - y);
          float a = smoothstep(0.0, 0.03, f);
          if (a < 0.02) discard;
          vec3 c = mix(outer, mix(outer, inner, 0.55), smoothstep(0.12, 0.15, f));
          c = mix(c, inner, smoothstep(0.27, 0.3, f));
          gl_FragColor = vec4(c, a);
          #include <colorspace_fragment>
        }`,
      transparent: true, depthWrite: false,
    }));
  }
  return flameMats.get(key);
}
// Foso de las salas de jefe: el color del jefe con vetas brillantes que fluyen y orillas encendidas.
function moatMaterial(color, glow, r0, r1) {
  return new THREE.ShaderMaterial({
    uniforms: { time: fxTime, base: { value: new THREE.Color(color) }, glow: { value: new THREE.Color(glow) }, r0: { value: r0 }, r1: { value: r1 } },
    vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float time, r0, r1; uniform vec3 base, glow; varying vec2 vP; ${NOISE}
      void main() {
        float r = length(vP), k = (r - r0) / (r1 - r0);
        vec2 q = vP * 0.55 + vec2(noise(vP * 0.7 + time * 0.12), noise(vP * 0.7 + 9.0 - time * 0.1)) * 1.6;
        float n = noise(q + time * 0.1) * 0.6 + noise(q * 2.3 - time * 0.16) * 0.4;
        float vein = 1.0 - smoothstep(0.02, 0.1, abs(n - 0.5));
        vec3 c = base * mix(0.35, 1.0, smoothstep(0.3, 0.62, n));
        c = mix(c, glow, vein * 0.8);
        c = mix(c, glow, (1.0 - smoothstep(0.1, 0.22 + n * 0.08, k)) * 0.65);   // orilla de dentro
        c *= 1.0 - smoothstep(0.75, 1.0, k) * 0.7;                              // se apaga hacia fuera
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}
// Una muestra de cada uno, para compilarlos al abrir la pantalla y no en mitad de la partida (main.js).
export const fxSamples = () => [new THREE.Mesh(FLAME_GEO, flameMatFor(['#ff6a18', '#ffe070'])),
  new THREE.Mesh(new THREE.RingGeometry(1, 2, 8), moatMaterial('#ff4a0c', '#ffb030', 1, 2)),
  new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), materialSuelo(noiseTexture(), noiseTexture())),
  new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), materialPueblo()),
  new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), fiestaMat()),
  // Lo que cada zona se invente (agua, banderas…): `muestras` en su objeto.
  ...[...new Set(Object.values(BIOMES).map((b) => b.zona))].flatMap((z) => z?.muestras?.(fxTime) ?? [])];
let fiesta = null;
const fiestaMat = () => (fiesta ??= materialFiesta(fxTime));

function makeFlame(room, x, y, z, s = 1, colors = ['#ff6a18', '#ffe070']) {
  const g = new THREE.Group();
  const m = new THREE.Mesh(FLAME_GEO, flameMatFor(colors));
  m.quaternion.copy(faceCamera);
  m.renderOrder = 4;
  g.add(m);
  g.position.set(x, y, z);
  g.userData = { noMerge: true, s };
  g.scale.setScalar(s);
  room.group.add(g);
  (room.flames ??= []).push(g);
  return g;
}

// Antorchas y farolillos con luz cálida que parpadea (luces de la reserva fija de createScene).
const TORCH_POOL = 12;   // pocas: cada luz encarece cada píxel (sobre todo en portátiles y Mac)
const torchLights = [];
// Runas de las salas de jefe: laten despacio y se encienden de golpe cuando surge el jefe.
let runeFlareUntil = 0;
export function flareRunes(s) { runeFlareUntil = performance.now() + s * 1000; }

export function updateTorches(time) {
  fxTime.value = time;
  const flare = Math.max(0, (runeFlareUntil - performance.now()) / 1000);
  for (const room of rooms.values()) {
    for (const m of room.runes ?? []) m.opacity = Math.min(1, 0.35 + Math.sin(time * 1.6) * 0.15 + (flare > 0 ? 0.5 + Math.sin(time * 18) * 0.15 : 0));
  }
  // Llamas de hogueras y braseros: bailan un poco (no se juntan con el resto de la sala).
  for (const room of rooms.values()) {
    for (const [i, f] of (room.flames ?? []).entries()) {
      const k = 1 + Math.sin(time * 11 + i * 2.3) * 0.12 + Math.sin(time * 27 + i) * 0.06;
      f.scale.set(f.userData.s * (2 - k) * 0.9 + f.userData.s * 0.1, f.userData.s * k, f.userData.s * (2 - k) * 0.9 + f.userData.s * 0.1);
    }
  }
  for (const [i, l] of torchLights.entries()) {
    if (!l.userData.room) continue;
    const base = l.userData.base;
    l.intensity = base + Math.sin(time * 9 + i * 1.7) * base * 0.33 + Math.sin(time * 23 + i) * base * 0.2;
  }
}

// Coge una luz libre de la reserva; si no queda, la antorcha va sin luz.
// Las antorchas se apuntan en la sala; assignLights reparte la reserva dando prioridad a la sala actual.
function addTorchLight(room, x, y, z, color = '#ffad5c', base = 9) {
  (room.torches ??= []).push({ x, y, z: room.group.position.z + z, color, base });
}
let lastAssigned = '';
function assignLights(order) {
  const key = order.map((r) => `${r.group.id}:${r.torches?.length ?? 0}`).join(',');
  if (key === lastAssigned) return;
  lastAssigned = key;
  for (const l of torchLights) { l.userData.room = null; l.intensity = 0; }
  let i = 0;
  for (const room of order) {
    for (const t of room.torches ?? []) {
      const light = torchLights[i++];
      if (!light) return;
      light.position.set(t.x, t.y, t.z);
      light.color.set(t.color);
      light.userData.room = room;
      light.userData.base = t.base;
    }
  }
}

// Devuelve a la reserva las luces de una sala que se desmonta.
function releaseLights(room) {
  for (const l of torchLights) if (l.userData.room === room) { l.userData.room = null; l.intensity = 0; }
}

async function buildRoom(room, k) {
  if (ROOMS[k].kind === 'boss') return buildBossRoom(room, k);
  const { width, depth } = roomDims(k);
  const tile = 4 * DUNGEON_SCALE;                 // las baldosas grandes miden 4x4
  const halfW = width / 2, halfD = depth / 2;
  const { theme, kind } = ROOMS[k];
  const B = biomeOf(k);
  const hasNext = k + 1 < ROOMS.length;
  const jobs = [];
  let seed = 7 + k * 31;
  // Aleatorio con semilla fija: cada sala sale siempre igual.
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const P = (file, x, z, opts) => jobs.push(place(room, file, x, z, opts));

  // Base simple mientras cargan las baldosas.
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(width, 0.2, depth),
    new THREE.MeshStandardMaterial({ color: '#4a4350' }),
  );
  base.position.y = -0.12;
  base.receiveShadow = true;
  room.group.add(base);

  // Zonas con suelo y decorado propios.
  if (B.zona) {
    buildZona(room, k, { P, jobs, rand, halfW, halfD, hasNext, theme, B });
    await Promise.all(jobs);
    mergeStatic(room);
    return;
  }

  // Suelo
  for (let x = -halfW + tile / 2; x < halfW; x += tile) {
    for (let z = -halfD + tile / 2; z < halfD; z += tile) {
      // Variedad: algunas baldosas de los bordes cambian (rocas, rejillas), y el castillo va en tablero.
      const edge = Math.abs(x) > halfW - tile || Math.abs(z) > halfD - tile;
      let file = B.floor;
      // Salas de jefe: baldosa de piedra rojiza en tablero, para que se note que es otra cosa.
      if (kind === 'boss') {
        const dark = (Math.round((x + halfW) / tile) + Math.round((z + halfD) / tile)) % 2;
        P('dungeon/floor_tile_large.gltf', x, z, { rot: Math.floor(rand() * 4) * 90, tint: dark ? '#9a6a64' : '#c89a8a' });
        continue;
      }
      if (B.floorChecker && (Math.round((x + halfW) / tile) + Math.round((z + halfD) / tile)) % 2) file = B.floorChecker;
      else if (B.floorAlt && edge && rand() < 0.35) file = B.floorAlt[Math.floor(rand() * B.floorAlt.length)];
      P(file, x, z, { rot: Math.floor(rand() * 4) * 90, tint: B.floorTint, boost: B.floorBoost });
    }
  }
  // Cachivaches por el suelo, lejos del centro para que no despisten en la pelea.
  if (B.clutter && kind === 'waves') {
    for (let n = 0; n < 12; n++) {
      const x = (rand() * 2 - 1) * (halfW - 1), z = (rand() * 2 - 1) * (halfD - 1);
      if (Math.abs(x) < 5 && Math.abs(z) < 4) continue;
      if (Math.abs(x) < DOOR_HALF_WIDTH + 0.5 && Math.abs(z) > halfD - 2) continue;   // ni en la reja ni en la entrada
      P(B.clutter[Math.floor(rand() * B.clutter.length)], x, z, { rot: rand() * 360, scale: 0.8 });
    }
  }
  // Pasillo hacia la sala siguiente (al norte), con el suelo de la sala siguiente.
  if (hasNext && biomeOf(k + 1).zona) {
    const gapN = ROOM_SPACING - halfD - roomDims(k + 1).depth / 2, X = DOOR_HALF_WIDTH;
    room.group.add(suelo({ x0: -X, z0: -halfD - gapN, x1: X, z1: -halfD }, rand, (p) => { biomeOf(k + 1).zona.calle(p, -X, p.z0, 2 * X, gapN); p.grano(); }));
  } else if (hasNext) {
    const nextFloor = biomeOf(k + 1).floor;
    const gapN = ROOM_SPACING - halfD - roomDims(k + 1).depth / 2;   // largo del pasillo al norte
    for (let z = -halfD - tile / 2; z > -halfD - gapN; z -= tile) {
      for (let x = -DOOR_HALF_WIDTH + tile / 2; x < DOOR_HALF_WIDTH; x += tile) P(nextFloor, x, z);
    }
  }

  // Muro norte con la reja en el centro, y muro oeste.
  const wallZ = -halfD - 0.25, wallX = -halfW - 0.25;
  let i = 0;
  for (let x = -halfW + tile / 2; x < halfW; x += tile, i++) {
    if (Math.abs(x) < DOOR_HALF_WIDTH && hasNext) {
      jobs.push(place(room, B.gate, x, wallZ).then((o) => o && room.gate.push(o)));
    } else {
      P(B.wall(i), x, wallZ);
    }
  }
  i = 0;
  for (let z = -halfD + tile / 2; z < halfD; z += tile, i++) P(B.wall(i), wallX, z, { rot: 90 });
  P(B.corner, wallX, wallZ);
  if (hasNext) {
    P(B.corner, -DOOR_HALF_WIDTH - 0.4, wallZ, { scale: 0.8 });
    P(B.corner, DOOR_HALF_WIDTH + 0.4, wallZ, { scale: 0.8 });
  }
  // Valla: postes en cada unión para que no se vean los cortes.
  if (B.lights === 'lantern') {
    for (let x = -halfW + tile; x < halfW; x += tile) P(B.corner, x, wallZ);
    for (let z = -halfD + tile; z < halfD; z += tile) P(B.corner, wallX, z);
  }
  // Lados cercanos: postes bajos para no tapar a los jugadores (con hueco en la entrada).
  for (let x = -halfW; x <= halfW; x += tile) {
    if (k > 0 && Math.abs(x) <= DOOR_HALF_WIDTH) continue;
    P(B.near, x, halfD + 0.3);
  }
  for (let z = -halfD + tile; z <= halfD; z += tile) P(B.near, halfW + 0.3, z);

  // Luces: antorchas con estandartes (mazmorra y castillo) o farolillos (cementerio).
  if (B.lights === 'torch') {
    const colors = ['red', 'yellow', 'blue', 'green', 'white'];
    const bannerColor = { entrance: 'blue', crypt: 'green', boss: 'red' }[theme];
    let n = 0;
    for (let x = -halfW + tile; x < halfW - 0.1; x += tile * 1.5, n++) {
      if (Math.abs(x) < DOOR_HALF_WIDTH + 1) continue;
      P('dungeon/torch_mounted.gltf', x, wallZ + 0.25, { y: 1.1 });
      addTorchLight(room, x, 1.6, wallZ + 0.8);
      // En el castillo, estandartes de fiesta de todos los colores.
      const banner = bannerColor ? `banner_patternA_${bannerColor}` : `banner_patternB_${colors[n % colors.length]}`;
      P(`dungeon/${banner}.gltf`, x + tile * 0.75, wallZ + 0.05);
    }
    for (let z = -halfD + tile; z < halfD - 0.1; z += tile * 1.5) {
      P('dungeon/torch_mounted.gltf', wallX + 0.25, z, { y: 1.1, rot: 90 });
      addTorchLight(room, wallX + 0.8, 1.6, z);
    }
  } else {
    for (const x of [-halfW + 2.5, halfW - 2.5]) {
      P('halloween/post_lantern.gltf', x, wallZ + 0.6);
      addTorchLight(room, x, 1.4, wallZ + 1.0, '#ffb060', 5);
    }
    for (const z of [-halfD + 4, halfD - 4]) {
      P('halloween/post_lantern.gltf', wallX + 0.6, z, { rot: 90 });
      addTorchLight(room, wallX + 1.0, 1.4, z, '#9fe0ff', 4);
    }
    // Bosque alrededor, solo al oeste (detrás, visto desde la cámara) y bien separado de la valla
    // para no tapar a nadie. Al norte no: quedaría delante de la sala siguiente.
    const trees = B.trees ?? ['forest/Tree_1_A_Color1.gltf', 'forest/Tree_2_B_Color1.gltf', 'forest/Tree_3_A_Color1.gltf',
      'forest/Tree_4_A_Color1.gltf', 'halloween/tree_dead_large.gltf', 'halloween/tree_pine_orange_large.gltf'];
    const pick = (list) => list[Math.floor(rand() * list.length)];
    for (let z = -halfD - 1; z < halfD + 1; z += B.treeStep ?? 1.6) {
      const file = pick(trees);
      // Las casas del pueblo van más grandes y mirando a la sala.
      const big = file.startsWith('medieval/building');
      P(file, wallX - (big ? 3.4 : 2.6) - rand() * 2, z + rand() * 0.6,
        { scale: big ? (B.treeScale ?? 3) : 1.4 + rand() * 0.5, rot: big ? 90 : rand() * 360 });
    }
    // Matojos y piedras pegados a la valla.
    const small = ['forest/Bush_1_A_Color1.gltf', 'forest/Bush_2_C_Color1.gltf', 'forest/Grass_1_A_Color1.gltf',
      'forest/Grass_2_B_Color1.gltf', 'forest/Rock_1_A_Color1.gltf', 'forest/Rock_3_E_Color1.gltf'];
    for (let n = 0; n < 14; n++) {
      const alongNorth = rand() < 0.5;
      const x = alongNorth ? -halfW + 1 + rand() * (width - 2) : -halfW + 0.4 + rand() * 0.8;
      const z = alongNorth ? -halfD + 0.4 + rand() * 0.8 : -halfD + 1 + rand() * (depth - 2);
      if (alongNorth && Math.abs(x) < DOOR_HALF_WIDTH + 0.5) continue;
      P(pick(small), x, z, { scale: 0.7 + rand() * 0.5, rot: rand() * 360 });
    }
  }

  // Cosas bajas por fuera, al este y al sur (las que se ven), para que el terreno no quede vacío.
  // Bajas a propósito: quedan entre la cámara y la sala.
  if (B.outside) {
    const out = B.outside;
    for (let n = 0; n < 16; n++) {
      const east = n % 2 === 0;
      const x = east ? halfW + 1.2 + rand() * 5 : -halfW + rand() * width;
      const gapS = ROOM_SPACING - halfD - roomDims(Math.max(0, k - 1)).depth / 2;
      const z = east ? -halfD + rand() * depth : halfD + 1.2 + rand() * (gapS - 1.5);
      if (!east && k > 0 && Math.abs(x) < DOOR_HALF_WIDTH + 1) continue;   // pasillo de la sala anterior
      P(out[Math.floor(rand() * out.length)], x, z, { scale: (B.outsideScale ?? 1) * (1 + rand() * 0.8), rot: rand() * 360 });
    }
  }

  // Ayudas para los temas: luz extra y objetos hechos a mano (la llama de la hoguera).
  const light = (x, y, z, color, base) => addTorchLight(room, x, y, z, color, base);
  const add = (obj) => room.group.add(obj);
  const flame = (x, y, z, s) => makeFlame(room, x, y, z, s);
  const runes = (mat) => (room.runes ??= []).push(mat);
  // Columna enorme con fuego encima (la llama va donde acabe la columna).
  const tower = (x, z, scale = 2.6) => jobs.push(place(room, 'dungeon/pillar.gltf', x, z, { scale, tint: '#7a6a70' }).then((o) => {
    if (!o) return;
    const top = new THREE.Box3().setFromObject(o).max.y;
    makeFlame(room, x, top, z, 1.6);
    addTorchLight(room, x, top + 1, z, '#ff7030', 8);
  }));
  THEMES[theme]?.(P, halfW, halfD, wallZ, wallX, { light, add, flame, runes, tower, rand, B, k, hasNext });
  await Promise.all(jobs);
  mergeStatic(room);
}

// Salas de una zona con suelo pintado y decorado propios (B.zona, ver PUEBLO en pueblo.js).
function buildZona(room, k, { P, jobs, rand, halfW, halfD, hasNext, theme, B }) {
  const add = (o) => room.group.add(o);
  // La calle de fuera llega hasta la sala siguiente, salvo si es la del jefe (allí empieza su foso).
  const gapN = hasNext ? ROOM_SPACING - halfD - roomDims(k + 1).depth / 2 : 0;
  const norte = hasNext && ROOMS[k + 1].kind !== 'boss';
  const X = DOOR_HALF_WIDTH, oeste = -halfW - 5.5;
  add(suelo({ x0: oeste, z0: -halfD - gapN, x1: halfW, z1: halfD }, rand, (p) => {
    B.zona.calle(p, oeste, -halfD, -halfW - oeste, 2 * halfD);
    if (norte) B.zona.calle(p, oeste, p.z0, halfW - oeste, gapN);
    else if (hasNext) biomeOf(k + 1).zona?.calle(p, -X, p.z0, 2 * X, gapN);
    B.zona.pintar(p, halfW, halfD, theme);
    p.grano();
    p.deshilachar(oeste, p.z0, halfD, 1.3);
  }));
  // Reja al norte entre dos pilares.
  if (hasNext) {
    for (const x of [-1, 1]) jobs.push(place(room, B.gate, x, -halfD - 0.25).then((o) => o && room.gate.push(o)));
    for (const x of [-X - 0.25, X + 0.25]) P(B.corner, x, -halfD - 0.25, { scale: B.cornerScale ?? 1.5 });
  }
  const guirnalda = new Guirnalda();
  B.zona.montar({
    P, add, rand, halfW, halfD, norte, tema: theme, guirnalda,
    light: (x, y, z, color, base) => addTorchLight(room, x, y, z, color, base),
    flame: (x, y, z, s, colores) => makeFlame(room, x, y, z, s, colores),
    time: fxTime,   // reloj para materiales propios que se mueven
    agua: (r, color = '#3b8fc0', brillo = '#d8f4ff') => moatMaterial(color, brillo, -r * 0.3, r * 1.6),
  });
  if (guirnalda.pos.length) add(guirnalda.malla(fiestaMat()));
  // Cosas bajas al este, para que el terreno no quede vacío.
  for (let n = 0; n < 12; n++) {
    P(B.outside[Math.floor(rand() * B.outside.length)], halfW + 1.3 + rand() * 5, -halfD + rand() * 2 * halfD, { rot: rand() * 360, scale: 0.9 + rand() * 0.6 });
  }
}

// Sala del jefe: redonda, rodeada de un foso de lava, con muro alto al fondo y columnas bajas
// delante (para no tapar a nadie), torres de fuego, círculo de runas y la reja al norte.
// El servidor usa el mismo círculo (BOSS_ARENA en shared/config.js).
// Aspecto de cada sala de jefe (por acto, 0-5, y 6 = jefazo final): foso, suelo, muro, torres y adornos.
// Todas son redondas con foso alrededor; cambia el «sabor» según quién vive ahí.
// Ojo: nada rojo en el suelo de dentro (el rojo avisa de las zonas de peligro).
const BONES = ['halloween/bone_B.gltf', 'halloween/skull.gltf', 'halloween/bone_A.gltf'];
const BOSS_LOOKS = [
  { // 1. Huesitos, el portero de la mazmorra: lava clásica.
    moat: '#ff4a0c', glow: '#ffb030', disc: '#4a3436', tiles: ['#9a6a64', '#c89a8a'],
    back: () => ['dungeon/wall.gltf'], front: 'dungeon/barrier_column.gltf', banner: 'dungeon/banner_triple_red.gltf',
    tower: 'dungeon/pillar.gltf', towerTint: '#5a4a50', flame: ['#ff6a18', '#ffe070'], spikeTint: '#3a2a2a',
    rune: '#ffcc55', edge: BONES, extra: ['dungeon/barrel_large.gltf', 'dungeon/keyring_hanging.gltf', 'dungeon/chest.gltf'],
    light: { bg: '#140608', sky: '#ff9c88', sun: '#ff8a70', sunI: 0.9, hemiI: 0.6, ambient: 'embers' },
  },
  { // 2. Rey Champiñón: ciénaga tóxica verde en el corazón del bosque.
    moat: '#46b81e', glow: '#c8ff50', disc: '#3a4a2a', floor: 'dungeon/floor_dirt_large.gltf', tiles: ['#7a9a58', '#a8c078'],
    back: (i) => [i % 2 ? 'forest/Tree_1_A_Color1.gltf' : 'forest/Tree_3_A_Color1.gltf', { scale: 1.1 }],
    front: 'forest/Bush_1_A_Color1.gltf', banner: 'dungeon/banner_triple_green.gltf',
    tower: 'forest/Tree_Bare_1_A_Color1.gltf', towerTint: '#6a5a40', flame: ['#7cff3a', '#e8ffa0'], spikeTint: '#3a5a2a',
    rune: '#d8ff70', edge: ['forest/Grass_2_B_Color1.gltf', 'forest/Bush_2_C_Color1.gltf', 'resource/Wood_Log_A.gltf'],
    extra: ['resource/Wood_Log_Stack.gltf', 'forest/Grass_1_A_Color1.gltf'],
    light: { bg: '#07120a', sky: '#b8ffa0', sun: '#c8ff90', sunI: 0.8, hemiI: 0.6, ambient: 'spores' },
  },
  { // 3. La Archimaga de las Campanadas: torre de magia morada con campanas.
    moat: '#7a2cff', glow: '#d0a0ff', disc: '#2e2640', tiles: ['#6a5a8a', '#9a8ab8'],
    back: (i) => [i % 3 ? 'halloween/fence.gltf' : 'halloween/gravestone.gltf'], front: 'halloween/fence_pillar.gltf',
    banner: 'dungeon/banner_patternA_blue.gltf',
    tower: 'halloween/pillar.gltf', towerTint: '#4a4060', flame: ['#a04aff', '#f0d0ff'], spikeTint: '#2a2040',
    rune: '#c8a0ff', edge: ['halloween/candle_triple.gltf', 'halloween/skull_candle.gltf', 'halloween/candle_melted.gltf'],
    extra: ['holiday/bell_decorated.gltf', 'halloween/shrine_candles.gltf', 'halloween/coffin_decorated.gltf'],
    light: { bg: '#0c0618', sky: '#c8a8ff', sun: '#b090ff', sunI: 0.8, hemiI: 0.6, ambient: 'arcane' },
  },
  { // 4. El Yeti Cuñado: cueva de hielo con agua helada.
    moat: '#2aa8ff', glow: '#d0f4ff', disc: '#8ea8b8', floor: 'dungeon/floor_tile_large.gltf', tiles: ['#c8dcea', '#f0f8ff'],
    back: (i) => [i % 2 ? 'forest/Rock_1_A_Color1.gltf' : 'forest/Rock_3_E_Color1.gltf', { scale: 1.8, tint: '#e8f4ff' }],
    front: 'holiday/snowball_pile.gltf', banner: null,
    tower: 'forest/Rock_2_C_Color1.gltf', towerTint: '#d8ecff', towerScale: 2.2, flame: ['#40c8ff', '#e8fcff'], spikeTint: '#bfe6ff',
    icicles: true,
    rune: '#a8f0ff', edge: ['holiday/snowball_pile.gltf', 'holiday/snowman_A.gltf', 'holiday/hot_chocolate_decorated.gltf'],
    extra: ['holiday/snowman_B.gltf', 'holiday/christmas_tree.gltf', 'holiday/snowball_cannon.gltf'],
    light: { bg: '#081420', sky: '#d8f0ff', sun: '#cfe8ff', sunI: 1.0, hemiI: 0.8, ambient: 'snow' },
  },
  { // 5. Belcebú del Cotillón: el escenario de la verbena, con pista de baile y foso de fuego rosa.
    moat: '#ff2a9a', glow: '#ffb0e0', disc: '#2a2030', disco: ['#ff7ab0', '#7ad0ff', '#ffe07a', '#9aff8a'],
    back: (i) => [i % 2 ? 'dungeon/wall.gltf' : 'dungeon/wall_window_open.gltf'], front: 'holiday/lantern_decorated.gltf',
    banner: 'dungeon/banner_patternB_yellow.gltf',
    tower: 'dungeon/pillar_decorated.gltf', towerTint: '#8a6a9a', flame: ['#ff40c0', '#fff0a0'], spikeTint: '#4a2a50',
    rune: '#ffe066', edge: ['holiday/present_A_blue.gltf', 'holiday/present_B_yellow.gltf', 'holiday/present_E_blue.gltf'],
    extra: ['medieval/barrel.gltf', 'dungeon/keg.gltf', 'holiday/present_sphere_A_red.gltf'],
    light: { bg: '#14061a', sky: '#ffb0f0', sun: '#ff9ae0', sunI: 0.9, hemiI: 0.7, ambient: 'confetti' },
  },
  { // 6. Tragauvas, la dragona: su despensa, rodeada de un río de mosto morado.
    moat: '#8a1a6a', glow: '#e070c0', disc: '#3a2a22', floor: 'dungeon/floor_wood_large.gltf', tiles: ['#a07858', '#c8a070'],
    back: (i) => [i % 2 ? 'dungeon/wall_shelves.gltf' : 'dungeon/wall.gltf'], front: 'dungeon/barrier_column.gltf',
    banner: 'dungeon/banner_shield_yellow.gltf',
    tower: 'dungeon/pillar.gltf', towerTint: '#6a5040', flame: ['#ff8a20', '#ffe070'], spikeTint: '#3a2030',
    rune: '#ffcc55', edge: ['dungeon/barrel_large.gltf', 'restaurant/crate_tomatoes.gltf', 'dungeon/coin_stack_large.gltf'],
    extra: ['dungeon/chest_gold.gltf', 'dungeon/keg.gltf', 'restaurant/crate_cheese.gltf'],
    light: { bg: '#120810', sky: '#ffb0a0', sun: '#ffa080', sunI: 0.9, hemiI: 0.6, ambient: 'embers' },
  },
  { // 7. El Último Hueso: el salón de Fin de Año al borde del abismo, todo oro y campanas.
    moat: '#1a0a30', glow: '#9a60ff', disc: '#2a2430', tiles: ['#4a4050', '#e8d8b0'],
    back: (i) => [i % 2 ? 'dungeon/wall_arched.gltf' : 'dungeon/wall.gltf'], front: 'dungeon/pillar_decorated.gltf',
    banner: 'dungeon/banner_triple_yellow.gltf',
    tower: 'dungeon/pillar_decorated.gltf', towerTint: '#c8b080', towerScale: 2.8, flame: ['#ffd040', '#fffbe0'], spikeTint: '#1a1020',
    rune: '#ffe680', edge: ['holiday/bell_decorated.gltf', 'dungeon/coin_stack_medium.gltf', ...BONES],
    extra: ['dungeon/chest_gold.gltf', 'dungeon/sword_shield_gold.gltf', 'holiday/christmas_tree_decorated.gltf'],
    light: { terrain: '#241c38', bg: '#06040c', sky: '#ffe8b0', sun: '#ffd890', sunI: 0.9, hemiI: 0.55, ambient: 'gold' },
  },
];
const bossLookOf = (k) => BOSS_LOOKS[Math.min(ROOMS[k]?.act ?? 0, BOSS_LOOKS.length - 1)];

async function buildBossRoom(room, k) {
  const L = bossLookOf(k);
  const R = roomDims(k).width / 2;
  const B = biomeOf(k);
  const hasNext = k + 1 < ROOMS.length;
  const tile = 4 * DUNGEON_SCALE;
  const jobs = [];
  let seed = 11 + k * 37;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const P = (file, x, z, opts) => jobs.push(place(room, file, x, z, opts));
  const add = (o) => { o.userData.noMerge ??= false; room.group.add(o); return o; };
  const flat = (geo, mat, y) => { const m = new THREE.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; m.position.y = y; return add(m); };
  const pick = (list) => list[Math.floor(rand() * list.length)];

  // Foso alrededor (lava, ciénaga, magia, agua helada…): brilla y fluye (moatMaterial).
  flat(new THREE.RingGeometry(R - 0.5, R + 2.8, 72), moatMaterial(L.moat, L.glow, R, R + 2.8), -0.04).userData.noMerge = true;
  // Suelo: disco y baldosas en tablero (o pista de baile de colores en la verbena).
  flat(new THREE.CircleGeometry(R + 0.05, 72), new THREE.MeshStandardMaterial({ color: L.disc, roughness: 0.95 }), 0.0);
  for (let x = -R + tile / 2; x < R; x += tile) {
    for (let z = -R + tile / 2; z < R; z += tile) {
      if (Math.hypot(Math.abs(x) + tile / 2, Math.abs(z) + tile / 2) > R + 0.4) continue;
      const ix = Math.round((x + R) / tile), iz = Math.round((z + R) / tile);
      const tint = L.disco ? L.disco[(ix + iz * 3) % L.disco.length] : L.tiles[(ix + iz) % 2];
      P(L.floor ?? 'dungeon/floor_tile_large.gltf', x, z, { rot: Math.floor(rand() * 4) * 90, tint });
    }
  }
  // Puentes sobre el foso: al sur (entrada) y al norte (salida).
  for (const z of [R + 1.2, -R - 1.2]) P('dungeon/floor_tile_large.gltf', 0, z, { tint: '#8a7068', y: 0.01 });
  if (hasNext) {
    const gapN = ROOM_SPACING - R - roomDims(k + 1).depth / 2;
    for (let z = -R - tile / 2 - 1; z > -R - gapN; z -= tile) P(biomeOf(k + 1).floor, 0, z);
  }
  // Muro alrededor: alto al fondo y a los lados, bajo delante (para ver la pelea). Huecos para las puertas.
  const SEG = 16;
  for (let i = 0; i < SEG; i++) {
    const a = (i / SEG) * Math.PI * 2 + Math.PI / SEG;
    const x = Math.cos(a) * (R + 0.3), z = Math.sin(a) * (R + 0.3);
    if (Math.abs(x) < DOOR_HALF_WIDTH + 0.6) continue;
    const rot = -((a * 180) / Math.PI + 90);
    if (z < 1) {
      const [file, opts = {}] = L.back(i);
      P(file, x, z, { rot, ...opts });
      if (L.banner && i % 2 && z < -2) P(L.banner, x * 0.97, z * 0.97, { rot });
    } else {
      P(L.front, x, z, { rot });
    }
  }
  // Reja al norte, entre dos columnas; postes con calavera en la entrada.
  if (hasNext) jobs.push(place(room, B.gate, 0, -R - 0.3).then((o) => o && room.gate.push(o)));
  for (const x of [-DOOR_HALF_WIDTH - 0.7, DOOR_HALF_WIDTH + 0.7]) {
    P('dungeon/pillar_decorated.gltf', x, -R - 0.3, { scale: 1.2 });
    P('halloween/post_skull.gltf', x, R + 0.6, { scale: 1.3 });
  }
  // Torres con fuego del color del jefe, al otro lado del foso (6 luces como mucho).
  for (const deg of [-150, -110, -70, -30, 180, 0]) {
    const a = (deg * Math.PI) / 180, r = R + 3.6;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    jobs.push(place(room, L.tower, x, z, { scale: L.towerScale ?? 2.4, tint: L.towerTint }).then((o) => {
      if (!o) return;
      const top = new THREE.Box3().setFromObject(o).max.y;
      makeFlame(room, x, top, z, 1.5, L.flame);
      addTorchLight(room, x, top + 1, z, L.flame[0], 8);
    }));
  }
  // Cosas que asoman del foso: rocas (o carámbanos de hielo en la cueva del Yeti).
  const ice = L.icicles && new THREE.MeshStandardMaterial({ color: '#cfeeff', roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.85 });
  for (let n = 0; n < 22; n++) {
    const a = rand() * Math.PI * 2, r = R + 0.9 + rand() * 1.6;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.abs(x) < DOOR_HALF_WIDTH + 1) continue;
    if (ice) {
      const h = 0.8 + rand() * 1.6;
      const m = add(new THREE.Mesh(new THREE.ConeGeometry(0.25 + rand() * 0.25, h, 6), ice));
      m.position.set(x, h / 2 - 0.1, z);
      m.rotation.set((rand() - 0.5) * 0.4, rand() * 3, (rand() - 0.5) * 0.4);
      continue;
    }
    P(n % 2 ? 'forest/Rock_3_E_Color1.gltf' : 'forest/Rock_2_C_Color1.gltf', x, z, { scale: 0.5 + rand() * 0.6, rot: rand() * 360, tint: L.spikeTint });
  }
  // Círculo de runas en el centro, del color del jefe (nunca rojo: el rojo es para las zonas de peligro).
  const runeMat = new THREE.MeshBasicMaterial({ color: L.rune, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending });
  (room.runes ??= []).push(runeMat);
  const rune = (geo, x, z, rotZ = 0) => {
    const m = new THREE.Mesh(geo, runeMat);
    m.rotation.set(-Math.PI / 2, 0, rotZ);
    m.position.set(x, 0.04, z);
    m.userData.noMerge = true;
    add(m);
  };
  for (const [r0, r1] of [[5.6, 5.95], [4.2, 4.38], [1.6, 1.75]]) rune(new THREE.RingGeometry(r0, r1, 72), 0, 0);
  for (let n = 0; n < 8; n++) {
    const a = (n / 8) * Math.PI * 2 + Math.PI / 8;
    rune(new THREE.PlaneGeometry(0.5, 0.9), Math.cos(a) * 5, Math.sin(a) * 5, -a);
  }
  for (let n = 0; n < 5; n++) {
    const a0 = (n / 5) * Math.PI * 2, a1 = ((n + 2) / 5) * Math.PI * 2;
    const x0 = Math.cos(a0) * 4.2, z0 = Math.sin(a0) * 4.2, x1 = Math.cos(a1) * 4.2, z1 = Math.sin(a1) * 4.2;
    rune(new THREE.PlaneGeometry(Math.hypot(x1 - x0, z1 - z0), 0.14), (x0 + x1) / 2, (z0 + z1) / 2, -Math.atan2(z1 - z0, x1 - x0));
  }
  // Adornos del jefe por el borde de dentro (lejos del centro para no estorbar).
  for (let n = 0; n < 12; n++) {
    const a = (n / 12) * Math.PI * 2 + 0.2;
    const x = Math.cos(a) * (R - 1.1), z = Math.sin(a) * (R - 1.1);
    if (Math.abs(x) < DOOR_HALF_WIDTH + 0.5) continue;
    P(L.edge[n % L.edge.length], x, z, { rot: n * 53 });
  }
  // Y unos cuantos más grandes fuera del foso, a los lados (nunca al norte: taparían la sala siguiente).
  for (let n = 0; n < 6; n++) {
    const side = n % 2 ? 1 : -1;
    const z = -R * 0.5 + (n >> 1) * R * 0.55;
    P(pick(L.extra), side * (R + 3.6 + rand() * 1.5), z, { rot: rand() * 360 });
  }
  await Promise.all(jobs);
  mergeStatic(room);
}

// Junta todas las piezas quietas de la sala en unas pocas mallas (una por material):
// de ~800 llamadas de dibujo a unas decenas. La reja queda aparte porque se abre.
function mergeStatic(room) {
  if (room.gone) return;   // se quitó mientras cargaba
  const keep = new Set(room.gate);
  const byKey = new Map();
  const drop = [];
  room.group.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(room.group.matrixWorld).invert();
  for (const obj of [...room.group.children]) {
    if (keep.has(obj) || obj.userData.noMerge) continue;
    let ok = true;
    obj.traverse((o) => { if (o.isSkinnedMesh || o.isLight) ok = false; });
    if (!ok) continue;
    // Primero se preparan todas sus mallas; si alguna no se puede juntar, la pieza se queda como está.
    const parts = [];
    obj.traverse((o) => {
      if (!o.isMesh) return;
      const mat = o.material;
      const want = ['position', 'normal', 'uv', ...(mat.vertexColors ? ['color'] : [])];
      if (Array.isArray(mat) || want.some((a) => a !== 'normal' && !o.geometry.attributes[a])) { ok = false; return; }
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
      for (const name of Object.keys(g.attributes)) if (!want.includes(name)) g.deleteAttribute(name);
      if (!g.attributes.normal) g.computeVertexNormals();
      parts.push({ mat, g });
    });
    if (!ok) { parts.forEach((p) => p.g.dispose()); continue; }
    for (const { mat, g } of parts) {
      if (!byKey.has(mat.uuid)) byKey.set(mat.uuid, { mat, geos: [] });
      byKey.get(mat.uuid).geos.push(g);
    }
    drop.push(obj);
  }
  for (const { mat, geos } of byKey.values()) {
    const merged = mergeGeometries(geos, false);
    geos.forEach((g) => g.dispose());
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    room.group.add(mesh);
  }
  for (const obj of drop) discard(obj);   // sus piezas propias ya van en la malla junta
  refreshShadows();
}

// Decoración de cada tipo de sala, pegada a los muros del fondo y del oeste.
const THEMES = {
  // --- Zona 1: mazmorra ---
  entrance(P, halfW, halfD) {
    P('dungeon/barrel_large.gltf', -halfW + 0.6, -halfD + 1.2);
    P('dungeon/barrel_small_stack.gltf', -halfW + 0.6, -halfD + 2.6);
    P('dungeon/crates_stacked.gltf', -halfW + 2.4, -halfD + 0.6);
    P('dungeon/keg.gltf', halfW - 1, -halfD + 0.8);
    P('dungeon/box_stacked.gltf', halfW - 2.6, -halfD + 0.7);
  },
  crypt(P, halfW, halfD) {
    P('halloween/grave_A.gltf', -halfW + 0.5, halfD - 3, { rot: 90 });
    P('halloween/grave_B.gltf', -halfW + 0.5, halfD - 5.5, { rot: 90 });
    P('halloween/coffin_decorated.gltf', -halfW + 0.7, -halfD + 2.5, { rot: 90 });
    P('halloween/skull_candle.gltf', -halfW + 0.6, halfD - 4.2);
    P('halloween/bone_A.gltf', -halfW + 1.6, halfD - 2.2, { rot: 40 });
    P('halloween/ribcage.gltf', -halfW + 1.2, halfD - 6.8, { rot: 70 });
    P('halloween/candle_triple.gltf', halfW - 2, -halfD + 0.6);
    P('halloween/shrine_candles.gltf', halfW - 4.5, -halfD + 0.7);
  },
  boss(P, halfW, halfD) {
    P('dungeon/pillar_decorated.gltf', -halfW + 1.2, -halfD + 1.2);
    P('dungeon/pillar_decorated.gltf', halfW - 1.2, -halfD + 1.2);
    P('halloween/skull.gltf', -halfW + 2.6, -halfD + 0.6);
    P('halloween/bone_B.gltf', halfW - 3, -halfD + 1.4, { rot: 30 });
    P('halloween/post_skull.gltf', -halfW + 0.6, halfD - 2);
    P('dungeon/rubble_large.gltf', -halfW + 0.9, 1, { rot: 90 });
  },

  // --- Zona 2: cementerio del bosque ---
  cemetery(P, halfW, halfD) {
    P('halloween/grave_A.gltf', -halfW + 0.6, halfD - 3, { rot: 90 });
    P('halloween/grave_B.gltf', -halfW + 0.6, halfD - 5.2, { rot: 90 });
    P('halloween/gravestone.gltf', -halfW + 0.6, -1, { rot: 90 });
    P('halloween/gravemarker_A.gltf', -halfW + 0.6, -2.6, { rot: 90 });
    P('halloween/gravemarker_B.gltf', halfW - 6, -halfD + 0.6);
    P('halloween/gravestone.gltf', halfW - 3.5, -halfD + 0.6);
    P('halloween/crypt.gltf', -halfW + 1.6, -halfD + 1.6, { rot: 45 });
    P('halloween/bench_decorated.gltf', halfW - 1.4, -halfD + 0.7);
    P('halloween/pumpkin_orange_jackolantern.gltf', -halfW + 3.5, -halfD + 0.6);
    P('halloween/skull_candle.gltf', -halfW + 0.6, halfD - 4.1);
  },
  pumpkins(P, halfW, halfD) {
    const pumpkins = ['halloween/pumpkin_orange.gltf', 'halloween/pumpkin_orange_small.gltf',
      'halloween/pumpkin_orange_jackolantern.gltf', 'halloween/pumpkin_yellow_jackolantern.gltf'];
    let n = 0;
    for (let x = -halfW + 1; x < halfW - 0.5; x += 1.3) {
      if (Math.abs(x) < DOOR_HALF_WIDTH + 0.8) continue;
      P(pumpkins[n++ % pumpkins.length], x, -halfD + 0.7, { rot: n * 47 });
    }
    for (let z = -halfD + 2; z < halfD - 1; z += 1.6) P(pumpkins[n++ % pumpkins.length], -halfW + 0.7, z, { rot: n * 61 });
    P('halloween/tree_dead_large_decorated.gltf', -halfW + 1.2, -halfD + 1.2, { scale: 1.2 });
    P('halloween/arch.gltf', -halfW + 0.5, 0, { rot: 90 });
  },
  tower(P, halfW, halfD, wallZ, wallX) {
    // La torre de la Maga asoma por detrás de la valla.
    P('medieval/building_tower_B_blue.gltf', wallX - 3, wallZ + 1, { scale: 7 });
    P('medieval/building_church_blue.gltf', wallX - 4.5, 3, { scale: 5, rot: 90 });
    P('halloween/arch_gate.gltf', wallX - 0.2, 2, { rot: 90 });
    P('halloween/plaque_candles.gltf', -halfW + 0.7, -halfD + 0.8, { rot: 45 });
    P('halloween/shrine.gltf', halfW - 1.8, -halfD + 0.9);
    P('halloween/pumpkin_yellow_jackolantern.gltf', -halfW + 0.7, halfD - 2);
  },

  // --- Zona 3: castillo en fiesta ---
  kitchen(P, halfW, halfD) {
    P('restaurant/kitchencounter_straight_decorated.gltf', -halfW + 2.2, -halfD + 0.6);
    P('restaurant/stove_multi_decorated.gltf', -halfW + 4.2, -halfD + 0.6);
    P('restaurant/kitchencounter_sink_backsplash.gltf', halfW - 4.4, -halfD + 0.6);
    P('restaurant/fridge_A_decorated.gltf', halfW - 2.4, -halfD + 0.6);
    P('restaurant/shelf_papertowel_decorated.gltf', -halfW + 0.6, -halfD + 2.6, { rot: 90 });
    P('restaurant/crate_tomatoes.gltf', -halfW + 0.7, -1, { rot: 90 });
    P('restaurant/crate_cheese.gltf', -halfW + 0.7, 0.4, { rot: 90 });
    P('restaurant/crate_ham.gltf', -halfW + 0.7, 1.8, { rot: 90 });
    P('restaurant/stew_pot.gltf', -halfW + 0.8, halfD - 2.5);
    P('restaurant/pot_A_stew.gltf', -halfW + 4.2, -halfD + 0.6, { y: 0.95 });
  },
  banquet(P, halfW, halfD) {
    P('dungeon/table_long_tablecloth_decorated_A.gltf', -halfW + 1.2, -2, { rot: 90 });
    P('dungeon/table_long_tablecloth_decorated_A.gltf', -halfW + 1.2, 3, { rot: 90 });
    P('restaurant/table_round_A_decorated.gltf', halfW - 1.6, -halfD + 1.4);
    P('restaurant/food_dinner.gltf', -halfW + 1.2, -2.6, { y: 0.95 });
    P('restaurant/food_burger.gltf', -halfW + 1.2, 2.4, { y: 0.95 });
    P('furniture/couch_pillows.gltf', -halfW + 3.2, -halfD + 0.8);
    P('furniture/armchair_pillows.gltf', -halfW + 1, -halfD + 1, { rot: 45 });
    P('furniture/lamp_standing.gltf', -halfW + 5, -halfD + 0.6);
    P('furniture/shelf_B_large_decorated.gltf', halfW - 4, -halfD + 0.5);
    P('furniture/pictureframe_large_A.gltf', -5, -halfD + 0.05, { y: 1.3 });
  },
  newyear(P, halfW, halfD, wallZ) {
    P('holiday/christmas_tree_decorated.gltf', halfW - 1.6, -halfD + 1.4);
    P('holiday/present_A_red.gltf', halfW - 3.2, -halfD + 0.8, { rot: 20 });
    P('holiday/present_B_green.gltf', halfW - 0.6, -halfD + 3.0, { rot: -15 });
    P('holiday/present_C_white.gltf', halfW - 2.6, -halfD + 1.9, { rot: 50 });
    P('holiday/present_D_yellow.gltf', halfW - 0.7, -halfD + 4.2, { rot: 10 });
    P('holiday/present_sphere_A_red.gltf', -halfW + 1.2, -halfD + 1.2);
    P('holiday/lantern_decorated.gltf', halfW - 4.2, -halfD + 0.6);
    P('holiday/bell_decorated.gltf', -halfW + 2.4, -halfD + 0.6);
    P('holiday/gingerbread_house_decorated.gltf', -halfW + 0.9, halfD - 2.5, { rot: 90 });
    P('holiday/chair_large_red.gltf', -halfW + 0.8, 0, { rot: 90 });
    P('holiday/carpet_round_large.gltf', -halfW + 2.2, 0, { y: 0.02 });
    P('holiday/snowman_A.gltf', -halfW + 0.8, halfD - 5, { rot: 60 });
    P('holiday/wreath.gltf', -6, wallZ + 0.3, { y: 1.0 });
  },

  // --- Mazmorra (sala nueva) ---
  storage(P, halfW, halfD) {
    const stuff = ['dungeon/barrel_large.gltf', 'dungeon/keg.gltf', 'dungeon/crates_stacked.gltf', 'dungeon/barrel_small_stack.gltf',
      'dungeon/box_stacked.gltf', 'medieval/crate_A_big.gltf'];
    let n = 0;
    for (let x = -halfW + 0.8; x < halfW - 0.5; x += 1.5) {
      if (Math.abs(x) < DOOR_HALF_WIDTH + 0.8) continue;
      P(stuff[n++ % stuff.length], x, -halfD + 0.7, { rot: n * 33 });
    }
    for (let z = -halfD + 2.2; z < halfD - 1; z += 1.8) P(stuff[n++ % stuff.length], -halfW + 0.7, z, { rot: n * 51 });
    P('dungeon/bottle_A_brown.gltf', -halfW + 1.6, 1, { rot: 20 });
  },

  // --- Bosque de las setas ---
  glade(P, halfW, halfD) {
    P('resource/Wood_Log_Stack.gltf', -halfW + 1, -halfD + 1.2, { rot: 90 });
    P('resource/Wood_Log_A.gltf', -halfW + 0.9, 1.5, { rot: 10 });
    P('forest/Tree_Bare_1_A_Color1.gltf', halfW - 1.4, -halfD + 1.2, { scale: 1.2 });
    P('forest/Rock_2_C_Color1.gltf', -halfW + 1, halfD - 2.5);
    P('forest/Bush_2_C_Color1.gltf', halfW - 4, -halfD + 0.8);
    P('forest/Bush_1_A_Color1.gltf', -halfW + 0.8, -2.2);
  },
  mushrooms(P, halfW, halfD) {
    // No hay setas en los packs: calabazas teñidas de rojo con «tapa» blanca hacen de setas gordas.
    const caps = ['halloween/pumpkin_orange.gltf', 'halloween/pumpkin_orange_small.gltf'];
    let n = 0;
    for (let x = -halfW + 1; x < halfW - 0.5; x += 1.7) {
      if (Math.abs(x) < DOOR_HALF_WIDTH + 0.8) continue;
      P(caps[n++ % 2], x, -halfD + 0.8, { rot: n * 40, tint: '#ff6a6a', scale: 1 + (n % 3) * 0.25 });
    }
    for (let z = -halfD + 2.5; z < halfD - 1; z += 2.2) P(caps[n++ % 2], -halfW + 0.8, z, { rot: n * 40, tint: '#ff6a6a' });
    P('forest/Tree_4_A_Color1.gltf', -halfW + 1.3, -halfD + 1.3, { scale: 1.3 });
  },
  camp_ruins(P, halfW, halfD) {
    P('medieval/tent.gltf', -halfW + 1.8, -halfD + 2, { scale: 2.6, rot: 45 });
    P('medieval/wheelbarrow.gltf', halfW - 2.2, -halfD + 0.9, { scale: 2.2, rot: 20 });
    P('medieval/sack.gltf', -halfW + 0.8, 1, { scale: 2 });
    P('medieval/weaponrack.gltf', -halfW + 0.7, 3, { scale: 2.2, rot: 90 });
    P('resource/Wood_Log_A.gltf', -halfW + 3.5, -halfD + 0.8, { rot: 80 });
    P('halloween/bone_A.gltf', -halfW + 1.5, halfD - 2, { rot: 30 });
    P('halloween/ribcage.gltf', halfW - 5, -halfD + 0.9, { rot: 10 });
  },

  // --- Cementerio (sala nueva) ---
  mausoleum(P, halfW, halfD) {
    P('halloween/crypt.gltf', -halfW + 1.8, -halfD + 1.8, { rot: 45, scale: 1.2 });
    P('halloween/crypt.gltf', halfW - 2, -halfD + 1.6, { rot: -20 });
    P('halloween/coffin.gltf', -halfW + 0.8, 1, { rot: 90 });
    P('halloween/coffin_decorated.gltf', -halfW + 0.8, 3.4, { rot: 90 });
    P('halloween/pillar.gltf', -halfW + 0.7, -1.5);
    P('halloween/shrine_candles.gltf', -halfW + 4.5, -halfD + 0.7);
    P('halloween/candle_triple.gltf', halfW - 4.5, -halfD + 0.6);
    P('halloween/lantern_standing.gltf', -halfW + 0.7, halfD - 2);
  },

  // --- Montañas nevadas ---
  snowfield(P, halfW, halfD) {
    P('forest/Rock_2_C_Color1.gltf', -halfW + 1, -halfD + 1.2, { scale: 1.4, tint: '#e8eef8' });
    P('forest/Rock_3_E_Color1.gltf', halfW - 2, -halfD + 1, { tint: '#e8eef8' });
    P('holiday/snowball_pile.gltf', -halfW + 0.9, 1);
    P('holiday/snowball_pile.gltf', -halfW + 0.8, halfD - 2.5);
    P('holiday/christmas_tree.gltf', -halfW + 1.2, -2.5, { scale: 1.2 });
    P('holiday/hot_chocolate_decorated.gltf', halfW - 4.4, -halfD + 0.6);
  },
  snowmen(P, halfW, halfD) {
    const men = ['holiday/snowman_A.gltf', 'holiday/snowman_B.gltf'];
    let n = 0;
    for (let x = -halfW + 1.2; x < halfW - 0.5; x += 2.2) {
      if (Math.abs(x) < DOOR_HALF_WIDTH + 0.8) continue;
      P(men[n++ % 2], x, -halfD + 0.8, { rot: 160 + n * 15 });
    }
    for (let z = -halfD + 3; z < halfD - 1; z += 2.6) P(men[n++ % 2], -halfW + 0.8, z, { rot: 90 + n * 10 });
    P('holiday/snowball_cannon.gltf', halfW - 1.4, -halfD + 2.6, { rot: -120 });
  },
  slopes(P, halfW, halfD) {
    for (let x = -halfW + 1.2; x < halfW - 0.5; x += 2.4) {
      if (Math.abs(x) < DOOR_HALF_WIDTH + 1) continue;
      P('holiday/christmas_tree.gltf', x, -halfD + 0.9, { scale: 0.9 + ((x * 7) % 3 + 3) % 3 * 0.15 });
    }
    P('holiday/lantern_decorated.gltf', -halfW + 0.8, 0);
    P('holiday/present_E_blue.gltf', -halfW + 0.8, 2, { rot: 25 });
    P('holiday/snowball_pile.gltf', -halfW + 0.9, halfD - 2);
  },

  // --- Pueblo en fiestas ---
  // --- La Hoguera: fuego en el centro, tienda de campaña y el puesto del mercader ---
  camp(P, halfW, halfD, wallZ, wallX, { light, flame }) {
    for (const r of [0, 60, 120]) P('resource/Wood_Log_A.gltf', 0, 0, { rot: r, scale: 0.8 });
    for (let r = 0; r < 8; r++) {
      const a = (r / 8) * Math.PI * 2;
      P('forest/Rock_1_A_Color1.gltf', Math.cos(a) * 0.95, Math.sin(a) * 0.95, { scale: 0.4, rot: r * 45 });
    }
    flame(0, 0.1, 0, 1.5);
    light(0, 1.8, 0, '#ff9a40', 14);
    // Troncos para sentarse alrededor del fuego.
    for (const [x, z, r] of [[-2.2, 0.3, 90], [2.2, -0.2, 90], [0.3, -2, 0]]) P('resource/Wood_Log_B.gltf', x, z, { rot: r });
    // Tienda de campaña y el puesto del mercader, con su cofre y sus sacos.
    P('medieval/tent.gltf', -halfW + 1.5, -halfD + 1.4, { scale: 2.4, rot: 40 });
    P('medieval/building_market_red.gltf', halfW - 1.4, -halfD + 1.5, { scale: 2.4, rot: -30 });
    P('dungeon/chest_gold.gltf', halfW - 1, 0.4, { rot: -90 });
    P('medieval/sack.gltf', halfW - 0.8, 1.5, { scale: 2 });
    P('resource/Wood_Log_Stack.gltf', -halfW + 0.9, 1.2, { rot: 90 });
  },

  // --- El Fin de Año: trono rojo al fondo, alfombra y fiesta ---
  throne(P, halfW, halfD, wallZ, wallX, { light }) {
    P('holiday/chair_large_red.gltf', 0, -halfD + 1.2, { scale: 2.4 });
    P('furniture/rug_rectangle_stripes_A.gltf', 0, -halfD + 4, { y: 0.02, scale: 2.4, rot: 90 });
    for (const x of [-4, 4]) {
      P('dungeon/pillar_decorated.gltf', x, -halfD + 1);
      light(x, 2, -halfD + 1.6, '#ff6040', 7);
    }
    P('holiday/christmas_tree_decorated.gltf', halfW - 1.6, -halfD + 1.4);
    P('holiday/bell_decorated.gltf', -halfW + 1.4, -halfD + 0.8, { scale: 1.6 });
    P('holiday/present_A_red.gltf', halfW - 3, -halfD + 0.8);
    P('holiday/present_B_yellow.gltf', -halfW + 0.8, 2);
    for (let x = -halfW + 2; x < halfW - 1; x += 3) if (Math.abs(x) > 2.4) P('dungeon/banner_triple_red.gltf', x, wallZ + 0.05);
  },
};
