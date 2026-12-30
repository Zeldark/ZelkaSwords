// Decorado de la Cripta del Cava: muros con nichos, sarcófagos, cubas de cava y estandartes.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTexture, LIENZO } from '../lienzo.js';
import { share } from '../limpiar.js';
import { DOOR_HALF_WIDTH } from '/shared/config.js';
import { W, D, HALF, seeded, stone, plain, flame, scatter, wallWithArches, sarcophagus, barrel,
  suelo, pretil, reja, antorcha, brasero, niebla, hazDeLuna } from '../kit.js';

// Luz de la sala: [color, fuerza]. Lo que no se diga queda como en BASE (client-v2/scene.js).
export const mood = { ambient: 'embers' };

export function build(sala) {
  const { g, norte, rnd, add } = sala;
  const wallMat = stone('stone_wall_05', { size: 3.2, color: '#c9c2bd', gray: 0.35, normal: 1.3, height: 1 });
  const trimMat = stone('stone_wall_05', { size: 5.5, color: '#e2dad2', gray: 0.5, normal: 0.9, height: 1 });
  const floorMat = stone('stone_tiles_03', { size: 5.6, color: '#7d7773', gray: 0.6, wet: 1, normal: 1.25 });
  const iron = plain('#2b2724', 0.5, 0.9);
  const wood = plain('#4a2f1b', 0.72);
  const bronze = plain('#8a5a2a', 0.38, 1);

  suelo(sala, floorMat);

  // Muros con nichos en arco: el del fondo y el de la izquierda (los que ve la cámara).
  const back = wallWithArches(W * 2 + 1.6, [-9.6, -4.4, 4.4, 9.6].map((x) => ({ x, w: 2.7, h: 3.1 })).concat({ x: 0, w: DOOR_HALF_WIDTH * 2 - 0.4, h: 3.6, door: true }));
  const left = wallWithArches(HALF * 2, [-6.6, 0, 6.6].map((x) => ({ x, w: 2.9, h: 3.1 })));
  const place = (geos, isLeft) => geos.map((x) => (isLeft ? x.rotateY(Math.PI / 2).translate(-W, 0, 0) : x.translate(0, 0, -D)));
  // El muro del fondo va en `norte`: baja al abrirse la reja, para que no tape la sala siguiente.
  add(place(back.wall, false), wallMat, { norte: true });
  add(place(back.trim, false), trimMat, { norte: true });
  add(place(left.wall, true), wallMat);
  add(place(left.trim, true), trimMat);

  pretil(sala, trimMat);   // muros rotos de los lados que dan a la cámara
  reja(sala, iron);

  // Sarcófagos en los nichos y uno abierto en la esquina.
  const tombs = [];
  add([-9.6, 9.6].flatMap((x) => sarcophagus(x, -D - 0.35, 0, 2.1, 0)), trimMat, { norte: true });
  for (const z of [-6.6, 6.6]) tombs.push(...sarcophagus(-W - 0.35, z, Math.PI / 2, 2.2, 0));
  tombs.push(...sarcophagus(-W - 0.3, 0, Math.PI / 2, 2.2, 0.28));
  add(tombs, trimMat);

  // Cubas de cava en los nichos centrales del fondo, alguna reventada, y las uvas por el suelo.
  const staves = [], hoops = [];
  for (const [x, y, z, r] of [[-5, 0.62, -D - 0.3, 0.62], [-3.75, 0.62, -D - 0.3, 0.62], [-4.38, 1.68, -D - 0.35, 0.6], [3.8, 0.62, -D - 0.3, 0.62], [5.05, 0.62, -D - 0.3, 0.62]]) {
    const b = barrel(r, 1.3);
    for (const [src, dst] of [[b.wood, staves], [b.hoops, hoops]]) for (const q of src) dst.push(q.rotateX(Math.PI / 2).translate(x, y, z));
  }
  add(staves, wood, { norte: true }); add(hoops, iron, { norte: true });
  scatter(g, mergeVertices(new THREE.SphereGeometry(0.075, 12, 8)), plain('#3a0c3c', 0.18, 0, { emissive: '#1c0420', emissiveIntensity: 0.6 }), 150, () => {
    const a = rnd() * Math.PI, d = Math.sqrt(rnd()) * 2.2, side = rnd() < 0.5 ? -4.4 : 4.4;
    return { x: side + Math.cos(a) * d, y: 0.07, z: -D + 0.35 + Math.sin(a) * d * 0.6, s: 0.8 + rnd() * 0.5, r: 0 };
  });

  // Cascotes y huesos contra los muros.
  const rock = new THREE.IcosahedronGeometry(0.22, 1);
  { const p = rock.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 0.75 + 0.45 * Math.abs(Math.sin(v.x * 31 + v.y * 17 + v.z * 23)); p.setXYZ(i, v.x * k * 1.3, v.y * k * 0.8, v.z * k); }
    rock.computeVertexNormals(); }
  const edge = () => (rnd() < 0.6 ? { x: (rnd() * 2 - 1) * W, z: (rnd() < 0.6 ? -1 : 1) * (D - rnd() * rnd() * 1.6) } : { x: (rnd() < 0.7 ? -1 : 1) * (W - rnd() * rnd() * 1.6), z: (rnd() * 2 - 1) * D });
  scatter(g, rock, trimMat, 130, () => ({ ...edge(), y: 0.04, s: 0.25 + rnd() * rnd() * 1.6, r: rnd() * 6 }));
  const bone = mergeGeometries([new THREE.CapsuleGeometry(0.03, 0.34, 3, 6), new THREE.SphereGeometry(0.05, 8, 6).translate(0.025, 0.19, 0), new THREE.SphereGeometry(0.05, 8, 6).translate(-0.025, 0.19, 0),
    new THREE.SphereGeometry(0.05, 8, 6).translate(0.025, -0.19, 0), new THREE.SphereGeometry(0.05, 8, 6).translate(-0.025, -0.19, 0)]).rotateZ(Math.PI / 2);
  scatter(g, bone, plain('#a8987c', 0.7), 60, () => ({ ...edge(), y: 0.05, s: 0.7 + rnd() * 0.5, r: rnd() * 6 }));

  // Estandartes con el racimo de Tragauvas.
  for (const [x, z, ry] of [[-2.95, -D + 0.42, 0], [2.95, -D + 0.42, 0]]) {
    const cloth = new THREE.PlaneGeometry(1.15, 3.1, 14, 24);
    const p = cloth.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 7 + p.getY(i)) * 0.06 * (1.6 - p.getY(i)) / 1.6);
    cloth.computeVertexNormals();
    const m = new THREE.Mesh(cloth, new THREE.MeshStandardMaterial({ map: bannerTexture(), roughness: 0.9, side: THREE.DoubleSide, transparent: true, alphaTest: 0.5 }));
    m.position.set(x, 3.3, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true;
    norte.add(m);
    add([new THREE.CylinderGeometry(0.04, 0.04, 1.5, 8).rotateZ(Math.PI / 2).translate(x, 4.85, z)], iron, { norte: true });
  }

  // Antorchas y braseros: cada uno trae su luz.
  for (const x of [-7, 7]) antorcha(sala, x, 'norte', { iron, wood });
  for (const z of [-4, 4]) antorcha(sala, z, 'oeste', { iron, wood });
  brasero(sala, W - 0.2, -D + 1.4, { iron, bronze });
  brasero(sala, -W + 1.2, D - 0.6, { iron, bronze });

  // Velas sobre los sarcófagos y por el suelo.
  const wax = [];
  for (const [cx, cy, cz, n] of [[-9.6, 1.12, -D + 0.1, 5], [9.6, 1.12, -D + 0.1, 4], [-W + 0.15, 1.12, -6.4, 4], [-W + 0.15, 1.12, 6.6, 5], [-2.3, 0, -D + 0.6, 4], [2.35, 0, -D + 0.6, 5]]) {
    for (let i = 0; i < n; i++) {
      const h = 0.12 + rnd() * 0.24, x = cx + (rnd() - 0.5) * 0.8, z = cz + (rnd() - 0.5) * 0.35;
      wax.push(new THREE.CylinderGeometry(0.045, 0.055, h, 10).translate(x, cy + h / 2, z));
      flame(g, x, cy + h - 0.02, z, 0.15);
    }
  }
  add(wax, plain('#d8c39a', 0.55, 0, { emissive: '#7a3a10', emissiveIntensity: 0.5 }), { cast: false });

  niebla(sala);
  hazDeLuna(sala, [[-1.5, -1, 4.2], [1.8, 0.8, 2.6], [-4, 1.5, 1.8]]);
}

