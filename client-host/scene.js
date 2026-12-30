// Escena 3D: cámara isométrica ortográfica, luz y sala de mazmorra provisional.
import * as THREE from 'three';
import { canvasTexture, LIENZO } from './lienzo.js';
import { suelo, materialSuelo } from './suelos.js';
import { MAZMORRA, materialMazmorra } from './mazmorra.js';
import { materialPueblo, materialFiesta, Guirnalda, PUEBLO } from './pueblo.js';
import { HOGUERA } from './hoguera.js';
import { pintarJefe } from './jefes.js';
import { adornar, muestraHalo } from './adornos.js';
import { Turno, avanza } from './turnos.js';
import { montarArena, muestrasArena, dadoDe, FOSO } from './arenas.js';
import { NIEVE } from './nieve.js';
import { BOSQUE } from './bosque.js';
import { CEMENTERIO } from './cementerio.js';
import { CASTILLO } from './castillo.js';
import { discard, share } from './limpiar.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import './portero.js';
import './champinon.js';
import './archimaga.js';
import './yeti.js';
import { muestraPista } from './belcebu.js';
import './tragauvas.js';
import { mueveFinal, muestrasFinal, actoFinal } from './final.js';
import { orlaBodega } from './jefes.js';
import { CAMERA_YAW_DEG, DOOR_HALF_WIDTH, roomCenterZ } from '/shared/config.js';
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
    zona: MAZMORRA,   // suelo pintado y decorado propios (mazmorra.js); lo monta buildZona
    floor: 'dungeon/floor_tile_large.gltf', gate: 'dungeon/wall_gated.gltf',
    corner: 'dungeon/pillar.gltf', cornerScale: 1, lights: 'torch',
    bg: '#141018', sky: '#aeb4ec', ground: '#33243a', hemiI: 1.15, sun: '#ffe2b8', sunI: 1.45,
    terrain: '#4a4048',   // roca de la montaña donde está excavada la mazmorra
    // Fuera, al este: piedras y huesos bajos, para no tapar a nadie.
    outside: ['halloween/bone_A.gltf'], outsideN: 3,
    ambient: 'dust',
  },
  // Cementerio en el bosque, de noche: valla, tierra, árboles fuera y farolillos.
  graveyard: {
    zona: CEMENTERIO,   // suelo pintado y decorado propios (cementerio.js); lo monta buildZona
    floor: 'dungeon/floor_dirt_large.gltf', wall: () => 'halloween/fence.gltf', gate: 'halloween/fence_gate.gltf',
    corner: 'halloween/fence_pillar.gltf', near: 'halloween/fence_pillar.gltf', lights: 'lantern',
    bg: '#0b1020', sky: '#9fb2ff', ground: '#1a1a2a', hemiI: 1.15, sun: '#c2e0e8', sunI: 1.55,
    terrain: '#465f4a',   // hierba de noche
    outside: ['forest/Grass_1_A_Color1.gltf', 'forest/Grass_2_B_Color1.gltf', 'forest/Bush_1_A_Color1.gltf',
      'forest/Rock_1_A_Color1.gltf', 'halloween/pumpkin_orange_small.gltf', 'halloween/gravemarker_A.gltf'],
    floorAlt: ['dungeon/floor_dirt_large_rocky.gltf'],
    fill: 1.15,
    grade: { shade: [0.86, 0.98, 1.16], light: [1.03, 1.02, 0.98], clouds: 0.1 },
    floorTint: '#9cc08f',   // tierra con musgo, para que no parezca baldosa gris
    clutter: ['forest/Grass_1_A_Color1.gltf', 'forest/Grass_2_B_Color1.gltf', 'halloween/bone_B.gltf',
      'halloween/candle_melted.gltf', 'halloween/pumpkin_orange_small.gltf', 'halloween/skull.gltf'],
    ambient: 'fireflies',
  },
  // Castillo en fiesta: suelo de madera, ventanales y estandartes de colores.
  castle: {
    zona: CASTILLO, cornerScale: 0.9,   // suelo pintado y decorado propios (castillo.js)
    floor: 'dungeon/floor_wood_large.gltf',
    wall: (i) => (i % 2 ? 'dungeon/wall_window_open.gltf' : 'dungeon/wall.gltf'),
    gate: 'dungeon/wall_gated.gltf', corner: 'dungeon/pillar_decorated.gltf', near: 'dungeon/column.gltf', lights: 'torch',
    bg: '#1c0f14', sky: '#ffe0c0', ground: '#3a2028', hemiI: 1.1, sun: '#ffe6cc', sunI: 1.5,
    terrain: '#dfe6f0',   // patio del castillo nevado (es Nochevieja)
    outside: ['holiday/snowball_pile.gltf'], outsideN: 0,   // la galería del este la llena adornos.js
    floorChecker: 'dungeon/floor_wood_large_dark.gltf',   // tablero de madera clara y oscura
    clutter: ['holiday/present_A_red.gltf', 'holiday/present_B_green.gltf', 'holiday/present_B_yellow.gltf',
      'holiday/candycane_small.gltf', 'dungeon/plate_small.gltf', 'dungeon/coin_stack_small.gltf'],
    ambient: 'snow',
  },
  // Bosque de día: hierba y sendero pintados, empalizada, arroyo y árboles.
  forest: {
    zona: BOSQUE,   // suelo pintado y decorado propios (bosque.js); lo monta buildZona
    floor: 'dungeon/floor_dirt_large.gltf', gate: 'halloween/fence_gate.gltf', corner: 'halloween/fence_pillar.gltf', lights: 'lantern',
    bg: '#6f9fc4', sky: '#fff0d0', ground: '#3d5a2c', hemiI: 1.1, sun: '#ffe2a8', sunI: 1.85,
    terrain: '#4f8a3c',
    // Fuera, al este.
    outside: ['forest/Grass_1_A_Color1.gltf', 'forest/Grass_2_B_Color1.gltf', 'forest/Bush_1_A_Color1.gltf',
      'forest/Rock_1_A_Color1.gltf', 'resource/Wood_Log_A.gltf'],
    floorTint: '#c0ea84', floorBoost: 1.3,
    grade: { shade: [0.9, 1.0, 1.06], light: [1.08, 1.03, 0.9], clouds: 0.16 },
    ambient: 'fireflies',
  },
  // Montañas nevadas al atardecer: nieve azulada, hielo y ventanas doradas.
  snow: {
    zona: NIEVE,   // suelo pintado y decorado propios (nieve.js); lo monta buildZona
    floor: 'dungeon/floor_dirt_large.gltf', wall: () => 'halloween/fence.gltf', gate: 'halloween/fence_gate.gltf',
    corner: 'halloween/fence_pillar.gltf', near: 'halloween/fence_pillar.gltf', lights: 'lantern',
    bg: '#56648e', sky: '#c4d2fa', ground: '#5c6a96', hemiI: 1.05, sun: '#ffd9b4', sunI: 1.4,
    terrain: '#b4c5e4',
    outside: ['holiday/snowball_pile.gltf'], outsideN: 2,
    floorAlt: ['dungeon/floor_dirt_large_rocky.gltf'],
    floorTint: '#dcebff', floorBoost: 2.5,   // la baldosa de tierra es gris: se aclara para que parezca nieve pisada
    grade: { shade: [0.85, 0.94, 1.18], light: [1.08, 1.01, 0.93], clouds: 0.1 },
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
    outsideN: 3,   // fuera, al este: algún arbusto; lo demás lo pone adornos.js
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
  zona: HOGUERA,
  floor: 'dungeon/floor_dirt_large.gltf', wall: () => 'resource/Wood_Log_A.gltf', gate: 'halloween/fence_gate.gltf',
  corner: 'forest/Rock_1_A_Color1.gltf', near: 'forest/Rock_3_E_Color1.gltf', lights: 'lantern',
  bg: '#070814', sky: '#6a7ab0', ground: '#2a2030', hemiI: 1.15, sun: '#98a4dc', sunI: 1.15,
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
  // El último descanso: el cielo violeta del final ya se está tragando el campamento.
  ...(ROOMS[k]?.kind === 'camp' && ROOMS[k + 1]?.kind === 'boss' ? { bg: '#150a2c', sky: '#a88af0', sun: '#b490ff', terrain: '#221a42', ambient: 'embers' } : {}),
  ...(ROOMS[k]?.kind === 'boss' ? { ...bossLookOf(k).light, fill: 1.5, ...(k === ROOMS.length - 1 ? ACTOS[actoFinal()] : {}) } : {}) });
