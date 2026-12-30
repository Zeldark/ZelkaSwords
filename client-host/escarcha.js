// Detalle de invierno: montones de nieve, cosas nevadas, muñecos de nieve y material de esquí.
// Como en maleza.js, cada pieza se coloca con (x, z, giro en grados) sobre los talleres t.o (sólido) y t.l (luz).
import * as THREE from 'three';
import { LISO, TABLA, METAL, TELA, pino } from './arenas.js';
import { cajon, saco, senal } from './maleza.js';
import { puesto } from './pueblo.js';
import { TAU } from './suelos.js';

const NIEVE = '#d0defb', MADERA = '#8a5e3c', CARBON = '#2a2430';
const pon = (t, x, z, rot = 0, s = 1) => { t.o.marco(x, z, rot, s); t.l.marco(x, z, rot, s); return t; };

// Media bola aplastada y desigual, que se funde con el suelo. Usa un punto liso de la imagen: la nieve no lleva vetas.
function monticulo(o, x, y, z, rx, rz, h, semilla = 0, rot = [0, 0, 0]) {
  const geo = new THREE.SphereGeometry(1, 16, 6, 0, TAU, 0, Math.PI / 2), p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i)), r = Math.hypot(p.getX(i), p.getZ(i));
    const k = 1 + 0.12 * Math.sin(a * 2 + semilla) + 0.07 * Math.sin(a * 3 + semilla * 2.3);
    p.setXYZ(i, p.getX(i) * k, Math.cos(Math.min(1, r) * Math.PI) * 0.5 + 0.5, p.getZ(i) * k);
    uv.setXY(i, 0.03, 0.03);
  }
  geo.scale(rx, h, rz); geo.computeVertexNormals();
  o.forma(geo, LISO, NIEVE, [x, y, z], rot);
}
export function ventisquero(t, x, z, rx, rz, h, rot = 0) {
  const { o } = pon(t, x, z, rot), s = t.rand() * 9;
  monticulo(o, 0, -0.03, 0, rx, rz, h, s);
  if (rx > 0.7) monticulo(o, rx * 0.55, -0.03, rz * 0.3, rx * 0.55, rz * 0.6, h * 0.6, s + 2);
}
// Nieve acumulada a lo largo de un borde, a trozos desiguales y con huecos.
export function cordon(t, x0, z0, x1, z1, h = 0.22, ancho = 0.42) {
  const L = Math.hypot(x1 - x0, z1 - z0), rot = (-Math.atan2(z1 - z0, x1 - x0) * 180) / Math.PI;
  for (let d = 0.4; d < L - 0.3;) {
    const l = 0.6 + t.rand() * 0.9;
    if (t.rand() < 0.8) ventisquero(t, x0 + ((x1 - x0) * d) / L, z0 + ((z1 - z0) * d) / L, l, ancho * (0.7 + t.rand() * 0.6), h * (0.6 + t.rand() * 0.7), rot);
    d += l * 1.35;
  }
}
// Nieve posada encima de algo, en el sitio de la pieza que se está montando.
const capa = (o, x, y, z, rx, rz, h = 0.14, rot) => monticulo(o, x, y - 0.02, z, rx, rz, h, x * 7 + z * 3 + rx, rot);
export const nevar = (t, x, y, z, rx, rz, h, rot) => capa(t.o, x, y, z, rx, rz, h, rot);

