// Los lujos del castillo: columnas, estatuas, cortinajes, balcones con invitados, retratos, emblemas del Gran Reloj,
// mesas servidas, chimenea, músicos y piano. Solo se usan aquí, para que la última zona no se parezca a ninguna otra.
// Como en ruinas.js, cada pieza se coloca con (x, z, giro en grados) sobre los talleres t.o (sólido) y t.l (luz) y mira a +z.
import * as THREE from 'three';
import { SILLAR, LISO, TABLA, METAL, TELA, RELOJ, LAMINAS, barrica } from './arenas.js';
import { TAU } from './suelos.js';

const ORO = '#f0c24a', ORO2 = '#c8963a', MARMOL = '#ece4d8', MARMOL2 = '#cfc4bc', CAOBA = '#7a4530', NOGAL = '#9a6640', COBRE = '#d08050', HIERRO = '#5a5462', VELA = '#fff4dc', LLAMA = '#ffdf8a';
const pon = (t, x, z, rot = 0, s = 1) => { t.o.marco(x, z, rot, s); t.l.marco(x, z, rot, s); return t; };
const junto = (x, z, rot, dx, dz) => { const a = (rot * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return [x + dx * c + dz * s, z - dx * s + dz * c]; };
const Z = [Math.PI / 2, 0, 0], ACOSTADO = [0, 0, Math.PI / 2];
// Bola barata: las mesas llevan decenas.
const bolita = (o, r, x, y, z, color, esc, celda = LISO) => o.forma(new THREE.SphereGeometry(r, 9, 6), celda, color, [x, y, z], undefined, esc);
const llama = (l, x, y, z, s = 1) => l.cristal(0.05 * s, 0.2 * s, x, y, z, LLAMA);
const lisa = (g) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.3, 0.3); return g; };