// La luz del jefe final cambia con su forma: dorado, violeta y blanco dorado (final.js).
const ACTOS = [{ sky: '#ffe6c4', sun: '#ffdca4', sunI: 1.12, ambient: 'gold' }, { sky: '#cdb4ff', sun: '#d8b8ff', sunI: 1, ambient: 'astral' }, { sky: '#fff0d0', sun: '#fff6e0', sunI: 1.3, hemiI: 0.72, ambient: 'gold' }];
export const ambientOf = (k) => ambienceOf(k).ambient;

// dim: multiplica la luz general (1 normal; menos en el apagón de los eventos sorpresa).
export function ensureRooms(scene, current, doorOpen, dim = 1) {
  avanza();
  const nada = !rooms.size;   // al abrir la pantalla se monta todo de golpe: nadie está jugando aún
  // Con la reja abierta se va montando ya la de después, para que al cruzar no quede trabajo.
  const ultima = current + (doorOpen ? 2 : 1);
  for (let k = current; k <= ultima; k++) {
    if (k < ROOMS.length && !rooms.has(k)) {
      const group = new THREE.Group();
      group.position.z = roomCenterZ(k);
      scene.add(group);
      const room = { group, gate: [] };
      room.turno = new Turno(nada || k === current, () => !room.gone);
      group.visible = room.turno.urgente;   // si va a trocitos, aparece ya terminada
      rooms.set(k, room);
      buildRoom(room, k).catch((e) => { if (!room.gone) console.warn('No se pudo montar la sala', k, e); }).then(() => { group.visible = true; });
    }
  }
  for (const [k, room] of rooms) {
    // Han llegado antes de que estuviera lista: se acaba del tirón y se ve ya.
    if (k === current && !room.turno.urgente) { room.turno.urgente = true; room.group.visible = true; }
    // También las de delante que sobran al volver atrás (reintentar, partida nueva).
    if (k < current - 1 || k > ultima) { room.gone = true; soltarSuelos(room); discard(room.group); releaseLights(room); rooms.delete(k); refreshShadows(); }
    // Reja de la sala actual: abierta cuando se limpia (las salas ya pasadas, siempre abiertas).
    const open = k < current || (k === current && doorOpen);
    for (const g of room.gate) if (g.visible === open) { g.visible = !open; refreshShadows(); }
  }
  setAmbience(scene, ambienceOf(current), dim);
  // En la plaza final el terreno se hunde y deja ver el vacío.
  { const G = scene.userData.ground, y = rooms.get(current)?.vacio ? -12.5 : -0.3; if (G) G.position.y = nada ? y : G.position.y + (y - G.position.y) * 0.12; }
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
    const { width, depth, round } = exists ? roomDims(k) : { width: 0, depth: 0 };
    const claro = ROOMS[k]?.kind === 'camp' ? 3 : 0;   // el campamento sobresale de la zona por la que se anda
    U.rooms.value[i].set(0, roomCenterZ(k), width / 2 + claro, round ? vistaDe(k).luz ?? 3 : depth / 2 + claro * 0.7);   // redonda: el último es el margen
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

// Largo del pasillo entre la sala k y la siguiente.
const pasilloNorte = (k) => roomCenterZ(k) - roomDims(k).depth / 2 - roomCenterZ(k + 1) - roomDims(k + 1).depth / 2;
// Encuadre propio de una sala: `zoom` (menos de 1 aleja) y `sube` (cuánto mira hacia el fondo, para que quepa lo alto).
const VISTAS = { 3: { zoom: 0.84, sube: 3.6, luz: 6 }, 8: { zoom: 0.83, sube: 4.3, luz: 6 }, 13: { zoom: 0.83, sube: 4.3, luz: 6 }, 18: { zoom: 0.83, sube: 4.3, luz: 6 }, 23: { zoom: 0.82, sube: 4.5, luz: 6 }, 28: { zoom: 0.76, sube: 4.9, luz: 7 }, 29: { zoom: 1, sube: 1.2 }, 30: { zoom: 0.72, sube: 5.2, luz: 12 } };   // `luz`: hasta dónde llega la claridad más allá del foso
export const vistaDe = (k) => VISTAS[k] ?? { zoom: 1, sube: 0 };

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
    vertexShader: 'uniform float r1; varying vec2 vP; void main() { vP = (uv * 2.0 - 1.0) * (r1 - 0.2); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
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
  new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), materialMazmorra()),
  ...muestrasArena(), muestraHalo(), muestraPista(), ...muestrasFinal(),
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
  if (mueveFinal(time)) refreshShadows();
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
  if (kind !== 'camp') room.group.add(base);   // el campamento no es un rectángulo

  // Zonas con suelo y decorado propios.
  if (B.zona) {
    await buildZona(room, k, { P, jobs, rand, halfW, halfD, hasNext, theme, B });
    await Promise.all(jobs);
    await mergeStatic(room);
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
    const gapN = pasilloNorte(k), X = DOOR_HALF_WIDTH;
    room.group.add(suelo({ x0: -X, z0: -halfD - gapN, x1: X, z1: -halfD }, rand, (p) => { biomeOf(k + 1).zona.calle(p, -X, p.z0, 2 * X, gapN); p.grano(); }));
  } else if (hasNext) {
    const nextFloor = biomeOf(k + 1).floor;
    const gapN = pasilloNorte(k);   // largo del pasillo al norte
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
      const gapS = pasilloNorte(Math.max(0, k - 1));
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
  await mergeStatic(room);
}