export function rocaNevada(t, x, z, r = 0.45) {
  const { o } = pon(t, x, z, t.rand() * 360);
  o.roca(r, 0, r * 0.28, 0, '#8a94ae', 0.75, 1).roca(r * 0.55, r * 0.95, r * 0.12, r * 0.3, '#9aa4bc', 0.7, 2);
  capa(o, -r * 0.05, r * 0.72, 0, r * 0.92, r * 0.85, r * 0.5); capa(o, r * 0.95, r * 0.4, r * 0.3, r * 0.5, r * 0.46, r * 0.26); capa(o, 0, -0.02, r * 0.5, r * 1.4, r * 0.8, r * 0.3);
}
export function cajaNevada(t, x, z, rot, s = 1, roto = false) { cajon(t, x, z, rot, s, roto); capa(t.o, 0, roto ? 0.46 : 0.78, 0, 0.5, 0.48, 0.2); capa(t.o, -0.3, 0, 0.42, 0.55, 0.28, 0.2); }
export function sacoNevado(t, x, z, s = 1) { saco(t, x, z, s, '#b89a70'); capa(t.o, 0, 0.56, 0, 0.24, 0.22, 0.16); capa(t.o, 0.1, 0, 0.2, 0.46, 0.34, 0.14); }
export function arbustoSeco(t, x, z, s = 1) {
  const { o } = pon(t, x, z, t.rand() * 360, s);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + t.rand() * 0.5, l = 0.3 + t.rand() * 0.25, h = 0.42 + t.rand() * 0.3, c = Math.cos(a), q = Math.sin(a);
    o.tubo([[0, 0, 0], [c * l * 0.4, h * 0.6, q * l * 0.4], [c * l, h, q * l]], 0.022, LISO, '#7a5a4c', 4);
    o.tubo([[c * l * 0.5, h * 0.66, q * l * 0.5], [c * l * 0.6 - q * 0.16, h * 0.95, q * l * 0.6 + c * 0.16]], 0.016, LISO, '#8a6858', 3);
    if (i % 2) capa(o, c * l * 0.85, h * 0.92, q * l * 0.85, 0.13, 0.12, 0.1);
  }
  capa(o, 0, 0, 0, 0.42, 0.38, 0.2);
}
export function pinito(t, x, z, h = 1.2) { pino(pon(t, x, z, t.rand() * 360).o, 0, 0, h, '#e8f0fc'); capa(t.o, 0, 0, 0, h * 0.38, h * 0.34, 0.16); }
export function ramaCaida(t, x, z, rot, s = 1) {
  const { o } = pon(t, x, z, rot, s);
  o.tubo([[-0.9, 0.08, 0], [-0.2, 0.13, 0.08], [0.4, 0.1, -0.04], [1, 0.16, 0.1]], 0.06, TABLA, MADERA, 8);
  for (const [a, k, c] of [[-0.3, 1, 0], [0.15, -1, 1], [0.5, 1, 1]]) { o.tubo([[a, 0.12, 0], [a + 0.25, 0.2, k * 0.25], [a + 0.5, 0.14, k * 0.5]], 0.032, TABLA, MADERA, 4); if (c) for (const q of [0.3, 0.45]) o.bola(0.13, a + q, 0.14, k * q, LISO, '#3f7264', [1.3, 0.5, 0.8]); }
  capa(o, -0.4, 0.13, 0.04, 0.4, 0.1, 0.09); capa(o, 0.45, 0.13, 0, 0.3, 0.1, 0.08); capa(o, -0.9, 0, 0.1, 0.5, 0.3, 0.16);
}
// Cristales de hielo que salen del suelo, con un brillo frío.
export function hielos(t, x, z, s = 1) {
  const { o, l } = pon(t, x, z, t.rand() * 360, s);
  for (const [a, b, h, i] of [[0, 0, 0.75, 0.08], [0.2, 0.1, 0.5, -0.35], [-0.18, 0.08, 0.55, 0.4], [0.05, -0.18, 0.4, 0.1], [-0.3, -0.1, 0.28, 0.6]]) l.cristal(0.11, h, a, h * 0.38, b, ['#a9d4ee', '#86bce0', '#6fa6d2'][Math.abs(Math.round(i * 10)) % 3], [0, h * 7, i]);
  capa(o, 0, 0, 0.05, 0.45, 0.38, 0.14); t.h.en(x, z, 0.95 * s, '#8ad0ff', 0.2);
}
export function banco(t, x, z, rot) {
  const { o } = pon(t, x, z, rot);
  for (const s of [-0.65, 0.65]) o.caja(0.1, 0.42, 0.45, s, 0, 0, TABLA, MADERA).caja(0.1, 0.5, 0.08, s, 0.42, -0.2, TABLA, MADERA);
  for (const d of [-0.12, 0.12]) o.caja(1.6, 0.06, 0.2, 0, 0.42, d, TABLA, '#b07c4c');
  o.caja(1.6, 0.2, 0.06, 0, 0.66, -0.2, TABLA, '#b07c4c');
  capa(o, -0.32, 0.48, 0, 0.42, 0.2, 0.13); capa(o, 0.1, 0.85, -0.2, 0.6, 0.08, 0.09); capa(o, 0.6, 0, 0.25, 0.5, 0.25, 0.18);
}
export function lenera(t, x, z, rot) {   // leña apilada, a lo largo de su x
  const { o } = pon(t, x, z, rot);
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4 - j; i++) {
    const a = (i - (3 - j) / 2) * 0.27, y = 0.14 + j * 0.23;
    o.forma(new THREE.CylinderGeometry(0.13, 0.13, 0.8, 9), TABLA, i % 2 ? MADERA : '#9a6c46', [a, y, 0], [Math.PI / 2, 0, 0]).disco(0.105, a, y, 0.405, LISO, '#d8b078');
  }
  capa(o, 0, 0.7, 0, 0.4, 0.4, 0.17); capa(o, -0.42, 0.28, 0, 0.18, 0.36, 0.12); capa(o, 0.42, 0.28, 0, 0.18, 0.36, 0.12);
}

