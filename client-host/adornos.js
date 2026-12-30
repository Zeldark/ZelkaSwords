// Segunda capa de decorado de las zonas: lo que llena el lado de la reja (norte), el fondo y el terreno del este.
// Lo principal de cada sala está en su archivo (bosque.js, cementerio.js…); esto se suma encima (scene.js).
// Al norte hay 4 de hueco hasta la sala siguiente: lo alto (hasta 2,9) va pegado al muro, a menos de 1,5.
// Al este nada más alto que su distancia al borde: si no, taparía a los jugadores.
import * as THREE from 'three';
import { Taller, materialArena, materialLuz, SILLAR, LISO, TABLA, METAL, TELA, TEJA, LAMINAS, barrica, calavera, montonOro, seta, pino } from './arenas.js';
import { TAU } from './suelos.js';
import { puesto } from './pueblo.js';
import { cabana, montana, Obra } from './nieve.js';
import { rio } from './bosque.js';

let halo = null;
const materialHalo = () => (halo ??= new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));

// Charco de luz en el suelo: brilla en el centro y se apaga hacia fuera. No gasta una luz de verdad.
class Halos {
  pos = []; col = []; c = new THREE.Color();
  en(x, z, r, color, fuerza = 0.3) {
    this.c.set(color).multiplyScalar(fuerza);
    const { r: a, g, b } = this.c, n = 20, m = 5;
    const punto = (q, k) => { const f = (1 - k) ** 2; this.pos.push(x + Math.cos(q * TAU) * r * k, 0.07, z + Math.sin(q * TAU) * r * k); this.col.push(a * f, g * f, b * f); };
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const q0 = i / n, q1 = (i + 1) / n, k0 = j / m, k1 = (j + 1) / m;
      punto(q1, k0); punto(q0, k1); punto(q0, k0); punto(q1, k0); punto(q1, k1); punto(q0, k1);
    }
  }
  malla() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    const m = new THREE.Mesh(geo, materialHalo()); m.userData.noMerge = true; m.renderOrder = -4;
    return m;
  }
}