// Pinta un trozo de suelo, cada uno en su fotograma, y lo manda ya a la gráfica.
async function ponSuelo(room, caja, rand, dibuja) {
  await room.turno.cede();
  const m = suelo(caja, rand, dibuja);
  room.group.add(m);
  if (room.turno.urgente) return;
  for (const t of m.userData.texturas) { await room.turno.cede(); R.initTexture(t); }
}

// Salas de una zona con suelo pintado y decorado propios (B.zona, ver PUEBLO en pueblo.js).
async function buildZona(room, k, { P, jobs, rand, halfW, halfD, hasNext, theme, B }) {
  const add = (o) => room.group.add(o);
  // La calle de fuera llega hasta la sala siguiente, salvo si es la del jefe (allí empieza su foso).
  const gapN = hasNext ? pasilloNorte(k) : 0;
  const norte = hasNext && ROOMS[k + 1].kind !== 'boss' && ROOMS[k].kind !== 'camp';   // la Hoguera es más estrecha: solo el pasillo
  const X = DOOR_HALF_WIDTH, oeste = -halfW - 5.5;
  const acto = ROOMS[k].act;
  if (B.zona.caja) await ponSuelo(room, B.zona.caja(halfW, halfD), rand, (p) => { B.zona.pintar(p, halfW, halfD, theme, acto); p.grano(); B.zona.recortar(p); });   // el campamento: un claro sin bordes rectos
  else await ponSuelo(room, { x0: oeste, z0: -halfD - (norte ? gapN : 0), x1: halfW, z1: halfD }, rand, (p) => {
    B.zona.calle(p, oeste, -halfD, -halfW - oeste, 2 * halfD);
    if (norte) B.zona.calle(p, oeste, p.z0, halfW - oeste, gapN);
    B.zona.pintar(p, halfW, halfD, theme);
    p.grano();
    p.deshilachar(oeste, p.z0, halfD, 1.3);
  });
  // Hacia el jefe o desde la Hoguera, solo el pasillo: un lienzo ancho y vacío taparía el suelo de la sala vecina.
  const pasillo = !norte && hasNext && !B.zona.salida && biomeOf(k + 1).zona;
  const largo = ROOMS[k + 1]?.kind === 'boss' ? 2.6 : gapN;   // la plaza final trae su propio paseo
  if (B.zona.salida) await ponSuelo(room, { x0: -X - 1.2, z0: -halfD - largo, x1: X + 1.2, z1: -halfD + 0.9, y: 0.012 }, rand, (p) => B.zona.salida(p, acto, ROOMS[k + 1]?.kind === 'boss' ? null : biomeOf(k + 1).zona));
  if (pasillo) await ponSuelo(room, { x0: -X, z0: -halfD - gapN, x1: X, z1: -halfD }, rand, (p) => { pasillo.calle(p, -X, p.z0, 2 * X, gapN); p.grano(); });
  if (B.zona.fuera) {   // terreno propio también al este y, en la primera sala de la zona, al sur
    await ponSuelo(room, { x0: halfW - 0.1, z0: -halfD - (norte ? gapN : 0), x1: halfW + 9, z1: halfD, y: -0.02 }, rand, (p) => { B.zona.fuera(p, theme); p.grano(); });
    if (k === 0 || biomeOf(k - 1).zona !== B.zona) await ponSuelo(room, { x0: oeste, z0: halfD - 0.1, x1: halfW + 9, z1: halfD + 10, y: -0.02 }, rand, (p) => { B.zona.fuera(p, theme); p.grano(); p.deshilachar(oeste, p.z0, p.z1, 1.6); p.deshilacharSur(1.8); });
  }
  // Reja al norte entre dos pilares.
  if (hasNext) {
    for (const x of [-1, 1]) jobs.push(place(room, B.gate, x, -halfD - 0.25).then((o) => o && room.gate.push(o)));
    for (const x of [-X - 0.25, X + 0.25]) P(B.corner, x, -halfD - 0.25, { scale: B.cornerScale ?? 1.5 });
  }
  const guirnalda = new Guirnalda();
  const t = {
    P, add, rand, halfW, halfD, norte, tema: theme, guirnalda, acto, largo,
    light: (x, y, z, color, base) => addTorchLight(room, x, y, z, color, base),
    flame: (x, y, z, s, colores) => makeFlame(room, x, y, z, s, colores),
    time: fxTime,   // reloj para materiales propios que se mueven
    turno: room.turno,
    agua: (r, color = '#3b8fc0', brillo = '#d8f4ff') => moatMaterial(color, brillo, -r * 0.3, r * 1.6),
  };
  await room.turno.cede();
  await B.zona.montar(t);
  await room.turno.cede();
  const adornada = await adornar(t);   // segunda capa (adornos.js); el pueblo no la lleva
  if (guirnalda.pos.length) add(guirnalda.malla(fiestaMat()));
  // Cosas bajas al este, para que el terreno no quede vacío.
  for (let n = 0; n < (B.outsideN ?? (adornada ? 6 : 12)); n++) {
    P(B.outside[Math.floor(rand() * B.outside.length)], halfW + 1.3 + rand() * (adornada ? 1.2 : 5), -halfD + rand() * 2 * halfD, { rot: rand() * 360, scale: 0.9 + rand() * 0.6 });
  }
}

