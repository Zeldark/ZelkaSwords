// Jefe 6, la dragona Tragauvas: la gran bodega del rey, tomada por una dragona. Toneles como casas, un trono de
// barricas con la barrica real reventada, un racimo de oro y zarpazos por todas partes. Se apunta en arenas.js.
import * as THREE from 'three';
import { JEFES, punto, barrica, racimo, montonOro, FOSO, SILLAR, LISO, TABLA, METAL, TELA, TEJA } from './arenas.js';
import { orlaBodega } from './jefes.js';
import { TAU } from './suelos.js';
import { banco } from './cementerio.js';

const PIEDRA = '#b4967e', CLARA = '#d6bb9e', HONDO = '#2c1b22', MADERA = '#8a5a38', ROBLE = ['#a8703f', '#b87c48', '#96623a'], HIERRO = '#55505a', ORO = '#ffc93c';
const UVA = ['#7b4a92', '#9058ac', '#6a3f86', '#a468b8'], VINO = '#6e1f5c', HOJA = ['#6f9a48', '#86ad52', '#5c8442'];
const ovalo = (gr) => orlaBodega((gr * Math.PI) / 180);

function hoja(o, x, y, z, s, color, giro = 0, rx = 0) {
  const f = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU - TAU / 4, q = s * (i % 2 ? 0.62 : 1) * (i === 0 ? 0.5 : 1); f.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
  o.forma(new THREE.ShapeGeometry(f), LISO, color, [x, y, z], [rx, 0, giro]);
}
// Cuatro garras de golpe: surco oscuro con el canto claro.
function zarpazo(o, x, y, z, s = 1, giro = 0.5, claro = '#e6cfb4') {
  for (let i = 0; i < 4; i++) { const u = (i - 1.5) * 0.34 * s, l = (1.7 - Math.abs(i - 1.4) * 0.3) * s, c = Math.cos(giro), q = Math.sin(giro); o.caja(0.15 * s, l, 0.05, x + u * c + (l / 2) * q, y + u * q - (l / 2) * c, z, LISO, HONDO, [0, 0, giro]).caja(0.05 * s, l * 0.92, 0.06, x + (u + 0.1 * s) * c + (l / 2) * q, y + (u + 0.1 * s) * q - (l / 2) * c, z, LISO, claro, [0, 0, giro]); }
}
function cadena(o, [x0, y0, z0], [x1, y1, z1], n, r = 0.13) { for (let i = 0; i < n; i++) { const u = i / (n - 1); o.aro(r, 0.035, x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, z0 + (z1 - z0) * u, METAL, HIERRO, i % 2 ? [0, Math.PI / 2, 0] : [0, 0, 0.3]); } }
function columna(o, x, z, h, r = 0.48) { o.caja(r * 3, 0.5, r * 3, x, 0, z, SILLAR, PIEDRA).cil(r, r * 0.9, h - 1, x, 0.5, z, LISO, PIEDRA, 12).aro(r, 0.1, x, 0.62, z, LISO, CLARA, [Math.PI / 2, 0, 0]).cil(r * 0.9, r * 1.4, 0.4, x, h - 0.75, z, LISO, CLARA, 12).caja(r * 3.1, 0.35, r * 3.1, x, h - 0.35, z, LISO, CLARA); }
// Montón de uvas: bolas repartidas en una loma.
function uvas(o, x, y, z, r, h, n, s = 0.26) { for (let i = 0; i < n; i++) { const a = i * 2.4, q = Math.sqrt((i + 0.5) / n); o.bola(s * (0.85 + ((i * 7) % 5) * 0.08), x + Math.cos(a) * q * r, y + h * (1 - q * q), z + Math.sin(a) * q * r, LISO, UVA[(i * 5) % 4]); } }
// Barrica reventada: duelas abiertas como una flor, un aro torcido y su charco.
function reventada(o, x, z, s = 1, giro = 0) {
  o.disco(1.25 * s, x + 0.2, 0.045, z + 0.25, LISO, VINO, [-Math.PI / 2, 0, 0]).disco(0.6 * s, x + 1.1 * s, 0.05, z + 0.9 * s, LISO, VINO, [-Math.PI / 2, 0, 0]);
  for (let i = 0; i < 11; i++) { if (i === 4) continue; const a = (i / 11) * TAU + giro, v = 0.35 + ((i * 7) % 5) * 0.16; o.caja(0.32 * s, (0.95 + ((i * 3) % 4) * 0.12) * s, 0.07, x + Math.cos(a) * 0.5 * s, 0.02, z + Math.sin(a) * 0.5 * s, TABLA, ROBLE[i % 3], [Math.sin(a) * v, -a + Math.PI / 2, -Math.cos(a) * v]); }
  o.cil(0.5 * s, 0.5 * s, 0.08, x, 0.05, z, TABLA, ROBLE[0], 14).aro(0.62 * s, 0.05, x - 0.1, 0.42 * s, z, METAL, HIERRO, [1.3, 0.25, 0]).aro(0.58 * s, 0.05, x + 1 * s, 0.1, z + 0.5 * s, METAL, HIERRO, [1.5, 0.1, 0]);
}
// Estantería de botellas acostadas; faltan unas cuantas y alguna balda está vencida.
function botellero(o, w, h, filas, falta = 0.2, rand) {
  o.caja(w, h, 0.12, 0, 0, -0.4, TABLA, '#5a3a2c'); for (const s of [-1, 1]) o.caja(0.2, h + 0.25, 0.95, (s * w) / 2, 0, 0, TABLA, MADERA); o.caja(w + 0.5, 0.22, 1.15, 0, h + 0.1, 0, TABLA, '#a06a44');
  for (let f = 0; f < filas; f++) { const y = 0.15 + (f * (h - 0.2)) / filas, n = Math.floor((w - 0.3) / 0.38); o.caja(w - 0.1, 0.1, 0.9, 0, y, 0, TABLA, MADERA, [0, 0, f === 2 ? 0.03 : 0]);
    for (let i = 0; i < n; i++) { if (rand() < falta) continue; const x = (i - (n - 1) / 2) * 0.38, c = ['#4a7a52', '#7a3a6a', '#5a8a5c', '#8a5a34'][(i * 3 + f) % 4]; o.cil(0.14, 0.14, 0.5, x, y - 0.02, 0.12, LISO, c, 8, [Math.PI / 2, 0, 0]).cil(0.055, 0.055, 0.26, x, y + 0.1, 0.47, LISO, c, 6, [Math.PI / 2, 0, 0]).bola(0.07, x, y + 0.23, 0.62, LISO, '#ecd6a0'); } }
}

