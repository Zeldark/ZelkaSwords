// Jefe 2, el Rey Champiñón: su dominio. Nada es recto ni redondo del todo, y manda la seta gigante con el trono debajo.
// Se apunta en la lista de jefes de arenas.js. Lo alto va al fondo y a los lados; por delante, todo bajito.
import * as THREE from 'three';
import { JEFES, Taller, punto, seta, materialArena, materialLuz, FOSO, LISO, TABLA, METAL, TELA, LUNARES, LAMINAS } from './arenas.js';
import { orla, RAICES } from './jefes.js';
import { TAU } from './suelos.js';
import { banco } from './cementerio.js';
import * as M from './maleza.js';

const RAIZ = '#6e5038', PODRIDA = '#7d5c40', MUSGO = '#6f9a44', CLARO = '#8fb452', PIEDRA = '#7c8a64', LUZ = '#c8ff70';
const NARANJA = '#ff8a54', MORADA = '#c886f4', OCRE = '#ffc45c';   // claros: la imagen de los lunares los oscurece

// Resplandor redondo que mira a la cámara y se apaga hacia fuera; late con t.brillo.
const VISTA = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.6, Math.PI / 4, 0, 'YXZ')), CENTRO = new THREE.Vector3();
function resplandor(t, x, y, z, r, color) {
  const b = t.brillo, c = new THREE.Color(color), n = 18, m = 4, p = new THREE.Vector3(); CENTRO.set(x, y, z).applyMatrix4(t.o.M);
  const v = (q, k) => { p.set(Math.cos(q * TAU) * r * k, Math.sin(q * TAU) * r * k, r * 0.4).applyQuaternion(VISTA).add(CENTRO); const f = (1 - k) ** 1.6; b.pos.push(p.x, p.y, p.z); b.nor.push(0, 1, 0); b.uv.push(0, 0); b.col.push(c.r * f, c.g * f, c.b * f); };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i / n, d = (i + 1) / n, e = j / m, g = (j + 1) / m; v(a, e); v(a, g); v(d, g); v(a, e); v(d, g); v(d, e); }
}
// Montículo de musgo con piedras al pie: las zonas elevadas.
function monticulo(t, x, z, r, h, piedras = 6) {
  const { o, rand } = t;
  o.torno([[r * 1.04, -0.1], [r, h * 0.35], [r * 0.86, h * 0.8], [r * 0.6, h], [0, h * 1.04]], x, 0, z, LISO, MUSGO, 15);
  o.torno([[r * 0.62, h], [r * 0.4, h * 1.08], [0, h * 1.1]], x - r * 0.1, 0.01, z, LISO, CLARO, 11);
  for (let i = 0; i < piedras; i++) { const a = (i / piedras) * TAU + rand() * 0.5; o.roca(0.28 + rand() * 0.24, x + Math.cos(a) * r, 0.08, z + Math.sin(a) * r, i % 2 ? PIEDRA : '#66744e', 0.8, rand() * 6); }
}
// Seta que da luz: sombrero claro con motas encendidas y un resplandor que late (t.brillo).
function lampara(t, x, z, h, r, color = LUZ, giro = 0, y = 0) {
  const { o, l } = t, cx = x - Math.sin(giro) * h * 0.5;
  o.cil(r * 0.34, r * 0.2, h, x, y, z, LAMINAS, '#dfe8c0', 9, [0, 0, giro]);
  o.torno([[r, 0], [r * 0.95, r * 0.24], [r * 0.7, r * 0.56], [r * 0.34, r * 0.76], [0, r * 0.82]], cx, y + h - 0.04, z, LISO, color, 14);
  l.torno([[r * 0.2, r * 0.12], [r * 0.96, 0]], cx, y + h - 0.05, z, LISO, '#f0ffc0', 14);
  for (let i = 0; i < 6; i++) { const a = i * 2.4, k = i ? 0.62 : 0; l.bola(r * 0.12, cx + Math.cos(a) * r * k, y + h + r * (i ? 0.58 : 0.78), z + Math.sin(a) * r * k, LISO, '#f8ffd8', [1, 0.6, 1]); }
  resplandor(t, cx, y + h + r * 0.3, z, r * 3.4, color);
}
// Seta partida: el pie astillado y el sombrero volcado a su lado.
function setaRota(t, x, z, h, r, color) {
  const { o } = t;
  o.cil(r * 0.36, r * 0.28, h, x, 0, z, LAMINAS, '#d8c8a4', 12);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; o.forma(new THREE.ConeGeometry(r * 0.12, 0.35 + (i % 3) * 0.2, 4), LISO, '#e8d8b4', [x + Math.cos(a) * r * 0.2, h + 0.12, z + Math.sin(a) * r * 0.2]); }
  const rot = [1.15, 0, 0.5], p = [x + r * 1.15, r * 0.62, z + r * 0.8];
  o.forma(new THREE.LatheGeometry([[r, 0], [r * 0.97, r * 0.2], [r * 0.78, r * 0.48], [r * 0.42, r * 0.68], [0, r * 0.75]].map(([a, b]) => new THREE.Vector2(a, b)), 18), LUNARES, color, p, rot);
  o.forma(new THREE.LatheGeometry([[0, r * 0.2], [r * 0.2, r * 0.16], [r, 0]].map(([a, b]) => new THREE.Vector2(a, b)), 18), LAMINAS, '#d8c090', p, rot);
}
// Musgo que cuelga en tiras.
function colgante(o, x, y, z, largo, color = MUSGO) { o.forma(new THREE.ConeGeometry(0.13, largo, 5), LISO, color, [x, y - largo / 2, z], [Math.PI, x * 3, 0], [1.5, 1, 0.5]); }