// ---------- Arquitectura ----------
// Columna de mármol con basa, anillos y capitel dorados. `cinta`: color de la guirnalda que la rodea (o nada).
export function columna(t, x, z, h = 2.8, r = 0.26, cinta = null) {
  const { o } = pon(t, x, z);
  o.caja(r * 3.2, 0.2, r * 3.2, 0, 0, 0, LISO, MARMOL2).cil(r * 1.4, r * 1.15, 0.16, 0, 0.2, 0, METAL, ORO, 14).cil(r, r * 0.88, h - 0.85, 0, 0.36, 0, LAMINAS, MARMOL, 14);
  o.torno([[r * 0.9, 0], [r * 1.15, 0.08], [r * 0.95, 0.14], [r * 1.5, 0.32], [r * 1.5, 0.36], [0, 0.36]], 0, h - 0.5, 0, METAL, ORO, 14).caja(r * 3.3, 0.14, r * 3.3, 0, h - 0.14, 0, LISO, MARMOL);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + TAU / 8; bolita(o, r * 0.36, Math.cos(a) * r * 1.5, h - 0.2, Math.sin(a) * r * 1.5, ORO, undefined, METAL); }
  if (!cinta) return;
  const p = []; for (let i = 0; i <= 16; i++) { const a = i * 0.75; p.push([Math.cos(a) * (r + 0.04), 0.45 + (i / 16) * (h - 1.1), Math.sin(a) * (r + 0.04)]); }
  o.tubo(p, 0.055, LISO, cinta, 40);
}
// Portal real por detrás de la reja: dos columnas, arco dorado y el emblema del Gran Reloj.
export function portal(t, z, color, uva = true) {
  for (const s of [-1, 1]) columna(t, s * 2.75, z, 2.5, 0.22);
  const { o } = pon(t, 0, z);
  o.caja(6.1, 0.2, 0.42, 0, 2.48, 0, LISO, MARMOL).caja(6.2, 0.08, 0.5, 0, 2.66, 0, METAL, ORO);
  for (const s of [-1, 1]) o.tubo([[s * 2.9, 2.74, 0], [s * 2, 3, 0], [s * 1.2, 2.86, 0], [s * 0.75, 3.02, 0]], 0.06, METAL, ORO, 14);
  emblema(t, 0, 2.75, z + 0.2, 0, 0.5, color, uva);
}
// Emblema: reloj con rayos de sol, dos copas y el racimo de Tragauvas debajo.
export function emblema(t, x, y, z, rot, r = 0.5, color = '#6a4a9c', uva = true) {
  const { o } = pon(t, x, z, rot);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, k = i % 2 ? 1.28 : 1.5; o.forma(new THREE.ConeGeometry(r * 0.13, r * (k - 0.85), 4), METAL, ORO, [Math.cos(a) * r * (k + 0.85) / 2, y + Math.sin(a) * r * (k + 0.85) / 2, 0], [0, 0, a - TAU / 4]); }
  o.forma(new THREE.CylinderGeometry(r, r, 0.12, 26), METAL, ORO, [0, y, 0], Z).disco(r * 0.92, 0, y, 0.065, LISO, color).disco(r * 0.76, 0, y, 0.075, RELOJ, '#fff6dc').aro(r * 0.95, r * 0.07, 0, y, 0.05, METAL, ORO);
  if (uva) for (const [a, b] of [[-0.16, 0], [0.16, 0], [0, -0.24], [-0.32, 0.2], [0, 0.2], [0.32, 0.2]]) bolita(o, r * 0.17, a * r, y - r * 1.16 + b * r, 0.12, '#7a3a9c');
}
// Cortinaje alto: dos paños recogidos con alzapaños y un bambalinón de tres ondas con flecos.
export function cortinaje(t, x, z, rot, w = 1.8, h = 2.8, y = 0.2, color = '#a02c48') {
  const { o } = pon(t, x, z, rot), n = 8;
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) {   // cada paño, por tramos que se estrechan hasta el alzapaños
    const u = (i + 0.5) / n, k = u < 0.38 ? 0.62 + (0.38 - u) * 0.5 : 0.62 + (u - 0.38) * 0.75, q = (w / 2) * k * 0.85;
    o.caja(q, h / n + 0.02, 0.12, s * (w / 2 - q / 2), y + (i * h) / n, 0.02, TELA, color);
  }
  for (const s of [-1, 1]) { o.caja(w * 0.3, 0.09, 0.18, s * w * 0.36, y + h * 0.36, 0.03, METAL, ORO); bolita(o, 0.07, s * w * 0.22, y + h * 0.33, 0.12, ORO, [1, 1.5, 1], METAL); }
  for (let i = 0; i < 3; i++) { const a = (i - 1) * (w / 3); o.forma(new THREE.CircleGeometry(w / 6 + 0.03, 12, Math.PI, Math.PI), TELA, color, [a, y + h, 0.12], undefined, [1, 1.35, 1]).forma(new THREE.TorusGeometry(w / 6 + 0.02, 0.025, 5, 12, Math.PI), METAL, ORO, [a, y + h, 0.13], [0, 0, Math.PI], [1, 1.35, 1]); }
  o.forma(new THREE.CylinderGeometry(0.06, 0.06, w + 0.3, 8), METAL, ORO, [0, y + h + 0.03, 0.12], ACOSTADO); for (const s of [-1, 1]) bolita(o, 0.11, s * (w / 2 + 0.18), y + h + 0.03, 0.12, ORO, undefined, METAL);
}
// Cuadro con marco dorado labrado. tipo: 0 rey, 1 reina, 2 dragona, 3 reloj.
export function retrato(t, x, y, z, rot, w = 1.1, h = 1.4, tipo = 0) {
  const { o } = pon(t, x, z, rot), P = '#e8b894', f = 0.05;
  o.caja(w + 0.26, h + 0.26, 0.08, 0, y - 0.13, 0, METAL, ORO2).caja(w + 0.12, h + 0.12, 0.11, 0, y - 0.06, 0, METAL, ORO).caja(w, h, 0.13, 0, y, 0, LISO, ['#3a4a5c', '#5a3444', '#4a2a4c', '#2a3468'][tipo]);
  for (const a of [-1, 1]) for (const b of [0, 1]) bolita(o, 0.1, a * (w / 2 + 0.07), y + b * h, 0.05, ORO, undefined, METAL);
  bolita(o, 0.14, 0, y + h + 0.12, 0.05, ORO, [1.5, 0.8, 0.8], METAL);
  const c = y + h * 0.55, d = f + 0.03, r = w * 0.19;
  if (tipo === 3) { o.disco(w * 0.36, 0, y + h / 2, d, RELOJ, '#ffe8b0'); return; }
  if (tipo === 2) { bolita(o, r * 1.7, 0, y + h * 0.36, d, '#8a4ab0', [1.2, 1, 0.3]); bolita(o, r * 1.15, 0, c + r * 0.3, d + 0.02, '#a05cc8', [1, 0.9, 0.3]); for (const s of [-1, 1]) { o.forma(new THREE.ConeGeometry(r * 0.3, r, 4), LISO, '#f0dca0', [s * r * 0.7, c + r * 1.5, d + 0.03], [0, 0, -s * 0.4]); bolita(o, r * 0.2, s * r * 0.45, c + r * 0.5, d + 0.09, '#ffe060', [1, 1, 0.4]); } return; }
  o.forma(new THREE.CircleGeometry(r * 2, 14, 0, Math.PI), LISO, tipo ? '#b04868' : '#8a2c3c', [0, y + 0.02, d], undefined, [1, 1.15, 1]).disco(r, 0, c, d + 0.01, LISO, P);
  if (tipo) o.forma(new THREE.RingGeometry(r * 0.9, r * 1.4, 14, 1, -0.4, Math.PI + 0.8), LISO, '#c8803c', [0, c, d + 0.015]); else o.forma(new THREE.CircleGeometry(r * 0.8, 10, Math.PI, Math.PI), LISO, '#e8e4e0', [0, c - r * 0.1, d + 0.02], undefined, [1, 1.5, 1]);
  for (const k of [-0.6, 0, 0.6]) o.forma(new THREE.ConeGeometry(r * 0.28, r * 0.75, 4), METAL, ORO, [k * r, c + r * 1.25, d + 0.03]); o.caja(r * 1.7, r * 0.3, 0.05, 0, c + r * 0.72, d + 0.01, METAL, ORO);
}
// Estandarte real, largo, con remate en pico, galón y emblema.
export function estandarte(t, x, z, rot, y, w, h, color) {
  const { o } = pon(t, x, z, rot), f = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, -h * 0.86], [0, -h], [-w / 2, -h * 0.86]].map(([a, b]) => new THREE.Vector2(a, b)));
  const g = new THREE.ShapeGeometry(f), p = g.attributes.position; for (let i = 0; i < p.count; i++) g.attributes.uv.setXY(i, p.getX(i) / w + 0.5, 0.2 + 0.8 * (1 + p.getY(i) / h));
  o.forma(lisa(new THREE.ShapeGeometry(f)), METAL, ORO, [0, y + 0.02, 0.03], undefined, [1.12, 1.03, 1]).forma(g, TELA, color, [0, y, 0.05]);
  o.forma(new THREE.CylinderGeometry(0.045, 0.045, w + 0.34, 8), METAL, ORO, [0, y, 0.05], ACOSTADO).disco(w * 0.32, 0, y - h * 0.42, 0.07, METAL, ORO).disco(w * 0.26, 0, y - h * 0.42, 0.08, RELOJ, '#fff0c8');
  for (const s of [-1, 1]) bolita(o, 0.08, s * (w / 2 + 0.18), y, 0.05, ORO, undefined, METAL);
}
// Balcón de la galería alta, con balaustrada, tela y, si se quiere, invitados brindando.
export function balcon(t, x, y, z, rot, w = 2.4, color = '#a02c48', invitados = 3) {
  const { o } = pon(t, x, z, rot);
  o.caja(w, 0.16, 0.9, 0, y, 0.45, LISO, MARMOL).caja(w + 0.1, 0.07, 1, 0, y + 0.13, 0.45, METAL, ORO).caja(w, 0.1, 0.12, 0, y + 0.72, 0.84, LISO, MARMOL);
  for (const s of [-1, 1]) o.caja(0.18, 0.55, 0.5, s * (w / 2 - 0.25), y - 0.5, 0.25, LISO, MARMOL2, [0.35, 0, 0]).caja(0.17, 0.68, 0.17, s * (w / 2 - 0.08), y + 0.18, 0.84, LISO, MARMOL);
  for (let i = 1; i < 9; i++) o.torno([[0.05, 0], [0.085, 0.17], [0.035, 0.34], [0.06, 0.5]], -w / 2 + (i * w) / 9, y + 0.2, 0.84, METAL, ORO, 7);
  o.caja(w * 0.42, 0.72, 0.04, 0, y + 0.06, 0.93, TELA, color).disco(0.17, 0, y + 0.46, 0.96, METAL, ORO);
  for (let i = 0; i < invitados; i++) invitado(o, (i - (invitados - 1) / 2) * (w / (invitados + 0.4)), y + 0.2, 0.42, ['#5a7ab8', '#c86088', '#6aa880', '#d8a040', '#8a68b8'][(i + Math.round(Math.abs(x + z) * 3)) % 5], i % 2);
}
function invitado(o, x, y, z, color, gorro) {
  o.cil(0.21, 0.12, 0.72, x, y, z, LISO, color, 9); bolita(o, 0.14, x, y + 0.86, z, '#eec09c'); bolita(o, 0.145, x, y + 0.91, z - 0.03, ['#5a3a2a', '#c89048'][gorro]);
  if (gorro) o.cil(0.1, 0, 0.26, x, y + 0.97, z, LISO, ORO, 7); o.tubo([[x + 0.13, y + 0.6, z], [x + 0.25, y + 0.62, z + 0.12], [x + 0.24, y + 0.8, z + 0.14]], 0.035, LISO, color, 4).cil(0.02, 0.05, 0.12, x + 0.24, y + 0.82, z + 0.14, LISO, '#ffe9a8', 6);
}
// Estatua de mármol sobre pedestal dorado. tipo: 0 sostiene un reloj, 1 brinda, 2 guardia con alabarda.
export function estatua(t, x, z, rot, tipo = 0, s = 1) {
  const { o, l } = pon(t, x, z, rot, s), M = tipo === 2 ? '#e8c468' : MARMOL, C = tipo === 2 ? METAL : LISO;
  o.caja(0.86, 0.14, 0.86, 0, 0, 0, LISO, MARMOL2).caja(0.66, 0.42, 0.66, 0, 0.14, 0, LISO, '#6a5a78').caja(0.8, 0.09, 0.8, 0, 0.56, 0, METAL, ORO).forma(new THREE.CircleGeometry(0.16, 4), METAL, ORO, [0, 0.35, 0.34]);
  o.torno([[0.3, 0], [0.24, 0.3], [0.17, 0.72], [0.23, 1.02], [0.2, 1.14], [0.07, 1.2], [0.07, 1.28]], 0, 0.65, 0, C, M, 11); bolita(o, 0.155, 0, 2.05, 0, M, [1, 1.12, 1], C);
  const brazo = (k, p) => o.tubo([[k * 0.2, 1.7, 0], ...p], 0.06, C, M, 7);
  if (tipo === 0) { for (const k of [-1, 1]) brazo(k, [[k * 0.38, 1.95, 0.05], [k * 0.27, 2.32, 0.05]]); o.forma(new THREE.CylinderGeometry(0.36, 0.36, 0.12, 18), METAL, ORO, [0, 2.56, 0.05], Z).disco(0.3, 0, 2.56, 0.12, RELOJ, '#fff6dc'); }
  else if (tipo === 1) { brazo(1, [[0.4, 1.9, 0.08], [0.36, 2.3, 0.14]]); brazo(-1, [[-0.36, 1.45, 0.05], [-0.16, 1.32, 0.18]]); o.cil(0.03, 0.03, 0.14, 0.36, 2.3, 0.14, METAL, ORO, 6).torno([[0.02, 0], [0.11, 0.1], [0.13, 0.24], [0, 0.2]], 0.36, 2.42, 0.14, METAL, ORO, 9); l.disco(0.11, 0.36, 2.66, 0.14, LISO, '#ffe890', [-Math.PI / 2, 0, 0]); }
  else { brazo(1, [[0.42, 1.5, 0.12], [0.4, 1.3, 0.24]]); brazo(-1, [[-0.38, 1.4, 0], [-0.22, 1.2, 0.14]]); o.cil(0.03, 0.03, 2, 0.4, 0.65, 0.24, TABLA, CAOBA, 6).cil(0.08, 0, 0.36, 0.4, 2.62, 0.24, METAL, '#dce0ea', 4).caja(0.3, 0.26, 0.03, 0.5, 2.36, 0.24, METAL, '#dce0ea'); o.caja(0.24, 0.05, 0.08, 0, 2.05, 0.13, LISO, '#2a2230').forma(new THREE.ConeGeometry(0.1, 0.34, 6), LISO, '#8a4ab0', [0, 2.33, -0.03]); }
}
// Candelabro de pie con brazos en dos alturas.
export function candelabro(t, x, z, h = 1.7, brazos = 5, luz = '#ffc860') {
  const { o, l } = pon(t, x, z, 20), r = h * 0.24;
  o.torno([[0, 0], [0.27, 0], [0.24, 0.07], [0.08, 0.16], [0.05, 0.3]], 0, 0, 0, METAL, ORO, 12).cil(0.04, 0.035, h - 0.35, 0, 0.25, 0, METAL, ORO, 7); bolita(o, 0.085, 0, h * 0.5, 0, ORO, undefined, METAL);
  const vela = (a, y, b) => { o.cil(0.03, 0.08, 0.06, a, y, b, METAL, ORO, 8).cil(0.038, 0.034, 0.2, a, y + 0.05, b, LISO, VELA, 6); llama(l, a, y + 0.35, b, 1.1); };
  for (let i = 0; i < brazos; i++) { const a = (i / brazos) * TAU, c = Math.cos(a) * r, s = Math.sin(a) * r; o.tubo([[0, h * 0.62, 0], [c * 0.75, h * 0.6, s * 0.75], [c, h * 0.8, s]], 0.026, METAL, ORO, 6); vela(c, h * 0.8, s); }
  vela(0, h - 0.12, 0); t.h.en(x, z, 1.1 + h * 0.5, luz, 0.26);
}
// Aplique de pared con tres velas.
export function aplique(t, x, y, z, rot, luz = '#ffc860') {
  const { o, l } = pon(t, x, z, rot); o.forma(new THREE.CircleGeometry(0.17, 12), METAL, ORO, [0, y, 0.02], undefined, [0.8, 1.4, 1]);
  for (const s of [-1, 0, 1]) { o.tubo([[0, y - 0.08, 0.03], [s * 0.15, y - 0.12, 0.16], [s * 0.24, y + 0.04, 0.17]], 0.022, METAL, ORO, 5).cil(0.035, 0.032, 0.15, s * 0.24, y + 0.05, 0.17, LISO, VELA, 6); llama(l, s * 0.24, y + 0.29, 0.17, 0.9); }
  const [a, b] = junto(x, z, rot, 0, 1); t.h.en(a, b, 1.9, luz, 0.3);
}
// Guirnalda de acebo con lazos dorados, de `a` a `b`. Y corona a juego.
const lazo = (o, x, y, z, k, color) => { for (const s of [-1, 1]) o.forma(new THREE.ConeGeometry(0.11 * k, 0.26 * k, 4), LISO, color, [x + s * 0.13 * k, y, z], [0, 0, s * 1.57], [1, 1, 0.5]).caja(0.07 * k, 0.3 * k, 0.03, x + s * 0.08 * k, y - 0.32 * k, z, LISO, color, [0, 0, s * 0.3]); bolita(o, 0.06 * k, x, y, z + 0.03, ORO, undefined, METAL); };
export function acebo(t, a, b, cae = 0.4, color = '#c83c50') {
  const { o, l } = pon(t, 0, 0), L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(6, Math.round(L / 0.24)), en = (u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - 4 * cae * u * (1 - u), a[2] + (b[2] - a[2]) * u];
  for (let i = 0; i <= n; i++) { const p = en(i / n); o.roca(0.12, ...p, ['#2f6a48', '#3c7c54', '#286040'][i % 3], 0.8, i); if (i % 3 === 1) l.cristal(0.045, 0.1, p[0], p[1] - 0.05, p[2] + 0.12, '#ffe08a'); else if (i % 3 === 2) bolita(o, 0.05, p[0], p[1] - 0.04, p[2] + 0.11, ORO, undefined, METAL); }
  const giro = Math.abs(b[2] - a[2]) > Math.abs(b[0] - a[0]); for (const p of [a, b]) { pon(t, p[0], p[2], giro ? 90 : 0); lazo(o, 0, p[1], 0.14, 1.1, color); }
}
export function corona(t, x, y, z, rot, r = 0.36, color = '#c83c50') {
  const { o, l } = pon(t, x, z, rot); for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU, c = Math.cos(a) * r, s = Math.sin(a) * r; o.roca(0.11, c, y + s, 0.06, i % 2 ? '#2f6a48' : '#3c7c54', 0.9, i); if (i % 3 === 0) l.cristal(0.04, 0.09, c, y + s, 0.17, '#ffe08a'); } lazo(o, 0, y - r, 0.18, 1, color);
}
// Naranjo en macetón dorado, y jarrón de porcelana con flores.
export function naranjo(t, x, z, h = 1.6) {
  const { o } = pon(t, x, z);
  o.caja(0.62, 0.5, 0.62, 0, 0, 0, LISO, MARMOL).caja(0.7, 0.08, 0.7, 0, 0.46, 0, METAL, ORO).caja(0.7, 0.06, 0.7, 0, 0, 0, METAL, ORO).cil(0.05, 0.045, h - 0.8, 0, 0.5, 0, TABLA, '#7a5238', 6);
  bolita(o, 0.42, 0, h - 0.18, 0, '#3f7a4c'); for (let i = 0; i < 9; i++) { const a = i * 2.4, k = 0.38, v = Math.sin(i * 1.7) * 0.6; bolita(o, 0.075, Math.cos(a) * k * Math.cos(v), h - 0.18 + Math.sin(v) * k, Math.sin(a) * k * Math.cos(v), '#f0983c'); }
}
export function jarron(t, x, z, color = '#4a6ab0', flor = '#f0a0b8', y = 0, s = 1) {
  const { o } = pon(t, x, z, 0, s); y /= s;
  o.torno([[0.12, 0], [0.24, 0.24], [0.2, 0.46], [0.1, 0.56], [0.15, 0.64]], 0, y, 0, LISO, color, 12).aro(0.235, 0.022, 0, y + 0.27, 0, METAL, ORO, Z).aro(0.14, 0.022, 0, y + 0.63, 0, METAL, ORO, Z);
  for (let i = 0; i < 7; i++) { const a = i * 2.4, k = i ? 0.17 : 0, h = y + 0.86 - k * 0.6; bolita(o, 0.1, Math.cos(a) * k, h, Math.sin(a) * k, i % 3 ? flor : '#fff4e0'); if (i % 2) bolita(o, 0.09, Math.cos(a + 1) * 0.2, h - 0.12, Math.sin(a + 1) * 0.2, '#4a8a54'); }
}

