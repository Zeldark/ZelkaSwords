// Lo gastado de las mazmorras: cascotes, columnas rotas, estatuas, armas, sepulcros y el trajín del almacén.
// Como en maleza.js, cada pieza se coloca con (x, z, giro en grados) sobre los talleres t.o (sólido) y t.l (luz).
// Lo que va en medio de la sala no pasa de 0,35 de alto: se pisa y no tapa a nadie.
import * as THREE from 'three';
import { SILLAR, LISO, TABLA, METAL, TELA, barrica } from './arenas.js';
import { TAU } from './suelos.js';

const PIEDRAS = ['#847ca0', '#6c6586', '#968eac', '#777090'], REMATE = '#a49cbc', HUESO = '#e2d6ba', MADERA = '#8a5e3c', HIERRO = '#6a6478';
const pon = (t, x, z, rot = 0, s = 1) => { t.o.marco(x, z, rot, s); t.l.marco(x, z, rot, s); return t; };
const plano = [-Math.PI / 2, 0, 0], anillo = [Math.PI / 2, 0, 0];

// ---------- Piedra rota ----------
// Montoncito desigual de cascotes: unos pocos grandes en medio y piedrecillas alrededor.
export function cascotes(t, x, z, r = 0.7, n = 9, tonos = PIEDRAS) {
  const { o } = pon(t, x, z, t.rand() * 360);
  for (let i = 0; i < n; i++) {
    const k = i / n, a = i * 2.4 + t.rand(), d = r * Math.sqrt(k) * (0.8 + t.rand() * 0.4), q = (0.2 - k * 0.13) * (0.8 + t.rand() * 0.5);
    if (i % 3 === 1) o.roca(q, Math.cos(a) * d, q * 0.35, Math.sin(a) * d, tonos[i % tonos.length], 0.7, i);
    else o.caja(q * 2, q * 1.15, q * 1.4, Math.cos(a) * d, -0.02, Math.sin(a) * d, LISO, tonos[i % tonos.length], [(t.rand() - 0.5) * 0.6, a, (t.rand() - 0.5) * 0.5]);
  }
}
// Losa levantada y partida en dos, con tierra debajo.
export function losaLevantada(t, x, z, rot, s = 1, color = PIEDRAS[0]) {
  const { o } = pon(t, x, z, rot, s);
  o.disco(0.72, 0, 0.012, 0, LISO, '#2a2234', plano);
  o.caja(0.62, 0.1, 1, -0.38, 0.02, 0, LISO, color, [0, 0.06, 0.13]).caja(0.5, 0.1, 0.92, 0.36, 0, 0.06, LISO, PIEDRAS[2], [0.05, -0.14, -0.06]);
  for (const [a, b, q] of [[0.05, 0.5, 0.09], [0.02, -0.55, 0.07], [0.75, -0.3, 0.06]]) o.roca(q, a, 0.03, b, PIEDRAS[1], 0.7, q * 40);
}
// Columna partida: queda el pie y los tambores han rodado por el suelo (`cae`: hacia dónde, en grados; null = no hay).
export function columnaRota(t, x, z, h = 1.4, cae = null, r = 0.3, [P, Q, C] = [PIEDRAS[0], PIEDRAS[2], REMATE]) {
  const { o } = pon(t, x, z, t.rand() * 90);
  o.caja(r * 2.7, 0.18, r * 2.7, 0, 0, 0, LISO, C).cil(r * 1.2, r * 1.05, 0.14, 0, 0.18, 0, LISO, C, 12).cil(r, r * 0.94, h - 0.32, 0, 0.32, 0, SILLAR, P, 12);
  for (const [a, b, q] of [[-0.4, 0.1, 0.55], [0.35, 0.3, 0.42], [0.1, -0.45, 0.48], [0, 0, 0.62]]) o.roca(r * q, a * r, h - 0.02, b * r, q > 0.5 ? P : Q, 0.9, q * 20);
  if (cae === null) return;
  pon(t, x, z, cae);
  for (const [d, l, g] of [[r * 3.2, 0.55, 0.15], [r * 5.6, 0.42, -0.4]]) o.forma(new THREE.CylinderGeometry(r * 0.94, r * 0.94, l, 12), SILLAR, Q, [d, r * 0.9, g * 0.7], [Math.PI / 2, 0, g]);
}
// Pilar con su capitel, para dar altura detrás de los muros. Roto por arriba si `h` es baja.
export function pilar(t, x, z, h = 2.7, entero = true) {
  const { o } = pon(t, x, z);
  o.caja(0.8, 0.25, 0.8, 0, 0, 0, LISO, REMATE).cil(0.28, 0.25, h - 0.55, 0, 0.25, 0, SILLAR, PIEDRAS[0], 10);
  if (entero) o.cil(0.26, 0.42, 0.2, 0, h - 0.3, 0, LISO, REMATE, 10).caja(0.86, 0.14, 0.86, 0, h - 0.12, 0, LISO, REMATE);
  else for (const [a, b, q] of [[-0.1, 0.05, 0.18], [0.12, 0.06, 0.13], [0, -0.12, 0.16]]) o.roca(q, a, h - 0.28, b, PIEDRAS[1], 1, q * 50);
}
// Estandarte viejo y desgarrado en su barra. Cuelga de la altura `y`.
export function estandarteViejo(t, x, z, rot, y, w, h, color, borde) {
  const { o } = pon(t, x, z, rot), f = new THREE.Shape(), n = 6;
  f.moveTo(-w / 2, 0); f.lineTo(w / 2, 0);
  for (let i = 0; i <= n; i++) f.lineTo(w / 2 - (w * i) / n, -h * (i % 2 ? 0.98 : 0.74 + t.rand() * 0.14));
  const roto = new THREE.Path(); roto.moveTo(w * 0.12, -h * 0.52); roto.lineTo(w * 0.26, -h * 0.58); roto.lineTo(w * 0.18, -h * 0.74); roto.lineTo(w * 0.06, -h * 0.64); f.holes.push(roto);
  const geo = new THREE.ShapeGeometry(f), p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, 1 + p.getY(i) / h);
  o.forma(geo, TELA, color, [0, y, 0.02]).cil(0.035, 0.035, w + 0.24, 0, y - (w + 0.24) / 2, 0.02, METAL, '#a8874a', 6, [0, 0, Math.PI / 2]);
  o.caja(w * 0.96, 0.07, 0.02, 0, y - h * 0.16, 0.04, LISO, borde).forma(new THREE.CircleGeometry(w * 0.2, 4), LISO, borde, [-w * 0.08, y - h * 0.38, 0.045]);
}
// Cadenas gruesas que caen en curva entre dos puntos altos.
export function catenaria(t, a, b, cae = 0.6) {
  const { o } = pon(t, 0, 0), n = Math.max(5, Math.round(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 0.17));
  for (let i = 0; i <= n; i++) { const u = i / n; o.aro(0.085, 0.024, a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * cae, a[2] + (b[2] - a[2]) * u, METAL, '#8a849c', [i % 2 ? 0 : Math.PI / 2, i % 2 ? 0.5 : 0, 0.4]); }
}

