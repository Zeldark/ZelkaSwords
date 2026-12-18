// Escena 3D: cámara isométrica ortográfica, luz y sala de mazmorra provisional.
import * as THREE from 'three';
import { ARENA, CAMERA_YAW_DEG } from '/shared/config.js';

// Unidades del mundo que se ven en vertical. Ajusta para acercar o alejar la cámara.
const VIEW_HEIGHT = 20;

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
  camera.lookAt(0, 0, 0);

  scene.add(new THREE.HemisphereLight('#ffeedd', '#302838', 1.2));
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

// Sala provisional: suelo a cuadros y muros bajos. En la Fase 5 se sustituye por KayKit Dungeon.
function buildRoom(scene) {
  const { width, depth } = ARENA;
  const tileGeo = new THREE.BoxGeometry(1, 0.2, 1);
  const matA = new THREE.MeshStandardMaterial({ color: '#4a4350' });
  const matB = new THREE.MeshStandardMaterial({ color: '#544c5c' });
  for (let x = -width / 2; x < width / 2; x++) {
    for (let z = -depth / 2; z < depth / 2; z++) {
      const tile = new THREE.Mesh(tileGeo, (x + z) % 2 === 0 ? matA : matB);
      tile.position.set(x + 0.5, -0.1, z + 0.5);
      tile.receiveShadow = true;
      scene.add(tile);
    }
  }
  const wallMat = new THREE.MeshStandardMaterial({ color: '#2c2633' });
  const h = 1.2, t = 0.5;
  const walls = [
    [width + t * 2, h, t, 0, -depth / 2 - t / 2],
    [width + t * 2, h, t, 0, depth / 2 + t / 2],
    [t, h, depth, -width / 2 - t / 2, 0],
    [t, h, depth, width / 2 + t / 2, 0],
  ];
  for (const [w, hh, d, x, z] of walls) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), wallMat);
    wall.position.set(x, hh / 2, z);
    wall.castShadow = wall.receiveShadow = true;
    scene.add(wall);
  }
}