// Sala del jefe: redonda, rodeada de un foso (lava, ciénaga, agua helada…). El servidor usa el mismo círculo
// (BOSS_ARENA en shared/config.js). Aquí van los colores y la luz de cada una, por acto (0-5, y 6 = jefazo final);
// el suelo está en jefes.js y todo lo que va de pie, en arenas.js.
// Ojo: nada rojo en el suelo de dentro (el rojo avisa de las zonas de peligro).
const BOSS_LOOKS = [
  { // 1. Huesitos, el portero de la mazmorra: lava clásica.
    moat: '#ff4a0c', glow: '#ffb030', disc: '#33242a', flame: ['#ff6a18', '#ffe070'], rune: '#ffcc55',
    light: { bg: '#140608', sky: '#ffc8b8', sun: '#ffbfac', sunI: 1.05, hemiI: 0.42, ambient: 'forja' },
  },
  { // 2. Rey Champiñón: ciénaga tóxica verde en el corazón del bosque.
    moat: '#46b81e', glow: '#c8ff50', disc: '#3a4a2a', flame: ['#7cff3a', '#e8ffa0'], rune: '#d8ff70',
    light: { bg: '#07120a', terrain: '#2c3a2a', sky: '#eef2e2', sun: '#fff0d0', sunI: 1.15, hemiI: 0.6, ambient: 'dominio' },
  },
  { // 3. La Archimaga de las Campanadas: torre de magia morada con campanas.
    moat: '#7a2cff', glow: '#d0a0ff', disc: '#2e2640', flame: ['#a04aff', '#f0d0ff'], rune: '#c8a0ff',
    light: { bg: '#0c0618', terrain: '#2c2a48', sky: '#dcdcff', sun: '#f2e4ff', sunI: 1.1, hemiI: 0.6, ambient: 'astral' },
  },
  { // 4. El Yeti Cuñado: cueva de hielo con agua helada.
    moat: '#2aa8ff', glow: '#d0f4ff', disc: '#8ea8b8', flame: ['#40c8ff', '#e8fcff'], rune: '#a8f0ff',
    light: { bg: '#081420', terrain: '#a9bdd4', sky: '#e4eefa', sun: '#f0f4ff', sunI: 1.25, hemiI: 0.72, ambient: 'ventisca' },
  },
  { // 5. Belcebú del Cotillón: el escenario de la verbena, con pista de baile y foso de fuego rosa.
    moat: '#ff2a9a', glow: '#ffb0e0', disc: '#2a2030', flame: ['#ff40c0', '#fff0a0'], rune: '#ffe066',
    light: { bg: '#14061a', terrain: '#7a5a86', sky: '#f0dcf8', sun: '#ffe4f4', sunI: 1.05, hemiI: 0.62, ambient: 'verbena' },
  },
  { // 6. Tragauvas, la dragona: su despensa, rodeada de un río de mosto morado.
    moat: '#6e1650', glow: '#c25a9c', disc: '#3a2a22', flame: ['#ff8a20', '#ffe070'], rune: '#ffcc55',
    light: { bg: '#120810', terrain: '#80605a', sky: '#ffe2cc', sun: '#ffdcb8', sunI: 1.1, hemiI: 0.62, ambient: 'bodega' },
  },
  { // 7. El Último Hueso: el salón de Fin de Año al borde del abismo, todo oro y campanas.
    moat: '#1a0a30', glow: '#9a60ff', disc: '#2a2430', flame: ['#ffd040', '#fffbe0'], rune: '#ffe680',
    light: { terrain: '#241c38', bg: '#06040c', sky: '#ffeecc', sun: '#ffe6bc', sunI: 1.08, hemiI: 0.55, ambient: 'gold' },
  },
];
const bossLookOf = (k) => BOSS_LOOKS[Math.min(ROOMS[k]?.act ?? 0, BOSS_LOOKS.length - 1)];