// ---------- La Entrada: guardia ----------
export function espada(o, x, y, z, rot, s = 1, color = '#c4ccd8') {
  const g = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(s, s, s)), M = o.M.clone();
  o.M.multiply(g); o.caja(0.1, 0.85, 0.03, 0, 0.12, 0, METAL, color).forma(new THREE.ConeGeometry(0.05, 0.14, 4), METAL, color, [0, 1.04, 0], [0, Math.PI / 4, 0], [1, 1, 0.4]).caja(0.36, 0.06, 0.07, 0, 0.08, 0, METAL, '#c89a40').cil(0.03, 0.03, 0.22, 0, -0.14, 0, TABLA, '#5a3a2c', 6).bola(0.05, 0, -0.16, 0, METAL, '#c89a40');
  o.M.copy(M);
}
export function escudo(o, x, y, z, rot, r = 0.36, color = '#4a6a9c', franja = '#d8c890') {
  const f = new THREE.Shape(); f.moveTo(-r, r); f.lineTo(r, r); f.quadraticCurveTo(r * 1.02, -r * 0.5, 0, -r * 1.25); f.quadraticCurveTo(-r * 1.02, -r * 0.5, -r, r);
  const M = o.M.clone(); o.M.multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(1, 1, 1)));
  const liso = (g) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.3, 0.3); return g; };
  o.forma(liso(new THREE.ExtrudeGeometry(f, { depth: 0.05, bevelEnabled: false })), LISO, '#9a94a8', [0, 0, 0]).forma(liso(new THREE.ShapeGeometry(f)), LISO, color, [0, 0, 0.055], [0, 0, 0], [0.86, 0.86, 1]);
  o.caja(r * 0.24, r * 1.7, 0.02, 0, -r * 0.95, 0.065, LISO, franja).caja(r * 1.5, r * 0.24, 0.02, 0, r * 0.2, 0.065, LISO, franja).bola(r * 0.16, 0, r * 0.32, 0.08, METAL, '#e0c060');
  o.M.copy(M);
}
// Armero: tablón con ganchos, lanzas y espadas de pie, y escudos apoyados abajo.
export function armero(t, x, z, rot) {
  const { o } = pon(t, x, z, rot);
  for (const s of [-0.85, 0.85]) o.caja(0.11, 1.25, 0.11, s, 0, -0.12, TABLA, MADERA);
  for (const y of [0.45, 1.05]) o.caja(1.95, 0.1, 0.1, 0, y, -0.1, TABLA, '#a4724a');
  for (const [a, l] of [[-0.62, 1.8], [-0.4, 1.65]]) o.cil(0.028, 0.028, l, a, 0, 0.06, TABLA, '#a87a4c', 5, [-0.1, 0, 0]).cil(0.075, 0, 0.26, a, l - 0.02, -0.1, METAL, '#c4ccd8', 4);
  espada(o, -0.08, 1.02, 0.04, [Math.PI, 0, 0.06]); espada(o, 0.26, 1.02, 0.04, [Math.PI, 0, -0.05], 0.92);
  escudo(o, 0.66, 0.46, 0.14, [-0.22, 0, 0.12]); escudo(o, 0.2, 0.36, 0.34, [-0.34, 0, -0.2], 0.28, '#8a4a50');
}
// Restos de una pelea, tirados por el suelo.
export function armasCaidas(t, x, z, rot) {
  const { o } = pon(t, x, z, rot);
  escudo(o, 0, 0.09, 0, [-Math.PI / 2 + 0.12, 0, 0.5], 0.4); espada(o, 0.55, 0.05, 0.42, [Math.PI / 2, 0, -0.7]);
  o.cil(0.026, 0.026, 1.05, -0.65, -0.49, 0.35, TABLA, '#a87a4c', 5, [0, 0.4, Math.PI / 2]).cil(0.026, 0.026, 0.5, 0.35, -0.21, 0.8, TABLA, '#a87a4c', 5, [0, -0.5, Math.PI / 2]);
  o.bola(0.17, -0.5, 0.13, -0.42, METAL, '#a8b0c0', [1, 1.05, 1], [1.2, 0.4, 0.5]);
}
// Guardián de piedra con la espada clavada. `rota`: ha perdido la cabeza, que está a sus pies.
export function guardian(t, x, z, rot, s = 1, rota = false) {
  const { o } = pon(t, x, z, rot, s), P = '#9a92b0', S = '#7d7596';
  o.caja(1.05, 0.28, 0.9, 0, 0, 0, SILLAR, PIEDRAS[1]).caja(1.15, 0.1, 1, 0, 0.28, 0, LISO, REMATE);
  for (const k of [-1, 1]) o.cil(0.16, 0.13, 0.62, k * 0.17, 0.38, 0, LISO, S, 8).caja(0.24, 0.13, 0.38, k * 0.17, 0.38, 0.08, LISO, P).bola(0.2, k * 0.36, 1.62, 0, LISO, P).tubo([[k * 0.38, 1.55, 0], [k * 0.42, 1.25, 0.12], [k * 0.08, 1.12, 0.36]], 0.09, LISO, S, 6);
  o.cil(0.36, 0.27, 0.32, 0, 0.92, 0, LISO, S, 10).cil(0.25, 0.34, 0.55, 0, 1.2, 0, LISO, P, 10);
  o.caja(0.12, 0.95, 0.05, 0, 0.36, 0.42, LISO, P).caja(0.5, 0.08, 0.09, 0, 1.26, 0.42, LISO, REMATE).cil(0.04, 0.04, 0.24, 0, 1.3, 0.42, LISO, S, 6);
  const cabeza = (a, y, b, g) => o.bola(0.22, a, y, b, LISO, P, [1, 1.12, 1], g).caja(0.3, 0.06, 0.06, a, y - 0.02, b + 0.19, LISO, '#2c2638').caja(0.07, 0.3, 0.42, a, y + 0.1, b, LISO, S);
  if (rota) { for (const [a, b, q] of [[0, 0, 0.13], [0.1, 0.06, 0.08], [-0.1, -0.03, 0.09]]) o.roca(q, a, 1.76, b, S, 0.8, q * 30); cabeza(0.62, 0.2, 0.75, [0.3, 0.4, 1]); o.roca(0.12, 0.3, 0.06, 0.85, S, 0.7, 2); }
  else cabeza(0, 1.98, 0, [0, 0, 0]);
  for (const [a, y, b, q] of [[-0.4, 0.4, 0.3, 0.13], [0.3, 1.78, -0.1, 0.12]]) o.bola(q, a, y, b, LISO, '#5c7a52', [1.2, 0.45, 1]);   // musgo
}
// Brasero grande de hierro sobre tres patas, con su llama.
export function granBrasero(t, x, z, h = 1, s = 0.95, colores, luz = '#ffa040') {
  const { o, l } = pon(t, x, z);
  o.caja(0.95, 0.14, 0.95, 0, 0, 0, SILLAR, PIEDRAS[1]);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5, c = Math.cos(a), q = Math.sin(a); o.tubo([[c * 0.4, 0.12, q * 0.4], [c * 0.16, h * 0.5, q * 0.16], [c * 0.34, h, q * 0.34]], 0.045, METAL, '#55506a', 6); }
  o.torno([[0, 0], [0.26, 0.03], [0.48, 0.22], [0.54, 0.4], [0.48, 0.4], [0, 0.3]], 0, h - 0.12, 0, METAL, '#55506a', 14).aro(0.52, 0.045, 0, h + 0.28, 0, METAL, HIERRO, anillo);
  for (let i = 0; i < 6; i++) { const a = i * 1.1; l.roca(0.1, Math.cos(a) * 0.26, h + 0.25, Math.sin(a) * 0.26, i % 2 ? '#ff9a30' : '#c8501c', 0.7, i); }
  t.flame(x, h + 0.36, z, s, colores); t.h.en(x, z, 3, luz, 0.5);
}