// ---------- Comida ----------
const plato = (o, x, y, z, r = 0.15) => o.cil(r, r, 0.02, x, y, z, LISO, '#fffaf0', 12).aro(r, 0.012, x, y + 0.02, z, METAL, ORO, Z);
const copa = (o, x, y, z, vino = '#a03050') => o.cil(0.045, 0.045, 0.012, x, y, z, METAL, ORO, 7).cil(0.012, 0.012, 0.1, x, y, z, METAL, ORO, 5).cil(0.03, 0.055, 0.1, x, y + 0.09, z, LISO, vino, 7);
const COMIDA = [
  (o, x, y, z) => { o.cil(0.3, 0.3, 0.03, x, y, z, METAL, ORO, 14); bolita(o, 0.2, x, y + 0.17, z, '#c87838', [1.25, 0.9, 1]); for (const s of [-1, 1]) { o.forma(new THREE.CylinderGeometry(0.04, 0.085, 0.24, 7), LISO, '#b86a30', [x + 0.2, y + 0.18, z + s * 0.14], [s * 0.5, 0, -1.1]); bolita(o, 0.04, x + 0.32, y + 0.24, z + s * 0.19, '#fff2dc'); } for (let i = 0; i < 6; i++) bolita(o, 0.05, x + Math.cos(i) * 0.25, y + 0.06, z + Math.sin(i) * 0.25, i % 2 ? '#6aa04c' : '#e08a3c'); },   // pavo
  (o, x, y, z) => { o.cil(0.06, 0.16, 0.14, x, y, z, METAL, ORO, 9).cil(0.28, 0.28, 0.03, x, y + 0.13, z, METAL, ORO, 13); [[0, 0, '#d84848'], [0.14, 0.03, '#f0a03c'], [-0.13, 0.06, '#8ab84c'], [0.02, 0.15, '#f0d050'], [-0.04, -0.14, '#d84848']].forEach(([a, b, c]) => bolita(o, 0.095, x + a, y + 0.24, z + b, c)); for (let i = 0; i < 7; i++) bolita(o, 0.055, x + 0.12 + (i % 3) * 0.06, y + 0.32 - i * 0.035, z - 0.08 + (i % 2) * 0.07, '#7a3a9c'); },   // fruta y uvas
  (o, x, y, z) => { [[0.27, 0.15, '#fff0e0'], [0.2, 0.14, '#f4b8c8'], [0.12, 0.13, '#fff0e0']].reduce((h, [r, a, c]) => { o.cil(r, r, a, x, h, z, LISO, c, 14).aro(r, 0.022, x, h + 0.01, z, LISO, '#d86888', Z); return h + a; }, y + 0.02); bolita(o, 0.055, x, y + 0.48, z, '#d83c4c'); },   // tarta
  (o, x, y, z) => { o.caja(0.6, 0.03, 0.34, x, y, z, TABLA, NOGAL); for (const a of [-0.17, 0, 0.17]) bolita(o, 0.1, x + a, y + 0.09, z, '#d89a50', [0.75, 0.7, 1.4]); },   // panes
  (o, x, y, z) => { o.cil(0.26, 0.26, 0.03, x, y, z, METAL, '#e4e6ee', 13); bolita(o, 0.17, x, y + 0.13, z, '#c86858', [1.35, 0.85, 1]); o.forma(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 6), LISO, '#fff2dc', [x + 0.28, y + 0.15, z], ACOSTADO); },   // jamón
  (o, x, y, z) => { o.cil(0.22, 0.22, 0.15, x, y, z, LISO, '#f0c050', 14).forma(new THREE.CylinderGeometry(0.13, 0.13, 0.12, 12), LISO, '#f8dc88', [x + 0.05, y + 0.21, z]); },   // quesos
];
const velas3 = (o, l, x, y, z) => { o.cil(0.12, 0.09, 0.03, x, y, z, METAL, ORO, 9).cil(0.022, 0.022, 0.34, x, y, z, METAL, ORO, 6).forma(new THREE.TorusGeometry(0.17, 0.018, 5, 10, Math.PI), METAL, ORO, [x, y + 0.36, z], [0, 0, Math.PI]); for (const a of [-0.17, 0, 0.17]) { o.cil(0.028, 0.025, 0.16, x + a, y + 0.35, z, LISO, VELA, 6); llama(l, x + a, y + 0.59, z); } };
// Silla de respaldo alto con remate dorado, mirando a +z.
const silla = (o, x, z, g, color) => { const M = o.M.clone(); o.M.multiply(new THREE.Matrix4().makeRotationY(g).setPosition(x, 0, z)); for (const a of [-0.18, 0.18]) for (const b of [-0.17, 0.17]) o.caja(0.05, 0.42, 0.05, a, 0, b, TABLA, CAOBA); o.caja(0.46, 0.08, 0.44, 0, 0.42, 0, LISO, color).caja(0.46, 0.72, 0.07, 0, 0.46, -0.21, TABLA, CAOBA).caja(0.32, 0.48, 0.09, 0, 0.58, -0.2, LISO, color).caja(0.5, 0.07, 0.1, 0, 1.17, -0.21, METAL, ORO); for (const a of [-0.22, 0.22]) bolita(o, 0.055, a, 1.27, -0.21, ORO, undefined, METAL); o.M.copy(M); };
// Mesa de banquete a lo largo de su x, servida de punta a punta. sillas: 0 ninguna, 1 solo detrás, 2 a los dos lados.
export function mesaReal(t, x, z, rot, largo = 5, sillas = 1, { ancho = 0.85, mantel = '#fff6ea', faldon = '#a02c48', tela = '#a02c48', desde = 0 } = {}) {
  const { o, l } = pon(t, x, z, rot), y = 0.76, n = Math.max(2, Math.round(largo / 0.72));
  o.caja(largo, 0.66, ancho - 0.1, 0, 0.06, 0, TELA, faldon).caja(largo + 0.1, 0.05, ancho, 0, 0.71, 0, LISO, mantel);
  for (const s of [-1, 1]) { o.caja(largo + 0.1, 0.2, 0.02, 0, 0.53, s * (ancho / 2), LISO, mantel).caja(largo + 0.1, 0.035, 0.03, 0, 0.51, s * (ancho / 2), METAL, ORO); }
  o.caja(largo - 0.1, 0.008, 0.26, 0, y, 0, LISO, faldon);
  for (let i = 0; i < n; i++) {
    const a = -largo / 2 + ((i + 0.5) * largo) / n;
    for (const s of [-1, 1]) { plato(o, a, y, s * (ancho / 2 - 0.17), 0.125); copa(o, a + 0.19, y, s * (ancho / 2 - 0.13), i % 2 ? '#a03050' : '#ffe08a'); }
    if (i % 3 === 1) velas3(o, l, a, y, 0); else COMIDA[(i + desde + Math.floor(i / 3)) % COMIDA.length](o, a, y + 0.01, 0);
    for (const s of sillas === 2 ? [-1, 1] : sillas ? [-1] : []) silla(o, a, s * (ancho / 2 + 0.2), s < 0 ? 0 : Math.PI, tela);
  }
  for (let a = -largo / 2 + 0.9; a < largo / 2; a += 1.8) t.h.en(...junto(x, z, rot, a, 0.6), 1.6, '#ffb850', 0.12);
}
// Trono dorado.
export function trono(t, x, z, rot, s = 1, color = '#8a2c44') {
  const { o } = pon(t, x, z, rot, s);
  o.caja(1.5, 0.14, 1.3, 0, 0, 0.1, LISO, MARMOL).caja(0.85, 0.42, 0.75, 0, 0.14, 0, METAL, ORO).caja(0.72, 0.12, 0.66, 0, 0.55, 0.03, LISO, color).caja(0.86, 1.35, 0.14, 0, 0.5, -0.33, METAL, ORO).caja(0.62, 0.95, 0.06, 0, 0.72, -0.24, LISO, color);
  for (const k of [-1, 1]) { o.caja(0.14, 0.1, 0.7, k * 0.42, 0.86, 0, METAL, ORO).caja(0.12, 0.35, 0.12, k * 0.42, 0.54, 0.28, METAL, ORO); bolita(o, 0.12, k * 0.38, 1.94, -0.33, ORO, undefined, METAL); }
  emblema(t, ...((p) => [p[0], 2.05 * s, p[1]])(junto(x, z, rot, 0, -0.28 * s)), rot, 0.24 * s, '#6a4a9c', false);
}
// Chimenea de mármol monumental, con fuego, repisa, calcetines y un cuadro encima.
export function chimenea(t, x, z, rot, color = '#c83c50') {
  const { o, l } = pon(t, x, z, rot);
  o.caja(4.1, 0.16, 1.7, 0, 0, 0.35, LISO, '#7a6a78').caja(2, 1.5, 0.1, 0, 0.1, -0.1, SILLAR, '#2e1e22');
  for (const s of [-1, 1]) { o.caja(0.85, 1.65, 0.9, s * 1.42, 0.16, 0.1, LISO, MARMOL).caja(0.95, 0.16, 1, s * 1.42, 0.16, 0.1, LISO, MARMOL2).cil(0.15, 0.13, 1.35, s * 1.42, 0.32, 0.6, METAL, ORO, 10); bolita(o, 0.17, s * 1.42, 1.78, 0.6, ORO, undefined, METAL); }
  o.caja(3.8, 0.42, 0.95, 0, 1.72, 0.1, LISO, MARMOL).caja(4.2, 0.14, 1.25, 0, 2.12, 0.15, LISO, MARMOL).caja(4.24, 0.07, 1.3, 0, 2.24, 0.15, METAL, ORO);
  for (const a of [-1.1, -0.4, 0.4, 1.1]) o.caja(0.19, 0.34, 0.06, a, 1.78, 0.66, LISO, color).caja(0.3, 0.13, 0.07, a + 0.06, 1.7, 0.66, LISO, color).caja(0.22, 0.09, 0.08, a, 2.06, 0.66, LISO, '#fff6ea');
  for (const [a, g] of [[-0.35, 0.3], [0.3, -0.3], [0, 0]]) o.forma(new THREE.CylinderGeometry(0.11, 0.11, 1.1, 7), TABLA, '#6a4630', [a * 0.5, 0.28 + (a ? 0 : 0.17), 0.3], [0, g, Math.PI / 2]);
  for (let i = 0; i < 9; i++) l.roca(0.09, -0.6 + i * 0.15, 0.2, 0.3 + Math.sin(i * 2) * 0.15, i % 2 ? '#ff9a30' : '#d8541c', 0.7, i);
  for (const [a, s] of [[-0.42, 0.75], [0, 1.05], [0.42, 0.8]]) { const [p, q] = junto(x, z, rot, a, 0.35); t.flame(p, 0.3, q, s); }
  for (const s of [-1, 1]) velas3(pon(t, x, z, rot).o, l, s * 1.55, 2.3, 0.2);
  t.h.en(...junto(x, z, rot, 0, 1.6), 3.2, '#ff8a30', 0.35);
}

