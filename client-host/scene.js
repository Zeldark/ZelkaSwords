// Escena 3D: cámara isométrica ortográfica, luz y sala de mazmorra provisional.
import * as THREE from 'three';
import { ARENA, CAMERA_YAW_DEG } from '/shared/config.js';
import { loadProp } from './models.js';

// Escala de las piezas de la mazmorra (shared/models.json).
const DUNGEON_SCALE = await fetch('/shared/models.json').then((r) => r.json()).then((d) => d.scale.dungeon).catch(() => 0.5);

// Unidades del mundo que se ven en vertical. Ajusta para acercar o alejar la cámara.
const VIEW_HEIGHT = 18;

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
  camera.position.set(Math.sin(yaw) * dist, dist * 0.82, Math.cos(yaw) * dist);
  camera.position.add(new THREE.Vector3(-1.2, 0, -1.2));
  camera.lookAt(-1.2, 0, -1.2); // un poco hacia el fondo para que se vean enteros los muros

  scene.add(new THREE.HemisphereLight('#ffe8d0', '#2a2030', 1.0));
  const sun = new THREE.DirectionalLight('#ffffff', 1.6);
  sun.position.set(10, 20, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20 });
  scene.add(sun);

  buildRoom(scene);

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

  return { renderer, scene, camera };
}

// Sala de mazmorra con piezas KayKit (Dungeon, Halloween y Holiday para el toque de fin de año).
// Se monta encima de un suelo simple que se ve mientras cargan los modelos.
// Ojo: los objetos son decoración; el servidor no los conoce, así que van pegados a los muros.
function buildRoom(scene) {
  const { width, depth } = ARENA;
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(width, 0.2, depth),
    new THREE.MeshStandardMaterial({ color: '#4a4350' }),
  );
  base.position.y = -0.1;
  base.receiveShadow = true;
  scene.add(base);
  buildDungeon(scene).catch((e) => console.warn('No se pudo montar la mazmorra', e));
}

// Pone una pieza del escenario. x, z en unidades del mundo; rot en grados.
async function place(scene, file, x, z, { rot = 0, y = 0, scale = 1 } = {}) {
  const obj = await loadProp(file);
  if (!obj) return null;
  const s = DUNGEON_SCALE * scale;
  obj.scale.setScalar(s);
  obj.position.set(x, y, z);
  obj.rotation.y = (rot * Math.PI) / 180;
  scene.add(obj);
  return obj;
}

// Antorcha con luz cálida que parpadea.
const torchLights = [];
export function updateTorches(time) {
  for (const [i, l] of torchLights.entries()) {
    l.intensity = 6 + Math.sin(time * 9 + i * 1.7) * 2 + Math.sin(time * 23 + i) * 1.2;
  }
}