// ---------- La Cripta ----------
export function velas(t, x, z, n = 4, color = '#c0a0ff', y = 0) {
  const { o, l } = pon(t, x, z, t.rand() * 360);
  for (let i = 0; i < n; i++) { const a = i * 2.4, k = 0.09 + i * 0.045, h = 0.12 + ((i * 5) % 4) * 0.075, u = Math.cos(a) * k, v = Math.sin(a) * k; o.cil(0.06, 0.05, h, u, y, v, LISO, '#ece2cc', 7).cil(0.09, 0.07, 0.025, u, y, v, LISO, '#d8ccb4', 8); l.bola(0.055, u, y + h + 0.08, v, LISO, '#e8d4ff', [0.8, 1.9, 0.8]); }
  t.h.en(x, z, 0.9 + n * 0.12, color, 0.3);
}
function craneo(o, x, y, z, r, rot = 0) {
  const c = Math.cos(rot), s = Math.sin(rot), p = (a, b) => [x + a * c + b * s, z - a * s + b * c];
  o.bola(r, x, y, z, LISO, HUESO, [1, 0.94, 1.05]); { const [a, b] = p(0, r * 0.55); o.caja(r * 1.05, r * 0.55, r * 0.7, a, y - r * 0.95, b, LISO, HUESO, [0, rot, 0]); }
  for (const k of [-1, 1]) { const [a, b] = p(k * r * 0.4, r * 0.88); o.bola(r * 0.27, a, y - r * 0.05, b, LISO, '#2a2030', [1, 1, 0.6], [0, rot, 0]); }
}
const hueso = (o, x, y, z, l, rot) => { const c = Math.cos(rot) * l * 0.5, s = -Math.sin(rot) * l * 0.5; o.forma(new THREE.CylinderGeometry(0.028, 0.028, l, 5), LISO, HUESO, [x, y, z], [0, rot, Math.PI / 2]); for (const k of [-1, 1]) for (const q of [-0.03, 0.03]) o.bola(0.042, x + k * c - (q * s) / l, y, z + k * s + (q * c) / l, LISO, HUESO); };
export function huesos(t, x, z, r = 0.5, n = 7, cabezas = 2) {
  const { o } = pon(t, x, z, t.rand() * 360);
  for (let i = 0; i < n; i++) { const a = i * 2.4, k = r * Math.sqrt(i / n); hueso(o, Math.cos(a) * k, 0.05 + (i % 3) * 0.035, Math.sin(a) * k, 0.3 + (i % 3) * 0.07, a * 1.3); }
  for (let i = 0; i < cabezas; i++) craneo(o, Math.cos(i * 2.2) * r * 0.55, 0.13, Math.sin(i * 2.2) * r * 0.55, 0.13, i * 1.9 - 0.3);
}
// Sarcófago de piedra. `corrida`: la tapa está girada y se ve el hueco. A lo largo de su z.
export function sarcofago(t, x, z, rot, s = 1, corrida = false) {
  const { o, l } = pon(t, x, z, rot, s);
  o.caja(1.12, 0.12, 2.05, 0, 0, 0, LISO, REMATE).caja(0.92, 0.5, 1.85, 0, 0.12, 0, SILLAR, PIEDRAS[0]).caja(1.04, 0.07, 1.97, 0, 0.6, 0, LISO, REMATE);
  for (const k of [-0.5, 0, 0.5]) o.caja(0.05, 0.3, 0.26, 0.47, 0.2, k * 1.1, LISO, PIEDRAS[1]);
  const [g, a, b] = corrida ? [0.32, 0.34, 0.12] : [0, 0, 0];
  if (corrida) { o.caja(0.72, 0.02, 1.62, 0, 0.665, 0, LISO, '#17111f'); craneo(o, -0.18, 0.74, -0.52, 0.14, 0.4); hueso(o, -0.22, 0.71, -0.1, 0.4, 1.4); hueso(o, -0.3, 0.71, 0.2, 0.36, 1.8); }
  o.caja(0.96, 0.12, 1.88, a, corrida ? 0.69 : 0.67, b, LISO, PIEDRAS[2], [0, g, corrida ? -0.1 : 0]);
  const M = o.M.clone(); o.M.multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, g, corrida ? -0.1 : 0)).setPosition(a, corrida ? 0.72 : 0.67, b));
  o.caja(0.13, 0.04, 1.2, 0, 0.11, 0.05, LISO, PIEDRAS[1]).caja(0.52, 0.04, 0.13, 0, 0.11, -0.3, LISO, PIEDRAS[1]); o.M.copy(M);
}
// La tumba del rey: dos escalones, la figura tumbada con su corona y su espada, y velas en las esquinas. A lo largo de su x.
export function tumbaReal(t, x, z, rot) {
  const { o, l } = pon(t, x, z, rot), P = '#b8b0cc', ORO = '#e8bc4c';
  o.caja(3.3, 0.14, 1.6, 0, 0, 0.1, LISO, PIEDRAS[1]).caja(2.9, 0.14, 1.3, 0, 0.14, 0, LISO, REMATE).caja(2.5, 0.55, 0.95, 0, 0.28, 0, SILLAR, PIEDRAS[0]).caja(2.7, 0.1, 1.12, 0, 0.83, 0, LISO, REMATE);
  for (const k of [-0.95, -0.32, 0.32, 0.95]) o.forma(new THREE.CircleGeometry(0.17, 4), METAL, ORO, [k, 0.55, 0.49]);
  o.caja(2.1, 0.05, 0.75, 0, 0.93, 0, TELA, '#6a4a94').caja(0.5, 0.1, 0.5, -0.82, 0.96, 0, LISO, '#d8ccb4');
  o.bola(0.17, -0.82, 1.14, 0, LISO, P).cil(0.24, 0.28, 0.98, 0.1, 0.63, 0, LISO, P, 9, [0, 0, Math.PI / 2]).bola(0.27, -0.42, 1.08, 0, LISO, P, [0.8, 0.75, 1.15]).bola(0.14, 0.78, 1.1, 0.1, LISO, P, [1, 1.1, 0.7]).bola(0.14, 0.78, 1.1, -0.1, LISO, P, [1, 1.1, 0.7]);
  o.aro(0.15, 0.03, -0.96, 1.16, 0, METAL, ORO, [0, Math.PI / 2, 0]); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; o.forma(new THREE.ConeGeometry(0.035, 0.13, 4), METAL, ORO, [-1.03, 1.16 + Math.sin(a) * 0.15, Math.cos(a) * 0.15], [0, 0, Math.PI / 2]); }
  espada(o, -0.3, 1.33, 0, [0, Math.PI / 2, -Math.PI / 2], 0.95, '#d8dce8');
  for (const a of [-1.5, 1.5]) { o.cil(0.13, 0.05, 0.1, a, 0.14, 0.62, METAL, ORO, 8).cil(0.03, 0.03, 0.62, a, 0.2, 0.62, METAL, ORO, 6).cil(0.05, 0.14, 0.09, a, 0.8, 0.62, METAL, ORO, 8).cil(0.055, 0.05, 0.22, a, 0.88, 0.62, LISO, '#f0e8d4', 7); l.bola(0.06, a, 1.18, 0.62, LISO, '#d8b8ff', [0.8, 1.8, 0.8]); }
  t.h.en(x, z, 3.2, '#a070ff', 0.42);
}
// Ataúd de madera de pie contra el muro, con la tapa entreabierta.
export function ataudDePie(t, x, z, rot, abierto = true) {
  const { o } = pon(t, x, z, rot), f = new THREE.Shape(); [[-0.26, 0], [0.26, 0], [0.42, 1.15], [0.24, 1.7], [-0.24, 1.7], [-0.42, 1.15]].forEach(([a, b], i) => (i ? f.lineTo(a, b) : f.moveTo(a, b)));
  const caja = (color, p, rot, esc, d) => { const g = new THREE.ExtrudeGeometry(f, { depth: d, bevelEnabled: false }), uv = g.attributes.uv, q = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, q.getY(i) / 1.75, q.getX(i) + 0.5); o.forma(g, TABLA, color, p, rot, esc); };
  caja('#6a4636', [0, 0, -0.2], [-0.08, 0, 0], [1, 1, 1], 0.3);
  if (abierto) { caja('#1d1520', [0, 0.1, 0.105], [-0.08, 0, 0], [0.82, 0.9, 1], 0.01); craneo(o, 0, 1.3, 0.1, 0.15); hueso(o, 0, 0.95, 0.15, 0.42, 0); hueso(o, 0, 0.8, 0.16, 0.36, 0); hueso(o, 0, 0.65, 0.17, 0.3, 0); caja('#8a5c44', [0.62, 0, 0.12], [-0.16, 0.5, -0.12], [1, 1, 1], 0.07); }
  else { caja('#8a5c44', [0, 0.02, 0.1], [-0.08, 0, 0], [0.92, 0.96, 1], 0.05); o.caja(0.07, 0.7, 0.03, 0, 0.72, 0.13, METAL, '#c8a050', [-0.08, 0, 0]).caja(0.34, 0.07, 0.03, 0, 1.16, 0.1, METAL, '#c8a050', [-0.08, 0, 0]); }
}