// ---------- Cocinas ----------
const cuchillo = (o, x, y, z, g) => { const c = Math.cos(g), s = Math.sin(g); o.caja(0.26, 0.012, 0.055, x, y, z, METAL, '#e0e4ec', [0, g, 0]).caja(0.13, 0.025, 0.035, x - c * 0.19, y, z + s * 0.19, LISO, '#4a3028', [0, g, 0]); };
const ollon = (o, x, y, z, r, color = COBRE, dentro = '#e08a3c') => { o.torno([[r * 0.8, 0], [r, r * 0.25], [r, r * 1.05], [r * 1.08, r * 1.1], [r * 0.92, r * 1.1], [r * 0.9, r * 0.95], [0, r * 0.95]], x, y, z, METAL, color, 14).disco(r * 0.9, x, y + r * 0.97, z, LISO, dentro, [-Math.PI / 2, 0, 0]); for (const s of [-1, 1]) o.aro(r * 0.2, r * 0.05, x + s * r * 1.12, y + r * 0.85, z, METAL, ORO, [0, 0, 0]); };
// Mesa de preparación robusta, con balda de ollas. genero: 0 verduras, 1 masa, 2 asado, 3 pescado y sopa.
export function mesaCocina(t, x, z, rot, w = 2.4, genero = 0) {
  const { o } = pon(t, x, z, rot), y = 0.78;
  for (const a of [-1, 1]) for (const b of [-0.28, 0.28]) o.caja(0.12, 0.72, 0.12, a * (w / 2 - 0.12), 0, b, TABLA, CAOBA);
  o.caja(w, 0.09, 0.82, 0, 0.7, 0, TABLA, '#c08a58').caja(w - 0.2, 0.06, 0.62, 0, 0.2, 0, TABLA, NOGAL).caja(w + 0.02, 0.05, 0.03, 0, 0.7, 0.42, METAL, ORO2);
  ollon(o, -w * 0.28, 0.26, 0, 0.2); ollon(o, 0, 0.26, 0, 0.16, '#8a8494', '#a8c06a'); o.cil(0.22, 0.22, 0.12, w * 0.28, 0.26, 0, TABLA, NOGAL, 12);
  const a = -w * 0.3, b = w * 0.3;
  if (genero === 0) { o.caja(0.62, 0.04, 0.42, 0, y + 0.01, 0.1, TABLA, '#e0b078'); cuchillo(o, 0.16, y + 0.05, 0.16, 0.5); for (let i = 0; i < 5; i++) o.forma(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 8), LISO, '#f08838', [-0.2 + i * 0.07, y + 0.07, 0.03], [0, 0, 0.6]); for (let i = 0; i < 6; i++) bolita(o, 0.1, a + (i % 3) * 0.17 - 0.2, y + 0.1 + (i > 3 ? 0.14 : 0), (i % 2) * 0.2 - 0.15, ['#d84838', '#6aa84c', '#e8c040'][i % 3]); for (let i = 0; i < 4; i++) o.forma(new THREE.ConeGeometry(0.05, 0.32, 7), LISO, '#f08838', [b + i * 0.09 - 0.1, y + 0.06, -0.1], [1.5, 0, 0.2 * i]); bolita(o, 0.17, b, y + 0.15, 0.2, '#8ac05c', [1, 0.85, 1]); }
  else if (genero === 1) { bolita(o, 0.24, 0, y + 0.09, 0.05, '#f4e4c4', [1.3, 0.55, 1]); o.forma(new THREE.CylinderGeometry(0.06, 0.06, 0.5, 9), TABLA, '#d8a468', [0.42, y + 0.07, 0.12], [Math.PI / 2, 0, 0.7]).disco(0.42, 0, y + 0.015, 0.05, LISO, '#fffaf0', [-Math.PI / 2, 0, 0]); COMIDA[3](o, a, y + 0.01, -0.12); COMIDA[2](o, b, y + 0.01, 0); for (let i = 0; i < 4; i++) bolita(o, 0.06, a - 0.1 + i * 0.12, y + 0.06, 0.24, '#f8e8d0', [1, 1.25, 1]); }
  else if (genero === 2) { COMIDA[0](o, 0, y + 0.01, 0); COMIDA[4](o, a, y + 0.01, 0); COMIDA[5](o, b, y + 0.01, -0.08); cuchillo(o, b, y + 0.02, 0.28, 0.2); }
  else { ollon(o, a, y + 0.01, 0, 0.24, COBRE, '#d8743c'); ollon(o, b, y + 0.01, 0.05, 0.2, '#8a8494', '#9ac060'); for (let i = 0; i < 3; i++) { bolita(o, 0.13, 0.02, y + 0.06, -0.2 + i * 0.19, '#9ab8d0', [1.6, 0.5, 0.7]); o.forma(new THREE.ConeGeometry(0.08, 0.13, 4), LISO, '#7a9ab8', [0.25, y + 0.06, -0.2 + i * 0.19], [0, 0, Math.PI / 2], [1, 1, 0.5]); } }
}
// Barra de la que cuelgan cazos, sartenes, cucharones y ristras.
export function utensilios(t, x, y, z, rot, w = 2) {
  const { o } = pon(t, x, z, rot), n = Math.round(w / 0.3);
  o.forma(new THREE.CylinderGeometry(0.035, 0.035, w, 7), METAL, ORO, [0, y, 0.12], ACOSTADO); for (const s of [-1, 1]) bolita(o, 0.06, (s * w) / 2, y, 0.12, ORO, undefined, METAL);
  for (let i = 0; i < n; i++) {
    const a = -w / 2 + ((i + 0.5) * w) / n, k = i % 5;
    if (k === 0 || k === 3) { const r = k ? 0.12 : 0.16; o.caja(0.03, 0.26, 0.02, a, y - 0.28, 0.14, METAL, HIERRO).forma(new THREE.CylinderGeometry(r, r * 0.85, 0.06, 13), METAL, k ? '#8a8494' : COBRE, [a, y - 0.28 - r, 0.15], Z); }
    else if (k === 1) { o.caja(0.024, 0.36, 0.02, a, y - 0.38, 0.14, METAL, '#c8ccd8'); bolita(o, 0.07, a, y - 0.42, 0.16, '#c8ccd8', [1, 0.8, 0.8], METAL); }
    else if (k === 2) for (let j = 0; j < 4; j++) bolita(o, 0.065, a + (j % 2) * 0.05 - 0.025, y - 0.1 - j * 0.1, 0.15, '#f8f0e0');
    else { bolita(o, 0.12, a, y - 0.27, 0.15, '#b85a44', [0.85, 1.6, 0.8]); o.cil(0.012, 0.012, 0.12, a, y - 0.12, 0.15, LISO, '#f0e0c0', 4); }
  }
}
// Horno de pan de ladrillo, con cúpula, boca encendida, chapa dorada y pala con hogazas.
export function horno(t, x, z, rot, s = 1) {
  const { o, l } = pon(t, x, z, rot, s), L = '#a8604a';
  o.caja(2.7, 0.75, 1.7, 0, 0, 0, SILLAR, L).caja(2.85, 0.12, 1.85, 0, 0.75, 0, LISO, MARMOL2).forma(new THREE.SphereGeometry(1.22, 18, 9, 0, TAU, 0, Math.PI / 2), SILLAR, '#b87058', [0, 0.87, -0.05], undefined, [1, 1.05, 0.68]);
  o.caja(0.5, 1.5, 0.5, 0, 1.9, -0.35, SILLAR, L).caja(0.64, 0.14, 0.64, 0, 3.3, -0.35, METAL, ORO).caja(1.5, 1, 0.22, 0, 0.87, 0.72, SILLAR, L);
  o.disco(0.55, 0, 1.05, 0.84, LISO, '#2a1410').aro(0.6, 0.09, 0, 1.05, 0.84, METAL, ORO, undefined, Math.PI).caja(1.5, 0.08, 0.5, 0, 0.84, 1, LISO, MARMOL2);
  l.forma(new THREE.CircleGeometry(0.46, 16, 0, Math.PI), LISO, '#ff8a2c', [0, 0.95, 0.86]).forma(new THREE.CircleGeometry(0.28, 14, 0, Math.PI), LISO, '#ffd870', [0, 0.95, 0.87]);
  for (const a of [-0.24, 0.02, 0.26]) bolita(o, 0.12, a, 1.02, 1, '#dc9c50', [1, 0.75, 1.1]);
  for (const a of [-1.08, 1.08]) { o.caja(0.44, 0.4, 0.04, a, 0.2, 0.86, LISO, '#2a1a18'); for (let i = 0; i < 5; i++) o.forma(new THREE.CylinderGeometry(0.08, 0.08, 0.3, 7), TABLA, NOGAL, [a - 0.13 + (i % 3) * 0.13, 0.3 + (i > 2 ? 0.14 : 0), 0.86], Z); }
  o.cil(0.028, 0.028, 1.6, 1.6, 0, 0.6, TABLA, '#c89a60', 6, [-0.15, 0, -0.14]).caja(0.34, 0.42, 0.04, 1.72, 1.5, 0.48, TABLA, '#d8ac70', [-0.15, 0, -0.14]);
  const [a, b] = junto(x, z, rot, 0, 1.9 * s); t.h.en(a, b, 2.9 * s, '#ff9a40', 0.55); const [c, d] = junto(x, z, rot, 0, 0.75 * s); t.flame(c, 0.95 * s, d, 0.45 * s);
}
// Carrito de servicio con campanas de plata. alto: pisos que lleva.
export function carrito(t, x, z, rot, dulce = false) {
  const { o } = pon(t, x, z, rot);
  for (const y of [0.24, 0.74]) o.caja(1.15, 0.05, 0.62, 0, y, 0, TABLA, NOGAL).caja(1.19, 0.03, 0.66, 0, y + 0.05, 0, METAL, ORO);
  for (const a of [-0.52, 0.52]) { for (const b of [-0.26, 0.26]) o.cil(0.025, 0.025, 0.75, a, 0.12, b, METAL, ORO, 6); for (const b of [-0.32, 0.32]) o.forma(new THREE.TorusGeometry(0.13, 0.025, 6, 14), METAL, ORO, [a * 0.85, 0.14, b]); } o.tubo([[-0.52, 0.8, -0.26], [-0.78, 1, -0.26], [-0.78, 1, 0.26], [-0.52, 0.8, 0.26]], 0.025, METAL, ORO, 12);
  if (dulce) { COMIDA[2](o, -0.25, 0.83, 0); COMIDA[1](o, 0.28, 0.83, 0); } else for (const a of [-0.27, 0.27]) { o.cil(0.24, 0.24, 0.025, a, 0.83, 0, METAL, '#e4e6ee', 14).forma(new THREE.SphereGeometry(0.2, 14, 7, 0, TAU, 0, Math.PI / 2), METAL, '#e4e6ee', [a, 0.85, 0]); bolita(o, 0.035, a, 1.08, 0, ORO, undefined, METAL); }
  COMIDA[3](o, 0, 0.33, 0);
}
export function sacosComida(t, x, z, rot, color = '#f0d8a0') {
  const { o } = pon(t, x, z, rot);
  for (const [a, b, r] of [[-0.36, 0, 0.34], [0.36, 0.06, 0.3]]) { o.torno([[r * 0.8, 0], [r, r * 0.6], [r * 0.85, r * 1.5], [r, r * 1.75], [r * 0.8, r * 1.65]], a, 0, b, LISO, '#cbb084', 11); bolita(o, r * 0.82, a, r * 1.45, b, color, [1, 0.5, 1]); }
  o.forma(new THREE.SphereGeometry(0.28, 10, 7), LISO, '#b89a68', [0.05, 0.2, 0.42], undefined, [1.4, 0.75, 0.9]);
}
export function cajaComida(t, x, z, rot, colores = ['#d84838'], alto = 1) {
  const { o } = pon(t, x, z, rot);
  for (let j = 0; j < alto; j++) { const y = j * 0.4; for (const s of [-1, 1]) { for (const h of [0.02, 0.2]) o.caja(0.86, 0.14, 0.04, 0, y + h, s * 0.3, TABLA, '#c08a58').caja(0.04, 0.14, 0.6, s * 0.42, y + h, 0, TABLA, NOGAL); } o.caja(0.8, 0.1, 0.56, 0, y + 0.1, 0, LISO, '#4a3028'); }
  for (let i = 0; i < 10; i++) bolita(o, 0.1, -0.31 + (i % 5) * 0.155, alto * 0.4 - 0.12 + (i % 2) * 0.03, i < 5 ? -0.13 : 0.12, colores[i % colores.length]);
}
export function barriles(t, x, z, rot, n = 3) { const { o } = pon(t, x, z, rot); [[-0.42, 0, 0], [0.42, 0, 0.04], [0, 0, 0.66]].slice(0, n).forEach(([a, y, b], i) => { barrica(o, a, y, b, i === 2 ? 0.32 : 0.39, i === 2 ? 0.7 : 0.95, NOGAL, false); o.cil(0.3, 0.3, 0.02, a, (i === 2 ? 0.7 : 0.95), b, LISO, ['#7a3a5c', '#e0c060', '#6a8a4c'][i], 12); }); }
// Cosas caídas por el suelo de la cocina: se pisan.
export function caidos(t, x, z, rot, tipo = 0) {
  const { o } = pon(t, x, z, rot);
  if (tipo === 0) { o.disco(0.5, 0, 0.012, 0, LISO, '#f4ecd8', [-Math.PI / 2, 0, 0]); o.forma(new THREE.SphereGeometry(0.2, 9, 6), LISO, '#c8ac80', [-0.42, 0.12, 0], undefined, [1.6, 0.65, 1]); }
  else if (tipo === 1) for (let i = 0; i < 7; i++) bolita(o, 0.09, Math.cos(i * 2.4) * 0.16 * i * 0.5, 0.09, Math.sin(i * 2.4) * 0.16 * i * 0.5, ['#d84838', '#e8a03c', '#f0e4c8'][i % 3]);
  else { o.forma(new THREE.CylinderGeometry(0.25, 0.22, 0.12, 13), METAL, COBRE, [0, 0.09, 0], [0.5, 0, 0]).caja(0.4, 0.03, 0.05, 0.4, 0.08, 0, METAL, HIERRO); o.caja(0.5, 0.03, 0.04, -0.2, 0.01, 0.42, TABLA, '#d8ac70', [0, 0.5, 0]); bolita(o, 0.08, -0.42, 0.03, 0.54, '#d8ac70', [1.4, 0.5, 1]); }
}