// ---------- Muñecos de nieve ----------
// Bola de nieve lisa.
function bolaNieve(o, r, x, y, z) { const g = new THREE.SphereGeometry(r, 16, 11), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.03, 0.03); o.forma(g, LISO, NIEVE, [x, y, z], [0, 0, 0], [1, 0.94, 1]); }
function cabeza(o, x, y, z) {
  bolaNieve(o, 0.23, x, y, z);
  for (const s of [-1, 1]) o.bola(0.034, x + s * 0.085, y + 0.06, z + 0.2, LISO, CARBON);
  for (let i = -2; i <= 2; i++) o.bola(0.02, x + i * 0.045, y - 0.09 + Math.abs(i) * 0.014, z + 0.2, LISO, CARBON);
  o.forma(new THREE.ConeGeometry(0.045, 0.28, 7), LISO, '#f08a3a', [x, y, z + 0.34], [Math.PI / 2, 0, 0]);
}
function sombrero(o, tipo, x, y, z, color) {
  if (tipo === 'copa') o.cil(0.27, 0.27, 0.035, x, y, z, LISO, CARBON).cil(0.17, 0.19, 0.28, x, y + 0.03, z, LISO, CARBON).cil(0.178, 0.18, 0.07, x, y + 0.04, z, LISO, color);
  else if (tipo === 'cubo') o.cil(0.23, 0.17, 0.3, x, y - 0.03, z, METAL, '#a8b4c8', 14, [0.1, 0, 0.16]).aro(0.2, 0.012, x, y + 0.03, z + 0.05, METAL, '#707a90', [0.5, 0, 0]);
  else if (tipo === 'orejeras') { o.aro(0.24, 0.022, x, y - 0.17, z, LISO, CARBON, [0, 0, 0], Math.PI); for (const s of [-1, 1]) o.bola(0.085, x + s * 0.24, y - 0.17, z, LISO, color); }
  else o.cil(0.215, 0.04, 0.32, x, y - 0.05, z, TELA, color, 12, [-0.12, 0, 0.1]).aro(0.2, 0.05, x, y - 0.02, z, LISO, '#f4eede', [Math.PI / 2, 0, 0]).bola(0.07, x - 0.03, y + 0.29, z - 0.03, LISO, '#f4eede');
}
// gorro: 'lana' | 'copa' | 'cubo' | 'orejeras'. mano: 'escoba' | 'farol'. Con `caido` se ha deshecho y la cabeza rueda por el suelo.
export function muneco(t, x, z, rot, s = 1, { gorro = 'lana', color = '#c8584c', mano = null, caido = false } = {}) {
  const { o, l } = pon(t, x, z, rot, s), palo = (p) => o.tubo(p, 0.022, TABLA, '#6a4634', 4);
  capa(o, 0, 0, 0, 0.62, 0.55, 0.16); bolaNieve(o, 0.42, 0, 0.36, 0);
  if (caido) {
    bolaNieve(o, 0.3, 0.62, 0.24, 0.18); cabeza(o, 1.02, 0.2, 0.55); sombrero(o, gorro, 0.45, 0.06, 0.85, color);
    palo([[0.6, 0.45, 0.2], [0.7, 0.72, 0.1], [0.62, 0.92, 0]]); palo([[-0.6, 0.03, 0.5], [-0.3, 0.04, 0.62], [0, 0.03, 0.55]]);
    o.tubo([[-0.1, 0.72, 0.1], [0.2, 0.6, 0.3], [0.32, 0.3, 0.45], [0.25, 0.04, 0.62]], 0.05, TELA, color, 8); return;
  }
  bolaNieve(o, 0.31, 0, 0.92, 0); cabeza(o, 0, 1.34, 0); sombrero(o, gorro, 0, 1.52, 0, color);
  for (const y of [0.84, 1]) o.bola(0.035, 0, y, 0.305, LISO, CARBON);
  o.aro(0.21, 0.055, 0, 1.16, 0, TELA, color, [Math.PI / 2, 0, 0]).caja(0.12, 0.3, 0.05, 0.14, 0.86, 0.27, TELA, color, [-0.1, 0, 0.12]);
  for (const k of [-1, 1]) { palo([[k * 0.26, 0.98, 0], [k * 0.45, 1.05, 0.08], [k * 0.62, 1.2, 0.12]]); palo([[k * 0.5, 1.08, 0.09], [k * 0.62, 1.06, 0.18]]); }
  if (mano === 'escoba') { o.cil(0.022, 0.022, 1.3, 0.62, 0.2, 0.14, TABLA, '#b8844e', 5); o.cil(0.13, 0.04, 0.3, 0.62, 0, 0.14, TELA, '#e0b860', 8); }
  if (mano === 'farol') { o.caja(0.2, 0.05, 0.2, 0.62, 1.1, 0.14, METAL, '#5a4a40').caja(0.2, 0.04, 0.2, 0.62, 0.84, 0.14, METAL, '#5a4a40'); l.caja(0.14, 0.22, 0.14, 0.62, 0.88, 0.14, LISO, '#ffd070'); t.h.en(x, z, 1.4 * s, '#ffb850', 0.3); }
}
// Muralla baja de bolas, para la guerra de nieve.
export function parapeto(t, x, z, rot, n = 5) {
  const { o } = pon(t, x, z, rot);
  for (let j = 0; j < 2; j++) for (let i = 0; i < n - j; i++) { const a = (i - (n - 1 - j) / 2) * 0.46; bolaNieve(o, 0.27, a, 0.22 + j * 0.38, -a * a * 0.12); }
  capa(o, 0, 0, 0.1, n * 0.3, 0.45, 0.2);
  for (const [a, b] of [[-0.3, -0.7], [-0.12, -0.75], [-0.2, -0.58], [0.5, -0.8]]) bolaNieve(o, 0.1, a, 0.09, b);
}