let bannerTex = null;
function bannerTexture() {
  if (bannerTex) return bannerTex;
  const c = document.createElement('canvas');
  c.width = 256; c.height = 690;
  const g = c.getContext('2d', LIENZO), rnd = seeded(77);
  g.beginPath(); g.moveTo(0, 0); g.lineTo(256, 0); g.lineTo(256, 610); g.lineTo(200, 640); g.lineTo(128, 690); g.lineTo(60, 630); g.lineTo(0, 600); g.closePath(); g.clip();
  g.fillStyle = '#5a0d10'; g.fillRect(0, 0, 256, 690);
  g.strokeStyle = '#a37a35'; g.lineWidth = 7; g.strokeRect(16, -10, 224, 580);
  g.fillStyle = '#b98b3e';
  for (const [row, n] of [4, 3, 2, 1].entries()) for (let i = 0; i < n; i++) { g.beginPath(); g.arc(128 + (i - (n - 1) / 2) * 42, 250 + row * 36, 19, 0, 7); g.fill(); }
  g.beginPath(); g.moveTo(128, 232); g.quadraticCurveTo(120, 190, 150, 170); g.lineWidth = 9; g.strokeStyle = '#b98b3e'; g.stroke();
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '120,60,40'},${rnd() * 0.16})`; g.fillRect(rnd() * 256, rnd() * 690, 1 + rnd() * 3, 4 + rnd() * 26); }
  bannerTex = share(canvasTexture(c, true));
  return bannerTex;
}