async function buildDungeon(scene) {
  const { width, depth } = ARENA;
  const tile = 4 * DUNGEON_SCALE;                 // las baldosas grandes miden 4x4
  const halfW = width / 2, halfD = depth / 2;
  const jobs = [];
  let seed = 7;
  // Aleatorio con semilla fija: la sala sale siempre igual.
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // Suelo
  for (let x = -halfW + tile / 2; x < halfW; x += tile) {
    for (let z = -halfD + tile / 2; z < halfD; z += tile) {
      jobs.push(place(scene, 'dungeon/floor_tile_large.gltf', x, z, { rot: Math.floor(rand() * 4) * 90 }));
    }
  }

  // Muros del fondo (norte y oeste), que son los que se ven enteros desde la cámara.
  const wallZ = -halfD - 0.25, wallX = -halfW - 0.25;
  for (let x = -halfW + tile / 2; x < halfW; x += tile) {
    const door = Math.abs(x - tile / 2) < 0.01;   // puerta en el centro: por aquí entrarán los esqueletos
    jobs.push(place(scene, door ? 'dungeon/wall_doorway.gltf' : 'dungeon/wall.gltf', x, wallZ));
  }
  for (let z = -halfD + tile / 2; z < halfD; z += tile) {
    jobs.push(place(scene, 'dungeon/wall.gltf', wallX, z, { rot: 90 }));
  }
  jobs.push(place(scene, 'dungeon/pillar.gltf', wallX, wallZ));
  // Lados cercanos: columnas bajas para no tapar a los jugadores.
  for (let x = -halfW; x <= halfW; x += tile) jobs.push(place(scene, 'dungeon/column.gltf', x, halfD + 0.3));
  for (let z = -halfD + tile; z <= halfD; z += tile) jobs.push(place(scene, 'dungeon/column.gltf', halfW + 0.3, z));

  // Antorchas y estandartes en los muros del fondo.
  const banners = ['red', 'blue', 'green', 'yellow'];
  let b = 0;
  for (let x = -halfW + tile; x < halfW - 0.1; x += tile * 1.5) {
    if (Math.abs(x - tile / 2) < tile / 2) continue; // deja libre la puerta
    jobs.push(place(scene, 'dungeon/torch_mounted.gltf', x, wallZ + 0.25, { y: 1.1 }));
    addTorchLight(scene, x, 1.6, wallZ + 0.8);
    jobs.push(place(scene, `dungeon/banner_patternA_${banners[b++ % 4]}.gltf`, x + tile * 0.75, wallZ + 0.05));
  }
  for (let z = -halfD + tile; z < halfD - 0.1; z += tile * 1.5) {
    jobs.push(place(scene, 'dungeon/torch_mounted.gltf', wallX + 0.25, z, { y: 1.1, rot: 90 }));
    addTorchLight(scene, wallX + 0.8, 1.6, z);
  }

  // Rincón del tesoro (noroeste)
  jobs.push(place(scene, 'dungeon/chest_gold.gltf', -halfW + 1.6, -halfD + 0.9, { rot: 0 }));
  jobs.push(place(scene, 'dungeon/barrel_large.gltf', -halfW + 0.6, -halfD + 2.2));
  jobs.push(place(scene, 'dungeon/barrel_small_stack.gltf', -halfW + 0.6, -halfD + 3.4));
  jobs.push(place(scene, 'dungeon/crates_stacked.gltf', -halfW + 3.2, -halfD + 0.6));
  jobs.push(place(scene, 'dungeon/coin_stack_large.gltf', -halfW + 2.5, -halfD + 1.4));

  // Cripta de los esqueletos (pared oeste, hacia el sur)
  jobs.push(place(scene, 'halloween/grave_A.gltf', -halfW + 0.5, halfD - 3, { rot: 90 }));
  jobs.push(place(scene, 'halloween/grave_B.gltf', -halfW + 0.5, halfD - 5.5, { rot: 90 }));
  jobs.push(place(scene, 'halloween/skull_candle.gltf', -halfW + 0.6, halfD - 4.2));
  jobs.push(place(scene, 'halloween/bone_A.gltf', -halfW + 1.6, halfD - 2.2, { rot: 40 }));
  jobs.push(place(scene, 'halloween/ribcage.gltf', -halfW + 1.2, halfD - 6.8, { rot: 70 }));

  // Fin de año: árbol, regalos y farolillos (noreste)
  jobs.push(place(scene, 'holiday/christmas_tree_decorated.gltf', halfW - 1.6, -halfD + 1.4));
  jobs.push(place(scene, 'holiday/present_A_red.gltf', halfW - 3.2, -halfD + 0.8, { rot: 20 }));
  jobs.push(place(scene, 'holiday/present_B_green.gltf', halfW - 0.6, -halfD + 3.0, { rot: -15 }));
  jobs.push(place(scene, 'holiday/present_C_white.gltf', halfW - 2.6, -halfD + 1.9, { rot: 50 }));
  jobs.push(place(scene, 'holiday/lantern_decorated.gltf', halfW - 4.2, -halfD + 0.6));
  jobs.push(place(scene, 'holiday/wreath.gltf', -tile * 1.5, wallZ + 0.3, { y: 1.0 }));

  await Promise.all(jobs);
}

function addTorchLight(scene, x, y, z) {
  const light = new THREE.PointLight('#ffad5c', 6, 8, 1.6);
  light.position.set(x, y, z);
  scene.add(light);
  torchLights.push(light);
}