// ---------- Puestos, trineos y pista ----------
// Toldo con nieve encima, sobre un puesto de pueblo.js.
export function puestoNevado(t, x, z, rot, color) {
  t.add(puesto(color).malla(x, z, rot));
  const { o } = pon(t, x, z, rot);
  capa(o, 0, 2.06, -0.5, 1.3, 0.34, 0.13, [0.32, 0, 0]); capa(o, -0.7, 1.9, -0.05, 0.5, 0.42, 0.1, [0.32, 0, 0]); capa(o, 0.75, 1.72, 0.55, 0.4, 0.3, 0.08, [0.32, 0, 0]);
  capa(o, -1, 0, 0.8, 0.5, 0.35, 0.22); capa(o, 1.05, 0, 0.75, 0.45, 0.3, 0.18);
}
// El puesto de la aldea: todo para vestir a un muñeco (gorros, bufandas, zanahorias y carbón).
export function puestoMunecos(t, x, z, rot, color) {
  puestoNevado(t, x, z, rot, color);
  const { o } = pon(t, x, z, rot);
  sombrero(o, 'copa', -0.8, 0.8, 0.4, '#c8584c'); sombrero(o, 'lana', -0.25, 0.86, 0.42, '#4a8ac0');
  o.cil(0.2, 0.26, 0.2, 0.35, 0.8, 0.4, TELA, '#b8844e', 10); for (const [a, b, g] of [[0.27, 0.36, 0.3], [0.38, 0.45, -0.3], [0.42, 0.33, 0.1]]) o.forma(new THREE.ConeGeometry(0.05, 0.3, 7), LISO, '#f08a3a', [a, 1.06, b], [Math.PI, 0, g]);
  for (const [a, b] of [[0.8, 0.35], [0.92, 0.45], [0.78, 0.5], [0.85, 0.42]]) o.bola(0.075, a, 0.87, b, LISO, CARBON);
  ['#c8584c', '#e8c040', '#58a070'].forEach((c, i) => o.caja(0.14, 0.5, 0.04, -0.7 + i * 0.26, 0.98, 1.09, TELA, c));
}
// Trineo de madera olvidado, medio hundido en la nieve y con la cuerda suelta.
export function trineoViejo(t, x, z, rot) {
  const { o } = pon(t, x, z, rot);
  for (const s of [-0.34, 0.34]) o.tubo([[1.15, 0.72, s], [1.2, 0.45, s], [0.95, 0.22, s], [-1, 0.02, s]], 0.045, TABLA, '#7a4e34', 10).caja(0.07, 0.24, 0.07, 0.35, 0.18, s, TABLA, '#7a4e34').caja(0.07, 0.24, 0.07, -0.45, 0.08, s, TABLA, '#7a4e34');
  for (const d of [-0.28, 0, 0.28]) o.caja(1.7, 0.06, 0.24, -0.05, 0.36, d, TABLA, '#b07444', [0, 0, 0.12]);
  o.tubo([[1.2, 0.6, 0], [1.6, 0.2, 0.2], [1.9, 0.04, 0.55], [2.3, 0.04, 0.35]], 0.025, LISO, '#d8c8a0', 10);
  o.caja(0.5, 0.34, 0.5, 0.2, 0.45, 0.02, TELA, '#7a9a78', [0, 0.2, 0.12]);
  capa(o, -0.75, 0, 0.1, 0.75, 0.75, 0.52); capa(o, 0.2, 0.81, 0.02, 0.28, 0.27, 0.13); capa(o, 0.9, 0, -0.3, 0.55, 0.4, 0.2);
}
export function senalNevada(t, x, z, rot) { senal(t, x, z, rot); capa(t.o, -0.1, 1.53, 0, 0.16, 0.15, 0.14); capa(t.o, 0.1, 1.36, 0.09, 0.42, 0.09, 0.08); capa(t.o, -0.15, 0.96, 0.09, 0.4, 0.09, 0.07); capa(t.o, 0, 0, 0, 0.5, 0.42, 0.26); }
// Señal de pista: poste con un disco del color de la dificultad (o un rombo de aviso).
export function senalPista(t, x, z, rot, color, rombo = false) {
  const { o } = pon(t, x, z, rot);
  o.cil(0.05, 0.045, 1.35, 0, 0, 0, TABLA, MADERA, 6);
  for (const [r, c, d] of [[0.36, '#f4f0e4', 0.05], [0.29, color, 0.09]]) o.forma(new THREE.CylinderGeometry(r, r, 0.05, rombo ? 4 : 22), LISO, c, [0, 1.32, d], [Math.PI / 2, 0, 0]);
  if (rombo) o.caja(0.055, 0.2, 0.02, 0, 1.28, 0.12, LISO, CARBON).caja(0.055, 0.05, 0.02, 0, 1.19, 0.12, LISO, CARBON);
  else for (const y of [1.22, 1.36]) for (const s of [-1, 1]) o.caja(0.2, 0.055, 0.02, s * 0.065, y - 0.02, 0.125, LISO, '#f4f0e4', [0, 0, s * 0.7]);   // dos flechas hacia abajo
  capa(o, 0, 1.64, 0.05, 0.22, 0.11, 0.1); capa(o, 0, 0, 0, 0.42, 0.36, 0.24);
}
// Banderín de eslalon. Dentro de la sala va bajito (h = 0.5), que por ahí se corre.
export function banderin(t, x, z, color, h = 0.5) {
  const { o, l } = pon(t, x, z, 45), f = new THREE.Shape(); f.moveTo(0, 0); f.lineTo(h * 0.75, -h * 0.2); f.lineTo(0, -h * 0.45);
  o.cil(0.025, 0.02, h, 0, 0, 0, LISO, '#f4f0e4', 5); l.forma(new THREE.ExtrudeGeometry(f, { depth: 0.04, bevelEnabled: false }), LISO, color, [0.02, h, -0.02]); capa(o, 0, 0, 0, 0.2, 0.18, 0.09);
}
export function puertaEslalon(t, x, z, rot, color) {
  const { o } = pon(t, x, z, rot);
  for (const s of [-0.75, 0.75]) { o.cil(0.035, 0.03, 1.15, s, 0, 0, LISO, color, 6); capa(o, s, 0, 0, 0.28, 0.25, 0.16); }
  o.caja(1.5, 0.36, 0.03, 0, 0.7, 0, TELA, color).caja(1.5, 0.08, 0.035, 0, 0.84, 0, LISO, '#f4f0e4');
}
// Soporte con esquís y bastones apoyados.
export function esquis(t, x, z, rot, colores = ['#4a8ac0', '#e8b840', '#58a070']) {
  const { o } = pon(t, x, z, rot), w = colores.length * 0.42;
  for (const s of [-1, 1]) o.caja(0.09, 0.95, 0.09, (s * w) / 2 + s * 0.12, 0, -0.1, TABLA, MADERA);
  o.caja(w + 0.34, 0.08, 0.1, 0, 0.8, -0.06, TABLA, '#b07c4c'); capa(o, 0, 0.87, -0.06, w / 2, 0.09, 0.08);
  colores.forEach((c, i) => {
    const a = (i - (colores.length - 1) / 2) * 0.42;
    for (const s of [-0.075, 0.075]) o.caja(0.11, 1.45, 0.035, a + s, 0.02, 0.12, LISO, c, [-0.2, 0, s * 0.3]).caja(0.115, 0.12, 0.04, a + s, 0.62, 0.13, LISO, '#f4f0e4', [-0.2, 0, s * 0.3]);
    o.cil(0.014, 0.014, 1.15, a + 0.2, 0, 0.14, METAL, '#c8d0dc', 4, [-0.2, 0, 0]).cil(0.06, 0.06, 0.015, a + 0.2, 0.1, 0.24, LISO, CARBON, 8);
  });
  capa(o, 0, 0, 0.25, w * 0.75, 0.32, 0.18);
}
// Barrera de postes y cuerda, con nieve en cada poste. De (x0, z0) a (x1, z1).
export function barrera(t, x0, z0, x1, z1, h = 0.72) {
  const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.7)), { o } = pon(t, 0, 0), P = (i) => [x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n];
  for (let i = 0; i <= n; i++) {
    const [x, z] = P(i);
    o.cil(0.075, 0.065, h, x, 0, z, TABLA, i % 2 ? MADERA : '#9a6c46', 7); capa(o, x, h, z, 0.12, 0.12, 0.11); capa(o, x, 0, z, 0.34, 0.3, 0.2);
    if (i) { const [a, b] = P(i - 1); for (const [y, c] of [[h - 0.12, '#e0c890'], [h * 0.45, '#e0c890']]) o.tubo([[a, y, b], [(a + x) / 2, y - 0.12, (b + z) / 2], [x, y, z]], 0.024, LISO, c, 8); }
  }
}
