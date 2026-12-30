// La vida del pueblo: vecinos, faroles, macetas, tendederos, carteles de tienda, carros de género y el escenario de la fiesta.
// Todas las piezas se colocan con (x, z, giro en grados) y miran a +z. Van en los talleres de adornos.js: salen casi gratis.
import * as THREE from 'three';
import { canvasTexture, LIENZO } from './lienzo.js';
import { TAU } from './suelos.js';
import { SILLAR, LISO, TABLA, METAL, TELA, TEJA, ALTAVOZ, RELOJ } from './arenas.js';

const pon = (t, x, z, rot = 0, s = 1) => { t.o.marco(x, z, rot, s); t.l.marco(x, z, rot, s); return t; };
const bolita = (o, r, x, y, z, color, esc, celda = LISO) => o.forma(new THREE.SphereGeometry(r, 9, 6), celda, color, [x, y, z], undefined, esc);
const MAD = '#8a5e3c', CLARA = '#b8834e', OSC = '#5a3a2a', HIERRO = '#3c3844', LUZ = '#ffd070';
const FRUTA = ['#e0503c', '#f0a030', '#8ab84c', '#e8d050', '#8a4a9c'];

// ---------- Vecinos ----------
// hace: 'saluda', 'escoba', 'cesta', 'jarra' o 'charla'. gorro: 'lana', 'fiesta', 'panuelo' o nada (pelo).
export function vecino(t, x, z, rot, { ropa = '#4a7a9c', gorro = 'lana', color = '#c8504a', hace = 'charla', falda = false, s = 1 } = {}) {
  const { o } = pon(t, x, z, rot, s), P = '#eec09c';
  for (const q of [-1, 1]) o.cil(0.08, 0.075, 0.4, q * 0.1, 0, 0, LISO, '#4a3a3c', 7);
  if (falda) o.cil(0.34, 0.2, 0.55, 0, 0.18, 0, LISO, ropa, 11).cil(0.2, 0.22, 0.42, 0, 0.66, 0, LISO, '#f0e6d4', 10).caja(0.24, 0.5, 0.03, 0, 0.26, 0.27, LISO, '#f8f0e0', [-0.22, 0, 0]);
  else o.cil(0.22, 0.24, 0.66, 0, 0.36, 0, LISO, ropa, 10).cil(0.245, 0.245, 0.07, 0, 0.44, 0, LISO, OSC, 10);
  o.aro(0.17, 0.06, 0, 1.03, 0, LISO, color, [Math.PI / 2, 0, 0]);   // bufanda
  bolita(o, 0.19, 0, 1.23, 0, P); for (const q of [-1, 1]) bolita(o, 0.022, q * 0.07, 1.25, 0.18, '#2a2028'); bolita(o, 0.035, 0, 1.2, 0.19, '#e09a80');
  if (gorro === 'lana') { bolita(o, 0.2, 0, 1.31, -0.02, color, [1.02, 0.85, 1.02]); bolita(o, 0.06, 0, 1.5, 0, '#f8f0e0'); }
  else if (gorro === 'fiesta') { bolita(o, 0.2, 0, 1.28, -0.04, '#6a4028', [1, 0.85, 1]); o.cil(0.13, 0.01, 0.36, 0, 1.38, 0, TELA, color, 10); bolita(o, 0.045, 0, 1.76, 0, '#ffe08a'); }
  else if (gorro === 'panuelo') o.forma(new THREE.SphereGeometry(0.215, 11, 7, 0, TAU, 0, 1.9), LISO, color, [0, 1.24, -0.03], [-0.35, 0, 0]);
  else bolita(o, 0.2, 0, 1.29, -0.04, '#7a4a2c', [1.02, 0.85, 1]);
  const brazo = (q, codo, mano) => { o.tubo([[q * 0.21, 0.93, 0], codo, mano], 0.06, LISO, falda ? '#f0e6d4' : ropa, 5); bolita(o, 0.065, ...mano, P); };
  if (hace === 'saluda') { brazo(1, [0.4, 1.05, 0.05], [0.42, 1.42, 0.08]); brazo(-1, [-0.32, 0.7, 0.05], [-0.26, 0.5, 0.1]); }
  else if (hace === 'escoba') { brazo(1, [0.34, 0.75, 0.15], [0.2, 0.85, 0.36]); brazo(-1, [-0.3, 0.65, 0.15], [0.08, 0.6, 0.38]); o.cil(0.022, 0.022, 1.25, 0.1, 0.12, 0.42, TABLA, CLARA, 6, [0.12, 0, -0.18]).cil(0.17, 0.05, 0.26, 0.22, 0, 0.34, TABLA, '#d8b050', 8); }
  else if (hace === 'cesta') { brazo(1, [0.32, 0.72, 0.15], [0.17, 0.68, 0.32]); brazo(-1, [-0.32, 0.72, 0.15], [-0.17, 0.68, 0.32]); o.cil(0.16, 0.22, 0.17, 0, 0.54, 0.38, TABLA, '#c89858', 10); for (let i = 0; i < 5; i++) bolita(o, 0.075, Math.cos(i * 1.26) * 0.11, 0.73, 0.38 + Math.sin(i * 1.26) * 0.11, FRUTA[i]); }
  else if (hace === 'jarra') { brazo(1, [0.4, 0.95, 0.12], [0.38, 1.2, 0.3]); brazo(-1, [-0.32, 0.7, 0.05], [-0.26, 0.5, 0.1]); o.cil(0.075, 0.085, 0.17, 0.38, 1.17, 0.34, TABLA, '#c88a3c', 9); bolita(o, 0.085, 0.38, 1.36, 0.34, '#fffaf0', [1, 0.5, 1]); }
  else { brazo(1, [0.36, 0.72, 0.12], [0.28, 0.86, 0.34]); brazo(-1, [-0.32, 0.7, 0.05], [-0.26, 0.5, 0.1]); }
}

