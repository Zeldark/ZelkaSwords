// Escena 3D: cámara isométrica ortográfica, luz y sala de mazmorra provisional.
import * as THREE from 'three';
import { ARENA, CAMERA_YAW_DEG, ROOM_GAP, DOOR_HALF_WIDTH, roomCenterZ } from '/shared/config.js';
import { ROOMS } from '/shared/content.js';
import { loadProp } from './models.js';

// Escala de las piezas de la mazmorra (shared/models.json).
const DUNGEON_SCALE = await fetch('/shared/models.json').then((r) => r.json()).then((d) => d.scale.dungeon).catch(() => 0.5);

// Unidades del mundo que se ven en vertical. Ajusta para acercar o alejar la cámara.
const VIEW_HEIGHT = 20;
const FOCUS_SHIFT = 1;

export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;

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

  scene.add(new THREE.HemisphereLight('#ffe8d0', '#2a2030', 1.0));
  const sun = new THREE.DirectionalLight('#ffffff', 1.6);
  sun.position.set(10, 20, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20 });
  scene.add(sun);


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
  function follow(x, z, dt) {
    const k = 1 - Math.exp(-dt * 3);
    focus.x += (x - focus.x) * k;
    focus.z += (z - focus.z) * k;
    camera.position.copy(camOffset).add(focus);
  }

  return { renderer, scene, camera, follow };
}

// Salas de mazmorra con piezas KayKit. Cada sala es un THREE.Group colocado en roomCenterZ(k);
// se montan la actual y la siguiente, y se quitan las que quedan atrás.
// Ojo: los objetos son decoración; el servidor no los conoce, así que van pegados a los muros.
const rooms = new Map(); // índice -> { group, gate: [objetos de la reja] }

export function ensureRooms(scene, current, doorOpen) {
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
    if (k < current - 1) { scene.remove(room.group); rooms.delete(k); }
    // Reja de la sala actual: abierta cuando se limpia (las salas ya pasadas, siempre abiertas).
    const open = k < current || (k === current && doorOpen);
    for (const g of room.gate) g.visible = !open;
  }
}

// Pone una pieza dentro de la sala. x, z relativos al centro de la sala; rot en grados.
async function place(room, file, x, z, { rot = 0, y = 0, scale = 1 } = {}) {
  const obj = await loadProp(file);
  if (!obj) return null;
  obj.scale.setScalar(DUNGEON_SCALE * scale);
  obj.position.set(x, y, z);
  obj.rotation.y = (rot * Math.PI) / 180;
  room.group.add(obj);
  return obj;
}

// Antorcha con luz cálida que parpadea.
const torchLights = [];
export function updateTorches(time) {
  for (const [i, l] of torchLights.entries()) {
    if (!l.parent?.parent) continue; // sala ya quitada
    l.intensity = 6 + Math.sin(time * 9 + i * 1.7) * 2 + Math.sin(time * 23 + i) * 1.2;
  }
}

function addTorchLight(room, x, y, z) {
  const light = new THREE.PointLight('#ffad5c', 6, 8, 1.6);
  light.position.set(x, y, z);
  room.group.add(light);
  torchLights.push(light);
}