async function buildBossRoom(room, k) {
  const L = bossLookOf(k), n = BOSS_LOOKS.indexOf(L);
  const R = roomDims(k).width / 2;
  const hasNext = k + 1 < ROOMS.length;
  const jobs = [];
  let seed = 11 + k * 37;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const P = (file, x, z, opts) => jobs.push(place(room, file, x, z, opts));
  const add = (o) => { o.userData.noMerge ??= false; room.group.add(o); return o; };

  const vuelo = n === 5 ? 2.5 : [1, 3, 4].includes(n) ? 1.5 : 0.1;   // las arenas del Champiñón, del Yeti y de Belcebú sobresalen del círculo (orla, en jefes.js)
  // Foso alrededor: brilla y fluye (moatMaterial).
  const foso = n === 6 ? new THREE.Mesh() : add(new THREE.Mesh(new THREE.RingGeometry(R - 0.3, R + FOSO + 0.7, 72), moatMaterial(L.moat, L.glow, R, R + FOSO + 0.9)));
  if (n === 6) room.vacio = true;   // la plaza final flota: no lleva foso
  if (n === 5) { const q = foso.geometry.attributes.position; for (let i = 0; i < q.count; i++) { const r = Math.hypot(q.getX(i), q.getY(i)), e = 1 + orlaBodega(Math.atan2(-q.getY(i), q.getX(i))) / r; q.setXY(i, q.getX(i) * e, q.getY(i) * e); } }   // el foso sigue la forma del salón
  foso.rotation.x = -Math.PI / 2; foso.position.y = -0.04; foso.userData.noMerge = true;
  await ponSuelo(room, { x0: -R - vuelo, z0: -R - vuelo, x1: R + vuelo, z1: R + vuelo }, rand, (p) => pintarJefe(p, R, n, L.disc));
  // Camino hasta la sala siguiente, y la reja al norte entre dos pilares.
  if (hasNext) {
    const gapN = pasilloNorte(k), X = DOOR_HALF_WIDTH;
    await ponSuelo(room, { x0: -X, z0: -R - gapN, x1: X, z1: -R - FOSO - 0.3, y: 0.02 }, rand, (p) => { biomeOf(k + 1).zona.calle(p, -X, p.z0, 2 * X, gapN); p.grano(); });
    const B = biomeOf(k);
    for (const x of [-1, 1]) jobs.push(place(room, B.gate, x, -R - 0.3).then((o) => o && room.gate.push(o)));
    for (const x of [-X - 0.3, X + 0.3]) P(B.corner, x, -R - 0.3, { scale: B.cornerScale ?? 1.5 });
  }
  await room.turno.cede();
  await montarArena({
    turno: room.turno, P, add, rand, R, hasNext, L, time: fxTime, fiesta: fiestaMat(),
    light: (x, y, z, color, base) => addTorchLight(room, x, y, z, color, base),
    flame: (x, y, z, s, colores) => makeFlame(room, x, y, z, s, colores),
  }, n);
  // Círculo de runas en el centro, del color del jefe (nunca rojo). Cada jefe tiene su dibujo.
  const runeMat = new THREE.MeshBasicMaterial({ color: L.rune, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending });
  (room.runes ??= []).push(runeMat);
  const rune = (geo, x, z, rotZ = 0) => {
    const m = new THREE.Mesh(geo, runeMat);
    m.rotation.set(-Math.PI / 2, 0, rotZ);
    m.position.set(x, 0.04, z);
    m.userData.noMerge = true;
    add(m);
  };
  for (const [r0, r1] of n === 1 ? [[5.05, 5.17]] : n === 3 ? [[5.7, 5.8]] : [[5.6, 5.85], [4.2, 4.34]]) {
    const geo = new THREE.RingGeometry(r0, r1, 72), q = geo.attributes.position;
    if (n === 1) for (let i = 0; i < q.count; i++) { const a = Math.atan2(q.getY(i), q.getX(i)), k = 1 + 0.08 * Math.sin(-a * 3 + 1) + 0.025 * Math.sin(a * 7); q.setXY(i, q.getX(i) * k, q.getY(i) * k); }   // corro de brujas, no círculo
    if (n === 3) for (let i = 0; i < q.count; i++) { const a = Math.atan2(q.getY(i), q.getX(i)), k = 1 + 0.035 * Math.sin(a * 9) + 0.03 * Math.sin(a * 16 + 1); q.setXY(i, q.getX(i) * k, q.getY(i) * k); }   // grieta que brilla
    rune(geo, 0, 0);
  }
  if (n === 2) {   // la Archimaga: doce luces, una por campanada, y su línea astral
    rune(new THREE.RingGeometry(7.96, 8.04, 72), 0, 0);
    for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12) * Math.PI * 2; rune(new THREE.CircleGeometry(0.42, 4), Math.cos(a) * 8, Math.sin(a) * 8, -a); }
  }
  const dado = dadoDe(n);   // [puntas, salto]
  if (dado) for (let i = 0; i < dado[0]; i++) {
    const a0 = (i / dado[0]) * Math.PI * 2 - Math.PI * 0.75, a1 = a0 + (dado[1] / dado[0]) * Math.PI * 2;
    const x0 = Math.cos(a0) * 4.2, z0 = Math.sin(a0) * 4.2, x1 = Math.cos(a1) * 4.2, z1 = Math.sin(a1) * 4.2;
    rune(new THREE.PlaneGeometry(Math.hypot(x1 - x0, z1 - z0), 0.1), (x0 + x1) / 2, (z0 + z1) / 2, -Math.atan2(z1 - z0, x1 - x0));
  }
  await Promise.all(jobs);
  await mergeStatic(room);
}