// ---------- Cosas de todos los días ----------
export function farola(t, x, z, h = 2.1, luz = '#ffb850') {
  const { o, l } = pon(t, x, z, 30);
  o.cil(0.16, 0.12, 0.2, 0, 0, 0, SILLAR, '#9a8a80', 8).cil(0.05, 0.04, h, 0, 0.15, 0, METAL, HIERRO, 7).cil(0.13, 0.17, 0.05, 0, h + 0.12, 0, METAL, HIERRO, 6).cil(0.22, 0.04, 0.18, 0, h + 0.46, 0, METAL, HIERRO, 6);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; o.cil(0.014, 0.014, 0.3, Math.cos(a) * 0.15, h + 0.16, Math.sin(a) * 0.15, METAL, HIERRO, 4); }
  l.cil(0.1, 0.13, 0.27, 0, h + 0.18, 0, LISO, '#ffe0a0', 6);
  t.h.en(x, z, 1.7, luz, 0.3);
}
export function maceta(t, x, z, flor = '#e0607a', s = 1) {
  const { o } = pon(t, x, z, t.rand() * 360, s);
  o.torno([[0, 0], [0.17, 0], [0.24, 0.3], [0.28, 0.31], [0.28, 0.38], [0.2, 0.38]], 0, 0, 0, LISO, '#b8603c', 12);
  bolita(o, 0.27, 0, 0.46, 0, '#5a8a44', [1, 0.75, 1]);
  for (let i = 0; i < 8; i++) { const a = i * 2.4, r = 0.06 + (i % 4) * 0.055; bolita(o, 0.065, Math.cos(a) * r, 0.66 - r * 0.45, Math.sin(a) * r, i % 3 ? flor : '#fff0c8'); }
}
export function cubo(t, x, z, dentro = '#5a9ac0') { const { o } = pon(t, x, z, t.rand() * 360); o.cil(0.17, 0.22, 0.32, 0, 0, 0, TABLA, CLARA, 11).aro(0.215, 0.018, 0, 0.26, 0, METAL, HIERRO, [Math.PI / 2, 0, 0]).cil(0.19, 0.19, 0.02, 0, 0.3, 0, LISO, dentro, 11).aro(0.2, 0.014, 0, 0.32, 0, METAL, HIERRO, [0, 0, 0], Math.PI); }
export function escoba(t, x, z, rot) { pon(t, x, z, rot).o.cil(0.025, 0.025, 1.15, 0, 0.22, 0, TABLA, CLARA, 6, [-0.22, 0, 0.1]).cil(0.18, 0.05, 0.3, 0.06, 0, 0.13, TABLA, '#d8b050', 8, [-0.22, 0, 0.1]); }
export function lena(t, x, z, rot) {   // leña contra la pared, a lo largo de su x
  const { o } = pon(t, x, z, rot);
  for (let f = 0; f < 3; f++) for (let i = 0; i < 5 - f; i++) { const a = (i - (4 - f) / 2) * 0.25, y = 0.13 + f * 0.21; o.cil(0.125, 0.125, 0.6, a, y - 0.3, 0, LISO, ['#7a5238', '#8a5e40', '#6a4630'][(i + f) % 3], 8, [Math.PI / 2, 0, 0]).disco(0.105, a, y, 0.305, LISO, '#e0b880'); }
}
export function bancoPlaza(t, x, z, rot) {
  const { o } = pon(t, x, z, rot);
  for (const a of [-0.62, 0.62]) o.caja(0.08, 0.42, 0.42, a, 0, 0, METAL, HIERRO).caja(0.07, 0.5, 0.06, a, 0.4, -0.2, METAL, HIERRO, [-0.15, 0, 0]);
  for (const b of [-0.13, 0.02, 0.17]) o.caja(1.5, 0.05, 0.12, 0, 0.42, b, TABLA, CLARA); for (const y of [0.6, 0.77]) o.caja(1.5, 0.12, 0.05, 0, y, -0.25, TABLA, CLARA, [-0.15, 0, 0]);
}
// Ropa tendida entre dos puntos [x, y, z].
export function tendedero(t, a, b, n = 5) {
  const { o } = pon(t, 0, 0), g = -Math.atan2(b[2] - a[2], b[0] - a[0]), en = (k) => a.map((v, i) => v + (b[i] - v) * k - (i === 1 ? Math.sin(k * Math.PI) * 0.2 : 0));
  o.tubo([a, en(0.25), en(0.5), en(0.75), b], 0.015, LISO, '#e8dcc0', 14);
  for (let i = 0; i < n; i++) {
    const [x, y, z] = en((i + 0.7) / (n + 0.4)), c = ['#f4ead4', '#6a9ab8', '#d8685a', '#e8c060', '#8ab088'][(i + n) % 5], w = 0.34 + (i % 3) * 0.08, h = 0.42 + ((i * 2) % 3) * 0.12;
    o.caja(w, h, 0.03, x, y - h, z, LISO, c, [0.06, g, 0]);
    if (i % 3 === 0) o.caja(w + 0.34, 0.15, 0.035, x, y - 0.17, z, LISO, c, [0.06, g, 0]);
  }
}
// Cartel de tienda que cuelga de un poste. que: 'pan', 'jarra', 'queso' o 'pez'.
export function cartel(t, x, z, rot, que = 'pan', color = '#4a6a8a') {
  const { o } = pon(t, x, z, rot);
  o.cil(0.055, 0.05, 2.35, 0, 0, 0, TABLA, OSC, 7).caja(1, 0.06, 0.06, 0.42, 2.18, 0, METAL, HIERRO).tubo([[0.05, 1.85, 0], [0.3, 1.95, 0], [0.42, 2.18, 0]], 0.02, METAL, HIERRO, 6);
  for (const a of [0.24, 0.8]) o.cil(0.012, 0.012, 0.14, a, 2.05, 0, METAL, HIERRO, 4);
  o.caja(0.86, 0.6, 0.07, 0.52, 1.45, 0, TABLA, color).caja(0.92, 0.05, 0.1, 0.52, 2.03, 0, METAL, '#e0b048').caja(0.92, 0.05, 0.1, 0.52, 1.42, 0, METAL, '#e0b048');
  const X = 0.52, Y = 1.75, Z = 0.06;
  if (que === 'pan') { bolita(o, 0.2, X, Y, Z, '#e8a850', [1.35, 0.7, 0.35]); for (const a of [-0.12, 0, 0.12]) o.caja(0.03, 0.17, 0.02, X + a, Y - 0.08, Z + 0.07, LISO, '#fff0c8', [0, 0, 0.3]); }
  else if (que === 'jarra') { o.caja(0.22, 0.28, 0.06, X, Y - 0.17, Z, LISO, '#f0b040').aro(0.08, 0.022, X + 0.14, Y - 0.03, Z, LISO, '#f0b040'); for (const a of [-0.08, 0.02, 0.1]) bolita(o, 0.075, X + a, Y + 0.13, Z, '#fffaf0', [1, 0.8, 0.5]); }
  else if (que === 'queso') { o.forma(new THREE.CylinderGeometry(0.27, 0.27, 0.07, 14, 1, false, 0, 4.9), LISO, '#f4cc48', [X, Y, Z], [Math.PI / 2, 0, 0]); for (const [a, b] of [[-0.1, 0.06], [0.05, -0.1], [-0.08, -0.12]]) o.disco(0.04, X + a, Y + b, Z + 0.045, LISO, '#c89830'); }
  else { bolita(o, 0.16, X - 0.04, Y, Z, '#a8d0dc', [1.6, 0.8, 0.35]); o.forma(new THREE.ConeGeometry(0.14, 0.2, 4), LISO, '#a8d0dc', [X + 0.26, Y, Z], [0, 0, Math.PI / 2], [1, 1, 0.3]); bolita(o, 0.025, X - 0.2, Y + 0.03, Z + 0.06, '#2a2028'); }
}
export function pizarra(t, x, z, rot) { const { o } = pon(t, x, z, rot); for (const q of [-1, 1]) o.caja(0.58, 0.82, 0.04, 0, 0, q * 0.15, TABLA, MAD, [q * -0.2, 0, 0]); o.caja(0.48, 0.62, 0.02, 0, 0.12, 0.18, LISO, '#34404a', [-0.2, 0, 0]); for (let i = 0; i < 4; i++) o.caja(0.3 - (i % 2) * 0.1, 0.03, 0.01, -0.03, 0.26 + i * 0.11, 0.185 - i * 0.022, LISO, i === 3 ? '#ffd070' : '#f4ead4', [-0.2, 0, 0]); }
// Farolillos de papel colgados de una cuerda entre dos puntos.
export function farolillos(t, a, b, cae = 0.4, colores = ['#ff8a5a', '#ffd060', '#7ad0c0', '#f07ab0']) {
  const { o, l } = pon(t, 0, 0), L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(2, Math.round(L / 0.95)), en = (k) => a.map((v, i) => v + (b[i] - v) * k - (i === 1 ? Math.sin(k * Math.PI) * cae : 0));
  o.tubo([0, 0.2, 0.4, 0.6, 0.8, 1].map(en), 0.016, LISO, '#4a3a3c', 16);
  for (let i = 0; i < n; i++) { const [x, y, z] = en((i + 0.5) / n); l.forma(new THREE.SphereGeometry(0.15, 10, 7), LISO, colores[i % colores.length], [x, y - 0.24, z], undefined, [1, 1.15, 1]); for (const q of [-0.42, -0.08]) o.cil(0.07, 0.07, 0.03, x, y + q, z, LISO, '#5a3a2c', 8); }
}