// ---------- Piezas ----------
// Todas se colocan con (x, z, giro): miran a +z y el giro va en grados.
const pon = (t, x, z, rot = 0, s = 1) => { t.o.marco(x, z, rot, s); t.l.marco(x, z, rot, s); return t; };
// Punto del mundo a (dx, dz) de una pieza girada, para las piezas de KayKit que la acompañan.
const junto = (x, z, rot, dx, dz) => { const a = (rot * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return [x + dx * c + dz * s, z - dx * s + dz * c]; };
// Tejado a dos aguas con la cumbrera de delante atrás: ancho w, fondo d, alto h, apoyado en y.
function tejado(o, w, d, h, y, color, z = 0, celda = TEJA) {
  const a = Math.atan2(h, w / 2), l = Math.hypot(h, w / 2) + 0.12;
  for (const s of [-1, 1]) o.forma(new THREE.BoxGeometry(l, 0.12, d), celda, color, [s * w / 4, y + h / 2, z], [0, 0, -s * a]);
}
const fronton = (o, w, h, y, z, color, celda = LISO) => { const f = new THREE.Shape(); f.moveTo(-w / 2, 0); f.lineTo(w / 2, 0); f.lineTo(0, h); o.forma(new THREE.ShapeGeometry(f), celda, color, [0, y, z]); };

function cripta(t, x, z, rot, s = 1, color = '#c87840', luz = '#ffb050') {
  const { o, l } = pon(t, x, z, rot, s), P = '#98a2b8', C = '#bcc4d4';
  o.caja(2.9, 0.16, 2.5, 0, 0, 0.1, LISO, C).caja(2.5, 0.16, 2.2, 0, 0.16, 0, LISO, C).caja(2.1, 1.35, 1.7, 0, 0.32, -0.1, SILLAR, P);
  for (const k of [-1, 1]) o.cil(0.15, 0.12, 1.25, k * 0.92, 0.32, 0.92, LISO, C, 9).caja(0.38, 0.12, 0.38, k * 0.92, 1.56, 0.92, LISO, C);
  o.caja(2.5, 0.16, 2.2, 0, 1.67, 0, LISO, C); fronton(o, 2.2, 0.7, 1.83, 1.02, P, SILLAR); fronton(o, 2.2, 0.7, 1.83, -1, P, SILLAR); tejado(o, 2.6, 2.3, 0.78, 1.8, color);
  o.caja(0.95, 1.15, 0.08, 0, 0.32, 0.76, LISO, '#2a2230'); l.caja(0.62, 0.95, 0.04, 0, 0.36, 0.8, LISO, luz);
  for (const k of [-0.2, 0, 0.2]) o.caja(0.05, 1, 0.05, k, 0.34, 0.85, METAL, '#3a3644');
  o.caja(0.1, 0.5, 0.1, 0, 2.55, 0.95, LISO, C).caja(0.34, 0.1, 0.1, 0, 2.8, 0.95, LISO, C);
  t.h.en(...junto(x, z, rot, 0, 1.9 * s), 2.3 * s, luz, 0.4);
}
// Lápidas: 0 redonda, 1 cruz, 2 obelisco.
function lapida(t, x, z, rot, tipo = 0, s = 1) {
  const { o } = pon(t, x, z, rot, s), C = ['#a9b2c4', '#97a0b4', '#b8bcc6'][tipo];
  o.caja(0.85, 0.12, 0.42, 0, 0, 0, LISO, '#7f889c');
  if (tipo === 0) o.caja(0.62, 0.6, 0.16, 0, 0.12, 0, LISO, C).forma(new THREE.CylinderGeometry(0.31, 0.31, 0.16, 14), LISO, C, [0, 0.72, 0], [Math.PI / 2, 0, 0]).caja(0.3, 0.05, 0.02, 0, 0.62, 0.09, LISO, '#5a6276').caja(0.36, 0.05, 0.02, 0, 0.48, 0.09, LISO, '#5a6276');
  else if (tipo === 1) o.caja(0.17, 1.05, 0.15, 0, 0.12, 0, LISO, C).caja(0.62, 0.17, 0.15, 0, 0.75, 0, LISO, C);
  else o.caja(0.42, 0.22, 0.42, 0, 0.12, 0, LISO, C).cil(0.22, 0.13, 0.85, 0, 0.34, 0, LISO, C, 4).cil(0.13, 0, 0.16, 0, 1.19, 0, LISO, C, 4);
}
// Tumba abierta: montón de tierra, hoyo, pala y una mano que sale.
function tumbaAbierta(t, x, z, rot, mano = '#9ac07a') {
  const { o } = pon(t, x, z, rot);
  o.caja(1.05, 0.06, 1.9, 0, 0, 0, LISO, '#241c22');
  for (const [a, b, w, d] of [[-0.6, 0, 0.16, 2], [0.6, 0, 0.16, 2], [0, 1, 1.3, 0.16], [0, -1, 1.3, 0.16]]) o.caja(w, 0.14, d, a, 0, b, LISO, '#6a5442');
  for (const [a, b, r] of [[1.05, -0.4, 0.42], [1.15, 0.3, 0.5], [1, 0.9, 0.34]]) o.bola(r, a, 0, b, LISO, '#7a604a', [1, 0.7, 1]);
  o.cil(0.03, 0.03, 0.95, 1.2, 0.3, 0.3, TABLA, '#a87a4c', 6, [0.2, 0, -0.35]);
  if (mano) { o.cil(0.09, 0.08, 0.6, -0.1, 0, 0.1, LISO, mano, 8, [0, 0, 0.15]).bola(0.12, -0.14, 0.64, 0.1, LISO, mano, [1, 1, 0.6]); for (let i = -1.5; i <= 1.5; i++) o.cil(0.03, 0.025, 0.24, -0.14 + i * 0.06, 0.68, 0.1, LISO, mano, 5, [0, 0, -i * 0.25]); }
  lapida(t, ...junto(x, z, rot, 0, -1.35), rot, 0);
}
// Árbol sin hojas, con farolillos colgados.
function arbolSeco(t, x, z, h, rot = 0, faroles = '#ffa040') {
  const { o, l } = pon(t, x, z, rot, h / 4), C = '#6a5868';
  o.tubo([[0, -0.1, 0], [0.12, 1.2, 0], [-0.1, 2.4, 0.05], [0.15, 3.4, 0]], 0.24, TABLA, C, 8);
  for (const r of [[[0, 1.7, 0], [0.9, 2.4, 0.2], [1.5, 3.2, 0.1]], [[0, 2.1, 0], [-0.8, 2.6, 0.2], [-1.6, 3.1, 0.3]], [[0, 2.6, 0], [0.5, 3.4, -0.2], [0.9, 4, -0.1]], [[0, 2.9, 0], [-0.5, 3.5, 0], [-0.6, 4.1, 0]], [[0.9, 2.4, 0.2], [1.5, 2.5, 0.5], [2, 2.8, 0.5]]]) o.tubo(r, 0.1, TABLA, C, 6);
  if (faroles) for (const [a, b, c] of [[1.4, 3, 0.1], [-1.4, 2.95, 0.3], [1.9, 2.7, 0.5]]) { o.cil(0.012, 0.012, 0.45, a, b - 0.45, c, LISO, '#2a2230', 4); l.bola(0.16, a, b - 0.6, c, LISO, faroles, [1, 1.2, 1]); o.cil(0.12, 0.05, 0.08, a, b - 0.44, c, LISO, '#3a3040', 8); }
}
// Bosque de fondo con piezas de KayKit aclaradas, para que no se pierdan en la oscuridad.
function arboleda(t, lista, sitios, tintes, escala, boost = 1.5) {
  sitios.forEach(([x, z, k = 1], i) => t.P(lista[i % lista.length], x, z, { scale: escala * k * (0.9 + t.rand() * 0.25), rot: t.rand() * 360, tint: tintes[i % tintes.length], boost }));
}
function carro(t, x, z, rot, color = '#a8703f') {
  const { o } = pon(t, x, z, rot);
  o.caja(1.7, 0.1, 0.95, 0, 0.42, 0, TABLA, color); for (const s of [-1, 1]) o.caja(1.7, 0.32, 0.08, 0, 0.5, s * 0.45, TABLA, color).caja(0.08, 0.32, 0.95, s * 0.83, 0.5, 0, TABLA, color);
  for (const s of [-1, 1]) { o.aro(0.4, 0.06, 0, 0.42, s * 0.6, TABLA, '#6a4630'); for (let i = 0; i < 3; i++) o.caja(0.06, 0.76, 0.05, 0, 0.04, s * 0.6, TABLA, '#6a4630', [0, 0, i * 1.05]); }
  for (const s of [-1, 1]) o.cil(0.04, 0.04, 1.1, 1.3, -0.1, s * 0.35, TABLA, color, 6, [0, 0, 1.35]);
}
function calabaza(o, x, y, z, r, color = '#f08a30') { for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; o.bola(r * 0.62, x + Math.cos(a) * r * 0.42, y + r * 0.6, z + Math.sin(a) * r * 0.42, LISO, color, [1, 1.02, 1]); } o.cil(r * 0.12, r * 0.08, r * 0.4, x, y + r * 1.1, z, LISO, '#5a7a3a', 6); }
// Calabaza con cara encendida. Mira a +z.
function linterna(t, x, z, rot, r) {
  const { o, l } = pon(t, x, z, rot); calabaza(o, 0, 0, 0, r);
  const tri = (a, b, k, giro = 0) => l.forma(new THREE.CircleGeometry(r * k, 3), LISO, '#ffe070', [a, b, r * 1.03], [0, 0, giro + Math.PI / 6]);
  tri(-r * 0.36, r * 0.85, 0.2, 0); tri(r * 0.36, r * 0.85, 0.2, 0);
  for (let i = -2; i <= 2; i++) l.caja(r * 0.2, r * (i % 2 ? 0.14 : 0.24), 0.02, i * r * 0.2, r * 0.34 + i * i * r * 0.045, r * 1.05 - Math.abs(i) * 0.03, LISO, '#ffc850');
  t.h.en(...junto(x, z, rot, 0, r), r * 3, '#ff8a20', 0.45);
}
function caseta(t, x, z, rot, { w = 2.4, d = 1.8, h = 1.35, pared = '#a87a50', techo = '#8a5a68', luz = '#ffc060' } = {}) {
  const { o, l } = pon(t, x, z, rot);
  o.caja(w, h, d, 0, 0, 0, TABLA, pared); fronton(o, w, 0.8, h, d / 2, pared, TABLA); tejado(o, w + 0.4, d + 0.4, 0.85, h - 0.05, techo);
  o.caja(0.8, 1.1, 0.06, -w * 0.18, 0, d / 2 + 0.02, TABLA, '#6a4630').caja(0.6, 0.55, 0.06, w * 0.27, 0.5, d / 2 + 0.02, LISO, '#6a4630'); l.caja(0.44, 0.4, 0.03, w * 0.27, 0.575, d / 2 + 0.05, LISO, luz);
  o.caja(0.04, 0.4, 0.05, w * 0.27, 0.575, d / 2 + 0.06, LISO, '#6a4630');
  t.h.en(...junto(x, z, rot, w * 0.2, d / 2 + 0.8), 1.8, luz, 0.35);
}
// Seta con puerta, ventanas y chimenea.
function casaSeta(t, x, z, rot, s, color) {
  const { o, l } = pon(t, x, z, rot, s);
  o.torno([[0.95, 0], [0.8, 0.3], [0.72, 1], [0.8, 1.4]], 0, 0, 0, LAMINAS, '#f0e2c0', 16);
  o.torno([[1.6, 0], [1.56, 0.3], [1.25, 0.75], [0.7, 1.08], [0, 1.2]], 0, 1.3, 0, [1, 1], color, 20); o.torno([[0.5, 0.2], [1.6, 0]], 0, 1.3, 0, LAMINAS, '#d8c090');
  o.caja(0.55, 0.85, 0.1, 0, 0, 0.8, TABLA, '#8a5030').bola(0.05, 0.17, 0.42, 0.88, METAL, '#f0c040').caja(0.8, 0.08, 0.4, 0, 0, 0.98, LISO, '#a0988c');
  for (const k of [-1, 1]) { o.disco(0.2, k * 0.5, 0.95, 0.66, LISO, '#6a4630', [0, k * 0.65, 0]); l.disco(0.15, k * 0.51, 0.95, 0.675, LISO, '#ffd870', [0, k * 0.65, 0]); }
  l.disco(0.17, 0, 1.85, 1.38, LISO, '#ffd870', [-0.45, 0, 0]);
  o.caja(0.26, 0.6, 0.26, 0.6, 2.15, -0.2, SILLAR, '#a89a90');
  t.h.en(...junto(x, z, rot, 0, 1.6 * s), 2 * s, '#ffc860', 0.35);
}
function tienda(t, x, z, rot, color, s = 1) {
  const { o, l } = pon(t, x, z, rot, s);
  tejado(o, 1.9, 2, 1.55, 0, color, 0, TELA); fronton(o, 1.8, 1.45, 0, -0.95, color, TELA); fronton(o, 1.75, 1.42, 0, 0.7, '#3a2a30');
  const luz = new THREE.Shape(); luz.moveTo(-0.45, 0); luz.lineTo(0.45, 0); luz.lineTo(0, 0.95); l.forma(new THREE.ShapeGeometry(luz), LISO, '#ffb860', [0, 0, 0.72]);
  for (const k of [-1, 1]) o.cil(0.05, 0.05, 1.9, 0, 0, k * 0.98, TABLA, '#6a4630', 6);
  t.h.en(...junto(x, z, rot, 0, 1.5 * s), 1.7, '#ffb050', 0.35);
}
// Hoguera con trípode y olla.
function olla(t, x, z) {
  const { o, l } = pon(t, x, z);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; o.roca(0.18, Math.cos(a) * 0.62, 0.04, Math.sin(a) * 0.62, '#8a8488', 0.8, i); }
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5; o.tubo([[Math.cos(a) * 0.75, 0, Math.sin(a) * 0.75], [0, 1.75, 0]], 0.045, TABLA, '#7a5238', 2); }
  o.cil(0.015, 0.015, 0.55, 0, 1.15, 0, METAL, '#5a5458', 4).torno([[0, 0], [0.3, 0.05], [0.42, 0.3], [0.36, 0.52], [0.42, 0.58]], 0, 0.62, 0, METAL, '#5a5460', 14); l.disco(0.35, 0, 1.12, 0, LISO, '#d8a040', [-Math.PI / 2, 0, 0]);
  t.flame(x, 0.12, z, 0.55); t.h.en(x, z, 2.6, '#ff9030', 0.5);
}
function puente(t, x, z, largo = 2.6) {   // de oeste a este, con un poco de arco
  const { o } = pon(t, x, z), n = 9, y = (u) => 0.12 + Math.sin(u * Math.PI) * 0.35;
  for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; o.caja(largo / n - 0.03, 0.09, 1.3, (u - 0.5) * largo, y(u), 0, TABLA, i % 2 ? '#b8834e' : '#a87444', [0, 0, Math.cos(u * Math.PI) * 0.35]); }
  for (const s of [-0.62, 0.62]) { for (const u of [0.05, 0.35, 0.65, 0.95]) o.cil(0.05, 0.05, 0.55, (u - 0.5) * largo, y(u), s, TABLA, '#7a5238', 6); o.tubo([0.05, 0.35, 0.65, 0.95].map((u) => [(u - 0.5) * largo, y(u) + 0.52, s]), 0.045, TABLA, '#8a5e3c', 8); }
}
// Pieza suelta que se mueve: `mover(malla, segundos)`.
function movil(t, x, y, z, fn, mover, brilla = false) {
  const a = new Taller(brilla ? t.l.material : materialArena()); fn(a);
  const m = a.malla(); m.position.set(x, y, z); m.castShadow = false; m.userData.noMerge = true;
  mover(m, 0); m.onBeforeRender = () => { mover(m, t.time.value); m.updateMatrixWorld(); };
  t.add(m);
}
const fuegoFatuo = (t, x, z, color, fase) => movil(t, x, 0.9, z, (a) => a.bola(0.13, 0, 0, 0, LISO, color, [1, 1.4, 1]).bola(0.06, 0.05, 0.28, 0, LISO, color), (m, s) => { m.position.set(x + Math.sin(s * 0.7 + fase) * 0.4, 0.9 + Math.sin(s * 1.6 + fase) * 0.25, z + Math.cos(s * 0.5 + fase) * 0.3); }, true);
// Pino con luces de colores.
function abeto(t, x, z, h) {
  const { o, l } = pon(t, x, z), C = ['#ff6a6a', '#ffd24a', '#6ad0ff', '#8aff8a'];
  pino(o, 0, 0, h);
  for (let i = 0; i < 16; i++) { const u = i / 16, a = i * 1.9, r = h * (0.27 * (1 - u) + 0.03); l.bola(0.065, Math.cos(a) * r, h * (0.24 + u * 0.62), Math.sin(a) * r, LISO, C[i % 4]); }
  l.cristal(0.14, 0.36, 0, h * 1.08, 0, '#ffe88a');
}
function iglu(t, x, z, rot, r = 1.3) {
  const { o, l } = pon(t, x, z, rot), H = ['#cfe6f6', '#b8d6ec', '#e4f2fb'];
  for (let j = 0; j < 4; j++) { const a0 = (j / 4) * (Math.PI / 2), a1 = ((j + 1) / 4) * (Math.PI / 2), n = 12 - j * 2; for (let i = 0; i < n; i++) o.forma(new THREE.SphereGeometry(r, 3, 2, ((i + (j % 2) / 2) / n) * TAU + 0.03, TAU / n - 0.06, Math.PI / 2 - a1 + 0.02, a1 - a0 - 0.05), LISO, H[(i + j) % 3], [0, 0, 0]); }
  o.bola(r * 0.96, 0, 0, 0, LISO, '#8fb4d0'); o.cil(0.62, 0.62, 0.9, 0, -0.45, r * 0.95, LISO, H[0], 14, [Math.PI / 2, 0, 0]).disco(0.45, 0, 0, r * 0.95 + 0.46, LISO, '#24466a'); l.disco(0.33, 0, 0, r * 0.95 + 0.47, LISO, '#ffc870');
  t.h.en(...junto(x, z, rot, 0, r + 1.2), 1.6, '#ffc060', 0.4);
}
function trineo(t, x, z, rot) {
  const { o } = pon(t, x, z, rot), R = '#c8483c';
  for (const s of [-0.42, 0.42]) o.tubo([[1.35, 0.55, s], [1.25, 0.12, s], [0.8, 0.05, s], [-1.1, 0.05, s]], 0.05, METAL, '#f0c040', 10).cil(0.04, 0.04, 0.3, 0.5, 0.05, s, METAL, '#f0c040', 6).cil(0.04, 0.04, 0.3, -0.7, 0.05, s, METAL, '#f0c040', 6);
  o.caja(2, 0.12, 1, -0.1, 0.32, 0, TABLA, R); for (const s of [-1, 1]) o.caja(2, 0.4, 0.09, -0.1, 0.42, s * 0.47, LISO, R).caja(2.05, 0.07, 0.13, -0.1, 0.8, s * 0.47, METAL, '#f0c040'); o.caja(0.1, 0.85, 1, -1.05, 0.42, 0, LISO, R);
  [['#4a9ad0', '#ffe070'], ['#58b060', '#ffffff'], ['#e8c040', '#c84848'], ['#b070c8', '#ffe070']].forEach(([c, lazo], i) => { const a = -0.75 + i * 0.42, y = 0.44 + (i % 2) * 0.12, k = 0.46 - (i % 2) * 0.05; o.caja(k, k, k, a, y, i % 2 ? 0.14 : -0.12, LISO, c).caja(k + 0.02, k + 0.02, 0.1, a, y, i % 2 ? 0.14 : -0.12, LISO, lazo); });
}
// Celda baja con barrotes y alguien (o algo) dentro.
function celda(t, x, z, w, dentro) {
  const { o } = pon(t, x, z), S = '#847ca0', C = '#a49cbc';
  o.caja(w, 1.5, 0.25, 0, 0, -0.75, SILLAR, S); for (const s of [-1, 1]) o.caja(0.3, 1.5, 1.7, s * w / 2, 0, 0, SILLAR, S).caja(0.44, 0.14, 1.85, s * w / 2, 1.5, 0, LISO, C);
  o.caja(w, 0.12, 0.2, 0, 1.4, 0.72, METAL, '#6a6478').caja(w, 0.1, 0.2, 0, 0, 0.72, METAL, '#6a6478'); for (let i = 1; i < w / 0.24; i++) o.cil(0.032, 0.032, 1.4, -w / 2 + i * 0.24, 0, 0.72, METAL, '#7a7488', 6);
  dentro?.(t);
}
const esqueleto = ({ o }, x = 0, z = -0.35) => { const H = '#eadfc4'; o.bola(0.2, x, 0.98, z, LISO, H).caja(0.2, 0.12, 0.14, x, 0.76, z + 0.07, LISO, H); for (const s of [-1, 1]) o.disco(0.05, x + s * 0.08, 0.98, z + 0.195, LISO, '#1c1620').tubo([[x + s * 0.2, 0.7, z], [x + s * 0.34, 0.42, z + 0.1], [x + s * 0.25, 0.12, z + 0.3]], 0.035, LISO, H, 4).tubo([[x + s * 0.1, 0.18, z], [x + s * 0.17, 0.36, z + 0.42], [x + s * 0.15, 0.04, z + 0.72]], 0.045, LISO, H, 4); for (let i = 0; i < 4; i++) o.aro(0.17 - i * 0.015, 0.025, x, 0.64 - i * 0.11, z, LISO, H, [Math.PI / 2, 0, 0]); o.cil(0.035, 0.035, 0.6, x, 0.15, z - 0.1, LISO, H, 6); };
function armadura(t, x, z, rot, color = '#b4bccc', pluma = '#c85a5a') {
  const { o } = pon(t, x, z, rot), D = '#7a8294';
  o.caja(0.75, 0.2, 0.6, 0, 0, 0, SILLAR, '#8a829c');
  for (const s of [-1, 1]) o.cil(0.11, 0.1, 0.5, s * 0.13, 0.2, 0, METAL, color, 8).caja(0.17, 0.1, 0.28, s * 0.13, 0.2, 0.06, METAL, D).bola(0.16, s * 0.3, 1.14, 0, METAL, color).cil(0.07, 0.08, 0.42, s * 0.34, 0.68, 0.02, METAL, D, 8);
  o.cil(0.2, 0.27, 0.5, 0, 0.68, 0, METAL, color, 12).cil(0.3, 0.22, 0.14, 0, 0.6, 0, METAL, D, 12).bola(0.18, 0, 1.38, 0, METAL, color, [1, 1.1, 1]).caja(0.24, 0.05, 0.05, 0, 1.36, 0.16, LISO, '#1c1a24').bola(0.09, 0, 1.64, -0.08, LISO, pluma, [0.6, 1.5, 1.4]);
  o.cil(0.03, 0.03, 1.75, 0.46, 0.2, 0.14, TABLA, '#7a5238', 6).cil(0.09, 0, 0.3, 0.46, 1.95, 0.14, METAL, color, 4);
}
// Estandarte grande de tela, colgado de una barra a la altura `y`.
function pendon(o, l, y, w, h, color, borde) { o.cil(0.05, 0.05, w + 0.3, 0, y - (w + 0.3) / 2, 0, METAL, '#e8b23c', 7, [0, 0, Math.PI / 2]).caja(w, h, 0.05, 0, y - h, 0.03, TELA, color).caja(w, 0.12, 0.07, 0, y - h, 0.03, LISO, borde).forma(new THREE.CircleGeometry(w * 0.26, 4), LISO, borde, [0, y - h * 0.5, 0.07]); }
// Lámpara de araña colgada en el aire.
function arana(t, x, y, z, r = 0.9) {
  const { o, l } = pon(t, x, z);
  o.cil(0.025, 0.025, 2.4, 0, y, 0, METAL, '#c89830', 5).bola(0.16, 0, y, 0, METAL, '#f0c040').aro(r, 0.05, 0, y - 0.1, 0, METAL, '#f0c040', [Math.PI / 2, 0, 0]).aro(r * 0.55, 0.04, 0, y + 0.3, 0, METAL, '#f0c040', [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, c = Math.cos(a), s = Math.sin(a); o.tubo([[0, y + 0.45, 0], [c * r * 0.5, y + 0.3, s * r * 0.5], [c * r, y - 0.1, s * r]], 0.025, METAL, '#e8b23c', 5).cil(0.045, 0.045, 0.2, c * r, y - 0.08, s * r, LISO, '#fff4dc', 6); l.bola(0.07, c * r, y + 0.2, s * r, LISO, '#ffe08a', [1, 1.6, 1]); l.cristal(0.05, 0.16, c * r * 0.75, y - 0.18, s * r * 0.75, '#d8f0ff'); }
  t.h.en(x, z, 2.8, '#ffc860', 0.4);
}
// Seto recortado en su maceta, con lucecitas. forma: 0 bola, 1 cono, 2 dos bolas.
function seto(t, x, z, forma = 0, luces = '#ffe08a') {
  const { o, l } = pon(t, x, z), V = '#4f8f4e';
  o.cil(0.26, 0.34, 0.4, 0, 0, 0, LISO, '#c8a050', 10).cil(0.05, 0.05, 0.3, 0, 0.35, 0, TABLA, '#6a4630', 6);
  const bolas = [[[0.45, 0.95]], [], [[0.42, 0.85], [0.28, 1.42]]][forma];
  for (const [r, y] of bolas) { o.bola(r, 0, y, 0, TEJA, V).bola(r * 0.7, 0, y + r * 0.42, 0, LISO, '#eef6fc', [1, 0.8, 1]); for (let i = 0; i < 9; i++) { const a = i * 2.4; l.bola(0.045, Math.cos(a) * r, y + Math.sin(i * 1.7) * r * 0.3, Math.sin(a) * r, LISO, luces); } }
  if (forma === 1) { o.cil(0.46, 0, 1.4, 0, 0.5, 0, TEJA, V, 12).cil(0.18, 0, 0.55, 0, 1.38, 0, LISO, '#eef6fc', 10); for (let i = 0; i < 12; i++) { const u = i / 12, a = i * 1.8; l.bola(0.045, Math.cos(a) * 0.46 * (1 - u), 0.55 + u * 1.2, Math.sin(a) * 0.46 * (1 - u), LISO, luces); } }
  t.h.en(x, z, 1.1, luces, 0.18);
}
function fuenteHelada(t, x, z) {
  const { o } = pon(t, x, z), P = '#c8ccd8';
  o.cil(1.5, 1.5, 0.35, 0, 0, 0, SILLAR, P, 18).cil(1.32, 1.32, 0.05, 0, 0.33, 0, LISO, '#a8dcf4', 18).cil(0.2, 0.16, 0.9, 0, 0.3, 0, LISO, P, 10).torno([[0.2, 0], [0.7, 0.2], [0.75, 0.32], [0, 0.26]], 0, 1.1, 0, LISO, P);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; o.forma(new THREE.ConeGeometry(0.08, 0.4 + (i % 3) * 0.16, 5), LISO, '#d4f0ff', [Math.cos(a) * 0.7, 1.12, Math.sin(a) * 0.7], [Math.PI, 0, 0]); }
  o.cristal(0.2, 0.7, 0, 1.6, 0, '#c4ecff');
}
// Torre de copas de cava sobre una mesa redonda.
function torreCopas(t, x, z) {
  const { o, l } = pon(t, x, z);
  o.cil(0.85, 0.8, 0.7, 0, 0, 0, TELA, '#f0e8dc', 16).cil(0.88, 0.88, 0.06, 0, 0.7, 0, LISO, '#fff8ec', 18);
  [[7, 0.52], [5, 0.34], [3, 0.18], [1, 0]].forEach(([n, r], j) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU + j * 0.4, cx = Math.cos(a) * r, cz = Math.sin(a) * r, y = 0.76 + j * 0.3; o.cil(0.02, 0.02, 0.14, cx, y, cz, LISO, '#e8f4ff', 5).cil(0.04, 0.11, 0.15, cx, y + 0.13, cz, LISO, '#e8f4ff', 9); l.disco(0.095, cx, y + 0.285, cz, LISO, '#ffd870', [-Math.PI / 2, 0, 0]); } });
  t.h.en(x, z, 1.5, '#ffe090', 0.3);
}
// Vidriera de colores con marco dorado, en un muro.
function vidriera(t, x, y, z, rot, w = 1.5, h = 2) {
  const { o, l } = pon(t, x, z, rot), C = ['#e0607a', '#5a9ae8', '#f0c850', '#6ac888', '#b078e0'], n = 4, m = 6;
  o.caja(w + 0.24, h + 0.24, 0.08, 0, y - 0.12, 0, METAL, '#e0b040').forma(new THREE.CircleGeometry(w / 2 + 0.12, 16, 0, Math.PI), METAL, '#e0b040', [0, y + h + 0.1, 0.04]);
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) l.caja(w / n - 0.05, h / m - 0.05, 0.03, (i + 0.5) * (w / n) - w / 2, y + j * (h / m), 0.05, LISO, C[(i * 2 + j + (i + j) % 2) % 5]);
  for (let i = 0; i < 6; i++) l.forma(new THREE.CircleGeometry(w / 2 - 0.05, 4, (i / 6) * Math.PI + 0.03, Math.PI / 6 - 0.06), LISO, C[i % 5], [0, y + h + 0.1, 0.06]);
}
function brasero(t, x, z, h = 0.5, s = 0.7, colores, luz = '#ffa040') {
  const { o } = pon(t, x, z);
  o.caja(0.6, 0.12, 0.6, 0, 0, 0, LISO, '#a49cbc').cil(0.2, 0.17, h, 0, 0.1, 0, SILLAR, '#847ca0', 8).torno([[0.12, 0], [0.32, 0.1], [0.4, 0.28], [0, 0.2]], 0, h + 0.08, 0, METAL, '#4a4654', 12);
  t.flame(x, h + 0.3, z, s, colores); t.h.en(x, z, 2.6, luz, 0.5);
}

