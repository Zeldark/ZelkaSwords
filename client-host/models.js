// Carga de modelos. Hasta tener KayKit en assets/kaykit/, se usan cápsulas de colores.
// Para pasar a modelos reales solo hay que cambiar loadCharacterModel(): el resto del juego
// trabaja con el Group que devuelve.
import * as THREE from 'three';
import { CLASSES, PLAYER } from '/shared/config.js';

// Devuelve un THREE.Group con el personaje de esa clase. `group.userData.mixer` quedará
// disponible cuando haya animaciones (Fase 5).
export async function loadCharacterModel(cls) {
  const group = new THREE.Group();
  const tint = new THREE.Color(CLASSES[cls]?.tint ?? '#cccccc');

  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(PLAYER.radius * 0.8, 0.9, 6, 12),
    new THREE.MeshStandardMaterial({ color: tint, roughness: 0.6 }),
  );
  body.position.y = 0.85;
  body.castShadow = true;
  group.add(body);

  // "Nariz" para ver hacia dónde mira.
  const nose = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.2, 0.3),
    new THREE.MeshStandardMaterial({ color: 0x222222 }),
  );
  nose.position.set(0, 1.2, PLAYER.radius * 0.8);
  group.add(nose);

  group.userData.mixer = null;
  return group;
}

// Anillo de color bajo los pies de cada jugador.
export function makeColorRing(hex) {
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(PLAYER.radius * 0.9, PLAYER.radius * 1.25, 32),
    new THREE.MeshBasicMaterial({ color: hex, side: THREE.DoubleSide }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.02;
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
  sprite.position.y = 2.2;
  sprite.renderOrder = 10;
  return sprite;
}