// ---------- El mercado ----------
// Carro de dos ruedas lleno de fruta, con su toldillo.
export function carroFruta(t, x, z, rot, toldo = '#d8584c') {
  const { o } = pon(t, x, z, rot);
  o.caja(1.7, 0.3, 0.95, 0, 0.42, 0, TABLA, CLARA).caja(1.56, 0.05, 0.82, 0, 0.7, 0, TABLA, OSC);
  for (const b of [-0.56, 0.56]) { o.aro(0.4, 0.05, 0.1, 0.42, b, TABLA, OSC); for (let i = 0; i < 4; i++) o.caja(0.05, 0.76, 0.04, 0.1, 0.04, b, TABLA, MAD, [0, 0, (i / 4) * Math.PI]); }
  for (const b of [-0.34, 0.34]) o.caja(1, 0.06, 0.07, -1.25, 0.46, b, TABLA, MAD, [0, 0, 0.16]);
  for (let c = 0; c < 4; c++) for (let i = 0; i < 9; i++) bolita(o, 0.115, -0.58 + c * 0.39 + ((i % 3) - 1) * 0.12, 0.8 + (i === 4 ? 0.1 : 0), (Math.floor(i / 3) - 1) * 0.24, FRUTA[c]);
  for (const a of [-0.8, 0.8]) for (const b of [-0.42, 0.42]) o.cil(0.03, 0.03, 1.2, a, 0.7, b, TABLA, MAD, 6);
  o.caja(1.9, 0.04, 0.66, 0, 1.96, -0.28, TELA, toldo, [-0.38, 0, 0]).caja(1.9, 0.04, 0.66, 0, 1.96, 0.28, TELA, toldo, [0.38, 0, 0]);
}
// Mesa de género: 0 pan, 1 fruta, 2 quesos, 3 cacharros de barro.
export function mesaGenero(t, x, z, rot, tipo = 0, w = 1.7, tela = '#4e8a6a') {
  const { o } = pon(t, x, z, rot), y = 0.76;
  o.caja(w, 0.07, 0.72, 0, 0.69, 0, TABLA, CLARA).caja(w + 0.04, 0.4, 0.03, 0, 0.36, 0.37, TELA, tela); for (const a of [-1, 1]) for (const b of [-0.28, 0.28]) o.caja(0.08, 0.7, 0.08, a * (w / 2 - 0.08), 0, b, TABLA, MAD);
  const n = Math.round(w / 0.42);
  for (let i = 0; i < n; i++) for (const b of [-0.17, 0.17]) {
    const a = (i - (n - 1) / 2) * 0.42;
    if (tipo === 0) (i + (b > 0)) % 2 ? bolita(o, 0.14, a, y + 0.07, b, '#d8984c', [1.3, 0.75, 0.9]) : o.cil(0.05, 0.05, 0.36, a, y - 0.1, b, LISO, '#e8b060', 7, [0, 0.3, Math.PI / 2]);
    else if (tipo === 1) for (let q = 0; q < 4; q++) bolita(o, 0.085, a + Math.cos(q * 2.1) * 0.09 * (q > 0), y + (q ? 0.07 : 0.17), b + Math.sin(q * 2.1) * 0.09 * (q > 0), FRUTA[(i * 2 + (b > 0)) % 5]);
    else if (tipo === 2) o.cil(0.16, 0.16, 0.11, a, y, b, LISO, ['#f4cc48', '#f8ecc0', '#d86048'][(i + (b > 0)) % 3], 13);
    else o.torno([[0, 0], [0.08, 0], [0.13, 0.12], [0.07, 0.24], [0.1, 0.29], [0.06, 0.29]], a, y, b, LISO, ['#b8643c', '#5a8aa0', '#d8a860'][(i + (b > 0)) % 3], 10);
  }
}
export function gallinero(t, x, z, rot) {   // jaula de mimbre con dos gallinas curiosas
  const { o } = pon(t, x, z, rot); o.caja(0.9, 0.06, 0.6, 0, 0, 0, TABLA, MAD).caja(0.94, 0.05, 0.64, 0, 0.56, 0, TABLA, MAD);
  for (let i = 0; i < 7; i++) for (const b of [-0.28, 0.28]) o.cil(0.014, 0.014, 0.52, -0.42 + i * 0.14, 0.05, b, TABLA, CLARA, 4);
  for (const [a, y, b, c] of [[-0.18, 0.06, 0, '#f8f0e0'], [0.62, 0, 0.3, '#c87a48']]) { bolita(o, 0.15, a, y + 0.2, b, c, [1.2, 0.95, 0.9]); bolita(o, 0.085, a + 0.14, y + 0.38, b, c); bolita(o, 0.035, a + 0.14, y + 0.47, b, '#d83c3c', [1.4, 1, 0.5]); o.cristal(0.025, 0.09, a + 0.24, y + 0.38, b, '#f0a830', [0, 0, Math.PI / 2]); }
}