// ---------- Lo de cada zona ----------
const OTONO = ['halloween/tree_pine_orange_large.gltf', 'halloween/tree_pine_yellow_medium.gltf'];
function cementerio(t) {
  const { W, D, rand } = t;
  // Árboles de otoño al fondo y al este, y secos con farolillos asomando tras el muro norte.
  arboleda(t, OTONO, [[-W - 8, -7.6], [-W - 6.8, -10.6], [-W - 9.4, -3.5], [-W - 8.8, 1.8], [-W - 8, 6.4], [-W - 4, -11.4, 0.7]], ['#ffc890', '#ffe0a0', '#c8d890'], 0.95, 1.7);
  arboleda(t, OTONO, [[W + 7.5, -6.6, 0.7], [W + 8.4, -1.5, 0.8], [W + 7.6, 3.6, 0.7]], ['#ffc890', '#ffe0a0', '#c8d890'], 0.8, 1.5);
  // Al este: hileras de lápidas, bajas.
  for (const [i, z] of [-6.4, -4.2, -2, 0.2, 2.4, 4.6].slice(0, t.tema === 'pumpkins' ? 3 : 6).entries()) { lapida(t, W + 2.2 + (i % 2) * 0.3, z, 80 + rand() * 20, i % 3); lapida(t, W + 4.4 + (i % 2) * 0.4, z + 0.8, 80 + rand() * 20, (i + 1) % 3, 1.15); }
  linterna(t, W + 1.2, -1.9, 60, 0.42); linterna(t, W + 1.2, 2.5, 50, 0.36);
  for (const [i, [x, z]] of [[W + 3.4, -3], [W + 3.2, 3.4], [-W - 1.7, -6.6], [7.6, -D - 1.8], [-6.6, -D - 1.8]].entries()) fuegoFatuo(t, x, z, i % 2 ? '#8affd8' : '#9ad0ff', i * 1.7);
}
function bosque(t) {
  const { W, D } = t, A = ['forest/Tree_1_A_Color1.gltf', 'forest/Tree_3_A_Color1.gltf', 'forest/Tree_4_A_Color1.gltf', 'forest/Tree_2_B_Color1.gltf'], V = ['#d8f0a0', '#b0e08a', '#90d8a0', '#e8e890'];
  arboleda(t, A, [[-W - 7.6, -8.2], [-W - 6.4, -10.8], [-W - 8.6, -4.6], [-W - 8.4, 2.4], [-W - 7.6, 5.2], [-W - 6.6, 7.6], [-W - 10, -1.4], [-W - 9.8, -7.2]], V, 1.45, 1.35);
  // Tras la empalizada de la reja: árboles bajos y matas.
  arboleda(t, A.slice(0, 2), t.norte ? [[-10.6, -D - 1.4], [-4.4, -D - 1.3], [4.6, -D - 1.3], [11, -D - 1.4]] : [[-10.6, -D - 1.4], [-8.4, -D - 1.5, 0.8], [11, -D - 1.3]], V, 1.2, 1.3);
  arboleda(t, ['forest/Bush_2_C_Color1.gltf'], [[-9.2, -D - 1], [-5.8, -D - 1.1], [6.2, -D - 1], [9.4, -D - 1.1], [W + 2, 6], [W + 1.9, -6.4]], V, 1.1, 1.3);
  if (t.tema !== 'camp_ruins') arboleda(t, A, [[W + 5.4, -6, 0.8], [W + 7.4, -3.2], [W + 6.6, 0.8, 0.9], [W + 5.6, 4.4, 0.8], [W + 8.6, 4.6]], V, 1.15, 1.3);
  // Setitas de luz por los bordes.
  for (const [x, z, c] of [[W + 1.3, -3.4, '#8affc8'], [W + 1.8, -2.9, '#ffd070'], [W + 1.4, 2.6, '#c8a0ff'], [-7.6, -D - 1, '#8affc8'], [7.8, -D - 1, '#ffd070']]) { const { o, l } = pon(t, x, z); for (const [dx, k] of [[0, 1], [0.3, 0.7], [-0.25, 0.6]]) { o.cil(0.06 * k, 0.05 * k, 0.4 * k, dx, 0, dx * 0.6, LISO, '#f0e8d0', 7); l.bola(0.2 * k, dx, 0.4 * k, dx * 0.6, LISO, c, [1, 0.65, 1]); } t.h.en(x, z, 1.3, c, 0.3); }
}
function nieve(t) {
  const { W, D, o } = t;
  // Abetos con luces en fila tras el muro norte, al oeste y al este.
  for (const x of t.norte ? [-11, -8.8, 8.8, 11] : [-11, 11]) abeto(t, x, -D - 1.4, 2.5);
  for (const [z, h] of [[-9.6, 3.6], [-7.6, 3.2], [7.6, 2.8]]) abeto(t, -W - 4.2 - (z < 0 ? 0.8 : 0), z, h);
  for (const [x, z, h] of [[W + 4, -5.4, 2.6], [W + 6.2, -3.6, 3.2], [W + 7, 4, 3], [W + 4, 5.6, 2.6]]) abeto(t, x, z, h);
  const m = new Obra(); montana(m, -W - 8, -11.5, 3.6, 6.4, t.rand); montana(m, -W - 12, -5.5, 3.4, 7, t.rand); t.add(m.malla(0, 0));
  for (const [x, z] of [[W + 1.6, -3.6], [W + 1.6, 3.4]]) { pon(t, x, z); o.cil(0.05, 0.05, 0.7, 0, 0, 0, TABLA, '#6a4630', 6); t.l.caja(0.24, 0.28, 0.24, 0, 0.7, 0, LISO, '#ffd070'); o.cil(0.24, 0, 0.18, 0, 0.98, 0, LISO, '#eef6fc', 4); t.h.en(x, z, 1.7, '#ffb850', 0.4); }
}
function chocolate(t, x, z, rot, color) {   // puesto con tazas y su cartel
  t.add(puesto(color).malla(x, z, rot));
  const { o, l } = pon(t, x, z, rot);
  for (const a of [-0.8, -0.35, 0.1]) { o.cil(0.1, 0.1, 0.17, a, 0.8, 0.4, LISO, '#d8564a', 10); l.bola(0.07, a, 0.98, 0.4, LISO, '#fff4e0', [1, 0.5, 1]); }
  o.cil(0.22, 0.2, 0.4, 0.7, 0.8, 0.3, METAL, '#d88a50', 12);
  t.h.en(...junto(x, z, rot, 0, 1.4), 1.9, '#ffb850', 0.4);
}
function mazmorra(t) {
  const { W, D, o, l } = t;
  // Luz cálida de antorcha a los pies de los muros.
  for (const x of [-9.4, -5, 5, 9.4]) t.h.en(x, -D + 1.1, 2.7, '#ffa040', 0.34);
  for (const z of [-4, 0, 4]) t.h.en(-W + 1.1, z, 2.7, '#ffa040', 0.34);
  // Armaduras de guardia junto a la reja y en las esquinas.
  if (t.tema !== 'storage') for (const x of [-4.4, 4.4]) armadura(t, x, -D + 0.62, 0);
  // Pendones en la galería del fondo.
  [[-7.4, '#a8484c'], [-4.9, '#4a6aa8'], [5, '#4a6aa8'], [7.4, '#a8484c']].forEach(([z, c]) => { pon(t, -16.05, z, 90); pendon(o, l, 3.35, 1.25, 2.1, c, '#f0c860'); });
  // Al este: braseros bajos, estalagmitas y una jaula.
  brasero(t, W + 2, -5.6, 0.4, 0.55); brasero(t, W + 2, 2.4, 0.4, 0.55);
  for (const [x, z, h] of [[W + 4.6, -4.4, 2], [W + 5.3, -3.6, 1.3], [W + 6.4, 0.2, 2.6], [W + 7, 1.2, 1.7], [W + 4.6, 4.8, 1.6], [W + 7.4, -6.4, 2.6]]) o.marco(x, z).forma(new THREE.ConeGeometry(h * 0.26, h, 7), LISO, '#6a6284', [0, h / 2, 0]).roca(h * 0.3, h * 0.2, 0, h * 0.15, '#5a5272', 0.6, h);
  const [x, z] = [W + 3.8, -1]; pon(t, x, z);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; o.cil(0.035, 0.035, 1.5, Math.cos(a) * 0.65, 0.1, Math.sin(a) * 0.65, METAL, '#7a7488', 5); }
  o.cil(0.75, 0.75, 0.12, 0, 0, 0, METAL, '#6a6478', 14).cil(0.75, 0.15, 0.4, 0, 1.6, 0, METAL, '#6a6478', 12); esqueleto(t, 0, -0.1);
}
function castillo(t) {
  const { W, D } = t;
  for (const z of [-4.4, 4.4]) arana(t, -W - 2.5, 3.1, z);
  // Tras el muro norte, setos dorados; al este, el jardín nevado con su fuente helada.
  if (t.norte) [-10.6, -8, -5.2, 5.2, 8, 10.6].forEach((x, i) => seto(t, x, -D - 2.2, i % 3));
  [[W + 1.9, -6.2, 0], [W + 2.6, -3.7, 1], [W + 2.6, 2.6, 1], [W + 1.9, 5, 0], [W + 5.4, -4.4, 2], [W + 5.8, 2.8, 2], [W + 7.4, -1, 1]].forEach(([x, z, f]) => seto(t, x, z, f, ['#ffe08a', '#ff9ac0', '#8ad8ff'][f]));
  fuenteHelada(t, W + 4.3, -0.6);
  for (const s of [-1, 1]) armadura(t, s * 4.3, -D + 0.6, 0, '#e0c070', '#c85a5a');
}