// Junta todas las piezas quietas de la sala en unas pocas mallas (una por material):
// de ~800 llamadas de dibujo a unas decenas. La reja queda aparte porque se abre.
async function mergeStatic(room) {
  await room.turno.cede();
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
    if (room.turno.tarde()) await room.turno.cede();
  }
  const juntas = [];
  for (const { mat, geos } of byKey.values()) {
    const merged = mergeGeometries(geos, false);
    geos.forEach((g) => g.dispose());
    if (room.turno.tarde()) await room.turno.cede();
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    juntas.push(mesh);
  }
  room.group.add(...juntas);
  for (const obj of drop) discard(obj);   // sus piezas propias ya van en la malla junta
  refreshShadows();
}

// Decoración de cada tipo de sala, pegada a los muros del fondo y del oeste.
const THEMES = {
  boss(P, halfW, halfD) {
    P('dungeon/pillar_decorated.gltf', -halfW + 1.2, -halfD + 1.2);
    P('dungeon/pillar_decorated.gltf', halfW - 1.2, -halfD + 1.2);
    P('halloween/skull.gltf', -halfW + 2.6, -halfD + 0.6);
    P('halloween/bone_B.gltf', halfW - 3, -halfD + 1.4, { rot: 30 });
    P('halloween/post_skull.gltf', -halfW + 0.6, halfD - 2);
    P('dungeon/rubble_large.gltf', -halfW + 0.9, 1, { rot: 90 });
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