// ---------- La fiesta ----------
export function mesaLarga(t, x, z, rot, w = 4.4, bancos = [-1], tela = '#c8504a') {
  const { o, l } = pon(t, x, z, rot), y = 0.76, n = Math.round(w / 0.62);
  o.caja(w, 0.08, 0.8, 0, 0.68, 0, TABLA, CLARA).caja(w - 0.1, 0.012, 0.3, 0, y, 0, TELA, tela); for (const a of [-w / 2 + 0.3, w / 2 - 0.3]) o.caja(0.12, 0.7, 0.62, a, 0, 0, TABLA, MAD);
  for (const q of bancos) { o.caja(w - 0.2, 0.06, 0.28, 0, 0.4, q * 0.68, TABLA, MAD); for (const a of [-w / 2 + 0.4, w / 2 - 0.4]) o.caja(0.08, 0.4, 0.24, a, 0, q * 0.68, TABLA, OSC); }
  for (let i = 0; i < n; i++) {
    const a = (i - (n - 1) / 2) * 0.6, b = i % 2 ? 0.24 : -0.24;
    o.cil(0.065, 0.075, 0.15, a, y, b, TABLA, '#c88a3c', 8); bolita(o, 0.075, a, y + 0.16, b, '#fffaf0', [1, 0.5, 1]);
    if (i % 3 === 0) { o.cil(0.2, 0.2, 0.02, a, y, 0, LISO, '#f0e6d4', 12); bolita(o, 0.13, a, y + 0.09, 0, '#c87a3c', [1.25, 0.8, 0.95]); }
    else if (i % 3 === 1) { o.cil(0.035, 0.035, 0.16, a, y, 0, LISO, '#fff6e0', 6); l.cristal(0.035, 0.12, a, y + 0.23, 0, LUZ); }
    else for (let k = 0; k < 4; k++) bolita(o, 0.055, a + (k % 2) * 0.1 - 0.05, y + 0.06, (k > 1) * 0.1 - 0.05, FRUTA[(i + k) % 5]);
  }
  t.h.en(x, z, 1.7, '#ffb050', 0.14);
}
export function regalos(t, x, z, n = 4, s = 1) { const { o } = pon(t, x, z, t.rand() * 60, s); [[0, 0, 0.5], [0.52, 0.12, 0.38], [0.1, 0.5, 0.32], [-0.42, 0.3, 0.36], [0.02, 0, 0.3]].slice(0, n).forEach(([a, b, k], i) => { const y = i === 4 ? 0.5 : 0, c = ['#c8404a', '#3f8f96', '#e0a83a', '#7d559c', '#5b944e'][i], r = i * 0.5; o.caja(k, k, k, a, y, b, LISO, c, [0, r, 0]).caja(k + 0.02, k + 0.01, 0.07, a, y, b, LISO, '#fff0c8', [0, r, 0]).caja(0.07, k + 0.01, k + 0.02, a, y, b, LISO, '#fff0c8', [0, r, 0]); for (const q of [-1, 1]) bolita(o, 0.06, a + q * 0.06, y + k + 0.03, b, '#fff0c8', [1.3, 0.8, 0.8]); }); }
// Caja abierta de adornos: bolas, espumillón y una estrella que asoma.
export function cajaAdornos(t, x, z, rot) { const { o } = pon(t, x, z, rot); o.caja(0.8, 0.4, 0.56, 0, 0, 0, TABLA, '#c89a64').caja(0.8, 0.03, 0.34, 0, 0.36, 0.4, TABLA, '#c89a64', [0.5, 0, 0]); for (let i = 0; i < 9; i++) bolita(o, 0.095, -0.28 + (i % 5) * 0.14, 0.44 + (i % 2) * 0.04, i < 5 ? -0.1 : 0.12, ['#e0504a', '#f0c040', '#4a9ac0', '#8a5ab0'][i % 4], undefined, METAL); o.tubo([[0.2, 0.45, 0.2], [0.45, 0.4, 0.4], [0.55, 0.04, 0.5], [0.9, 0.04, 0.62], [1.1, 0.04, 0.4]], 0.05, TEJA, '#e8c048', 12).cristal(0.12, 0.34, -0.2, 0.62, 0, '#ffd860'); }
export function globos(t, x, z, h = 1.7, n = 5) { const { o } = pon(t, x, z); for (let i = 0; i < n; i++) { const a = i * 2.4, r = i ? 0.26 : 0, y = h + (i % 3) * 0.2; o.tubo([[0, 0.1, 0], [Math.cos(a) * r * 0.5, y * 0.6, Math.sin(a) * r * 0.5], [Math.cos(a) * r, y - 0.2, Math.sin(a) * r]], 0.008, LISO, '#f4ead4', 5); o.bola(0.2, Math.cos(a) * r, y, Math.sin(a) * r, LISO, ['#e0504a', '#f0c040', '#4a9ac0', '#8a5ab0', '#6ab060'][i % 5], [1, 1.2, 1]); } o.caja(0.2, 0.12, 0.2, 0, 0, 0, LISO, '#c8404a'); }
// Restos de fiesta por el suelo (bajitos: se pisan).
export function restos(t, x, z, rot, tipo = 0) {
  const { o } = pon(t, x, z, rot);
  if (tipo === 0) { o.cil(0.13, 0.01, 0.34, 0, -0.04, 0, TELA, '#4a9ac0', 9, [0, 0, Math.PI / 2]); o.tubo([[0.3, 0.02, 0.2], [0.5, 0.02, 0.45], [0.75, 0.02, 0.2], [1, 0.02, 0.5], [1.25, 0.02, 0.3]], 0.025, LISO, '#e8b840', 14); }
  else if (tipo === 1) { o.cil(0.07, 0.07, 0.34, 0, -0.1, 0, LISO, '#2f6a4c', 9, [0, 0, Math.PI / 2]).cil(0.028, 0.028, 0.2, 0.26, -0.03, 0, LISO, '#2f6a4c', 7, [0, 0, Math.PI / 2]); o.disco(0.24, -0.5, 0.02, 0.2, LISO, '#e8d8a0', [-Math.PI / 2, 0, 0]); }
  else { for (const [a, b, c] of [[0, 0, '#e0504a'], [0.36, 0.2, '#f0c040']]) bolita(o, 0.13, a, 0.13, b, c); o.tubo([[-0.6, 0.02, 0], [-0.4, 0.02, 0.3], [-0.15, 0.02, 0.05], [0.1, 0.02, 0.45], [0.4, 0.02, 0.5]], 0.025, LISO, '#d868a8', 14); }
}
export function tambor(t, x, z, y = 0, color = '#c8404a') { const { o } = pon(t, x, z, 20); o.cil(0.34, 0.34, 0.42, 0, y + 0.12, 0, TELA, color, 14).cil(0.35, 0.35, 0.03, 0, y + 0.54, 0, LISO, '#fff6e4', 14).aro(0.35, 0.025, 0, y + 0.54, 0, METAL, '#e0b048', [Math.PI / 2, 0, 0]).aro(0.35, 0.025, 0, y + 0.14, 0, METAL, '#e0b048', [Math.PI / 2, 0, 0]); for (const q of [-1, 1]) o.cil(0.015, 0.015, 0.42, q * 0.1, y + 0.4, 0, LISO, CLARA, 5, [0.2, 0, Math.PI / 2 - q * 0.4]); }