const ZONAS = { cementerio, bosque, nieve, mazmorra, castillo };
const SALAS = {
  cemetery: ['cementerio', (t) => {
    const { W, D } = t;
    cripta(t, 8.9, -D - 1.55, 0); cripta(t, -8.6, -D - 1.55, 0, 0.92, '#a86a88', '#8affd8');
    for (const [x, k] of [[-5.9, 1], [-4.4, 2], [4.2, 0], [5.6, 1]]) lapida(t, x, -D - 1.1, 0, k, 1.25);
    arbolSeco(t, 6.6, -D - 1.7, 2.8); arbolSeco(t, -11.4, -D - 1.6, 2.7, 40);
    tumbaAbierta(t, -W - 2, 6.9, 90); tumbaAbierta(t, W + 6.4, 0.6, 90, '#eadfc4');
  }],
  pumpkins: ['cementerio', (t) => {
    const { W, D } = t;
    caseta(t, 9, -D - 1.5, 0); carro(t, 5.6, -D - 1.5, 0); for (const [a, b, r] of [[-0.45, 0, 0.32], [0.1, 0.1, 0.36], [0.55, -0.1, 0.28], [0, -0.1, 0.24]]) calabaza(t.o, a, 0.5 + (r === 0.24 ? 0.45 : 0), b, r, r > 0.3 ? '#f08a30' : '#f0b840');
    for (const [x, r] of [[-10.4, 0.6], [-7.2, 0.5], [-4.6, 0.62], [7.2, 0.4], [11.1, 0.5]]) linterna(t, x, -D - 1.2, 0, r);
    arbolSeco(t, -8.8, -D - 1.7, 2.8); arbolSeco(t, -5.8, -D - 1.7, 2.5, 160);
    carro(t, W + 4, 2.9, 70, '#8a6a48'); for (const [a, r] of [[-0.4, 0.34], [0.3, 0.4]]) calabaza(t.o, a, 0.5, 0, r);
    linterna(t, W + 6, -4, 60, 0.75);
  }],
  mausoleum: ['cementerio', (t) => {
    const { W, D } = t;
    cripta(t, 10.6, -D - 1.6, 0, 0.95); cripta(t, -9.4, -D - 1.55, 0, 1);
    arbolSeco(t, -6.6, -D - 1.6, 2.7); arbolSeco(t, -11.7, -D - 1.6, 2.6, 90, '#8affd8');
    tumbaAbierta(t, -W - 2.2, 7.6, 90); tumbaAbierta(t, W + 6.4, 2, 90, '#eadfc4');
    for (const x of [-5.2, 8.2]) lapida(t, x, -D - 1, 0, 2, 1.3);
  }],
  glade: ['bosque', (t) => {
    const { W, D } = t; casaSeta(t, 8.2, -D - 1.5, 0, 0.95, '#e0683a'); casaSeta(t, -7.6, -D - 1.5, 0, 0.85, '#9a5cc0');
    puente(t, rio(W, 1.2), 1.2); molino(t, -W - 5, 5.4);
  }],
  mushrooms: ['bosque', (t) => {
    const { W, D, o } = t; casaSeta(t, 8.4, -D - 1.5, 0, 1, '#9a5cc0'); casaSeta(t, -8, -D - 1.5, 0, 0.95, '#e2a03a'); casaSeta(t, -W - 4.6, 5, 90, 1.05, '#e0683a');
    puente(t, rio(W, 5), 5);
    o.marco(W + 4.2, -4.4); seta(o, 0, 0, 1.6, 1.1, '#e0683a'); seta(o, 1.4, 0.6, 1, 0.7, '#e2a03a', 0.1); o.marco(W + 4, 3); seta(o, 0, 0, 1.4, 1, '#9a5cc0', -0.08); seta(o, -0.9, 0.7, 0.7, 0.5, '#e0683a');
    o.marco(6.2, -D - 1.2); seta(o, 0, 0, 1.2, 0.8, '#e0683a'); o.marco(-5.6, -D - 1.2); seta(o, 0, 0, 1.4, 0.85, '#e2a03a');
  }],
  camp_ruins: ['bosque', (t) => {
    const { W, D } = t; tienda(t, 9.4, -D - 1.6, 0, '#d8824a'); tienda(t, -8.2, -D - 1.6, 0, '#6a9ab8'); tienda(t, -5.4, -D - 1.6, 0, '#d8b04a', 0.9);
    olla(t, W + 3.4, -1); tienda(t, W + 5.4, -4, -60, '#6a9ab8'); tienda(t, W + 5.6, 2.4, -110, '#c86a5a');
    for (const [a, b, r] of [[2.2, -2.6, 30], [2.4, 0.6, -20]]) t.P('resource/Wood_Log_A.gltf', W + a, b, { rot: r, scale: 1.1 });
    puente(t, rio(W, -4), -4);
    postes(t, [[-W - 0.6, -D - 1], [-7, -D - 1], [-2.6, -D - 1]]); postes(t, [[7.6, -D - 1], [W + 0.4, -D - 1]]); postes(t, [[W + 7, -5.5], [W + 7.4, -1], [W + 7, 3.4]], 2.6);
  }],
  snowfield: ['nieve', (t) => {
    const { W, D } = t; iglu(t, 6.4, -D - 1.9, 0, 1.25); chocolate(t, -6.4, -D - 1.6, 0, 1); trineo(t, W + 3.8, -0.4, 100);
  }],
  snowmen: ['nieve', (t) => {
    const { W, D } = t; t.add(cabana(2.6, 1.9, 1.25).malla(-6, -D - 1.7, 0)); t.h.en(-6, -D + 0.6 - 0.6, 2, '#ffb850', 0.3); chocolate(t, 6.2, -D - 1.6, 0, 0);
    trineo(t, W + 3.6, 0.2, 80); iglu(t, W + 6.4, -0.6, -80, 1.2);
  }],
  slopes: ['nieve', (t) => {
    const { W, D } = t; chocolate(t, -8.3, -D - 1.6, 0, 3); iglu(t, 8.9, -D - 1.7, 0, 1.1); trineo(t, W + 3.6, 0, 70);
    // Esquís clavados en la nieve.
    ['#e06a4a', '#4a9ad0', '#e8c040', '#6ab870'].forEach((c, i) => { pon(t, -6 + i * 0.75, -D - 1.1); for (const s of [-0.1, 0.1]) t.o.caja(0.13, 1.5, 0.05, s, 0, 0, LISO, c, [0.08, 0, s * 0.9]); });
  }],
  entrance: ['mazmorra', (t) => {
    const { D } = t; for (const [x, w] of [[-9.6, 2.6], [-6.4, 2.6], [6.4, 2.6], [9.6, 2.6]]) { celda(t, x, -D - 2.7, w, esqueleto); t.h.en(x, -D - 1.5, 1.8, '#ffa040', 0.35); }
  }],
  crypt: ['mazmorra', (t) => {
    const { D, o } = t;
    for (const x of [-9.8, -7, 7, 9.8]) { pon(t, x, -D - 2.7); o.caja(1.1, 0.5, 1.7, 0, 0, 0, SILLAR, '#847ca0').caja(1.3, 0.14, 1.9, 0, 0.5, 0, LISO, '#b4acc8'); o.caja(0.13, 0.05, 1.2, 0, 0.64, 0, LISO, '#7a7296').caja(0.6, 0.05, 0.13, 0, 0.64, -0.25, LISO, '#7a7296'); for (const s of [-1, 1]) { o.cil(0.05, 0.05, 0.3, s * 0.5, 0.64, 0.7, LISO, '#f0e8d8', 6); t.l.bola(0.06, s * 0.5, 1, 0.7, LISO, '#c8a0ff', [1, 1.6, 1]); } t.h.en(x, -D - 2.4, 1.9, '#9a70ff', 0.5); }
    for (const x of [-8.4, 8.4]) { pon(t, x, -D - 3); o.cil(0.32, 0.24, 0.8, 0, 0, 0, SILLAR, '#847ca0', 8); calavera(t, 0, 1.2, 0, 0.36, '#c8a0ff'); }
  }],
  storage: ['mazmorra', (t) => {
    const { W, D } = t;
    // El tesoro, tras las rejas.
    for (const x of [-10, 10]) { celda(t, x, -D - 2.7, 3, ({ o, l }) => { montonOro(o, 0, -0.1, 1.05, 0.75); for (const [a, c] of [[-0.4, '#ff8ab0'], [0.3, '#8ae0ff'], [0.05, '#a0ffa0']]) l.cristal(0.09, 0.24, a, 0.5, 0.35, c); }); t.h.en(x, -D - 1.6, 2.2, '#ffd050', 0.5); }
    const { o } = pon(t, -7.2, -D - 2.4); barrica(o, -0.65, 0, 0, 0.55, 1.3); barrica(o, 0.65, 0, 0, 0.55, 1.3); barrica(o, 0, 0.95, 0, 0.5, 1.2);
    // Vagoneta con oro.
    pon(t, W + 4, 1.4, 80); o.caja(1.5, 0.6, 0.9, 0, 0.3, 0, METAL, '#7a7488').caja(1.65, 0.1, 1.05, 0, 0.86, 0, METAL, '#9a94a8'); for (const a of [-0.45, 0.45]) for (const s of [-1, 1]) o.forma(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 12), METAL, '#4a4654', [a, 0.2, s * 0.5], [Math.PI / 2, 0, 0]); for (const [a, b] of [[-0.35, 0.1], [0.3, -0.1], [0, 0.15]]) o.bola(0.34, a, 0.92, b, [0, 2], '#ffcc4a', [1, 0.7, 1]);
  }],
  kitchen: ['castillo', (t) => {
    const { W, o } = t;
    // Ristras de jamones y ajos en una barra, junto a la chimenea.
    for (const z of [-6.9, 6.9]) { pon(t, -W - 3.4, z, 90); for (const s of [-1.1, 1.1]) o.cil(0.06, 0.06, 2.2, s, 0, 0, TABLA, '#6a4630', 6); o.caja(2.4, 0.1, 0.1, 0, 2.15, 0, TABLA, '#7a5238'); for (const [a, c] of [[-0.75, '#b05a40'], [-0.25, '#f0e8d8'], [0.25, '#b05a40'], [0.75, '#d8a048']]) o.bola(0.2, a, 1.72, 0, LISO, c, [0.9, 1.6, 0.8]).cil(0.015, 0.015, 0.2, a, 1.98, 0, LISO, '#e8dcc0', 4); }
  }],
  banquet: ['castillo', (t) => {
    const { W } = t; for (const z of [-4.2, 0, 4.2]) vidriera(t, -W - 4.6, 1.1, z, 90, 1.4, 1.5);
    cortinas(t, -W - 4.55, [-6.4, -2.1, 2.1, 6.4], '#b04458');
  }],
  newyear: ['castillo', (t) => {
    const { W, D } = t; vidriera(t, -W - 4.6, 1.1, 2.5, 90, 1.4, 1.5); vidriera(t, -W - 4.6, 1.1, 7, 90, 1.2, 1.5);
    cortinas(t, -W - 4.55, [1.2, 3.8], '#5a4a98'); torreCopas(t, -W - 1.4, -6.2); torreCopas(t, -W - 1.4, 0.8);
    for (const x of [-10.8, 11]) seto(t, x, -D - 1.7, 2);
  }],
};
function cortinas(t, x, zs, color) { for (const z of zs) { const { o } = pon(t, x, z, 90); o.caja(0.7, 2.6, 0.14, 0, 0.5, 0.05, TELA, color).caja(0.8, 0.12, 0.2, 0, 1.5, 0.05, METAL, '#f0c040').caja(1, 0.16, 0.22, 0, 3.05, 0.05, METAL, '#f0c040'); } }
function postes(t, puntos, y = 2.4) {
  puntos.forEach(([x, z], i) => { pon(t, x, z).o.cil(0.07, 0.05, y, 0, 0, 0, TABLA, '#7a5238', 6); if (i) t.guirnalda.cuerda([puntos[i - 1][0], y, puntos[i - 1][1]], [x, y, z], 0.45); });
}
// Molino con la rueda metida en el arroyo, girando.
function molino(t, x, z) {
  const { o, l } = pon(t, x, z, 90);
  o.caja(2.4, 1.1, 2, 0, 0, 0, SILLAR, '#a8a08c').caja(2.3, 1.2, 1.9, 0, 1.1, 0, TABLA, '#b08a5a'); fronton(o, 2.3, 1, 2.3, 0.96, '#b08a5a', TABLA); tejado(o, 2.8, 2.4, 1.05, 2.25, '#b85a40');
  for (const a of [-0.6, 0.6]) { o.caja(0.6, 0.6, 0.06, a, 1.35, 0.97, LISO, '#6a4630'); l.caja(0.44, 0.44, 0.04, a, 1.43, 1, LISO, '#ffd070'); }
  t.h.en(x + 1.8, z, 2, '#ffc860', 0.3);
  movil(t, x + 1.55, 0.95, z, (a) => {
    for (const s of [-0.3, 0.3]) a.aro(1.05, 0.07, 0, 0, s, TABLA, '#7a5238');
    for (let i = 0; i < 10; i++) { const q = (i / 10) * TAU; a.forma(new THREE.BoxGeometry(0.1, 0.42, 0.75), TABLA, '#94693f', [Math.cos(q) * 1.05, Math.sin(q) * 1.05, 0], [0, 0, q + Math.PI / 2]).forma(new THREE.BoxGeometry(2.1, 0.07, 0.07), TABLA, '#7a5238', [0, 0, 0], [0, 0, q]); }
  }, (m, s) => { m.rotation.set(0, Math.PI / 2, 0); m.rotateZ(-s * 0.6); });
}

// t: lo mismo que recibe `montar` de cada zona.
export function adornar(t) {
  const [zona, propio] = SALAS[t.tema] ?? [];
  if (!zona) return false;
  const q = { ...t, W: t.halfW, D: t.halfD, o: new Taller(materialArena()), l: new Taller(materialLuz()), h: new Halos() };
  ZONAS[zona](q);
  propio(q);
  t.add(q.o.malla());
  if (q.l.pos.length) { const m = q.l.malla(); m.castShadow = m.receiveShadow = false; m.userData.noMerge = true; t.add(m); }
  t.add(q.h.malla());
  return true;
}
// Una muestra del material de los charcos de luz, para compilarlo al abrir la pantalla.
export const muestraHalo = () => { const h = new Halos(); h.en(0, 0, 0.1, '#fff'); return h.malla(); };