// ---------- Salón de baile ----------
// El Gran Reloj: torre de caoba y oro con esfera de luz, sol de rayos, péndulo y uvas de Tragauvas. h: altura de la esfera.
export function granReloj(t, x, z, rot, r = 1.55, h = 3.35) {
  const { o, l } = pon(t, x, z, rot), N = '#4a2c58';
  o.caja(3, 0.3, 1.5, 0, 0, 0, LISO, MARMOL).caja(2.6, 0.2, 1.2, 0, 0.3, 0, METAL, ORO).caja(1.9, h - 0.5, 0.75, 0, 0.5, 0, LISO, N).caja(1.3, h - 1.75 - r * 0.2, 0.05, 0, 0.75, 0.38, METAL, ORO); l.caja(1.14, h - 1.9 - r * 0.2, 0.03, 0, 0.83, 0.41, LISO, '#2c3a8c');
  for (const s of [-1, 1]) { o.cil(0.2, 0.17, h - 0.9, s * 1.12, 0.5, 0.25, LAMINAS, MARMOL, 12).cil(0.24, 0.24, 0.12, s * 1.12, 0.5, 0.25, METAL, ORO, 12).cil(0.17, 0.3, 0.2, s * 1.12, h - 0.5, 0.25, METAL, ORO, 12); o.tubo([[s * 1.1, h - 0.3, 0.2], [s * 1.75, h - 0.45, 0.2], [s * 2.05, h + 0.05, 0.2], [s * 1.75, h + 0.25, 0.2]], 0.09, METAL, ORO, 14); }
  for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU, k = i % 2 ? 1.22 : 1.42, m = r * (k + 0.9) / 2; o.forma(new THREE.ConeGeometry(r * 0.09, r * (k - 0.9), 4), METAL, i % 2 ? ORO2 : ORO, [Math.cos(a) * m, h + Math.sin(a) * m, 0.2], [0, 0, a - TAU / 4]); }
  o.forma(new THREE.CylinderGeometry(r, r, 0.4, 36), METAL, ORO, [0, h, 0.25], Z).aro(r * 0.97, 0.1, 0, h, 0.46, METAL, ORO).disco(r * 0.93, 0, h, 0.46, LISO, '#2a2c6c'); l.disco(r * 0.9, 0, h, 0.47, LISO, '#34409c').disco(r * 0.64, 0, h, 0.48, LISO, '#fff0c4').forma(new THREE.RingGeometry(r * 0.64, r * 0.67, 36), LISO, '#ffd25a', [0, h, 0.485]);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; if (i % 3 === 0) l.cristal(0.1, 0.34, Math.sin(a) * r * 0.78, h + Math.cos(a) * r * 0.78, 0.5, '#fff0b0', [0, 0, -a]); else l.cristal(0.06, 0.2, Math.sin(a) * r * 0.78, h + Math.cos(a) * r * 0.78, 0.5, '#ffd25a', [0, 0, -a]); }
  const aguja = (a, L, w) => o.forma(new THREE.ConeGeometry(w, L, 4), LISO, '#3a2048', [Math.sin(a) * L * 0.5, h + Math.cos(a) * L * 0.5, 0.53], [0, 0, -a], [1, 1, 0.3]); aguja(-0.03, r * 0.5, 0.1); aguja(-0.35, r * 0.78, 0.07); bolita(o, 0.13, 0, h, 0.55, ORO, undefined, METAL);
  for (const [a, b] of [[-0.3, 0], [0, 0], [0.3, 0], [-0.15, -0.24], [0.15, -0.24], [0, -0.48]]) bolita(o, 0.17, a, h - r - 0.02 + b, 0.55, '#8a44b0'); bolita(o, 0.15, 0, h + r * 1.05, 0.4, ORO, [2.4, 1, 1], METAL);
  t.h.en(...junto(x, z, rot, 0, 1.9), 3.6, '#8a80ff', 0.55); t.h.en(...junto(x, z, rot, 0, 1.2), 2.2, '#ffd070', 0.4);
}
// Tarima redondeada con tela y borde dorado.
export function tarima(t, x, z, rot, w, d, color = '#5a3a8c') { const { o } = pon(t, x, z, rot); o.caja(w, 0.26, d, 0, 0, 0, TELA, color).caja(w + 0.12, 0.07, d + 0.12, 0, 0.25, 0, TABLA, '#a8683c').caja(w + 0.16, 0.05, 0.07, 0, 0.27, d / 2 + 0.06, METAL, ORO); }
// Músico de gala. ins: 0 violín, 1 chelo, 2 trompeta, 3 director. `y`: altura del suelo donde está.
export function musico(t, x, z, rot, ins = 0, y = 0.32, color = '#3a3258') {
  const { o } = pon(t, x, z, rot), P = '#eec09c', M = '#b8622c';
  for (const s of [-1, 1]) o.cil(0.075, 0.07, 0.42, s * 0.1, y, 0, LISO, '#2a2434', 7); o.cil(0.2, 0.24, 0.52, 0, y + 0.4, 0, LISO, color, 10).caja(0.14, 0.34, 0.03, 0, y + 0.52, 0.215, LISO, '#fff6ea'); bolita(o, 0.045, 0, y + 0.84, 0.235, '#d83c50', [1.8, 0.8, 0.7]); bolita(o, 0.17, 0, y + 1.09, 0, P);
  o.cil(0.23, 0.23, 0.03, 0, y + 1.19, 0, LISO, '#2a2434', 13).cil(0.15, 0.16, 0.28, 0, y + 1.2, 0, LISO, '#2a2434', 12).cil(0.157, 0.157, 0.06, 0, y + 1.23, 0, LISO, ORO, 12);
  const brazo = (...p) => o.tubo(p.map(([a, b, c]) => [a, y + b, c]), 0.06, LISO, color, 6);
  const caja = (a, b, c, k, g) => { bolita(o, 0.17 * k, a, y + b, c, M, [1, 1.05, 0.4]); bolita(o, 0.13 * k, a + Math.sin(g) * 0.22 * k, y + b + Math.cos(g) * 0.22 * k, c, M, [1, 1, 0.4]); o.caja(0.045 * k, 0.5 * k, 0.04, a + Math.sin(g) * 0.5 * k, y + b + Math.cos(g) * 0.5 * k - 0.25 * k, c + 0.03, LISO, '#4a2418', [0, 0, -g]); };
  if (ins === 0) { caja(0.17, 0.84, 0.22, 0.8, 1.1); brazo([0.22, 0.8, 0], [0.42, 0.72, 0.1], [0.5, 0.95, 0.22]); brazo([-0.22, 0.8, 0], [-0.3, 0.62, 0.22], [0.02, 0.76, 0.34]); o.forma(new THREE.CylinderGeometry(0.012, 0.012, 0.7, 4), LISO, '#fff0d0', [0.14, y + 0.94, 0.32], [0, 0, 0.7]); }
  else if (ins === 1) { caja(0.05, 0.36, 0.36, 1.7, 0); brazo([0.22, 0.8, 0], [0.38, 0.75, 0.2], [0.1, 0.95, 0.4]); brazo([-0.22, 0.8, 0], [-0.4, 0.6, 0.2], [-0.2, 0.48, 0.45]); o.forma(new THREE.CylinderGeometry(0.014, 0.014, 0.8, 4), LISO, '#fff0d0', [0.05, y + 0.48, 0.48], [0, 0, Math.PI / 2 + 0.1]); }
  else if (ins === 2) { brazo([0.22, 0.8, 0], [0.32, 0.84, 0.22], [0.06, 1.02, 0.4]); brazo([-0.22, 0.8, 0], [-0.32, 0.84, 0.22], [-0.06, 1.02, 0.4]); o.forma(new THREE.CylinderGeometry(0.028, 0.028, 0.5, 7), METAL, ORO, [0, y + 1.05, 0.42], Z).forma(new THREE.CylinderGeometry(0.15, 0.03, 0.2, 12), METAL, ORO, [0, y + 1.05, 0.75], Z); }
  else { brazo([0.22, 0.8, 0], [0.42, 0.95, 0.1], [0.44, 1.25, 0.18]); brazo([-0.22, 0.8, 0], [-0.44, 0.9, 0.1], [-0.42, 1.12, 0.24]); o.forma(new THREE.CylinderGeometry(0.01, 0.014, 0.42, 4), LISO, '#fffaf0', [0.5, y + 1.42, 0.2], [0, 0, -0.35]); }
}
// Piano de cola con la tapa levantada y su banqueta. El teclado mira a +z.
export function piano(t, x, z, rot, y = 0) {
  const { o } = pon(t, x, z, rot), N = '#2c2438', f = new THREE.Shape(); f.moveTo(-0.8, 0); f.lineTo(0.8, 0); f.lineTo(0.8, 0.55); f.bezierCurveTo(0.75, 1, 0.25, 0.95, 0.1, 1.4); f.bezierCurveTo(0, 1.8, -0.8, 1.8, -0.8, 1.3);
  const g = (d) => lisa(new THREE.ExtrudeGeometry(f, { depth: d, bevelEnabled: false, curveSegments: 8 }));
  o.forma(g(0.26), LISO, N, [0, y + 0.55, 0.3], [-Math.PI / 2, 0, 0]).forma(g(0.02), METAL, ORO, [0, y + 0.8, 0.27], [-Math.PI / 2, 0, 0], [0.92, 0.92, 1]).forma(g(0.05), LISO, N, [-0.8, y + 0.84, 0.3], [-Math.PI / 2, -0.55, 0], [1, 1, 1]);
  for (const [a, b] of [[-0.62, 0.1], [0.62, 0.1], [-0.35, -1]]) { o.cil(0.06, 0.08, 0.56, a, y, b, LISO, N, 8); bolita(o, 0.06, a, y + 0.05, b, ORO, undefined, METAL); }
  o.caja(1.6, 0.1, 0.32, 0, y + 0.56, 0.42, LISO, N).caja(1.4, 0.04, 0.2, 0, y + 0.66, 0.44, LISO, '#fffaf0'); for (let i = 0; i < 13; i++) if (i % 7 !== 2 && i % 7 !== 6) o.caja(0.05, 0.03, 0.12, -0.63 + i * 0.105, y + 0.7, 0.4, LISO, '#1c1824');
  o.caja(0.9, 0.09, 0.4, 0, y + 0.4, 1.05, LISO, '#a02c48'); for (const a of [-0.36, 0.36]) o.caja(0.07, 0.4, 0.32, a, y, 1.05, METAL, ORO);
}
export function arpa(t, x, z, rot, y = 0, s = 1) {
  const { o } = pon(t, x, z, rot, s); y /= s;
  o.caja(0.6, 0.12, 0.4, 0, y, 0, METAL, ORO).tubo([[0.3, y + 0.1, 0], [0.34, y + 1, 0], [0.3, y + 1.85, 0]], 0.06, METAL, ORO, 8).tubo([[0.3, y + 1.85, 0], [0.05, y + 1.65, 0], [-0.25, y + 1.72, 0], [-0.5, y + 1.4, 0]], 0.07, METAL, ORO, 12).tubo([[-0.5, y + 1.4, 0], [-0.2, y + 0.7, 0], [0.15, y + 0.1, 0]], 0.09, METAL, ORO2, 8); bolita(o, 0.12, 0.3, y + 1.92, 0, ORO, undefined, METAL);
  for (let i = 0; i < 8; i++) { const u = i / 8, a = 0.2 - u * 0.62, b = y + 0.25 + u * 0.95, c = y + 1.68 - u * 0.12; o.caja(0.012, c - b, 0.012, a, b, 0, LISO, '#fff6dc'); }
}
// Mesita redonda de gala con cava, tarta o las doce uvas.
export function mesita(t, x, z, tipo = 0, color = '#5a3a8c', s = 1) {
  const { o, l } = pon(t, x, z, 0, s), y = 0.8;
  o.torno([[0.5, 0], [0.46, 0.1], [0.4, 0.72], [0.44, 0.78], [0, 0.78]], 0, 0, 0, TELA, color, 16).cil(0.48, 0.48, 0.04, 0, 0.76, 0, LISO, '#fff6ea', 18).aro(0.48, 0.025, 0, 0.78, 0, METAL, ORO, Z);
  if (tipo === 0) { o.torno([[0.12, 0], [0.18, 0.24], [0.2, 0.26], [0.15, 0.22], [0, 0.2]], 0, y, 0, METAL, '#e4e6ee', 12).torno([[0.07, 0], [0.07, 0.22], [0.03, 0.34], [0.03, 0.44], [0, 0.44]], 0.02, y + 0.1, 0, LISO, '#2f6a4c', 9).cil(0.04, 0.035, 0.12, 0.02, y + 0.48, 0, METAL, ORO, 8); for (let i = 0; i < 5; i++) copa(o, Math.cos(i * 1.26) * 0.34, y, Math.sin(i * 1.26) * 0.34, '#ffe08a'); }
  else if (tipo === 1) { COMIDA[2](o, 0, y, 0); velas3(o, l, 0, y, -0.32); }
  else { o.cil(0.06, 0.2, 0.18, 0, y, 0, METAL, ORO, 10); for (let i = 0; i < 12; i++) bolita(o, 0.075, Math.cos(i * 2.4) * 0.05 * Math.sqrt(i) * 1.1, y + 0.42 - i * 0.016, Math.sin(i * 2.4) * 0.05 * Math.sqrt(i) * 1.1, i % 3 ? '#8ac04c' : '#7a3a9c'); for (let i = 0; i < 4; i++) copa(o, Math.cos(i * 1.57 + 0.5) * 0.35, y, Math.sin(i * 1.57 + 0.5) * 0.35, '#ffe08a'); }
  t.h.en(x, z, 1.3 * s, '#ffc860', 0.18);
}