// Burbuja del foso: crece, revienta y vuelve a empezar.
export function burbuja(t, x, z, r, color = '#b4ec50', brillo = '#f4ffc8') {
  const m = new Taller(materialLuz()).bola(r, 0, 0, 0, LISO, color).bola(r * 0.3, -r * 0.35, r * 0.75, r * 0.35, LISO, brillo).malla(), fase = t.rand() * 9, ritmo = 0.25 + t.rand() * 0.2;
  m.castShadow = m.receiveShadow = false; m.userData.noMerge = true; m.position.set(x, 0, z);
  m.onBeforeRender = () => { const u = (t.time.value * ritmo + fase) % 1, k = u < 0.88 ? 0.15 + u * 0.95 : Math.max(0.02, (1 - u) * 3); m.scale.set(k, k * 0.75, k); m.updateMatrixWorld(); };
  t.add(m);
}

JEFES[1] = {
  piedra: '#7f9058', orilla: '#5a6b3c', dado: null, escala: 0.86, lejos: 2.3, fuegos: [],   // aquí no hay fuego: alumbran las setas
  ondas: (gr) => Math.sin((gr * Math.PI) / 30) * 0.22 + Math.sin((gr * Math.PI) / 52 + 2) * 0.2,

  // El borde sigue la orilla irregular: piedras desiguales, matas de musgo y huecos.
  borde(t, enPuerta) {
    const { o, l, rand, R } = t;
    for (let i = 0; i < 64; i++) {
      const gr = (i + rand() * 0.4) * (360 / 64), r = R + 0.2 + orla((gr * Math.PI) / 180), [x, z, rot] = punto(gr, r), k = rand();
      if (enPuerta(x, z, 2.5)) continue;
      const alto = x + z < -4 ? 0.8 : 0.55;
      if (k < 0.62) o.marco(x, z, rot).roca(0.42 + rand() * 0.24, 0, 0, 0, k < 0.3 ? PIEDRA : '#8c9a70', alto, rand() * 6);
      if (k > 0.45) o.marco(x, z, rot).bola(0.45 + rand() * 0.25, 0, 0.02, 0.1, LISO, k > 0.75 ? CLARO : MUSGO, [1.3, 0.42, 0.8]);
      if (i % 9 === 4) l.marco(x, z, rot).bola(0.11, 0, 0.42, 0, LISO, LUZ);
    }
  },
  foso(t, x, z, i) {
    const { o, rand } = t;
    if (i % 4 === 0) {   // islote de piedra y musgo
      const r = 0.4 + rand() * 0.25;
      o.marco(x, z, rand() * 360).roca(r, 0, -0.05, 0, PIEDRA, 0.6, rand() * 6).bola(r * 0.85, 0, r * 0.36, 0, LISO, MUSGO, [1, 0.4, 0.9]);
      if (i % 8 === 0) M.setitas(t.con, x, z, 3, undefined, null, 0.3);
    } else if (i % 4 === 2) o.marco().forma(new THREE.CylinderGeometry(0.42, 0.38, 0.06, 14, 1, false, rand() * 6, 5.4), LISO, '#5f9a3a', [x, 0.02, z]);
    else burbuja(t, x, z, 0.22 + rand() * 0.2);
  },

  grande(t) {
    const { o, l, rand } = t;
    // La plataforma: tres alturas de musgo y piedra, con setas planas de escalón.
    monticulo(t, 0, 0, 5.2, 0.55, 14); monticulo(t, -5.6, 0.2, 2.5, 0.95, 7); monticulo(t, 5.7, 0.1, 2.6, 0.8, 7);
    o.torno([[3.1, 0.3], [3, 0.85], [2.7, 1.05], [0, 1.08]], 0, 0, -0.1, LISO, PIEDRA, 13).torno([[2.75, 1.04], [2.2, 1.14], [0, 1.16]], 0, 0, -0.1, LISO, CLARO, 13);
    for (const [i, [x, z, y, r]] of [[0.35, 4.3, 0.2, 0.95], [-0.3, 3.45, 0.5, 0.9], [0.2, 2.7, 0.78, 0.85]].entries()) o.cil(r * 0.4, r * 0.4, y, x, 0, z, LAMINAS, '#d8c8a0', 9).cil(r, r * 0.86, 0.17, x, y, z, LISO, ['#c9a05a', '#d8b068', '#e2be78'][i], 15);
    // La seta monumental, detrás del trono.
    o.torno([[1.9, 0], [1.35, 0.8], [1.05, 2.2], [1.15, 4.3]], 0, 0.2, -3, LAMINAS, '#ead9b2', 18).torno([[1.1, 0], [1.9, -0.35], [1.75, -0.2], [1.1, 0.25]], 0, 3.5, -3, LISO, '#f0e2c0', 18);
    o.torno([[3.5, 0], [3.55, 0.25], [3.25, 0.95], [2.45, 1.65], [1.3, 2.05], [0, 2.15]], 0, 4.3, -3, LUNARES, '#ff6a34', 30);
    for (const [a, k, y] of [[1.2, 3.42, 0.6], [2.1, 3.42, 0.55], [0.4, 3.4, 0.62], [2.8, 3.4, 0.6], [1.65, 3, 1.25]]) l.bola(0.13, Math.cos(a) * k, 4.3 + y, Math.sin(a) * k - 3, LISO, '#ffe8a0');
    o.torno([[1, 0.5], [3.5, 0]], 0, 4.3, -3, LAMINAS, '#e8cc92', 30);
    t.brillo.torno([[1.1, 0.35], [3.3, -0.08]], 0, 4.25, -3, LISO, '#ffd070', 30);
    for (let i = 0; i < 17; i++) { const a = (i / 17) * TAU + 0.1, x = Math.cos(a) * 3.35, z = Math.sin(a) * 3.35; if (z < -2 || Math.abs(x) < 1.7) continue; colgante(o, x, 4.35, z - 3, 0.7 + rand() * 1.1, i % 2 ? MUSGO : CLARO); }
    // Respaldo: raíces que suben en abanico y se enroscan, con setitas en las puntas.
    for (let i = -3; i <= 3; i++) {
      const s = Math.sign(i), q = Math.abs(i), al = 3.55 - q * 0.36;
      o.tubo([[i * 0.24, 1, -0.2], [i * 0.46, 2, 0], [i * 0.72, al - 0.4, 0.05], [i * 0.84 + s * 0.24, al, 0.2], [i * 0.84 + s * 0.5, al - 0.3, 0.35]], 0.25 - q * 0.02, TABLA, i % 2 ? RAIZ : PODRIDA, 14);
      if (q) lampara(t, i * 0.84 + s * 0.24, 0.2, 0.24, 0.24 - q * 0.015, q % 2 ? '#d8ff80' : '#ffd070', 0, al + 0.05);
    }
    // El asiento: un tronco podrido y abierto, con su cojín de musgo y brazos de raíz.
    o.cil(1.25, 1.14, 0.8, 0, 1.05, 1.05, TABLA, PODRIDA, 13).disco(1.12, 0, 1.86, 1.05, LISO, '#d0a870', [-Math.PI / 2, 0, 0]).bola(0.96, 0, 1.88, 1.1, LISO, '#a45cb8', [1, 0.26, 0.85]).aro(0.92, 0.07, 0, 1.9, 1.1, LISO, '#e8c860', [Math.PI / 2, 0, 0]);
    o.caja(2.1, 1.15, 0.3, 0, 1.8, 0.2, TABLA, '#946e4c').cil(1.05, 1.05, 0.3, 0, 2.8, 0.2, TABLA, '#946e4c', 18, [Math.PI / 2, 0, 0]);
    for (const s of [-1, 1]) {
      o.tubo([[s * 1.1, 1.1, 0.1], [s * 1.45, 2.2, 0.4], [s * 1.4, 2.4, 1.2], [s * 1.5, 2.05, 1.75], [s * 1.9, 1.15, 2], [s * 2.7, 0.8, 2.5]], 0.22, TABLA, RAIZ, 16);
      seta(o, s * 1.48, 1.7, 2.3, 0.46, NARANJA);
      // Raíces grandes que bajan de la plataforma y se meten en la orilla.
      o.tubo([[s * 1.4, 1.2, -1.2], [s * 2.8, 1.5, -0.2], [s * 3.7, 0.85, 1.3], [s * 4.3, 0.9, 2.5], [s * 4.7, -0.1, 3.7]], 0.3, TABLA, RAIZ, 18);
      o.tubo([[s * 1.6, 0.8, -2.4], [s * 4, 1.7, -1.7], [s * 6.6, 1.4, -0.4], [s * 8.4, -0.1, 0.8]], 0.32, TABLA, PODRIDA, 18);
    }
    // La corona del Rey, encajada en la raíz del centro.
    o.cil(0.42, 0.5, 0.24, 0, 3.6, 0.1, METAL, '#f0c040', 12); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; o.forma(new THREE.ConeGeometry(0.13, 0.34, 5), METAL, '#f0c040', [Math.cos(a) * 0.44, 3.98, 0.1 + Math.sin(a) * 0.44]); l.bola(0.06, Math.cos(a) * 0.44, 4.18, 0.1 + Math.sin(a) * 0.44, LISO, '#fff0a0'); }
    // Las tres grandes que la acompañan: una torcida, una partida y una derecha, sobre las zonas elevadas.
    seta(o, -5.7, -0.5, 3.9, 1.85, MORADA, 0.17); seta(o, -7.5, 0.6, 2.1, 0.95, OCRE, -0.14);
    setaRota(t, 5.2, -0.8, 2.6, 1.55, OCRE); seta(o, 7.7, -0.4, 3.1, 1.25, MORADA, -0.13);
    for (const [x, z, h, r, y] of [[-4.1, 1.5, 0.75, 0.4, 0.4], [-4.7, 1.9, 0.45, 0.26, 0.3], [4.2, 1.7, 0.85, 0.42, 0.35], [3.7, 2.2, 0.45, 0.25, 0.2], [-6.6, 1.3, 0.5, 0.3, 0.8]]) lampara(t, x, z, h, r, LUZ, 0, y);
    for (const [x, z] of [[-2.7, 2.6], [2.6, 2.9], [-6, 2.6], [6.4, 2.4]]) { const [u, v] = t.sitio(x, z); t.halos.en(u, v, 2.4, '#b8f060', 0.2); }
    for (const [x, z, c] of [[-3, 2.4, '#f4ffd8'], [3, 2.4, '#fff0cc']]) { const [u, v] = t.sitio(x, z); t.light(u, 3.6, v, c, 15); }
  },

  lados(t) {
    const { o, P, rand, R, add } = t, en = (gr, r) => punto(gr, r), fuera = R + FOSO;
    const base = (gr, r, s = 1) => { const [x, z, rot] = en(gr, r); for (const q of [o, t.l, t.h, t.brillo]) q.marco(x, z, rot, s); return [x, z, rot]; };
    // Raíces que saltan el foso y se clavan en la arena: el suelo pintado las continúa (jefes.js).
    for (const [i, [gr, k]] of RAICES.entries()) {
      base(gr, 0);
      const d = (r, y, lado = 0) => [lado, y, -r], f = fuera + 1.1;   // el marco mira al centro: -z es hacia fuera
      o.tubo([d(f + 1.4, -0.2, 0.7), d(f, 0.55 * k + 0.1, 0.25), d(R + 1.7, 0.75 * k, -0.1), d(R + 0.75, 0.3, 0.12), d(R + 0.05, -0.12, 0)], 0.24 * k, TABLA, i % 2 ? RAIZ : PODRIDA, 16);
      if (i % 2) o.tubo([d(f, 0.5 * k, 0.2), d(R + 1.9, 0.4, 0.9), d(R + 0.9, 0.1, 1.2), d(R + 0.5, -0.12, 1.3)], 0.13 * k, TABLA, RAIZ, 12);
    }
    // Montículos a los lados con sus familias de setas: pocas grandes y muchas pequeñas.
    for (const [gr, r, h, c, giro] of [[-178, 3.4, 2.7, NARANJA, 0.1], [-34, 3.5, 2.9, NARANJA, -0.1], [156, 3, 1.5, OCRE, 0.12], [-4, 3.2, 1.7, MORADA, -0.1]]) {
      base(gr, fuera + r); monticulo(t, 0, 0, 1.7, 0.6, 5);
      seta(o, 0.2, -0.2, h + 0.5, 0.5 + h * 0.36, c, giro); seta(o, -1.1, 0.5, 1.3, 0.45, OCRE, -0.12);
      const [x, z] = base(gr, fuera + r - 1.7); M.setitas(t.con, x + 0.7, z + 0.3, 6);
    }
    // Setas con luz: las lámparas de la sala (con las dos del trono, seis luces como mucho).
    for (const [gr, r, h, tam, c, luz] of [[-165, 1.5, 1.5, 0.75, LUZ, 1], [-50, 1.6, 1.6, 0.8, LUZ, 1], [132, 1.6, 0.9, 0.62, LUZ, 1], [14, 1.6, 1, 0.65, LUZ, 1], [66, 1.6, 0.45, 0.42, '#ffd070', 0], [40, 1.9, 0.4, 0.36, LUZ, 0], [112, 1.9, 0.4, 0.36, '#ffd070', 0]]) {
      const [x, z] = base(gr, fuera + r); lampara(t, 0, 0, h, tam, c, 0.06); lampara(t, 0.8, 0.35, h * 0.5, tam * 0.5, c, -0.1); lampara(t, -0.65, 0.45, h * 0.35, tam * 0.4, c);
      t.halos.en(x, z, 2.6, c, 0.26);
      if (luz) t.light(x * 0.95, h + 1.5, z * 0.95, '#f0ffd8', 11);
    }
    // Troncos podridos, helechos y matas; por delante, todo bajo.
    for (const [gr, r, rot] of [[172, 2.6, 30], [-20, 2.9, 70], [54, 2.6, 60]]) { const [x, z] = en(gr, fuera + r); M.troncoCaido(t.con, x, z, rot, 2.4, 0.34); }
    for (const [gr, r, s] of [[-172, 1.7, 1.3], [-42, 2.3, 1.3], [146, 1.8, 1.1], [120, 2.6, 1.1], [76, 2.4, 0.9], [26, 2.4, 1.1], [4, 1.7, 1.2], [-26, 1.8, 1.2]]) { const [x, z] = en(gr, fuera + r); M.helecho(t.con, x, z, s); }
    for (const [gr, r] of [[164, 4.6], [138, 4.2], [60, 4.4], [34, 4.2], [8, 5], [-14, 5]]) { const [x, z] = en(gr, fuera + r); M.mata(t.con, x, z, 0.9 + rand() * 0.4); }
    for (const gr of [150, 125, 70, 48, 20, -8, -30]) { const [x, z] = en(gr, fuera + 2.6 + rand() * 1.6); M.setitas(t.con, x, z, 5, undefined, rand() < 0.4 ? LUZ : null); }
    // En los lóbulos de la orilla, donde no se pisa: musgo, setitas y hierba.
    for (let i = 0; i < 40; i++) {
      const gr = i * 9 + rand() * 5, k = orla((gr * Math.PI) / 180); if (k < 0.55) continue;
      const [x, z] = en(gr, R + 0.15 + k * 0.5);
      if (i % 3 === 0) M.setitas(t.con, x, z, 3, undefined, i % 2 ? LUZ : null, 0.25); else if (i % 3 === 1) M.hierbaAlta(t.con, x, z, 0.7, 7); else o.marco(x, z).bola(0.42, 0, 0, 0, LISO, CLARO, [1.2, 0.35, 1]);
    }
    // Bosque de fondo, oscuro.
    for (const gr of [-166, -176, 172, -56, -44, -30, -14]) { const [x, z] = en(gr, fuera + 7 + rand() * 2); P(rand() < 0.5 ? 'forest/Tree_1_A_Color1.gltf' : 'forest/Tree_3_A_Color1.gltf', x, z, { scale: 1.3 + rand() * 0.5, rot: rand() * 360, tint: '#86a868' }); }
    // Niebla baja sobre el foso y alrededor; dentro de la arena, nada que tape la pelea.
    for (const [gr, r, w, d] of [[-135, 1.4, 15, 7], [-165, 3, 10, 9], [-30, 3, 10, 9], [135, 3, 12, 8], [45, 3.4, 14, 8]]) { const [x, z] = en(gr, fuera + r); add(banco(t.time, x, 0.35, z, w, d, 0.3)); }
  },
};