// ---------- El Almacén ----------
// Puntales de mina: dos postes, viga y tornapuntas, con un farol colgado.
export function puntales(t, x, z, rot, w = 3, h = 2.35, farol = true) {
  const { o, l } = pon(t, x, z, rot);
  for (const s of [-1, 1]) o.caja(0.22, h, 0.22, (s * w) / 2, 0, 0, TABLA, MADERA, [0, 0, s * 0.02]).caja(0.14, 0.85, 0.14, s * (w / 2 - 0.3), h - 0.85, 0, TABLA, '#a4724a', [0, 0, s * 0.75]).caja(0.3, 0.12, 0.3, (s * w) / 2, 0, 0, METAL, HIERRO);
  o.caja(w + 0.7, 0.24, 0.26, 0, h - 0.1, 0, TABLA, '#9a6a44'); for (const s of [-1, 1]) o.caja(0.26, 0.28, 0.3, (s * w) / 2, h - 0.12, 0, METAL, HIERRO);
  if (farol) { o.cil(0.012, 0.012, 0.35, 0.3, h - 0.42, 0.1, METAL, HIERRO, 4).caja(0.24, 0.05, 0.24, 0.3, h - 0.44, 0.1, METAL, HIERRO).caja(0.24, 0.05, 0.24, 0.3, h - 0.76, 0.1, METAL, HIERRO); l.caja(0.16, 0.26, 0.16, 0.3, h - 0.71, 0.1, LISO, '#ffcf6a'); const a = (rot * Math.PI) / 180; t.h.en(x + Math.sin(a) * 0.8, z + Math.cos(a) * 0.8, 2, '#ffb850', 0.36); }
}
// Estantería de tablones con género: botellas, quesos, tarros y cajas. Una balda está vencida.
export function estanteria(t, x, z, rot, w = 1.9) {
  const { o } = pon(t, x, z, rot);
  for (const s of [-1, 1]) for (const b of [-0.18, 0.18]) o.caja(0.09, 1.75, 0.09, (s * w) / 2, 0, b, TABLA, MADERA);
  [0.18, 0.72, 1.26].forEach((y, j) => {
    const g = j === 1 ? 0.05 : 0; o.caja(w, 0.06, 0.46, 0, y, 0, TABLA, '#b07c4c', [0, 0, g]);
    for (let i = 0; i < 6; i++) {
      const a = -w / 2 + 0.22 + (i * (w - 0.44)) / 5, b = y + 0.06 + a * g, k = (i + j * 2) % 5;
      if (k === 0) o.torno([[0.075, 0], [0.08, 0.2], [0.03, 0.28], [0.034, 0.38], [0, 0.38]], a, b, 0.02, LISO, j % 2 ? '#8a5a34' : '#3f7a5a', 8);
      else if (k === 1) o.cil(0.14, 0.14, 0.13, a, b, 0, LISO, '#e0b050', 12).cil(0.12, 0.12, 0.1, a, b + 0.13, 0.02, LISO, '#d09a40', 12);
      else if (k === 2) o.caja(0.25, 0.22, 0.28, a, b, 0, TABLA, '#a87444', [0, 0.15, 0]);
      else if (k === 3) o.cil(0.1, 0.11, 0.2, a, b, 0, LISO, '#a8583c', 9).cil(0.08, 0.08, 0.04, a, b + 0.2, 0, TELA, '#d8c8a0', 9);
    }
  });
  o.caja(w + 0.14, 0.07, 0.5, 0, 1.75, 0, TABLA, '#9a6a44');
}
// Vagoneta de mina sobre sus ruedas, a lo largo de su x. `carga`: 'barriles' | 'piedra' | 'sacos'.
export function vagoneta(t, x, z, rot, carga = 'barriles') {
  const { o } = pon(t, x, z, rot), f = new THREE.Shape(); f.moveTo(-0.62, 0); f.lineTo(0.62, 0); f.lineTo(0.84, 0.62); f.lineTo(-0.84, 0.62);
  const g = new THREE.ExtrudeGeometry(f, { depth: 0.9, bevelEnabled: false }), uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 1.7 + 0.5, p.getY(i));
  o.forma(g, TABLA, '#8f6344', [0, 0.28, -0.45]).caja(1.5, 0.1, 0.7, 0, 0.2, 0, METAL, '#4a4654').caja(1.78, 0.09, 1.02, 0, 0.86, 0, METAL, HIERRO).caja(1.6, 0.04, 0.84, 0, 0.93, 0, LISO, '#241c22');
  for (const a of [-0.42, 0.42]) { o.caja(0.08, 0.64, 0.95, a * 1.15, 0.26, 0, METAL, HIERRO); for (const s of [-1, 1]) o.forma(new THREE.CylinderGeometry(0.19, 0.19, 0.09, 14), METAL, '#4a4654', [a, 0.19, s * 0.47], anillo).forma(new THREE.CylinderGeometry(0.07, 0.07, 0.12, 8), METAL, '#8a849c', [a, 0.19, s * 0.48], anillo); }
  if (carga === 'barriles') { barrica(o, -0.36, 0.86, 0, 0.25, 0.62, undefined, false); barrica(o, 0.28, 0.86, 0.1, 0.25, 0.62, undefined, false); }
  else if (carga === 'sacos') for (const [a, b, r] of [[-0.42, 0, 0.3], [0.1, 0.1, 0.32], [0.5, -0.08, 0.27]]) sacoTumbado(o, a, 0.98, b, r);
  else for (const [a, b, r] of [[-0.45, 0.1, 0.3], [0, -0.1, 0.34], [0.42, 0.08, 0.28], [0.1, 0.24, 0.2]]) o.roca(r, a, 0.98, b, PIEDRAS[Math.round(r * 50) % 4], 0.75, r * 20);
}
const sacoTumbado = (o, x, y, z, r) => o.bola(r, x, y + r * 0.35, z, LISO, '#b89a68', [1.1, 0.72, 0.9]).cil(r * 0.18, r * 0.3, r * 0.4, x + r * 1.05, y + r * 0.2, z, LISO, '#94784c', 7, [0, 0, -1.2]);
export function sacos(t, x, z, rot, n = 4) {
  const { o } = pon(t, x, z, rot);
  [[-0.42, 0, 0], [0.32, 0, 0.05], [-0.05, 0.38, 0], [0.75, 0, 0.5], [-0.7, 0, 0.55]].slice(0, n).forEach(([a, y, b]) => sacoTumbado(o, a, y, b, 0.38));
}
// Palé con cajas y barriles atados, para la zona de carga.
export function pale(t, x, z, rot, alto = true) {
  const { o } = pon(t, x, z, rot);
  for (const b of [-0.5, 0, 0.5]) o.caja(1.5, 0.1, 0.12, 0, 0, b, TABLA, MADERA); for (let i = 0; i < 5; i++) o.caja(0.24, 0.05, 1.2, -0.6 + i * 0.3, 0.1, 0, TABLA, '#b07c4c');
  if (!alto) { sacoTumbado(o, -0.3, 0.13, 0.05, 0.24); return; }
  o.caja(0.62, 0.55, 0.62, -0.36, 0.15, -0.2, TABLA, '#a87444').caja(0.5, 0.42, 0.5, -0.36, 0.7, -0.2, TABLA, '#c08c54', [0, 0.3, 0]); barrica(o, 0.38, 0.15, -0.22, 0.29, 0.75, undefined, false); barrica(o, 0.3, 0.15, 0.38, 0.2, 0.5, undefined, false);
  o.tubo([[-0.7, 0.18, 0.12], [-0.36, 0.72, 0.14], [0.05, 0.6, 0.1], [0.38, 0.92, 0.1], [0.72, 0.18, 0.1]], 0.022, LISO, '#d8c8a0', 12);
}
// Grúa de carga: poste, brazo, polea y un barril en el aire.
export function grua(t, x, z, rot) {
  const { o } = pon(t, x, z, rot);
  o.caja(0.8, 0.14, 0.8, 0, 0, 0, SILLAR, PIEDRAS[1]).caja(0.24, 2.5, 0.24, 0, 0.1, 0, TABLA, MADERA).caja(0.2, 0.2, 1.75, 0, 2.3, 0.6, TABLA, '#a4724a').caja(0.13, 1, 0.13, 0, 1.55, 0.35, TABLA, '#a4724a', [0.75, 0, 0]);
  o.forma(new THREE.CylinderGeometry(0.17, 0.17, 0.1, 14), METAL, HIERRO, [0, 2.2, 1.35], [0, 0, Math.PI / 2]).cil(0.02, 0.02, 0.95, 0, 1.2, 1.35, LISO, '#d8c8a0', 5).tubo([[0, 2.3, 1.3], [0, 1.7, 0.7], [0.14, 0.9, 0.16]], 0.02, LISO, '#d8c8a0', 8).forma(new THREE.CylinderGeometry(0.14, 0.14, 0.34, 10), TABLA, '#a87444', [0.14, 0.9, 0], [0, 0, Math.PI / 2]);
  barrica(o, 0, 0.55, 1.35, 0.27, 0.68, undefined, false); for (const s of [-1, 1]) o.tubo([[0, 1.45, 1.35], [s * 0.26, 1.2, 1.35], [s * 0.29, 0.85, 1.35]], 0.018, LISO, '#d8c8a0', 5);
}
// Pico, pala y mazo apoyados en el muro.
export function herramientas(t, x, z, rot) {
  const { o } = pon(t, x, z, rot), palo = (a, l, g) => o.cil(0.03, 0.03, l, a, 0, 0.12, TABLA, '#b8844e', 6, [-0.16, 0, g]);
  palo(-0.45, 1.25, 0.06); o.tubo([[-0.86, 1, -0.05], [-0.48, 1.18, -0.08], [-0.1, 1.02, -0.05]], 0.045, METAL, '#a4acb8', 8);
  palo(0.02, 1.1, -0.04); o.caja(0.28, 0.34, 0.04, 0.04, 1, -0.05, METAL, '#a4acb8', [-0.16, 0, 0]);
  palo(0.42, 0.85, -0.08); o.caja(0.36, 0.2, 0.2, 0.46, 0.78, 0, METAL, HIERRO, [-0.16, 0, -0.08]);
}
export function tablonesRotos(t, x, z, rot, n = 4) {
  const { o } = pon(t, x, z, rot);
  for (let i = 0; i < n; i++) o.caja(0.8 + ((i * 3) % 4) * 0.2, 0.05, 0.2, (i % 2) * 0.3 - 0.15, 0.01 + i * 0.045, (i - n / 2) * 0.2, TABLA, ['#a4724a', '#8a5e3c', '#b8844e'][i % 3], [0, i * 0.55 - 0.5, 0.03]);
  o.aro(0.24, 0.022, 0.65, 0.03, 0.35, METAL, HIERRO, anillo);
}