// Letrero luminoso. El material tiene la misma forma que el de las casas (no hay que compilar otro en plena partida).
const letreros = new Map();
export function letrero(t, x, y, z, rot, w, texto, fondo = '#5a2440') {
  if (!letreros.has(texto)) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 192; const g = c.getContext('2d', LIENZO);
    g.fillStyle = fondo; g.fillRect(0, 0, 1024, 192); g.strokeStyle = '#e8b848'; g.lineWidth = 12; g.strokeRect(10, 10, 1004, 172);
    g.fillStyle = '#ffe6a0'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 112px Georgia, serif'; g.fillText(texto, 512, 102, 940);
    const map = canvasTexture(c, true); map.anisotropy = 4;
    letreros.set(texto, new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: 0.55, roughness: 0.9 }));
  }
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, w * 0.1875, 0.05), letreros.get(texto));
  m.position.set(x, y, z); m.rotation.y = (rot * Math.PI) / 180; t.add(m);
}
// El escenario de la fiesta: tarima con telón, marco de bombillas, altavoces y el reloj de la cuenta atrás.
export function escenario(t, x, z, rot, w = 7, d = 3) {
  const { o, l } = pon(t, x, z, rot), h = 3.3, f = -d / 2 + 0.12, T = '#8a2c50';
  o.caja(w, 0.44, d, 0, 0, 0, TELA, T).caja(w + 0.14, 0.08, d + 0.14, 0, 0.42, 0, TABLA, CLARA); for (const a of [-1, 1]) o.caja(0.8, 0.22, 0.4, a * (w / 2 - 0.9), 0, d / 2 + 0.24, TABLA, MAD);
  for (const a of [-1, 1]) o.cil(0.11, 0.09, h, a * (w / 2 - 0.1), 0.45, f, TABLA, OSC, 8).caja(1.25, h - 0.75, 0.16, a * (w / 2 - 0.8), 0.5, f, TELA, T).caja(1.3, 0.09, 0.2, a * (w / 2 - 0.8), 1.35, f, METAL, '#e8b848');
  o.caja(w - 2.6, h - 0.8, 0.06, 0, 0.5, f - 0.05, TELA, '#3a3464').caja(w + 0.3, 0.5, 0.2, 0, h - 0.3, f + 0.03, TELA, '#a03860').caja(w + 0.34, 0.09, 0.26, 0, h + 0.2, f, METAL, '#e8b848');
  for (let i = 0; i < 16; i++) l.forma(new THREE.SphereGeometry(0.07, 7, 5), LISO, i % 2 ? '#ffe9a8' : '#ffb050', [(i - 7.5) * (w / 16), h - 0.33, f + 0.18]);
  for (let i = 0; i < 10; i++) l.forma(new THREE.SphereGeometry(0.055, 7, 5), LISO, '#ffe0a0', [(i - 4.5) * (w / 10), 0.38, d / 2 + 0.06]);
  for (const a of [-1, 1]) o.caja(0.62, 0.95, 0.5, a * (w / 2 - 0.45), 0.5, d / 2 - 0.45, ALTAVOZ, '#d8d0e0', [0, -a * 0.3, 0]);
  o.cil(0.62, 0.62, 0.12, 0, 1.72, f + 0.1, METAL, '#e8b848', 24, [Math.PI / 2, 0, 0]).disco(0.54, 0, 1.78, f + 0.17, RELOJ, '#fffaf0');
  for (const a of [-1.15, 1.15]) for (let i = 0; i < 3; i++) o.cristal(0.13, 0.3, a + (i - 1) * 0.28, 1.95 + (i % 2) * 0.35, f + 0.06, '#ffd860');
  for (const [dx, c] of [[-1.8, '#ff9ad0'], [0, '#ffd070'], [1.8, '#8ab8ff']]) { const g = (rot * Math.PI) / 180; t.h.en(x + dx * Math.cos(g) + (d / 2 + 0.9) * Math.sin(g), z - dx * Math.sin(g) + (d / 2 + 0.9) * Math.cos(g), 1.9, c, 0.28); }
}
// Centro de la plaza: la estrella de bronce, con flores y velas. Todo bajito, porque encima se pelea.
export function estrellaPlaza(t) {
  const { o, l } = pon(t, 0, 0);
  o.cil(0.62, 0.55, 0.09, 0, 0, 0, SILLAR, '#c0a888', 16).cil(0.4, 0.36, 0.06, 0, 0.09, 0, METAL, '#e0a848', 16); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; o.cristal(0.07, i % 2 ? 0.34 : 0.5, Math.cos(a) * 0.3, 0.16, Math.sin(a) * 0.3, '#ffd870', [0, -a, Math.PI / 2]); }
  o.bola(0.14, 0, 0.2, 0, METAL, '#fff0b0');
  for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU, x = Math.cos(a) * 1.08, z = Math.sin(a) * 1.08; if (i % 6 === 0) { o.cil(0.1, 0.1, 0.12, x, 0, z, LISO, '#fff2d8', 9); l.cristal(0.05, 0.16, x, 0.2, z, LUZ); t.h.en(x, z, 0.8, '#ffc050', 0.3); } else { bolita(o, 0.13, x, 0.05, z, '#5a8a44', [1, 0.7, 1]); bolita(o, 0.06, x, 0.16, z, ['#e0607a', '#ffe0a0', '#f0a040'][i % 3]); } }
}