JEFES[5] = {
  piedra: '#b89878', orilla: '#6c544c', dado: [3, 1], escala: 0.92, lejos: 2.9, fuegos: [], ondas: ovalo, oval: ovalo,
  // Borde de salón: bordillo de piedra clara con tachones de bronce que sigue la forma alargada.
  borde(t, enPuerta) {
    const { o, l, R, rand } = t, n = 78;
    for (let i = 0; i < n; i++) {
      const gr = (i + 0.5) * (360 / n), [x, z, rot] = punto(gr, R + 0.2 + ovalo(gr)); if (enPuerta(x, z, 2.4)) continue;
      const alto = (x + z < -4 ? 0.36 : 0.22) - (rand() < 0.12 ? 0.18 : 0);
      o.marco(x, z, rot).caja(1.22, alto + 0.3, 0.5, 0, -0.3, 0, LISO, i % 2 ? '#c2a284' : '#a88a72'); if (i % 3 === 0) o.bola(0.13, 0, alto + 0.02, 0, METAL, '#e0a848');
      if (i % 9 === 4) l.marco(x, z, rot).cristal(0.14, 0.26, 0, alto + 0.03, 0, t.L.rune);
    }
  },
  // El río de mosto arrastra uvas, barricas a medio hundir y tablones.
  foso(t, x, z, i) {
    const { o, rand } = t;
    if (i % 5 === 2) t.flota(0.02, x, z, (l, y, q) => { barrica(q, 0, -0.42, 0, 0.42, 1.1, ROBLE[i % 3]); });
    else if (i % 5 === 4) o.marco(x, z, rand() * 360).caja(1.2, 0.1, 0.26, 0, 0.02, 0, TABLA, ROBLE[1], [0, 0, 0.12]).caja(0.8, 0.1, 0.24, 0.3, 0.02, 0.4, TABLA, ROBLE[2], [0.1, 0.5, 0]);
    else for (let j = 0; j < 6; j++) o.marco().bola(0.2 + (j % 3) * 0.04, x + Math.cos(j * 2.4 + i) * 0.17 * j ** 0.8, 0.03, z + Math.sin(j * 2.4 + i) * 0.17 * j ** 0.8, LISO, UVA[(i + j) % 4], [1, 0.8, 1]);
  },

  grande(t) {
    const { o, l, rand, brillo } = t, k = 0.92, F = (x, z) => t.sitio(x, z);
    // ---- El muro del palacio, por tramos: a la derecha se lo ha llevado por delante de un coletazo.
    const altos = [6.2, 6.2, 6.2, 6.2, 6.2, 6.9, 6.9, 6.9, 6.2, 6.2, 5.5, 4.1, 4.7];
    altos.forEach((h, i) => { const x = (i - 6) * 1.45; o.caja(1.46, h, 0.9, x, 0, -2.6, SILLAR, i % 2 ? '#a88a74' : PIEDRA); if (i < 10) { o.caja(1.5, 0.28, 1.15, x, h, -2.55, LISO, CLARA); if (i % 2 === 0) o.caja(0.8, 0.45, 0.9, x, h + 0.28, -2.6, SILLAR, PIEDRA); } });
    for (const [x, y, r] of [[6.2, 5.5, 0.5], [7.1, 4.2, 0.55], [7.9, 4.3, 0.45], [8.8, 4.8, 0.5]]) o.roca(r, x, y, -2.5, PIEDRA, 0.8, x);
    for (const [x, z, r] of [[8.9, 0.4, 0.75], [9.6, 1.3, 0.5], [8.4, 1.7, 0.42], [9.9, -0.4, 0.6], [9.1, 2.4, 0.3]]) o.roca(r, x, r * 0.3, z, x > 9.5 ? CLARA : PIEDRA, 0.8, x * 3);
    zarpazo(o, 2.9, 6, -2.1, 1.15, 0.45); zarpazo(o, -8.6, 5.9, -2.1, 0.9, -0.4);
    // ---- Los dos grandes toneles, cada uno en su arco.
    for (const s of [-1, 1]) {
      const X = s * 5.95;
      o.disco(2.55, X, 2.75, -2.1, LISO, HONDO).caja(5.1, 2.8, 0.05, X, 0, -2.12, LISO, HONDO).aro(2.6, 0.26, X, 2.75, -2, LISO, CLARA, [0, 0, 0], Math.PI);
      for (let i = 0; i < 9; i++) { const a = Math.PI * ((i + 0.5) / 9); if (s > 0 && i < 2) continue; o.caja(0.62, 0.7, 0.5, X + Math.cos(a) * 2.75, 2.75 + Math.sin(a) * 2.75 - 0.35, -1.95, LISO, i % 2 ? PIEDRA : CLARA, [0, 0, a - Math.PI / 2]); }
      barrica(o, X, 0.55, -0.4, 2.15, 3.3, ROBLE[s > 0 ? 1 : 0]);
      for (const [z, r] of [[0.95, 2.02], [0.3, 2.2], [-0.9, 2.2]]) o.aro(r, 0.1, X, 2.7, z, METAL, '#8a6a3c');
      o.disco(1.74, X, 2.7, 1.28, TABLA, '#c98e56').aro(1.76, 0.1, X, 2.7, 1.28, METAL, ORO); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; o.bola(0.09, X + Math.cos(a) * 1.55, 2.7 + Math.sin(a) * 1.55, 1.32, METAL, ORO); }
      for (const q of [-1.35, 1.35]) o.caja(0.6, 1.1, 2.9, X + q, 0, -0.3, TABLA, '#6a4630', [0, 0, q > 0 ? -0.2 : 0.2]);
      if (s < 0) { racimo(o, X, 3.5, 1.45, 0.95, '#8a50a6'); hoja(o, X - 0.4, 3.85, 1.5, 0.45, HOJA[1], 0.7); hoja(o, X + 0.45, 3.8, 1.5, 0.4, HOJA[0], -0.6); }
      else { zarpazo(o, X - 0.3, 3.75, 1.36, 1.3, 0.35, '#f0c890'); l.tubo([[X + 0.15, 2.5, 1.4], [X + 0.3, 1.9, 1.75], [X + 0.32, 0.9, 1.9], [X + 0.3, 0.05, 1.95]], 0.11, LISO, '#a83a90', 10); l.tubo([[X - 0.25, 2.1, 1.4], [X - 0.2, 1.5, 1.6], [X - 0.2, 0.05, 1.68]], 0.08, LISO, '#8e2c7a', 8); }
      // Espita de bronce, chorro y reguero hasta el río.
      o.cil(0.15, 0.15, 0.6, X, 1.1, 1.55, METAL, ORO, 10, [Math.PI / 2, 0, 0]).caja(0.5, 0.12, 0.12, X, 1.68, 1.6, METAL, ORO).cil(0.1, 0.13, 0.3, X, 1.05, 1.85, METAL, ORO, 8); if (s < 0) l.cil(0.07, 0.09, 1.1, X, 0, 1.85, LISO, '#a83a90', 8);
      l.disco(0.85, X, 0.05, 1.95, LISO, '#7a2468', [-Math.PI / 2, 0, 0]).caja(0.7, 0.03, 1.6, X, 0.03, 2.7, LISO, '#7a2468'); o.aro(0.88, 0.1, X, 0.06, 1.95, LISO, CLARA, [Math.PI / 2, 0, 0]);
      // Columnas, antorchas y tapices con las armas de la casa.
      for (const x of [s * 3.15, s * 8.75]) { const roto = x > 8; columna(o, x, -1.5, roto ? 3.4 : 5.7, 0.44); if (roto) { o.roca(0.5, x, 3.3, -1.5, PIEDRA, 0.7, 2); continue; } const [u, v] = F(x, -0.85); o.cil(0.09, 0.2, 0.55, x, 2.9, -0.85, METAL, HIERRO, 8, [0.25, 0, 0]); t.flame(u, 3.4 * k, v, 0.62, ['#ff8a20', '#ffe48a']); }
      for (const [x, w] of [[s * 4.05, 0.95]]) { o.cil(0.06, 0.06, w + 0.3, x - (w + 0.3) / 2, 5.55, -1.4, METAL, ORO, 6, [0, 0, -Math.PI / 2]).caja(w, 2.2, 0.08, x, 3.35, -1.4, TELA, '#a83a78').forma(new THREE.ConeGeometry(w * 0.58, 0.55, 4), LISO, '#8e2f66', [x, 3.1, -1.4], [Math.PI, Math.PI / 4, 0], [1, 1, 0.15]); racimo(o, x, 4.75, -1.25, 0.34, ORO); }
    }
    // ---- El trono: escalinata, pirámide de barricas y la barrica real, reventada, vomitando uvas.
    o.caja(6.3, 0.45, 5, 0, 0, 0.2, SILLAR, PIEDRA).caja(5.6, 0.45, 4, 0, 0.45, 0, SILLAR, CLARA).caja(6.5, 0.1, 5.2, 0, 0.42, 0.2, LISO, CLARA).caja(5.8, 0.1, 4.2, 0, 0.87, 0, LISO, '#e4cba8');
    for (const s of [-1, 1]) { for (const [x, y] of [[2.35, 0.95], [1.65, 2.18], [2.75, 2.18]]) { if (x > 2.7) continue; barrica(o, s * x, y, -0.4 - (y > 2 ? 0.3 : 0), 0.64, 2, ROBLE[(x * 10) % 3 | 0]); } barrica(o, s * 2.45, 2.2, -0.8, 0.6, 1.6, ROBLE[2]); barrica(o, s * 2.05, 3.3, -1, 0.55, 1.5, ROBLE[0]); }
    { const y = 2.75, r = 1.75;
      const p = [[r * 0.8, -1.5], [r * 0.95, -0.8], [r, 0], [r * 0.96, 0.7]].map(([a, b]) => new THREE.Vector2(a, b));
      o.forma(new THREE.LatheGeometry(p, 20), TABLA, '#b87c48', [0, y, -0.4], [Math.PI / 2, 0, 0]).disco(r * 0.92, 0, y, -0.6, LISO, '#3a1838');
      for (const [z, q] of [[-1.2, 0.9], [-0.3, 1]]) o.aro(r * q + 0.03, 0.1, 0, y, z, METAL, ORO);
      for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; if (Math.sin(a) < -0.6) continue; const h = 0.35 + ((i * 7) % 5) * 0.2, ab = 0.1 + ((i * 3) % 4) * 0.09; o.caja(0.56, h, 0.13, Math.cos(a) * r * (0.97 + ab * 0.2), y + Math.sin(a) * r * (0.97 + ab * 0.2), 0.25, TABLA, ROBLE[i % 3], [Math.PI / 2 - Math.sin(a) * ab, 0, 0].map((v, j) => (j === 2 ? 0 : v))); }
      o.aro(1.5, 0.09, 1.1, 1.4, 1.7, METAL, ORO, [1.1, 0.5, 0]);
      uvas(o, 0, y - 1.05, 0.25, 1.35, 0.95, 46, 0.27); uvas(o, 0, 0.95, 1.25, 1.75, 0.95, 56, 0.27); uvas(o, 0.2, 0.42, 2.45, 1.5, 0.35, 26, 0.25); uvas(o, -0.2, 0.02, 3.2, 1.7, 0.2, 18, 0.25);
      // Cascada de mosto escalones abajo, hasta el río.
      for (const x of [-1.55, 1.6]) l.tubo([[x * 0.6, 1.75, 0.8], [x * 0.9, 1.02, 1.5], [x, 0.98, 2], [x * 1.02, 0.5, 2.15], [x * 1.05, 0.5, 2.65], [x * 1.05, 0.05, 2.8], [x * 1.05, 0.03, 4.2]], 0.14, LISO, '#9a3486', 22);
    }
    // ---- El gran racimo de oro, con su corona, colgado del muro. Es lo que guarda la dragona.
    { const y = 6.3, z = -1.2, s = 1.25;
      o.caja(4.6, 3.4, 0.1, 0, 3.9, -2.05, TELA, '#5a2460').caja(4.8, 0.16, 0.16, 0, 7.25, -2, METAL, ORO);
      for (let f = 0, n = 5; n > 0; n--, f++) for (let j = 0; j < n; j++) { const x = (j - (n - 1) / 2) * 0.56 * s, v = y - f * 0.47 * s; const w = z + ((f + j) % 2) * 0.2; l.bola(0.35 * s, x, v, w, LISO, (f + j) % 2 ? '#d98a14' : '#c67a10').bola(0.27 * s, x - 0.04, v + 0.07, w + 0.16, LISO, (f + j) % 2 ? '#ffc23a' : '#f4ae28').bola(0.1 * s, x - 0.1, v + 0.17, w + 0.36, LISO, '#fff2b8'); }
      hoja(o, -0.85, y + 0.5, z + 0.1, 0.8, '#d8941c', 1); hoja(o, 0.85, y + 0.5, z + 0.1, 0.8, '#d8941c', -1);
      o.cil(0.52, 0.62, 0.32, 0, y + 0.38, z + 0.1, METAL, ORO, 14); for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; o.forma(new THREE.ConeGeometry(0.14, 0.42, 4), METAL, ORO, [Math.cos(a) * 0.55, y + 0.88, z + 0.1 + Math.sin(a) * 0.55]); l.bola(0.09, Math.cos(a) * 0.57, y + 0.56, z + 0.1 + Math.sin(a) * 0.62, LISO, i % 2 ? '#ff9ae0' : '#a8f0ff'); }
      brillo.bola(1.8, 0, 2.2, 0.8, LISO, '#c060d8'); }
    // ---- La vid enorme que trepa y se come el muro.
    o.tubo([[-3.5, 0, -1], [-3.75, 1.5, -1.7], [-3.4, 3, -1.75], [-3.9, 4.6, -1.8], [-3.2, 6, -1.85], [-1.6, 6.75, -1.9]], 0.24, TABLA, '#7a5438', 22).tubo([[-3.9, 4.6, -1.8], [-5.4, 5.8, -1.9], [-7.4, 5.75, -1.9], [-8.9, 6.4, -1.9]], 0.16, TABLA, '#7a5438', 18).tubo([[-1.6, 6.75, -1.9], [0, 7.2, -1.95], [2, 6.9, -1.9], [3.7, 6.3, -1.9], [4.9, 5.95, -1.95]], 0.14, TABLA, '#7a5438', 18);
    for (let i = 0; i < 58; i++) { const u = i / 57, x = -9 + u * 14, y = 5.95 + Math.sin(u * 9) * 0.32 + (i % 3) * 0.2; if (Math.abs(x) < 1.35) continue; hoja(o, x, y, -1.68 + (i % 4) * 0.09, 0.32 + (i % 3) * 0.08, HOJA[i % 3], i * 1.7, -0.25); }
    for (let i = 0; i < 12; i++) hoja(o, -3.5 + Math.sin(i * 1.9) * 0.35, 0.6 + i * 0.42, -1.4 + (i % 2) * 0.1, 0.3, HOJA[i % 3], i * 2.1, -0.25);
    for (const [x, y] of [[-8.1, 5.6], [-6.6, 5.75], [-2.3, 6.1], [2.1, 6.4], [4.2, 5.7]]) racimo(o, x, y, -1.45, 0.52, UVA[(x * 3 & 3)]);
    // Cadenas rotas: quisieron atarla.
    cadena(o, [-3.15, 2.5, -0.95], [-3.35, 0.7, -0.5], 9); cadena(o, [-3.35, 0.12, -0.2], [-2.3, 0.12, 2.6], 11); o.aro(0.42, 0.11, -2, 0.15, 3, METAL, HIERRO, [1.5, 0, 0], TAU * 0.72);
    cadena(o, [3.15, 2.5, -0.95], [3.3, 1.3, -0.6], 7);
    let [u, v] = F(-3, 3); t.light(u, 4.6, v, '#ffd08a', 24); [u, v] = F(3.2, 3); t.light(u, 4.6, v, '#ffc27a', 24);
    for (const [x, c] of [[-5.9, '#ffb050'], [5.9, '#d060b0'], [0, '#ffcf60']]) { [u, v] = F(x, 3); t.halos.en(u, v, 3, c, 0.22); }
  },

  lados(t) {
    const { o, l, rand, R, P, add } = t, en = (gr, r) => punto(gr, R + FOSO + ovalo(gr) + r);
    const base = (gr, r, s = 1, gira = 0) => { const [x, z, rot] = en(gr, r); for (const q of [o, l]) q.marco(x, z, rot + gira, s); return [x, z, rot + gira]; };
    // Botelleros altos a izquierda y derecha, uno con la balda vencida.
    base(-166, 3, 1, -14); botellero(o, 3.6, 4.1, 6, 0.15, rand); zarpazo(o, 0.7, 3.9, 0.55, 0.9, 0.4, '#d8a070');
    base(-183, 2.6, 1, -16); botellero(o, 3, 3.2, 5, 0.35, rand);
    base(-31, 3.2, 1, 78); botellero(o, 3, 3.6, 5, 0.3, rand);
    // Arcos sueltos del castillo a los lados, con su antorcha; el de la derecha está partido.
    for (const [gr, r, roto] of [[163, 2.7, 0], [-14, 2.9, 1]]) { const [x, z, rot] = base(gr, r, 0.95, gr > 0 ? -28 : 72), g = (rot * Math.PI) / 180; columna(o, -1.7, 0, 3.6, 0.36); columna(o, 1.7, 0, roto ? 2.2 : 3.6, 0.36);
      const n = 9; for (let i = 0; i < n; i++) { if (roto && i < 4) continue; const a = Math.PI * ((i + 0.5) / n); o.caja(0.66, 0.6, 0.75, Math.cos(a) * 1.72, 3.5 + Math.sin(a) * 1.5 - 0.3, 0, LISO, i % 2 ? PIEDRA : CLARA, [0, 0, a - Math.PI / 2]); }
      if (roto) { for (const [a, b, q] of [[1.2, 0.9, 0.42], [2, 1.2, 0.34], [0.7, 1.5, 0.28]]) o.roca(q, a, q * 0.4, b, CLARA, 0.8, a * 4); } else { barrica(o, 0, 0, 0, 1.15, 2, ROBLE[1]); o.disco(0.92, 0, 1.15, 1.02, TABLA, '#c98e56'); racimo(o, 0, 1.55, 1.1, 0.45, UVA[1]); }
      t.flame(x - Math.cos(g) * 1.6 + Math.sin(g) * 0.55, 2.7, z + Math.sin(g) * 1.6 + Math.cos(g) * 0.55, 0.55, ['#ff8a20', '#ffe48a']); }
    // La prensa, llena.
    base(148, 2.7, 1); o.cil(1.5, 1.5, 0.3, 0, 0, 0, TABLA, '#6a4630', 18).cil(1.2, 1.2, 1.2, 0, 0.3, 0, TABLA, ROBLE[0], 18); for (const y of [0.6, 1.2]) o.aro(1.22, 0.06, 0, y, 0, METAL, HIERRO, [Math.PI / 2, 0, 0]);
    uvas(o, 0, 1.45, 0, 1, 0.3, 24, 0.23); for (const s of [-1, 1]) o.caja(0.26, 3, 0.26, s * 1.5, 0, 0, TABLA, '#7a5238'); o.caja(3.5, 0.36, 0.42, 0, 2.9, 0, TABLA, MADERA).cil(0.13, 0.13, 1.1, 0, 2.05, 0, METAL, '#a09aa8', 8).cil(0.9, 0.9, 0.16, 0, 2, 0, TABLA, MADERA, 16).caja(2, 0.1, 0.1, 0, 2.6, 0, TABLA, CLARA); l.tubo([[0, 0.3, 1.25], [0, 0.2, 1.6], [0, 0.03, 2]], 0.1, LISO, '#a83a90', 6);
    // Toneles apilados en pirámide.
    for (const [gr, r, gira, m] of [[-176, 5.6, 14, 3], [2, 3, -10, 3], [128, 2, 10, 2]]) { base(gr, r, 1, gira); for (let f = 0; f < m; f++) for (let i = 0; i < m - f; i++) barrica(o, (i - (m - f - 1) / 2) * 1.42, f * 1.22, 0, 0.68, 1.7, ROBLE[(i + f) % 3]); }
    // Barricas reventadas, rodadas y restos del banquete.
    for (const [gr, r, s, g] of [[-24, 1.3, 1, 0.4], [20, 1.4, 1.1, 2], [172, 1.2, 0.9, 1], [118, 1.3, 0.9, 3], [56, 1.5, 0.85, 5]]) { base(gr, r); reventada(o, 0, 0, s, g); }
    for (const [gr, r, g] of [[10, 1.1, 70], [138, 1, 40], [34, 1.6, 20]]) { base(gr, r, 1, g); barrica(o, 0, 0, 0, 0.5, 1.2, ROBLE[2]); }
    for (const [gr, f, r] of [[-20, 'restaurant/crate_cheese.gltf', 4.6], [14, 'restaurant/crate_ham.gltf', 2.9], [156, 'restaurant/crate_tomatoes.gltf', 1.2], [30, 'restaurant/crate_ham.gltf', 3.1]]) { const [x, z, rot] = en(gr, r); P(f, x, z, { rot: rot + 10, scale: 1.2 }); }
    // El nido: huevos sobre oro y sarmientos.
    { const [x, z] = base(-4, 5.8, 1.1); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; o.cil(0.1, 0.07, 1.5, Math.cos(a) * 1.45, 0.05 + (i % 3) * 0.18, Math.sin(a) * 1.45, TABLA, i % 2 ? '#7a5438' : '#94683f', 6, [Math.sin(a) * 0.3 + 1.2, -a, 0.4]); } montonOro(o, 0, 0, 1.35, 0.6); for (const [a, b, c] of [[-0.5, 0.1, '#8a5ac0'], [0.45, 0.25, '#5aa890'], [0, -0.45, '#d8609a']]) o.bola(0.42, a, 0.85, b, TEJA, c, [1, 1.35, 1], [0, 0, a * -0.3]); t.halos.en(x, z, 2.4, '#ffcf60', 0.24); }
    // Cofre aplastado de un pisotón.
    { const [x, z] = base(8, 1.4, 1, 25); void x; void z; } base(24, 3.4, 1.1, 20); o.caja(1.5, 0.28, 1, 0, 0, 0, TABLA, '#9a5a34', [0.05, 0, 0.1]).caja(1.4, 0.14, 0.95, 0.35, 0.26, -0.3, TABLA, '#b06a3c', [-0.35, 0.3, -0.16]).caja(0.16, 0.34, 1.06, -0.5, 0, 0, METAL, ORO, [0, 0, 0.1]).caja(0.16, 0.3, 1.06, 0.5, 0.05, 0, METAL, ORO, [0, 0, 0.1]); montonOro(o, 0.9, 0.8, 0.8, 0.28); for (let i = 0; i < 12; i++) o.cil(0.13, 0.13, 0.04, Math.cos(i * 2.4) * (0.9 + i * 0.08), 0.03, Math.sin(i * 2.4) * (0.8 + i * 0.07), METAL, ORO, 9);
    // Pisadas de la dragona por fuera, hacia el trono.
    for (const [gr, r, g] of [[-196, 4.6, 40], [-187, 5.6, 40], [-179, 3.9, 30], [44, 3.6, 0], [52, 4.6, 0]]) { base(gr, r, 1.25, g); o.disco(0.5, 0, 0.035, 0, LISO, '#3c2a30', [-Math.PI / 2, 0, 0]); for (const a of [-0.55, 0, 0.55]) o.forma(new THREE.ConeGeometry(0.17, 1, 5), LISO, '#3c2a30', [Math.sin(a) * 0.85, 0.03, Math.cos(a) * 0.85], [Math.PI / 2, 0, -a], [1, 1, 0.08]); }
    for (const [gr, r, c, h] of [[-176, 1, '#ffc070', 3.6], [-24, 1.2, '#e890d0', 3.6], [134, 1.4, '#ffb868', 3], [18, 1.4, '#ffa890', 3]]) { const [x, z] = en(gr, r); t.light(x * 0.94, h, z * 0.94, c, 12); t.halos.en(x, z, 3, c, 0.17); }
    for (const [gr, r, w, d] of [[-168, 2.2, 10, 7], [-30, 2.2, 10, 7], [45, 2.4, 14, 7]]) { const [x, z] = en(gr, r); add(banco(t.time, x, 0.35, z, w, d, 0.2, [0.7, 0.42, 0.6])); }
  },
};