async function buildRoom(room, k) {
  const { width, depth } = ARENA;
  const tile = 4 * DUNGEON_SCALE;                 // las baldosas grandes miden 4x4
  const halfW = width / 2, halfD = depth / 2;
  const theme = ROOMS[k].theme;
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

  // Suelo
  for (let x = -halfW + tile / 2; x < halfW; x += tile) {
    for (let z = -halfD + tile / 2; z < halfD; z += tile) {
      P('dungeon/floor_tile_large.gltf', x, z, { rot: Math.floor(rand() * 4) * 90 });
    }
  }
  // Pasillo hacia la sala siguiente (al norte).
  if (k + 1 < ROOMS.length) {
    for (let z = -halfD - tile / 2; z > -halfD - ROOM_GAP; z -= tile) {
      for (let x = -DOOR_HALF_WIDTH + tile / 2; x < DOOR_HALF_WIDTH; x += tile) P('dungeon/floor_tile_large.gltf', x, z);
    }
  }

  // Muro norte con la reja en el centro, y muro oeste.
  const wallZ = -halfD - 0.25, wallX = -halfW - 0.25;
  for (let x = -halfW + tile / 2; x < halfW; x += tile) {
    const isGate = Math.abs(x) < DOOR_HALF_WIDTH && k + 1 < ROOMS.length;
    if (isGate) {
      jobs.push(place(room, 'dungeon/wall_gated.gltf', x, wallZ).then((o) => o && room.gate.push(o)));
    } else {
      P('dungeon/wall.gltf', x, wallZ);
    }
  }
  for (let z = -halfD + tile / 2; z < halfD; z += tile) P('dungeon/wall.gltf', wallX, z, { rot: 90 });
  P('dungeon/pillar.gltf', wallX, wallZ);
  if (k + 1 < ROOMS.length) {
    P('dungeon/pillar.gltf', -DOOR_HALF_WIDTH - 0.4, wallZ, { scale: 0.8 });
    P('dungeon/pillar.gltf', DOOR_HALF_WIDTH + 0.4, wallZ, { scale: 0.8 });
  }
  // Lados cercanos: columnas bajas para no tapar a los jugadores (con hueco en la entrada).
  for (let x = -halfW; x <= halfW; x += tile) {
    if (k > 0 && Math.abs(x) <= DOOR_HALF_WIDTH) continue;
    P('dungeon/column.gltf', x, halfD + 0.3);
  }
  for (let z = -halfD + tile; z <= halfD; z += tile) P('dungeon/column.gltf', halfW + 0.3, z);

  // Antorchas y estandartes
  const bannerColor = { entrance: 'blue', crypt: 'green', treasure: 'yellow', newyear: 'red', boss: 'red' }[theme] ?? 'blue';
  for (let x = -halfW + tile; x < halfW - 0.1; x += tile * 1.5) {
    if (Math.abs(x) < DOOR_HALF_WIDTH + 1) continue;
    P('dungeon/torch_mounted.gltf', x, wallZ + 0.25, { y: 1.1 });
    addTorchLight(room, x, 1.6, wallZ + 0.8);
    P(`dungeon/banner_patternA_${bannerColor}.gltf`, x + tile * 0.75, wallZ + 0.05);
  }
  for (let z = -halfD + tile; z < halfD - 0.1; z += tile * 1.5) {
    P('dungeon/torch_mounted.gltf', wallX + 0.25, z, { y: 1.1, rot: 90 });
    addTorchLight(room, wallX + 0.8, 1.6, z);
  }

  THEMES[theme]?.(P, halfW, halfD, wallZ);
  await Promise.all(jobs);
}

// Decoración de cada tipo de sala, pegada a los muros del fondo.
const THEMES = {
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
  treasure(P, halfW, halfD) {
    P('dungeon/chest_gold.gltf', -halfW + 1.6, -halfD + 0.9);
    P('dungeon/chest.gltf', halfW - 2, -halfD + 0.9);
    P('dungeon/coin_stack_large.gltf', -halfW + 2.8, -halfD + 1.2);
    P('dungeon/coin_stack_medium.gltf', halfW - 3.4, -halfD + 1);
    P('dungeon/barrel_large.gltf', -halfW + 0.6, -halfD + 2.6);
    P('dungeon/crates_stacked.gltf', -halfW + 0.7, -halfD + 4.4);
    P('dungeon/sword_shield_gold.gltf', -halfW + 0.3, 0, { rot: 90, y: 1.2 });
  },
  newyear(P, halfW, halfD, wallZ) {
    P('holiday/christmas_tree_decorated.gltf', halfW - 1.6, -halfD + 1.4);
    P('holiday/present_A_red.gltf', halfW - 3.2, -halfD + 0.8, { rot: 20 });
    P('holiday/present_B_green.gltf', halfW - 0.6, -halfD + 3.0, { rot: -15 });
    P('holiday/present_C_white.gltf', halfW - 2.6, -halfD + 1.9, { rot: 50 });
    P('holiday/present_sphere_A_red.gltf', -halfW + 1.2, -halfD + 1.2);
    P('holiday/lantern_decorated.gltf', halfW - 4.2, -halfD + 0.6);
    P('holiday/bell_decorated.gltf', -halfW + 2.4, -halfD + 0.6);
    P('holiday/snowman_A.gltf', -halfW + 0.8, halfD - 2, { rot: 60 });
    P('holiday/wreath.gltf', -6, wallZ + 0.3, { y: 1.0 });
  },
  boss(P, halfW, halfD) {
    P('dungeon/pillar_decorated.gltf', -halfW + 1.2, -halfD + 1.2);
    P('dungeon/pillar_decorated.gltf', halfW - 1.2, -halfD + 1.2);
    P('halloween/skull.gltf', -halfW + 2.6, -halfD + 0.6);
    P('halloween/bone_B.gltf', halfW - 3, -halfD + 1.4, { rot: 30 });
    P('halloween/post_skull.gltf', -halfW + 0.6, halfD - 2);
    P('dungeon/rubble_large.gltf', -halfW + 0.9, 1, { rot: 90 });
  },
};
