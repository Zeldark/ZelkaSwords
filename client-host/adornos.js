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
import { helecho, hierbaAlta, mata, florecillas, setitas, musgosa, tocon, troncoCaido, raices, arbol, senal, rescoldo, tiendaCaida, mochila, saco, cajon, merienda, cuerdaRota } from './maleza.js';
import * as F from './escarcha.js';
import * as R from './ruinas.js';
import * as K from './palacio.js';
import * as V from './aldea.js';
import { DERRUMBES, banco as niebla } from './cementerio.js';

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
// `caida`: [hacia delante, de lado, hundida], para las torcidas.
function lapida(t, x, z, rot, tipo = 0, s = 1, caida = null) {
  const { o } = pon(t, x, z, rot, s), C = ['#a9b2c4', '#97a0b4', '#b8bcc6'][tipo];
  if (caida) vuelca(t, ...caida);
  o.caja(0.85, 0.12, 0.42, 0, 0, 0, LISO, '#7f889c');
  if (tipo === 0) o.caja(0.62, 0.6, 0.16, 0, 0.12, 0, LISO, C).forma(new THREE.CylinderGeometry(0.31, 0.31, 0.16, 14), LISO, C, [0, 0.72, 0], [Math.PI / 2, 0, 0]).caja(0.3, 0.05, 0.02, 0, 0.62, 0.09, LISO, '#5a6276').caja(0.36, 0.05, 0.02, 0, 0.48, 0.09, LISO, '#5a6276');
  else if (tipo === 1) o.caja(0.17, 1.05, 0.15, 0, 0.12, 0, LISO, C).caja(0.62, 0.17, 0.15, 0, 0.75, 0, LISO, C);
  else o.caja(0.42, 0.22, 0.42, 0, 0.12, 0, LISO, C).cil(0.22, 0.13, 0.85, 0, 0.34, 0, LISO, C, 4).cil(0.13, 0, 0.16, 0, 1.19, 0, LISO, C, 4);
}
// Inclina la pieza que se está montando: hacia delante `a`, de lado `b`, y la hunde `y`.
const EJE = new THREE.Matrix4();
const vuelca = (t, a, b, y = 0) => { for (const q of [t.o, t.l]) q.M.multiply(EJE.makeRotationFromEuler(new THREE.Euler(a, 0, b)).setPosition(0, -y, 0)); };
function lapidaRota(t, x, z, rot, s = 1) {
  const { o } = pon(t, x, z, rot, s), C = '#a2abbe';
  o.caja(0.85, 0.12, 0.42, 0, 0, 0, LISO, '#7f889c').caja(0.3, 0.42, 0.16, -0.16, 0.12, 0, LISO, C).caja(0.3, 0.24, 0.16, 0.14, 0.12, 0, LISO, C, [0, 0, 0.12]);
  o.caja(0.56, 0.14, 0.5, 0.12, 0, 0.55, LISO, C, [0.12, 0.5, 0]).roca(0.1, -0.4, 0.05, 0.42, C, 0.8, 1).roca(0.07, 0.55, 0.04, 0.3, C, 0.8, 2);
}
// Vegetación seca. Mata de ramas, hierba alta y zarza que trepa por una piedra.
function matorral(t, x, z, s = 1, color = '#8a6a58') {
  const { o } = pon(t, x, z, t.rand() * 360, s);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + t.rand() * 0.4, k = 0.4 + t.rand() * 0.3, h = 0.4 + t.rand() * 0.4, c = Math.cos(a), q = Math.sin(a); o.tubo([[0, 0, 0], [c * k * 0.5, h * 0.7, q * k * 0.5], [c * k, h, q * k]], 0.028, LISO, color, 3).tubo([[c * k * 0.5, h * 0.7, q * k * 0.5], [c * k * 0.5 - q * 0.2, h * 1.15, q * k * 0.5 + c * 0.2]], 0.02, LISO, color, 2); }
}
function hierba(t, x, z, s = 1, n = 12) {
  const { o } = pon(t, x, z, t.rand() * 360, s);
  for (let i = 0; i < n; i++) { const a = t.rand() * TAU, k = t.rand() * 0.32, h = 0.35 + t.rand() * 0.4; o.cil(0.035, 0, h, Math.cos(a) * k, 0, Math.sin(a) * k, LISO, ['#a8a468', '#7f9a58', '#c0a868'][i % 3], 3, [Math.sin(a) * 0.4, a, -Math.cos(a) * 0.4]); }
}
// El árbol protagonista: tronco retorcido con raíces, hueco encendido y ramas como garras.
function arbolViejo(t, x, z, rot, h = 5) {
  const { o, l } = pon(t, x, z, rot, h / 5), C = '#a08496', B = '#8a7084';
  const rama = (pts, r) => { for (let i = 0; i < pts.length - 1; i++) { const u = (q) => pts[Math.min(pts.length - 1, q)]; o.tubo([u(i), u(i).map((v, j) => (v + u(i + 1)[j]) / 2 + (j === 1 ? 0.05 : 0)), u(i + 1)], r * (1 - i / pts.length), TABLA, i % 2 ? B : C, 4); } };
  o.torno([[0.85, 0], [0.55, 0.3], [0.44, 0.9], [0.5, 1.4], [0.4, 2]], 0, 0, 0, TABLA, C, 9);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.3; o.tubo([[Math.cos(a) * 0.4, 0.4, Math.sin(a) * 0.4], [Math.cos(a) * 0.9, 0.16, Math.sin(a) * 0.9], [Math.cos(a + 0.3) * 1.5, -0.06, Math.sin(a + 0.3) * 1.5]], 0.14, TABLA, C, 6); }
  rama([[0, 1.8, 0], [0.35, 2.6, 0.1], [0.05, 3.4, 0], [0.4, 4.2, 0.1], [0.2, 4.9, 0]], 0.36);
  rama([[0.1, 2.1, 0], [1, 2.7, 0.2], [1.5, 2.5, 0.3], [2.2, 3, 0.3], [2.5, 2.7, 0.4]], 0.26);
  rama([[0, 2.3, 0], [-0.9, 3, 0.2], [-1.2, 3.7, 0.1], [-2, 3.9, 0.2], [-2.2, 4.5, 0.1]], 0.27);
  rama([[0.2, 3, 0], [1, 3.7, 0], [1.2, 4.4, 0.1], [1.9, 4.7, 0]], 0.2);
  rama([[-1.2, 3.7, 0.1], [-0.8, 4.4, 0], [-1.1, 5, 0]], 0.14); rama([[1.5, 2.5, 0.3], [1.8, 2, 0.5], [2.3, 1.8, 0.5]], 0.12); rama([[-0.9, 3, 0.2], [-1.6, 2.7, 0.5], [-1.9, 2.2, 0.5]], 0.12);
  o.bola(0.26, 0, 1.3, 0.36, LISO, '#241a22', [0.8, 1.35, 0.5]); l.bola(0.17, 0, 1.26, 0.45, LISO, '#ffa840', [0.75, 1.3, 0.3]);
  for (const [a, b, c, k] of [[2.3, 1.75, 0.5, 1], [-1.9, 2.1, 0.5, 0.9]]) { o.cil(0.015, 0.015, 0.4, a, b - 0.4, c, LISO, '#2a2230', 4).cil(0.2, 0.06, 0.12, a, b - 0.5, c, METAL, '#4a4454', 6).cil(0.17, 0.17, 0.06, a, b - 0.92, c, METAL, '#4a4454', 6); l.cil(0.13, 0.13, 0.34 * k, a, b - 0.86, c, LISO, '#ffc050', 6); }
  cuervo(o, -2, 4.02, 0.2, 0.6);
  t.h.en(...junto(x, z, rot, 0.8, 1.6), 2.6, '#ffa040', 0.35);
}
function cuervo(o, x, y, z, giro = 0) {
  const N = '#2c2a3c', c = Math.cos(giro), s = Math.sin(giro);
  o.bola(0.17, x, y + 0.17, z, LISO, N, [1, 0.9, 1.5], [0, giro, 0]).bola(0.11, x + s * 0.2, y + 0.36, z + c * 0.2, LISO, N).cil(0.045, 0, 0.17, x + s * 0.34, y + 0.27, z + c * 0.34, LISO, '#e0a840', 5, [Math.PI / 2, giro, 0]);
  o.forma(new THREE.BoxGeometry(0.16, 0.03, 0.3), LISO, N, [x - s * 0.32, y + 0.14, z - c * 0.32], [0.2, giro, 0]);
}
const hojaGuadana = () => { const f = new THREE.Shape(); f.moveTo(0.1, 0.3); f.quadraticCurveTo(-0.9, 0.75, -1.7, -0.35); f.quadraticCurveTo(-0.9, 0.25, 0.1, -0.08); return f; };
// La Parca de piedra: la pieza grande de Las Tumbas. Mira a +z.
function parca(t, x, z, rot, s = 1) {
  const { o, l } = pon(t, x, z, rot, s), P = '#aeb8ca', Q = '#8c96ac';
  o.caja(2.1, 0.25, 2.1, 0, 0, 0, LISO, Q).caja(1.7, 0.25, 1.7, 0, 0.25, 0, LISO, P).caja(1.3, 0.9, 1.3, 0, 0.5, 0, SILLAR, Q).caja(1.5, 0.16, 1.5, 0, 1.4, 0, LISO, P);
  o.caja(0.8, 0.42, 0.05, 0, 0.75, 0.66, LISO, '#d8b860');
  o.torno([[0.66, 0], [0.56, 0.35], [0.44, 1], [0.36, 1.5], [0.46, 1.75], [0.3, 1.95], [0, 2]], 0, 1.56, 0, LISO, P, 12);
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + 0.2; o.tubo([[Math.cos(a) * 0.62, 1.58, Math.sin(a) * 0.62], [Math.cos(a) * 0.44, 2.5, Math.sin(a) * 0.44], [Math.cos(a) * 0.36, 3.1, Math.sin(a) * 0.36]], 0.06, LISO, Q, 4); }
  o.bola(0.38, 0, 3.65, 0, LISO, P, [1, 1.15, 1.05]).cil(0.2, 0, 0.5, 0, 3.92, -0.14, LISO, P, 9, [-0.5, 0, 0]).bola(0.27, 0, 3.62, 0.17, LISO, '#1c1826', [0.95, 1.1, 0.9]);
  for (const k of [-1, 1]) { l.bola(0.055, k * 0.1, 3.66, 0.4, LISO, '#7fffe0'); o.tubo([[k * 0.36, 3.2, 0], [k * 0.62, 2.8, 0.2], [k * 0.6, 2.5, 0.55]], 0.16, LISO, P, 6).bola(0.12, k * 0.6, 2.46, 0.6, LISO, '#e6e0cc'); }
  o.cil(0.06, 0.06, 3.7, 0.66, 1.56, 0.66, TABLA, '#a08a70', 7).forma(new THREE.ShapeGeometry(hojaGuadana()), METAL, '#ffffff', [0.66, 5, 0.72]);
  o.cil(0.012, 0.012, 0.3, -0.6, 2.1, 0.62, LISO, '#2a2230', 4).cil(0.16, 0.05, 0.1, -0.6, 2.06, 0.62, METAL, '#4a4454', 6); l.cil(0.11, 0.11, 0.28, -0.6, 1.78, 0.62, LISO, '#7fffe0', 6);
  t.h.en(...junto(x, z, rot, 0, 1.6 * s), 2.4, '#60e0c8', 0.2);
}
// Figura encapuchada que reza con una vela, para guardar la entrada del mausoleo.
function doliente(t, x, z, rot) {
  const { o } = pon(t, x, z, rot), P = '#c4c2b8', Q = '#9a9ca0';
  o.caja(0.95, 0.9, 0.95, 0, 0, 0, SILLAR, Q).caja(1.1, 0.14, 1.1, 0, 0.9, 0, LISO, P).torno([[0.42, 0], [0.34, 0.5], [0.24, 0.95], [0.3, 1.12], [0.14, 1.26], [0, 1.28]], 0, 1.04, 0, LISO, P, 12);
  o.bola(0.21, 0, 2.42, 0.04, LISO, P, [1, 1.15, 1.05]).bola(0.14, 0, 2.38, 0.15, LISO, '#4a4854');
  for (const k of [-1, 1]) o.tubo([[k * 0.24, 2.1, 0], [k * 0.27, 1.8, 0.2], [0, 1.82, 0.36]], 0.085, LISO, P, 6);
  o.cil(0.06, 0.06, 0.24, 0, 1.86, 0.36, LISO, '#fff2d8', 7); t.flame(...(([a, b]) => [a, 2.1, b])(junto(x, z, rot, 0, 0.36)), 0.2);
  t.h.en(...junto(x, z, rot, 0, 0.9), 2.2, '#ffb050', 0.45);
}
// ---------- Objetos funerarios ----------
function velitas(t, x, z, n = 3) { const { o } = pon(t, x, z); for (let i = 0; i < n; i++) { const a = i * 2.3, k = i ? 0.2 : 0, h = 0.16 + ((i * 7) % 3) * 0.08; o.cil(0.075, 0.06, h, Math.cos(a) * k, 0, Math.sin(a) * k, LISO, '#f0e6cc', 8); t.flame(x + Math.cos(a) * k, h, z + Math.sin(a) * k, 0.1); } t.h.en(x, z, 1.2, '#ffb050', 0.35); }
function flores(t, x, z, rot = 0, color = '#a8647a') { const { o } = pon(t, x, z, rot); o.torno([[0.08, 0], [0.14, 0.12], [0.08, 0.24], [0.12, 0.3]], 0, 0, 0, LISO, '#8890a4', 9); for (let i = 0; i < 5; i++) { const a = i * 1.25, k = 0.16 + (i % 2) * 0.1; o.tubo([[0, 0.25, 0], [Math.cos(a) * k * 0.5, 0.5, Math.sin(a) * k * 0.5], [Math.cos(a) * k, 0.4, Math.sin(a) * k]], 0.015, LISO, '#7a7a48', 4).bola(0.065, Math.cos(a) * k, 0.38, Math.sin(a) * k, LISO, i % 2 ? color : '#c0986a', [1, 0.8, 1]); } }
function corona(t, x, z, rot, y = 0.36) { const { o } = pon(t, x, z, rot); o.aro(0.27, 0.09, 0, y, 0, TEJA, '#5f7f4c', [-0.25, 0, 0]); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; o.bola(0.065, Math.cos(a) * 0.27, y + Math.sin(a) * 0.27, 0.09 - Math.sin(a) * 0.07, LISO, i % 2 ? '#d8c8d8' : '#9a5c8c'); } o.caja(0.1, 0.34, 0.03, -0.07, y - 0.52, 0.13, TELA, '#8a5c9c', [0, 0, -0.2]).caja(0.1, 0.34, 0.03, 0.07, y - 0.52, 0.13, TELA, '#8a5c9c', [0, 0, 0.2]); }
function farol(t, x, z, luz = '#ffc050') { const { o, l } = pon(t, x, z, 20); o.cil(0.17, 0.17, 0.07, 0, 0, 0, METAL, '#4a4454', 6).cil(0.2, 0.05, 0.14, 0, 0.42, 0, METAL, '#4a4454', 6).aro(0.08, 0.015, 0, 0.62, 0, METAL, '#4a4454'); l.cil(0.12, 0.12, 0.35, 0, 0.07, 0, LISO, luz, 6); t.h.en(x, z, 1.9, luz, 0.42); }
function pala(t, x, z, rot) { pon(t, x, z, rot).o.cil(0.035, 0.035, 1.1, 0, 0.25, 0, TABLA, '#a87a4c', 6, [0, 0, 0.28]).caja(0.26, 0.34, 0.05, 0.19, -0.02, 0, METAL, '#8a90a0', [0, 0, 0.28]).caja(0.26, 0.05, 0.06, -0.15, 1.3, 0, TABLA, '#8a5e3c', [0, 0, 0.28]); }
function carretilla(t, x, z, rot) {
  const { o } = pon(t, x, z, rot), M = '#7a6a70';
  o.torno([[0.3, 0], [0.55, 0.36], [0.5, 0.36], [0.26, 0.05], [0, 0.05]], 0, 0.3, 0, METAL, M, 4).bola(0.4, 0, 0.6, 0, LISO, '#6a5444', [1, 0.5, 1]).aro(0.2, 0.05, 0, 0.22, 0.62, METAL, '#4a4454', [0, Math.PI / 2, 0]);
  for (const s of [-1, 1]) o.tubo([[s * 0.1, 0.22, 0.62], [s * 0.3, 0.34, 0], [s * 0.34, 0.55, -1]], 0.035, TABLA, '#94693f', 4).cil(0.03, 0.03, 0.34, s * 0.3, 0, -0.35, TABLA, '#94693f', 5);
}
// Calabazas apagadas en montón, y una reventada.
function monton(t, x, z, rs) { const { o } = pon(t, x, z, t.rand() * 360); rs.forEach((r, i) => { const a = i * 2.2, k = i ? rs[0] + r * 0.8 : 0; calabaza(o, Math.cos(a) * k, 0, Math.sin(a) * k, r, ['#c8702c', '#a8763a', '#8f8a4c'][i % 3]); }); }
function calabazaRota(t, x, z, rot, r) {
  const { o } = pon(t, x, z, rot), C = '#b8642a';
  for (let i = 0; i < 5; i++) { const a = Math.PI * 0.95 + (i / 5) * Math.PI * 1.25; o.bola(r * 0.6, Math.cos(a) * r * 0.45, r * 0.5, Math.sin(a) * r * 0.45, LISO, C, [1, 0.9 - (i % 2) * 0.2, 1]); }
  o.bola(r * 0.62, 0, r * 0.52, r * 0.14, LISO, '#5a3020', [1, 0.8, 0.9]).bola(r * 0.4, 0, r * 0.36, r * 0.5, LISO, '#e0a850', [1.2, 0.5, 1]);
  for (const [a, b, g] of [[0.9, 0.9, 0.4], [-0.5, 1.3, 1.6], [1.4, 0.1, 2.4]]) o.forma(new THREE.SphereGeometry(r * 0.55, 6, 4, 0, 1.6, 0.6, 1), LISO, C, [a * r, -r * 0.1, b * r], [0, g, 0]);
}
// Piedras caídas a los dos lados de cada derrumbe del muro, con hierba.
function escombros(t) {
  const { W, D, o } = t;
  for (const [lado, a, b] of DERRUMBES[t.tema]) for (let i = 0; i < (b - a) * 5; i++) {
    const s = a + t.rand() * (b - a), f = (t.rand() - 0.35) * 1.3, r = 0.09 + t.rand() * 0.17, [x, z] = lado === 'norte' ? [s, -D - 0.3 + f] : [-W - 0.3 + f, s];
    if (i % 4 === 3) hierba(t, x, z, 0.7, 6);
    else o.marco(x, z, t.rand() * 360).caja(r * 2.2, r * 1.3, r * 1.5, 0, -0.02, 0, LISO, ['#9aa4ba', '#838da4', '#aab0be'][i % 3], [t.rand() * 0.5, 0, t.rand() * 0.4]);
  }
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
  l.cristal(0.14, 0.36, 0, h * 1.08, 0, '#ffe88a'); F.nevar(t, 0, 0, 0, h * 0.36, h * 0.32, 0.2);
}
function iglu(t, x, z, rot, r = 1.3) {
  const { o, l } = pon(t, x, z, rot), H = ['#cfe6f6', '#b8d6ec', '#e4f2fb'];
  for (let j = 0; j < 4; j++) { const a0 = (j / 4) * (Math.PI / 2), a1 = ((j + 1) / 4) * (Math.PI / 2), n = 12 - j * 2; for (let i = 0; i < n; i++) o.forma(new THREE.SphereGeometry(r, 3, 2, ((i + (j % 2) / 2) / n) * TAU + 0.03, TAU / n - 0.06, Math.PI / 2 - a1 + 0.02, a1 - a0 - 0.05), LISO, H[(i + j) % 3], [0, 0, 0]); }
  o.bola(r * 0.96, 0, 0, 0, LISO, '#8fb4d0'); o.cil(0.62, 0.62, 0.9, 0, -0.45, r * 0.95, LISO, H[0], 14, [Math.PI / 2, 0, 0]).disco(0.45, 0, 0, r * 0.95 + 0.46, LISO, '#24466a'); l.disco(0.33, 0, 0, r * 0.95 + 0.47, LISO, '#ffc870');
  F.nevar(t, -0.1, r * 0.9, 0, r * 0.62, r * 0.55, 0.2); F.nevar(t, 0, 0.44, r * 1.3, 0.5, 0.36, 0.14); for (const s of [-1, 1]) F.nevar(t, s * r * 0.95, 0, r * 0.3, r * 0.5, r * 0.6, 0.32);
  t.h.en(...junto(x, z, rot, 0, r + 1.2), 1.6, '#ffc060', 0.4);
}
function trineo(t, x, z, rot) {
  const { o } = pon(t, x, z, rot), R = '#c8483c';
  for (const s of [-0.42, 0.42]) o.tubo([[1.35, 0.55, s], [1.25, 0.12, s], [0.8, 0.05, s], [-1.1, 0.05, s]], 0.05, METAL, '#f0c040', 10).cil(0.04, 0.04, 0.3, 0.5, 0.05, s, METAL, '#f0c040', 6).cil(0.04, 0.04, 0.3, -0.7, 0.05, s, METAL, '#f0c040', 6);
  o.caja(2, 0.12, 1, -0.1, 0.32, 0, TABLA, R); for (const s of [-1, 1]) o.caja(2, 0.4, 0.09, -0.1, 0.42, s * 0.47, LISO, R).caja(2.05, 0.07, 0.13, -0.1, 0.8, s * 0.47, METAL, '#f0c040'); o.caja(0.1, 0.85, 1, -1.05, 0.42, 0, LISO, R);
  [['#4a9ad0', '#ffe070'], ['#58b060', '#ffffff'], ['#e8c040', '#c84848'], ['#b070c8', '#ffe070']].forEach(([c, lazo], i) => { const a = -0.75 + i * 0.42, y = 0.44 + (i % 2) * 0.12, k = 0.46 - (i % 2) * 0.05; o.caja(k, k, k, a, y, i % 2 ? 0.14 : -0.12, LISO, c).caja(k + 0.02, k + 0.02, 0.1, a, y, i % 2 ? 0.14 : -0.12, LISO, lazo); });
  F.nevar(t, -0.75, 0.9, -0.12, 0.24, 0.22, 0.1); F.nevar(t, 0.1, 0.9, -0.12, 0.22, 0.2, 0.1); F.nevar(t, -0.4, 0, 0.75, 0.9, 0.3, 0.2); F.nevar(t, 1, 0, -0.4, 0.6, 0.35, 0.18);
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
  escombros(t);
  // Al este, tumbas en grupos desiguales: [x, z, tipo, tamaño, inclinación]; tipo 3 = partida.
  const grupos = [[1.9, -6.6, 0, 1, [0.1, 0.16, 0.1]], [3, -5.7, 1, 1.1, [0, -0.22, 0.05]], [4.6, -6.3, 2, 1.2], [2.2, -3.6, 3, 1.1], [5.2, -3.4, 0, 1.25, [-0.16, 0.1, 0.25]],
    [2.6, 0.3, 1, 1, [0.12, 0.3, 0.12]], [3.7, 0.9, 0, 0.85], [5.4, 0, 0, 1.1, [0.2, 0, 0.3]], [2, 4.9, 2, 1, [0, 0.16, 0.1]], [3.3, 5.4, 3, 1], [4.5, 4.2, 0, 1.2, [0.05, -0.18, 0.12]]];
  for (const [x, z, tipo, s, caida] of t.tema === 'pumpkins' ? grupos.slice(0, 5) : grupos) { if (tipo === 3) lapidaRota(t, W + x, z, 70 + rand() * 30, s); else lapida(t, W + x, z, 65 + rand() * 45, tipo, s, caida); }
  linterna(t, W + 1.2, -1.9, 60, 0.42); monton(t, W + 1.5, 2.8, [0.3, 0.22, 0.18]); calabazaRota(t, W + 3.6, 2.9, 50, 0.36);
  // Hierba alta y matas secas en las esquinas y pisando el borde.
  for (const [x, z, k] of [[W - 0.5, D - 0.5, 1.1], [W + 0.4, 5.9, 1], [W + 0.2, 1, 0.8], [W + 0.3, -4.8, 0.9], [-W + 0.4, D - 0.4, 1.1], [-7.4, D + 0.2, 0.9], [4.6, D + 0.3, 1], [8.9, D + 0.1, 0.8], [-W + 0.5, -D + 0.5, 1], [W - 0.4, -D + 0.5, 1], [-W - 1, 1.6, 1.2]]) { hierba(t, x, z, k); if (k > 0.95) hierba(t, x + 0.4, z + 0.25, k * 0.7, 8); }
  for (const [x, z, k] of [[W + 1.6, -5, 1], [W + 4, -1.6, 1.2], [W + 1, 6.6, 1], [-W - 1.6, 5.6, 1.2], [-9.8, D + 1, 1], [6.6, D + 0.9, 0.9], [-W - 1.2, -7.6, 1.2]]) matorral(t, x, z, k);
  for (const [i, [x, z]] of [[W + 3.4, -3], [W + 3.2, 3.4], [-W - 1.7, -6.6], [7.6, -D - 1.8], [-6.6, -D - 1.8]].entries()) fuegoFatuo(t, x, z, i % 2 ? '#8affd8' : '#9ad0ff', i * 1.7);
}
function bosque(t) {
  const { W, D } = t, A = ['forest/Tree_1_A_Color1.gltf', 'forest/Tree_3_A_Color1.gltf', 'forest/Tree_4_A_Color1.gltf'], V = ['#d8f0a0', '#b0e08a', '#90d8a0', '#e8e890'];
  arboleda(t, A, [[-W - 7.6, -8.2], [-W - 6.4, -10.8], [-W - 8.6, -4.6], [-W - 8.4, 2.4], [-W - 7.6, 5.2], [-W - 6.6, 7.6], [-W - 10, -1.4], [-W - 9.8, -7.2]], V, 1.45, 1.35);
  // Árboles entre la empalizada y el arroyo: las copas se asoman a la sala. Al norte, más bajos.
  for (const [z, h] of ARBOLES_OESTE[t.tema]) { arbol(t, -W - 0.85, z, h, [0.75, 0.1]); raices(t, -W - 0.4, z + 0.3, 90, 0.8); }
  for (const [x, h, c] of t.norte ? [[-10.9, 2.9], [-4.3, 2.6, '#8aba50'], [4.5, 2.7], [11.2, 2.9, '#5f9a3c']] : [[-11, 2.9], [11.2, 2.8, '#8aba50']]) arbol(t, x, -D - 1.25, h, [0, 0.35], c);
  // Al este se acercan al borde sin tapar la pelea: cuanto más cerca, más bajos.
  for (const [x, z, h, c] of ARBOLES_ESTE[t.tema]) arbol(t, W + x, z, h, [-0.4, 0], c);
  // Matas, helechos e hierba en grupos desiguales, por fuera y pegados a los bordes.
  const grupo = (x, z, k = 1) => { mata(t, x, z, 0.95 * k); mata(t, x + 0.75 * k, z + 0.35, 0.6 * k, t.rand() < 0.5 ? '#d8584a' : null); helecho(t, x - 0.75 * k, z + 0.3, 0.95 * k); hierbaAlta(t, x + 0.1, z + 0.75 * k, k); };
  for (const [x, z, k] of [[W + 1.9, -6.6, 1], [W + 1.4, -0.4, 0.8], [W + 2.2, 5.6, 1.1], [W + 5, 1.6, 1.2], [W + 4.4, -3.6, 1.1]]) grupo(x, z, k);
  for (const x of t.norte ? [-9.6, -3.3, 3.3, 5.9, 10] : [-9.7, 9.8]) { mata(t, x, -D - 1, 0.8); helecho(t, x + 0.6, -D - 0.75, 0.9); }
  for (const z of [-7, -2.6, 2.2, 6.4]) { mata(t, -W - 0.85, z, 0.7); helecho(t, -W - 0.75, z + 0.8, 0.85); }
  for (const x of [-10.6, -7.4, 4.6, 7.8, 10.8]) { mata(t, x, D + 1.1, 0.55); helecho(t, x + 0.8, D + 0.85, 0.7); hierbaAlta(t, x - 0.6, D + 0.7, 0.7); }
  // Por dentro, pegado a los muros y bajito: se puede pisar.
  for (const [x, z] of [[-W + 0.55, -5.2], [-W + 0.6, 4.3], [-8.8, -D + 0.55], [6.2, -D + 0.5], [W - 0.7, 3.4], [W - 0.7, -4.6], [-8.6, D - 0.6], [6.2, D - 0.6]]) { helecho(t, x, z, 0.75); hierbaAlta(t, x + 0.6, z + 0.15, 0.6, 8); }
  for (const [x, z, c] of [[-W + 1, 0.9, '#f4eede'], [9.3, -D + 0.7, '#c9a8e0'], [W - 1, 6.6, '#f2d25c'], [-10.2, D - 0.8, '#c9a8e0'], [3.4, D - 0.6, '#f4eede']]) florecillas(t, x, z, c);
  // Setitas de luz por los bordes.
  for (const [x, z, c] of [[W + 1.2, -3, '#8affc8'], [W + 1.3, 2.9, '#c8a0ff'], [-7, -D - 0.95, '#ffd070']]) setitas(t, x, z, 4, null, c, 0.35);
  for (const [x, z, r] of [[W + 1.2, 4.2, 0.4], [-W + 0.6, 7.3, 0.35], [7.2, D + 1.4, 0.4]]) musgosa(t, x, z, r);
}
const ARBOLES_OESTE = { glade: [[-6.2, 3.7], [5.9, 3.4]], mushrooms: [[-6.4, 3.5], [1.9, 3.3]], camp_ruins: [[-5.6, 3.6], [6.2, 3.7]] };
const ARBOLES_ESTE = {
  glade: [[4, -6.4, 3.1], [6.2, -2.4, 4.4, '#8aba50'], [4.6, 3.6, 3.6, '#5f9a3c'], [8.4, 1.4, 4.8]],
  mushrooms: [[4, -6.4, 3.1], [7.4, -2.2, 4.8, '#5f9a3c'], [4.4, 5.9, 3.3, '#8aba50']],
  camp_ruins: [[4, -6.8, 3.1], [4.5, 6, 3.4, '#8aba50'], [9, -0.6, 4.8]],
};
function nieve(t) {
  const { W, D, o } = t;
  // Abetos con luces tras el muro norte, al oeste y al este, y pinos pequeños sin adornar entre medias.
  for (const x of t.norte ? [-11, -8.8, 8.8, 11] : [-11, 11]) abeto(t, x, -D - 1.4, 2.5);
  for (const [z, h] of [[-9.6, 3.6], [-7.6, 3.2], [7.6, 2.8]]) abeto(t, -W - 4.2 - (z < 0 ? 0.8 : 0), z, h);
  for (const [x, z, h] of [[W + 4, -5.4, 2.6], [W + 6.2, -3.6, 3.2], [W + 7, 4, 3], [W + 4, 5.6, 2.6]]) abeto(t, x, z, h);
  for (const [x, z, h] of [[W + 1.7, -6.6, 1.2], [W + 2.6, -5.9, 1.7], [W + 5.4, -6.9, 2.2], [W + 2.4, 6.6, 1.5], [W + 5.6, 7, 1.9], [W + 8.4, 2.4, 2.4], [-W - 1.5, -6.9, 1.5], [-W - 1.3, 6.9, 1.3]]) F.pinito(t, x, z, h);
  for (const x of t.norte ? [-3.2, 3.4, 10] : [-9.6, 9.9]) F.pinito(t, x, -D - 1, 1.3);
  const m = new Obra(); montana(m, -W - 8, -11.5, 3.6, 6.4, t.rand); montana(m, -W - 12, -5.5, 3.4, 7, t.rand); t.add(m.malla(0, 0));
  for (const [x, z] of [[W + 1.6, -3.6], [W + 1.6, 3.4]]) { pon(t, x, z); o.cil(0.05, 0.05, 0.7, 0, 0, 0, TABLA, '#6a4630', 6); t.l.caja(0.24, 0.28, 0.24, 0, 0.7, 0, LISO, '#ffd070'); o.cil(0.24, 0, 0.18, 0, 0.98, 0, LISO, '#eef6fc', 4); F.nevar(t, 0, 0, 0, 0.4, 0.34, 0.2); t.h.en(x, z, 1.7, '#ffb850', 0.4); }
  // La nieve se come los bordes: cordones desiguales a los dos lados del bordillo y al pie de los muros.
  F.cordon(t, W + 0.35, -D, W + 0.35, D, 0.26, 0.5); F.cordon(t, W - 0.25, -D + 0.8, W - 0.25, D - 0.4, 0.16, 0.34);
  for (const s of [-1, 1]) { F.cordon(t, s * 2.9, D + 0.35, s * W, D + 0.35, 0.24, 0.45); F.cordon(t, s * 3.2, D - 0.2, s * (W - 0.4), D - 0.2, 0.15, 0.3); if (t.norte) F.cordon(t, s * 3, -D - 0.8, s * W, -D - 0.8, 0.4, 0.5); }
  F.cordon(t, -W - 0.85, -D, -W - 0.85, D, 0.36, 0.45);
  for (const [x, z, a, b, h] of [[-W + 0.8, -D + 0.7, 1.3, 1, 0.62], [W - 0.9, -D + 0.6, 1.1, 0.7, 0.42], [-W + 0.6, D - 0.7, 0.9, 0.9, 0.4]]) F.ventisquero(t, x, z, a, b, h);
  // Lomas y matorral seco por el terreno del este.
  for (const [x, z, a, b, h] of [[W + 2.6, -1.7, 1.1, 0.7, 0.36], [W + 3.2, 2.4, 1.3, 0.8, 0.42], [W + 5.8, -1.6, 1.7, 1, 0.6], [W + 5.4, 2.6, 1.3, 0.9, 0.5], [W + 2.4, 5, 1, 0.7, 0.4], [W + 7.2, -5.8, 1.8, 1.1, 0.7]]) F.ventisquero(t, x, z, a, b, h);
  for (const [x, z, s] of [[W + 1.3, -5, 0.9], [W + 1.4, 1.2, 0.8], [W + 3, 4.2, 1.1], [W + 4.8, -3.4, 1.1], [-W - 1.4, -3.6, 0.9], [-W - 1.3, 4.2, 0.9]]) F.arbustoSeco(t, x, z, s);
  for (const [x, z] of [[-W + 0.55, -5.6], [-W + 0.5, 6], [6.6, -D + 0.45], [-3.6, -D + 0.5]]) F.arbustoSeco(t, x, z, 0.7);
  for (const [x, z, r] of [[W + 1.5, -2.4, 0.4], [W + 4.4, 1.2, 0.5], [W + 1.4, 6.9, 0.45], [-W - 1.3, 1.6, 0.4]]) F.rocaNevada(t, x, z, r);
}
function chocolate(t, x, z, rot, color) {   // puesto con tazas y su cartel
  F.puestoNevado(t, x, z, rot, color);
  const { o, l } = pon(t, x, z, rot);
  for (const a of [-0.8, -0.35, 0.1]) { o.cil(0.1, 0.1, 0.17, a, 0.8, 0.4, LISO, '#d8564a', 10); l.bola(0.07, a, 0.98, 0.4, LISO, '#fff4e0', [1, 0.5, 1]); }
  o.cil(0.22, 0.2, 0.4, 0.7, 0.8, 0.3, METAL, '#d88a50', 12);
  t.h.en(...junto(x, z, rot, 0, 1.4), 1.9, '#ffb850', 0.4);
}
function mazmorra(t) {
  const { W, D, o } = t, cripta = t.tema === 'crypt', [llama, luz] = cripta ? [['#6a3cff', '#d8c8ff'], '#9a70ff'] : [undefined, '#ffa040'];
  // Luz a los pies de los muros: cálida, o violeta en la cripta.
  for (const x of cripta ? [-9.4, 9.4] : [-9.4, -5, 5, 9.4]) t.h.en(x, -D + 1.1, 2.7, luz, 0.34);
  for (const z of [-4, 4]) t.h.en(-W + 1.1, z, 2.7, '#ffa040', 0.34);
  // Pendones viejos en la galería del fondo.
  [[-7.4, '#8a4448'], [-4.9, '#465e8c'], [5, '#465e8c'], [7.4, '#8a4448']].forEach(([z, c], i) => R.estandarteViejo(t, -16.05, z, 90, 3.35, 1.25, 2 + (i % 2) * 0.25, c, '#c8a860'));
  // Pilares detrás del muro norte, unos enteros y otros partidos, con cadenas de uno a otro.
  if (t.norte) for (const s of [-1, 1]) { R.pilar(t, s * 11.4, -D - 1.1, 2.8); R.pilar(t, s * 3.6, -D - 1.1, 2.3, s > 0); R.catenaria(t, [s * 11.4, 2.75, -D - 1.1], [s * 8, 2.05, -D - 0.35], 0.35); }
  // Cascotes al pie de los muros y del bordillo, por dentro y por fuera.
  for (const [x, z, r] of [[-W + 0.6, -D + 3.6, 0.5], [-3.4, -D + 0.5, 0.4], [W - 0.6, -D + 2, 0.45], [-W + 0.5, D - 0.6, 0.45], [W + 0.7, 5.2, 0.7], [W + 0.8, -1.7, 0.6], [6.4, D + 0.7, 0.6], [-7.8, D + 0.7, 0.6], [W + 2.6, -3.4, 0.9]]) R.cascotes(t, x, z, r);
  // Al este: braseros bajos, columnas caídas, estalagmitas y una jaula.
  brasero(t, W + 2, -5.6, 0.4, 0.55, llama, luz); brasero(t, W + 2, 2.4, 0.4, 0.55, llama, luz);
  R.columnaRota(t, W + 3.6, -4.6, 1.7, 200); R.columnaRota(t, W + 5, 3.4, 2.1); R.columnaRota(t, W + 2.7, 5.6, 0.9, 20);
  for (const [x, z, h] of [[W + 5.6, -3.9, 1.6], [W + 6.4, 0.2, 2.6], [W + 7, 1.2, 1.7], [W + 4.6, 6.4, 1.5], [W + 7.4, -6.4, 2.6]]) o.marco(x, z).forma(new THREE.ConeGeometry(h * 0.26, h, 7), LISO, '#6a6284', [0, h / 2, 0]).roca(h * 0.3, h * 0.2, 0, h * 0.15, '#5a5272', 0.6, h);
}
// Jaula colgante bajada al suelo, con su inquilino.
function jaula(t, x, z) {
  const { o } = pon(t, x, z);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; o.cil(0.035, 0.035, 1.5, Math.cos(a) * 0.65, 0.1, Math.sin(a) * 0.65, METAL, '#7a7488', 5); }
  o.cil(0.75, 0.75, 0.12, 0, 0, 0, METAL, '#6a6478', 14).cil(0.75, 0.15, 0.4, 0, 1.6, 0, METAL, '#6a6478', 12); esqueleto(t, 0, -0.1);
}
function castillo(t) {
  const { W, D } = t, [tela, cinta] = { kitchen: ['#4a6a9c', null], banquet: ['#a02c48', '#3c7c54'], newyear: ['#4a3a94', '#c8963a'] }[t.tema];
  // Tras la reja, el portal real; y columnas por detrás del muro norte.
  K.portal(t, -D - 0.85, tela);
  for (const s of [-1, 1]) for (const x of t.tema === 'kitchen' ? [6.2, 11] : [6.2, 9.8, 12]) K.columna(t, s * x, -D - 1, 2.75, 0.22, cinta);
}

// El pueblo: faroles en el fondo y ropa tendida delante de las casas.
function pueblo(t) {
  const { W, D } = t;
  for (const z of [-7.6, 7.7]) V.farola(t, -W - 0.95, z); V.farola(t, W + 2.3, -7.4); V.farola(t, W + 2.3, 7.4);
  V.tendedero(t, [-W - 3.7, 2.5, 6.9], [-W - 3.7, 2.6, 10], 5); V.lena(t, -W - 3.9, 8.6, 90);
  for (const [z, c] of [[-1.9, '#e0607a'], [1.9, '#f0a040']]) V.maceta(t, -W - 3.9, z, c);
}
const ZONAS = { cementerio, bosque, nieve, mazmorra, castillo, pueblo };
const SALAS = {
  cemetery: ['cementerio', (t) => {
    const { W, D } = t;
    parca(t, -W - 2.4, 3.5, 60, 0.92); arbolViejo(t, -W - 2.6, 7.4, 50, 5);
    velitas(t, -W - 0.9, 2.5, 4); velitas(t, -W - 1, 4.9, 3); corona(t, -W - 1.1, 3.9, 75);
    cripta(t, 8.9, -D - 1.55, 0); cripta(t, -8.6, -D - 1.55, 0, 0.92, '#a86a88', '#8affd8');
    lapida(t, -5.9, -D - 1.1, 14, 1, 1.25, [0, 0.2, 0.05]); lapida(t, -4.9, -D - 1.3, -10, 2, 1.1); lapida(t, 4.1, -D - 1.1, -8, 0, 1.3, [0, -0.14, 0.1]); lapida(t, 5.2, -D - 1.4, 12, 1, 1.1, [0, 0.24, 0]);
    arbolSeco(t, 6.6, -D - 1.7, 2.8); arbolSeco(t, -11.4, -D - 1.6, 2.7, 40);
    tumbaAbierta(t, W + 7, -1.6, 90, '#eadfc4'); carretilla(t, W + 4.6, 2.2, 200);
    // Pegado a los muros de dentro.
    farol(t, -W + 0.6, 7.2); flores(t, -W + 0.8, -4, 20); flores(t, 5.3, -D + 0.6, 0, '#8a78b0'); corona(t, -6.5, -D + 0.85, 0); velitas(t, 6.6, -D + 0.6, 3);
    pala(t, 8.6, -D + 0.45, 0); matorral(t, -3.7, -D + 0.5, 0.9); matorral(t, 10.4, -D + 0.3, 1);
  }],
  pumpkins: ['cementerio', (t) => {
    const { W, D, o } = t;
    // El espantapájaros, sobre pacas de paja, con cuervos y farol.
    for (const [a, b, g] of [[-1.7, 5, 10], [-3.2, 4.9, -14], [-1.3, 2.9, 80]]) o.marco(-W + a, b, g).caja(1.1, 0.55, 0.7, 0, 0, 0, TABLA, '#d8b45c').caja(0.07, 0.57, 0.72, -0.28, 0, 0, LISO, '#a87a3c').caja(0.07, 0.57, 0.72, 0.28, 0, 0, LISO, '#a87a3c');
    o.marco(-W - 1.7, 5, 40); cuervo(o, 0, 0.55, 0); o.marco(-W - 0.3, 6.4, 100); cuervo(o, 0, 1.45, 0); farol(t, -W - 1, 4);
    caseta(t, 9, -D - 1.5, 0); carro(t, 5.9, -D - 1.6, 0); for (const [a, b, r] of [[-0.45, 0, 0.32], [0.1, 0.1, 0.36], [0.55, -0.1, 0.28], [0, -0.1, 0.24]]) calabaza(t.o, a, 0.5 + (r === 0.24 ? 0.45 : 0), b, r, r > 0.3 ? '#f08a30' : '#f0b840');
    // Cada calabaza a lo suyo: encendidas, apagadas en montón y una reventada.
    linterna(t, -6.6, -D - 1.2, 0, 0.62); linterna(t, 11.1, -D - 1.2, 0, 0.5); monton(t, -10.2, -D - 1.3, [0.6, 0.42, 0.34]); monton(t, -4.4, -D - 1.3, [0.46, 0.3]);
    calabazaRota(t, 4.2, -D + 0.6, 10, 0.42); monton(t, -W + 0.7, -0.6, [0.32, 0.22]); calabazaRota(t, -W + 0.75, 3.6, 80, 0.36);
    arbolSeco(t, -8.6, -D - 1.7, 2.8);
    carro(t, W + 4, 2.4, 70, '#8a6a48'); for (const [a, r] of [[-0.4, 0.34], [0.3, 0.4]]) calabaza(t.o, a, 0.5, 0, r, '#c8702c');
    linterna(t, W + 6, -4.4, 60, 0.75); carretilla(t, W + 3, 5.4, 160);
    pala(t, 10.4, -D + 0.45, 0); farol(t, 6, -D + 0.6); matorral(t, -10.6, -D + 0.5, 1); matorral(t, -5.6, -D + 0.45, 0.8);
  }],
  mausoleum: ['cementerio', (t) => {
    const { W, D, o } = t;
    // La entrada: dos dolientes con vela, pebeteros y velas por los escalones.
    for (const z of [-2.75, 1.15]) doliente(t, -W - 1.5, z, 90);
    for (const z of [-3.9, 2.3]) { o.marco(-W - 2, z).cil(0.3, 0.24, 1.1, 0, 0, 0, SILLAR, '#a8a8a4', 8).torno([[0.16, 0], [0.42, 0.14], [0.5, 0.34], [0, 0.26]], 0, 1.1, 0, METAL, '#8a7a50', 12); t.flame(-W - 2, 1.4, z, 0.7); }
    for (const [x, z] of [[-1.1, -1.8], [-1.1, 0.2], [-0.6, -2.2], [-0.6, 0.6]]) velitas(t, -W + x, z, 3);
    corona(t, -W - 1.05, -0.8, 90); t.h.en(-W + 0.8, -0.8, 3.6, '#ffb860', 0.25);
    cripta(t, 10.6, -D - 1.6, 0, 0.95); cripta(t, -9.4, -D - 1.55, 0, 1);
    arbolSeco(t, -6.6, -D - 1.6, 2.7); arbolSeco(t, -11.7, -D - 1.6, 2.6, 90, '#8affd8');
    tumbaAbierta(t, W + 7, 2, 90, '#eadfc4');
    lapida(t, 8.2, -D - 1, 6, 2, 1.3, [0, 0.12, 0]);
    farol(t, -W + 0.6, 6.7, '#8affd8'); farol(t, 9, -D + 0.6); flores(t, -W + 0.7, 4.3, 0, '#8a78b0'); flores(t, -8.4, -D + 0.6); corona(t, 6.6, -D + 0.75, 0); matorral(t, -10.9, -D + 0.5, 0.9); matorral(t, 4.1, -D + 0.4, 0.9);
  }],
  glade: ['bosque', (t) => {
    const { W, D } = t; casaSeta(t, 8.2, -D - 1.5, 0, 0.95, '#e0683a');
    puente(t, rio(W, 1.2), 1.2); molino(t, -W - 5, 5.4);
    // Señales en las dos puertas, tronco caído junto a la entrada y tocones.
    senal(t, -3.1, -D + 0.6, 12); senal(t, -2.9, D + 0.8, -8);
    troncoCaido(t, 4.9, D + 1.5, 14, 2.9, 0.36); troncoCaido(t, -W + 0.75, -2.2, 96, 2.5, 0.3);
    troncoCaido(t, -7.4, -D - 1.15, -6, 2.6, 0.34); setitas(t, -5.7, -D - 1, 5);
    tocon(t, 3.7, -D + 0.65, 0.36); tocon(t, W + 2.3, 0.8, 0.5); tocon(t, -6.2, D + 1.3, 0.42);
    // Bajitos, por fuera de las curvas del camino.
    for (const [x, z] of [[-5.3, -3.2], [-6.2, -5.2], [5.3, 4.6], [6.5, 2.7]]) helecho(t, x, z, 0.62);
    for (const [x, z] of [[-4.9, -4.6], [5.9, 3.7], [-1.6, 0.9], [2.4, -1.7], [-5.2, 6.3], [9, 1.4]]) hierbaAlta(t, x, z, 0.55, 8);
    florecillas(t, 7.3, 4.2, '#c9a8e0', 5); florecillas(t, -7, -3.6, '#f2d25c', 5); setitas(t, 10.6, -D + 0.6, 5);
  }],
  mushrooms: ['bosque', (t) => {
    const { W, D, o } = t; casaSeta(t, 8.4, -D - 1.5, 0, 1, '#9a5cc0'); casaSeta(t, -W - 4.6, 5, 90, 1.05, '#e0683a');
    puente(t, rio(W, 5), 5);
    // Dos grandes que mandan, cada una con su familia de pequeñas.
    o.marco(-7.6, -D - 1.3); seta(o, 0, 0, 1.75, 1.15, '#e2a03a'); setitas(t, -6, -D - 1, 7, undefined, null, 0.6); setitas(t, -9, -D - 0.95, 5, ['#f4bc58', '#f8dc98'], null, 0.4);
    o.marco(W + 3.9, 0.4); seta(o, 0, 0, 1.9, 1.3, '#e0683a', 0.05); setitas(t, W + 2.2, 1.7, 8, ['#f08a5a', '#f8b880'], null, 0.75); setitas(t, W + 1.9, -0.9, 5, ['#f08a5a', '#f8dcb0'], null, 0.45);
    setitas(t, 6.2, -D - 0.9, 6, ['#b886dc', '#d0a8f0'], null, 0.5); setitas(t, 10.4, -D - 0.9, 5, ['#b886dc', '#f0b8dc'], null, 0.4);
    // Corro de las hadas en la esquina: setitas en círculo, con una luz tenue en medio.
    for (let i = 0; i < 13; i++) { const a = (i / 13) * TAU, x = 8.6 + Math.cos(a) * 1.75, z = 4.9 + Math.sin(a) * 1.45; if (i % 4 === 1) setitas(t, x, z, 2, null, ['#8affc8', '#c8a0ff', '#ffe08a'][(i >> 2) % 3], 0.16); else setitas(t, x, z, 2, undefined, null, 0.16); }
    t.h.en(8.6, 4.9, 2.1, '#a8ffd8', 0.16); florecillas(t, 8.6, 4.9, '#f4eede', 5);
    // Diminutas y luminosas por los muros, y piedras con musgo.
    for (const [x, z, c] of [[-W + 0.6, -1.6, '#8affc8'], [-W + 0.7, 2.8, '#c8a0ff'], [-4.4, -D + 0.5, '#ffe08a'], [4.4, -D + 0.5, '#8affc8'], [-9.6, 4.9, '#8affc8']]) setitas(t, x, z, 5, null, c, 0.3);
    for (const [x, z, r] of [[-W + 0.8, -4.2, 0.5], [3.3, -D + 0.6, 0.42], [-9.9, 3, 0.3], [W + 1.4, 3.6, 0.55], [-5.4, D + 1.2, 0.5]]) musgosa(t, x, z, r);
    tocon(t, -W + 0.85, 6.1, 0.38); troncoCaido(t, 5.4, D + 1.5, -12, 2.6, 0.33); raices(t, 10.9, -D - 0.2, 0, 0.9);
    for (const [x, z] of [[-7.2, 2.9], [6.9, -4.9], [-6.4, -5.9]]) helecho(t, x, z, 0.6);
    for (const [x, z] of [[-9.7, 4.3], [9.1, -3.7], [6.6, 6.1], [-3.4, 6.2]]) hierbaAlta(t, x, z, 0.55, 8);
  }],
  camp_ruins: ['bosque', (t) => {
    const { W, D } = t; tienda(t, 8.9, -D - 1.6, 0, '#c8824e'); tiendaCaida(t, -7.6, -D - 1.6, 8, '#6a9ab8');
    // Dentro, al fondo: el fuego casi apagado con troncos para sentarse y lo que dejaron tirado.
    rescoldo(t, -9, -3, 1.1); troncoCaido(t, -W + 0.75, -3.2, 92, 2.4, 0.28); troncoCaido(t, -7.3, -D + 0.75, 4, 2.2, 0.27);
    mochila(t, -W + 0.75, -1.2, 70); merienda(t, -W + 1.7, -4.7, 40); saco(t, -W + 0.7, 0.7); saco(t, -W + 1.2, 1.25, 0.85, '#b89a68');
    cajon(t, 5.2, -D + 0.75, 14, 0.9); cajon(t, 6.3, -D + 0.7, -8, 0.75, true); saco(t, 4.4, -D + 0.6, 0.85); mochila(t, 7.4, -D + 0.6, -14, '#6a7a9a');
    tocon(t, -4.1, -D + 0.75, 0.4, true); cuerdaRota(t, -W + 0.6, 6.6, 20, 1.7); cuerdaRota(t, -3, -D + 0.55, 15, 1.6);
    // Al este, el resto del campamento: otro fuego frío, tienda hundida y cajas.
    rescoldo(t, W + 3.2, -1, 1.25); troncoCaido(t, W + 1.9, -2.7, 24, 2, 0.3); troncoCaido(t, W + 2, 1, -28, 1.9, 0.28); tienda(t, W + 5.6, -3.6, -60, '#c86a5a'); tiendaCaida(t, W + 5.4, 2.6, -110, '#d8b04a');
    cajon(t, W + 3.4, 3.8, 30, 0.9, true); saco(t, W + 2.6, 4.6); farol(t, W + 4.2, 0.6);
    // Al sur, una carga olvidada.
    cajon(t, 5.4, D + 1.4, 12, 0.6); saco(t, 6.3, D + 1.3, 0.8); troncoCaido(t, -5.4, D + 1.5, -8, 2.6, 0.32);
    puente(t, rio(W, -4), -4);
    postes(t, [[6.6, -D - 1], [W + 0.4, -D - 1]]); cuerdaRota(t, W + 7, 0.4, 200, 2.2); cuerdaRota(t, -5.4, -D - 1, 0, 2);
    for (const [x, z] of [[8.6, 5.9], [-5.9, 5.6]]) helecho(t, x, z, 0.6);
    for (const [x, z] of [[9.4, 5], [-9.6, 5.6], [3.6, -4.9], [-3.2, 0.4], [9.6, -2.4], [4.2, 2.2]]) hierbaAlta(t, x, z, 0.5, 8);
  }],
  snowfield: ['nieve', (t) => {
    const { W, D } = t; iglu(t, 6.4, -D - 1.9, 0, 1.25); chocolate(t, -6.4, -D - 1.6, 0, 1);
    // Un trineo olvidado con la carga por el suelo.
    F.trineoViejo(t, W + 3.7, -0.5, 200); F.cajaNevada(t, W + 2.2, 0.9, 25, 0.9, true); F.sacoNevado(t, W + 4.4, -1.9); F.ramaCaida(t, W + 3.4, 3.4, 40);
    F.senalNevada(t, -3.1, -D + 0.65, 14); F.senalNevada(t, 3, D + 0.95, -10);
    F.cajaNevada(t, W - 1, -D + 0.75, 12); F.sacoNevado(t, W - 2, -D + 0.6); F.sacoNevado(t, W - 0.65, -D + 1.7, 0.85); F.cajaNevada(t, -W + 0.7, 3.2, 80, 0.85);
    // Montículos bajos que rompen la explanada (se pisan sin problema).
    for (const [x, z, a, b, h] of [[9.2, -3.6, 1.5, 0.9, 0.3], [-9.4, -1.4, 1.2, 0.9, 0.28], [8.2, 5.4, 1.5, 0.8, 0.28], [-8, 6.2, 1.4, 0.7, 0.24], [-4.4, -6, 1.1, 0.6, 0.24]]) F.ventisquero(t, x, z, a, b, h);
    for (const [x, z, s] of [[-W + 0.7, -3.6, 1.1], [-W + 0.6, 0.2, 0.8], [4.4, -D + 0.6, 1], [9, -D + 0.55, 0.8], [W + 1.4, 4.4, 1.1], [-6, D + 0.9, 0.9]]) F.hielos(t, x, z, s);
    F.rocaNevada(t, -W + 0.9, -6.6, 0.6); F.rocaNevada(t, 7.6, D + 1.1, 0.5); F.ramaCaida(t, -8.4, -D + 0.6, 8, 0.8); F.ramaCaida(t, -8.6, D + 1, -12);
  }],
  snowmen: ['nieve', (t) => {
    const { W, D } = t; t.add(cabana(2.6, 1.9, 1.25).malla(-6, -D - 1.7, 0)); t.h.en(-6, -D + 0.6 - 0.6, 2, '#ffb850', 0.3); F.puestoMunecos(t, 6.2, -D - 1.6, 0, 0);
    // Los vecinos: cada uno a lo suyo.
    F.muneco(t, -7.6, -D + 0.75, 10, 1.05, { gorro: 'cubo', color: '#4a8ac0', mano: 'escoba' });
    F.muneco(t, 4.6, -D + 0.7, 20, 1, { gorro: 'orejeras', color: '#e8b840' });
    F.muneco(t, 10.6, -D + 0.75, -20, 0.9, { gorro: 'copa', color: '#58a070', mano: 'farol' });
    F.muneco(t, -W + 0.8, -3, 75, 1.1, { gorro: 'copa', color: '#8a6ac0' }); F.muneco(t, -W + 0.75, -1.8, 95, 0.62, { color: '#e8b840' }); F.muneco(t, -W + 0.75, -4, 60, 0.5, { gorro: 'orejeras', color: '#c8584c' });
    F.muneco(t, -W + 0.9, 5.4, 60, 0.95, { gorro: 'copa', color: '#c8584c', caido: true });
    // Banco, leña y cajas junto a los muros.
    F.banco(t, -4.2, -D + 0.6, 0); F.banco(t, -W + 0.65, 3.2, 90); F.lenera(t, -9.4, -D + 0.75, 0); F.cajaNevada(t, 8, -D + 0.7, 8, 0.85); F.sacoNevado(t, 8.8, -D + 0.65, 0.9); F.cajaNevada(t, -W + 0.7, 7, 70, 0.8);
    // Al este, guerra de bolas: dos murallas y dos bandos.
    F.parapeto(t, W + 2.6, -1.4, 160); F.parapeto(t, W + 3.4, 2.4, 10, 4);
    F.muneco(t, W + 3, -2.6, 20, 0.95, { color: '#4a8ac0' }); F.muneco(t, W + 4.2, -2, -10, 0.7, { gorro: 'cubo', color: '#4a8ac0' });
    F.muneco(t, W + 3.8, 3.6, 150, 0.9, { color: '#c8584c' }); F.muneco(t, W + 2.7, 3.7, 40, 0.65, { gorro: 'orejeras', color: '#c8584c', caido: true });
    iglu(t, W + 6.4, -0.6, -80, 1.2); F.senalNevada(t, 3, D + 0.95, 8); F.lenera(t, -6.4, D + 1, 90); F.hielos(t, 8.4, D + 0.9, 0.8);
    F.ventisquero(t, 8.6, 6.4, 1.3, 0.7, 0.24); F.ventisquero(t, -9.8, 1.4, 1, 0.8, 0.24);
  }],
  slopes: ['nieve', (t) => {
    const { W, D } = t; chocolate(t, -8.3, -D - 1.6, 0, 3); iglu(t, 8.9, -D - 1.7, 0, 1.1);
    // Material apoyado en los muros y señales de pista.
    F.esquis(t, -6.6, -D + 0.6, 0); F.esquis(t, -W + 0.65, -2.6, 90, ['#c8584c', '#4a8ac0']); F.esquis(t, 6.2, -D + 0.6, 0, ['#8a6ac0', '#58a070', '#c8584c']);
    F.senalPista(t, -3.3, -D + 0.65, 10, '#4a7ac0'); F.senalPista(t, 3.4, -D + 0.65, -8, '#c8584c'); F.senalPista(t, 9.8, -D + 0.6, 0, '#e8b840', true); F.senalPista(t, -W + 0.7, 4.6, 70, '#3f8a5a');
    F.cajaNevada(t, 7.8, -D + 0.7, 6, 0.85); F.cajaNevada(t, 8.7, -D + 0.65, -12, 0.7); F.cajaNevada(t, -W + 0.7, 3, 84, 0.85); F.sacoNevado(t, -5.2, -D + 0.6, 0.9); F.banco(t, -W + 0.65, 6.6, 90);
    // Banderines bajitos junto a las curvas (azul y amarillo, que el rojo avisa del peligro).
    [[-3.3, -2.4], [-6.4, 1.6], [-9.8, 4.4], [4.3, 0.4], [1, 4.4], [7.8, -5.2], [1.8, -2.6], [9.9, -2], [5.4, 2.4], [-2.2, 1.6]].forEach(([x, z], i) => F.banderin(t, x, z, i % 2 ? '#d09a34' : '#3f74b4'));
    // Lateral del este: barrera de postes y cuerda, la caseta del material y una puerta de eslalon.
    F.barrera(t, W + 0.95, -6.4, W + 0.95, 6.6); F.barrera(t, -10.6, D + 0.95, -3.6, D + 0.95, 0.6);
    t.add(cabana(2.9, 2.2, 1.4).malla(W + 5.8, -1.4, 8)); t.h.en(W + 5.9, 0.7, 2.4, '#ffb850', 0.4);
    F.esquis(t, W + 3.3, -0.6, 20, ['#e8b840', '#c8584c']); F.cajaNevada(t, W + 7.6, 0.4, 20, 0.9); F.puertaEslalon(t, W + 3.1, -3.7, 40, '#4a8ac0'); F.puertaEslalon(t, -W - 1.6, 3.4, 40, '#e8b840');
    trineo(t, W + 3.3, 2.7, 80); F.senalPista(t, 3.2, D + 1.3, 6, '#4a7ac0'); F.hielos(t, 8.8, D + 1, 0.9);
    F.ventisquero(t, 7.9, 5.7, 1.4, 0.6, 0.22); F.ventisquero(t, -10, 0.6, 0.9, 0.9, 0.24);
  }],
  entrance: ['mazmorra', (t) => {
    const { W, D, P } = t; for (const [x, w] of [[-9.6, 2.6], [-6.4, 2.6], [6.4, 2.6], [9.6, 2.6]]) { celda(t, x, -D - 2.7, w, esqueleto); t.h.en(x, -D - 1.5, 1.8, '#ffa040', 0.35); }
    // La reja manda: dos guardianes de piedra (uno sin cabeza), dos braseros grandes y cadenas a los pilares.
    R.guardian(t, -3.5, -D + 0.75, 12, 1.12); R.guardian(t, 3.5, -D + 0.75, -12, 1.12, true); R.granBrasero(t, -5, -D + 0.85, 0.75, 0.8); R.granBrasero(t, 5, -D + 0.85, 0.75, 0.8);
    for (const s of [-1, 1]) R.catenaria(t, [s * 3.6, 2.2, -D - 1.1], [s * 2.3, 2, -D - 0.1], 0.45);
    // Puesto de vigilancia en la esquina del fondo, y las armas de la guardia.
    P('dungeon/table_medium_broken.gltf', -9.4, 5.6, { rot: 35, scale: 0.95 }); P('dungeon/stool.gltf', -10.6, 6.6, { rot: 20 }); P('dungeon/keyring_hanging.gltf', -W + 0.02, 5.4, { rot: 90, y: 1.5 }); P('dungeon/plate_food_A.gltf', -W + 0.6, 6.9);
    R.armero(t, -W + 0.4, 2.3, 90); R.armero(t, 8.1, -D + 0.4, 0); armadura(t, -W + 0.6, -1.9, 90);
    R.estandarteViejo(t, -W - 0.02, 0.6, 90, 1.85, 0.8, 1.45, '#465e8c', '#d8c890'); R.estandarteViejo(t, -W - 0.02, -5.9, 90, 1.85, 0.8, 1.3, '#465e8c', '#d8c890');
    // Por la sala, bajito: restos de alguna pelea y losas levantadas.
    R.armasCaidas(t, -6.6, 3.7, 20); R.armasCaidas(t, 7.3, 2.2, 200); R.losaLevantada(t, 8.6, 3.9, 25); R.losaLevantada(t, -5.6, -4.4, -18); R.cascotes(t, -9, 6.4, 0.6, 7); R.cascotes(t, 4.4, 6.3, 0.6, 7); R.cascotes(t, 9.6, 4.8, 0.6, 7); R.huesos(t, 6.6, -5, 0.4, 5, 1);
    jaula(t, W + 3.8, -1); R.guardian(t, W + 6, -1.8, 40, 1.1, true);
  }],
  crypt: ['mazmorra', (t) => {
    const { W, D, o } = t, V = '#b890ff';
    // Tras el muro, hileras de sepulcros con velas y dos calaveras grandes.
    for (const [x, c] of [[-9.8, 0], [-7, 1], [7, 0], [9.8, 1]]) { R.sarcofago(t, x, -D - 2.6, 0, 1, c === 1); R.velas(t, x + 0.8, -D - 1.5, 4, V); t.h.en(x, -D - 2.4, 1.9, '#9a70ff', 0.4); }
    for (const x of [-8.4, 8.4]) { pon(t, x, -D - 3); o.cil(0.32, 0.24, 0.8, 0, 0, 0, SILLAR, '#847ca0', 8); calavera(t, 0, 1.2, 0, 0.36, '#c8a0ff'); }
    // La tumba del rey, presidiendo el muro del oeste.
    R.tumbaReal(t, -W + 0.95, 0, 90); R.estandarteViejo(t, -W - 0.02, -1.55, 90, 1.85, 0.75, 1.5, '#6a4a94', '#d8b050'); R.estandarteViejo(t, -W - 0.02, 1.55, 90, 1.85, 0.75, 1.5, '#6a4a94', '#d8b050');
    // Sarcófagos y ataúdes junto a los muros, uno con la tapa corrida.
    R.sarcofago(t, -8, -D + 0.8, 90, 0.95, true); R.sarcofago(t, 6, -D + 0.8, 90, 0.95); R.ataudDePie(t, -5.4, -D + 0.35, 0); R.ataudDePie(t, -4.3, -D + 0.35, 0, false); R.ataudDePie(t, 8.4, -D + 0.35, 0, false); R.ataudDePie(t, -W + 0.35, 4.6, 90); R.ataudDePie(t, -W + 0.35, -5.2, 90, false);
    for (const x of [-3.2, 3.4]) R.estandarteViejo(t, x, -D - 0.02, 0, 1.85, 0.75, 1.45, '#6a4a94', '#d8b050');
    // Velas y huesos en grupos, también por dentro.
    for (const [x, z, n] of [[-W + 1, 2.6, 6], [-W + 1, -2.7, 5], [-6.3, -D + 0.6, 5], [4, -D + 0.6, 4], [9.8, -D + 0.6, 6], [-5.2, 3.2, 4], [5.3, 3, 4], [-5, -3.4, 4], [5.4, -3, 4], [W - 0.6, 3.6, 5], [-7.4, D - 0.6, 4], [7.2, D - 0.6, 5]]) R.velas(t, x, z, n, V);
    for (const [x, z, r, n, c] of [[-W + 0.8, 6.4, 0.7, 11, 4], [W - 0.9, -5.4, 0.6, 9, 3], [8.6, 4.8, 0.55, 8, 2], [-7.2, -3.4, 0.5, 6, 1], [-8.6, 5.2, 0.45, 6, 1], [6.8, 5.2, 0.4, 5, 1]]) R.huesos(t, x, z, r, n, c);
    R.losaLevantada(t, 9.6, -3.4, 12, 1.05, '#66628a'); R.losaLevantada(t, -6.9, 4.2, -14, 1.05, '#66628a'); R.columnaRota(t, W - 0.8, -D + 2.9, 0.34, null, 0.24);
    // Al este, más sepulcros; y niebla muy leve, casi toda por los bordes.
    R.sarcofago(t, W + 3.6, -1, 20, 1, true); R.sarcofago(t, W + 5.6, -1.9, 8); R.velas(t, W + 2.6, 0, 5, V); R.huesos(t, W + 4.4, 1.3, 0.7, 10, 4); jaula(t, W + 7.6, -3.4);
    for (const [x, z, w, d, f] of [[-W + 1.4, 0, 4.4, 2 * D, 0.24], [0, -D + 1.2, 2 * W, 3.4, 0.24], [W + 3.6, 0, 7, 2 * D, 0.42], [0, D + 1.6, 2 * W, 4, 0.42], [-W - 3.4, 0, 6, 2 * D, 0.42], [8.4, 4.6, 7, 5, 0.24], [-8, 4.8, 7, 5, 0.24]]) t.add(niebla(t.time, x, 0.1, z, w, d, f));
  }],
  storage: ['mazmorra', (t) => {
    const { W, D } = t;
    // El tesoro, tras las rejas.
    for (const x of [-10, 10]) { celda(t, x, -D - 2.7, 3, ({ o, l }) => { montonOro(o, 0, -0.1, 1.05, 0.75); for (const [a, c] of [[-0.4, '#ff8ab0'], [0.3, '#8ae0ff'], [0.05, '#a0ffa0']]) l.cristal(0.09, 0.24, a, 0.5, 0.35, c); }); t.h.en(x, -D - 1.6, 2.2, '#ffd050', 0.5); }
    const { o } = pon(t, -7.2, -D - 2.4); barrica(o, -0.65, 0, 0, 0.55, 1.3); barrica(o, 0.65, 0, 0, 0.55, 1.3); barrica(o, 0, 0.95, 0, 0.5, 1.2);
    // Puntales de madera contra los muros, con faroles: esto se sostiene como puede.
    for (const x of [-7.2, 7.2]) R.puntales(t, x, -D + 0.25, 0, 3.6); R.puntales(t, -W + 0.25, -2.2, 90, 3.4);
    // Género ordenado: estanterías al norte y al oeste, y sacos.
    R.estanteria(t, -6.2, -D + 0.55, 0); R.estanteria(t, 4.4, -D + 0.5, 0, 2.1); R.estanteria(t, 8.9, -D + 0.5, 0, 1.7); R.estanteria(t, -W + 0.5, -2.2, 90, 2.2); R.sacos(t, -3.7, -D + 0.75, 10, 4); R.sacos(t, -W + 0.8, -0.1, 80, 3);
    pon(t, -10.4, -D + 0.9); barrica(t.o, -0.5, 0, 0, 0.42, 1, undefined, false); barrica(t.o, 0.45, 0, -0.1, 0.42, 1, undefined, false); barrica(t.o, 0, 0, 0.75, 0.36, 0.9);
    // La vía muere en el muelle: vagoneta, grúa y palés.
    R.vagoneta(t, -W + 1.5, 2.71, 0, 'barriles'); R.grua(t, -W + 0.7, 4.4, 80); R.pale(t, -W + 1, 6.7, 8); R.pale(t, -9.2, 6.8, -10, false); R.sacos(t, -8.3, 5.4, 30, 1); R.herramientas(t, -5, -D + 0.45, 0); R.herramientas(t, 10.2, -D + 0.45, 0);
    // Por la sala, bajito: tablones partidos, cascotes y herramientas olvidadas.
    R.tablonesRotos(t, -5, 5.3, 20); R.tablonesRotos(t, 7.4, 5.4, -30, 5); R.tablonesRotos(t, 3.4, -4.8, 70, 3); R.cascotes(t, -6.2, -4.8, 0.7, 8); R.cascotes(t, 5.2, -2.6, 0.55, 7); R.cascotes(t, 9.4, 6.3, 0.6, 7);
    // Al este, otra vía con su tren.
    R.vagoneta(t, W + 4, 0.2, 90, 'piedra'); R.vagoneta(t, W + 4, -2, 90, 'sacos'); R.pale(t, W + 2.6, 4, 20); R.tablonesRotos(t, W + 2.2, -3.6, 40, 5); R.puntales(t, W + 6.4, -0.6, 90, 4, 2.4);
    { const { o: q } = pon(t, W + 4, 0); for (let z = -7.4; z < 7; z += 0.8) q.caja(1.7, 0.07, 0.3, 0, -0.02, z, TABLA, '#75564a'); for (const s of [-0.47, 0.47]) q.caja(0.1, 0.12, 14.6, s, 0.03, -0.3, METAL, '#8f89a6'); }
  }],
  // La plaza principal: bancos, flores, vecinos de charla y puestos cada uno a su aire.
  square: ['pueblo', (t) => {
    const { W, D } = t;
    V.estrellaPlaza(t);
    for (const [z, r] of [[-2.6, 90], [2.9, 90]]) V.bancoPlaza(t, -W + 0.45, z, r); V.bancoPlaza(t, -5.6, -D + 0.5, 0); V.bancoPlaza(t, 7.2, -D + 0.5, 0);
    for (const [x, z, c] of [[-W + 0.5, -4.1, '#f0a040'], [-W + 0.5, 4.4, '#c878d0'], [-3.2, -D + 0.5, '#e0607a'], [3.2, -D + 0.5, '#e0607a'], [8.6, -D + 0.5, '#ffe080'], [W + 1, -0.8, '#e0607a'], [W + 1, 1, '#f0a040']]) V.maceta(t, x, z, c);
    V.vecino(t, -W - 1.3, -2.3, 75, { ropa: '#4a7a5c', gorro: 'fiesta', color: '#e8b840', hace: 'saluda' }); V.vecino(t, -W - 1.4, 3.5, 150, { ropa: '#a8586a', gorro: 'panuelo', color: '#e8d8b0', hace: 'cesta', falda: true }); V.vecino(t, -W - 1.1, 4.5, -20, { ropa: '#5a6a9c', color: '#d8784a' });
    // Género por el suelo junto a los puestos.
    K.cajaComida(t, -W - 1.2, -5.7, 80, ['#e0503c', '#f0a030'], 2); K.sacosComida(t, -W - 1.2, -7, 60); K.cajaComida(t, -W - 1.2, 6.6, 110, ['#8ab84c'], 1); V.escoba(t, -W - 3.9, 4.2, 90); V.cubo(t, -W - 1, 1.8);
    K.cajaComida(t, -10.8, -D + 0.6, 10, ['#8ab84c', '#e8d050'], 2); K.barriles(t, W - 1, -D + 0.75, 0); K.cajaComida(t, 5.6, -D + 0.55, -6, ['#e0503c'], 1);
    if (t.norte) { V.cartel(t, -6.6, -D - 1, 0, 'pan', '#8a4a3a'); K.sacosComida(t, -10.9, -D - 1.2, 0); V.escoba(t, 6.4, -D - 1.5, 0); V.vecino(t, 7.7, -D - 1.2, 20, { ropa: '#8a6a4a', gorro: '', hace: 'escoba', color: '#4a8a96' }); }
    V.letrero(t, -W - 3.7, 3.2, 0.2, 90, 4, '¡VIVAN LAS FIESTAS!', '#2f5a64');
    // Al este, la plaza sigue.
    V.bancoPlaza(t, W + 1.4, 2.8, 90); V.carroFruta(t, W + 3, -0.4, 70); V.cartel(t, W + 5, 0.4, 60, 'jarra', '#4a6a4a'); V.vecino(t, W + 2.6, 5.6, 230, { ropa: '#7a5a9c', gorro: 'fiesta', color: '#4aa0b0', hace: 'jarra' }); K.cajaComida(t, W + 1.8, -5.6, 70, ['#f0a030', '#8ab84c'], 2); K.barriles(t, W + 5.6, -6.6, 0); V.pizarra(t, W + 1.7, -2.8, 70); V.farola(t, W + 5.6, 6.4);
  }],
  // Atravesando el mercado: tiendas a los dos lados de la calle clara.
  market: ['pueblo', (t) => {
    const { W, D } = t;
    // Junto a la puerta, dos carteles que marcan la calle; y mesas de género contra el muro.
    V.cartel(t, 3.4, -D + 0.45, 0, 'pan', '#8a4a3a'); V.cartel(t, -3.5, -D + 0.45, 180, 'queso', '#3f6a8a');
    V.mesaGenero(t, -6, -D + 0.65, 0, 2, 2.1, '#3f7fa0'); V.mesaGenero(t, 6.3, -D + 0.65, 0, 0, 2.1, '#c8504a'); V.mesaGenero(t, 9.1, -D + 0.65, 0, 3, 1.7, '#d8983a');
    K.barriles(t, -8.2, -D + 0.7, 0); K.cajaComida(t, -9.6, -D + 0.6, 8, ['#8ab84c', '#e0503c'], 3); K.sacosComida(t, -11, -D + 0.75, 30, '#e8c890'); K.sacosComida(t, 10.9, -D + 0.7, -20);
    // Muro oeste: cajas, gallinas y un carro parado.
    K.cajaComida(t, -W + 0.6, -5, 90, ['#f0a030', '#8a4a9c'], 2); V.gallinero(t, -W + 0.65, -0.4, 90); K.sacosComida(t, -W + 0.7, 1, 80); V.cubo(t, -W + 0.6, 4.6, '#c8a060'); K.barriles(t, -W + 0.8, -1.8, 90, 2);
    V.vecino(t, -W - 1, -3.6, 110, { ropa: '#c89048', gorro: 'panuelo', color: '#c8504a', hace: 'cesta', falda: true }); V.vecino(t, -W - 1.1, 0, 60, { ropa: '#5a7a4c', color: '#e0b040', hace: 'saluda' }); V.vecino(t, -W - 0.9, 4.5, 130, { ropa: '#6a5a8c', gorro: '', hace: 'charla', color: '#d8d0b0' });
    for (const [z, q, c] of [[-7.2, 'pez', '#3f7a86'], [-3.7, 'queso', '#8a6a3a'], [4, 'jarra', '#6a3a4c']]) V.cartel(t, -W - 1.6, z, 90, q, c);
    V.farolillos(t, [-W - 4.1, 3.3, -6], [-W - 4.1, 3.3, 0], 0.4); V.farolillos(t, [-W - 4.1, 3.3, 0], [-W - 4.1, 3.3, 6], 0.4);
    // Algo se ha caído en la calle (se pisa).
    K.caidos(t, -4.4, -3.6, 30, 1); K.caidos(t, 5.4, 2.6, 200, 1); K.caidos(t, -6.4, 5, 0, 2);
    if (t.norte) { V.carroFruta(t, -3.9, -D - 1.9, 0, '#4e8a55'); V.vecino(t, 7.2, -D - 1.1, 10, { ropa: '#a85a4c', color: '#4a8a96', hace: 'saluda' }); K.barriles(t, 11, -D - 1.6, 0); K.cajaComida(t, 3.4, -D - 1.6, 0, ['#e8d050', '#e0503c'], 4); }
    // Al este, la otra acera del mercado.
    V.mesaGenero(t, W + 1.5, -2.7, 90, 1, 1.8, '#4e8a55'); V.mesaGenero(t, W + 1.5, 3, 90, 3, 1.6, '#d8983a'); V.carroFruta(t, W + 6.2, -2.4, 80, '#3f7fa0'); K.cajaComida(t, W + 1.4, -6.8, 90, ['#8ab84c', '#e0503c'], 2); K.cajaComida(t, W + 1.4, -4.2, 80, ['#f0a030'], 1); K.sacosComida(t, W + 1.6, 1.3, 40); K.barriles(t, W + 5.4, 3, 30); V.gallinero(t, W + 1.1, 4.7, 80);
    V.vecino(t, W + 2.7, -2.9, 250, { ropa: '#4a6a9c', gorro: 'lana', color: '#e0b040', hace: 'saluda' }); V.vecino(t, W + 4.8, -0.8, 200, { ropa: '#a8586a', gorro: 'panuelo', color: '#f0e0c0', hace: 'cesta', falda: true }); V.cartel(t, W + 4.8, -3.6, 70, 'pez', '#3f7a86'); V.farola(t, W + 5.6, 1.4);
  }],
  // Todo listo para la Nochevieja: escenario con orquesta, mesas largas y restos de los ensayos.
  tavern: ['pueblo', (t) => {
    const { W, D } = t, X = -W - 2.5;
    V.escenario(t, X, -0.4, 90, 7.2, 3); V.letrero(t, -W - 3.6, 3.75, -0.2, 90, 5, '¡FELIZ AÑO NUEVO!');
    [[-2.6, 2, '#8a3a4c'], [-1.5, 0, '#3a5a7c'], [0.7, 1, '#4a6a3c'], [1.8, 0, '#7a4a8c']].forEach(([z, i, c]) => K.musico(t, X + 0.1, z, 90, i, 0.5, c)); V.tambor(t, X - 0.4, -0.5, 0.5); V.tambor(t, X + 0.5, -0.2, 0.5, '#3f8f96');
    V.mesaLarga(t, -W - 1.9, 5.6, 90, 3.6, [-1, 1], '#3f8f96'); V.vecino(t, -W - 0.75, 3.7, 160, { ropa: '#c8783c', gorro: 'fiesta', color: '#d8508a', hace: 'jarra' }); V.vecino(t, -W - 3.2, 3.8, 60, { ropa: '#4a7a9c', gorro: 'fiesta', color: '#6ab060', hace: 'saluda', falda: true });
    // Mesas largas recogidas contra el muro norte, con farolillos encima.
    for (const s of [-1, 1]) { V.mesaLarga(t, s * 7.2 + 0.2, -D + 0.85, 0, 4.2, [-1], s > 0 ? '#c8504a' : '#d8983a'); V.farolillos(t, [s * 2.6, 2.3, -D - 0.25], [s * 7.1, 2.35, -D - 0.25], 0.3); V.farolillos(t, [s * 7.1, 2.35, -D - 0.25], [s * 12, 2.3, -D - 0.25], 0.3); V.globos(t, s * 3.5, -D + 0.5, 1.4); }
    V.regalos(t, 10.3, -D + 0.6, 5); V.regalos(t, -W + 0.6, 6.3, 4); V.cajaAdornos(t, -W + 0.6, 3.9, 90); V.cajaAdornos(t, 4.4, -D + 0.45, 0); K.barriles(t, -W + 0.75, -6.1, 90, 2);
    V.restos(t, -7.5, -3.8, 20, 0); V.restos(t, 7.8, 2.8, 160, 1); V.restos(t, -4.8, 5.4, 70, 2); V.restos(t, 5.6, -4.4, 200, 2); V.restos(t, 9.6, 5.6, 10, 0);
    // Al este, más mesas, la comida y el árbol a medio adornar.
    V.mesaLarga(t, W + 1.9, -3.6, 90, 4.6, [-1, 1], '#7d559c'); V.vecino(t, W + 3.2, -4.8, 250, { ropa: '#8a5a3c', gorro: 'fiesta', color: '#f0c040', hace: 'jarra' }); V.vecino(t, W + 3.2, -2.4, 280, { ropa: '#4a7a5c', gorro: 'fiesta', color: '#e0504a', hace: 'jarra', falda: true });
    abeto(t, W + 5.4, 0.6, 3.2); V.cajaAdornos(t, W + 3.7, 0.9, 60); V.regalos(t, W + 4.3, 1.9, 5, 1.1); V.globos(t, W + 1.3, 1.2, 1.1); K.cajaComida(t, W + 1.8, 3.5, 80, ['#f0a030', '#e0503c'], 2); K.barriles(t, W + 5.8, 4.3, 40);
    for (const z of [-6.6, -0.8]) V.farola(t, W + 5.8, z, 2.3); V.farolillos(t, [W + 5.8, 2.6, -6.6], [W + 5.8, 2.6, -0.8], 0.5);
  }],
  // Zona de servicio: mucho trabajo y poco lujo.
  kitchen: ['castillo', (t) => {
    const { W, D, o } = t;
    // Ristras de jamones y ajos en una barra, junto a la chimenea.
    for (const z of [-6.9]) { pon(t, -W - 3.4, z, 90); for (const s of [-1.1, 1.1]) o.cil(0.06, 0.06, 2.2, s, 0, 0, TABLA, '#6a4630', 6); o.caja(2.4, 0.1, 0.1, 0, 2.15, 0, TABLA, '#7a5238'); for (const [a, c] of [[-0.75, '#b05a40'], [-0.25, '#f0e8d8'], [0.25, '#b05a40'], [0.75, '#d8a048']]) o.bola(0.2, a, 1.72, 0, LISO, c, [0.9, 1.6, 0.8]).cil(0.015, 0.015, 0.2, a, 1.98, 0, LISO, '#e8dcc0', 4); }
    // Al fondo: el horno de pan, mesas de preparación y despensa.
    K.horno(t, -W - 3.6, 5.2, 90); K.mesaCocina(t, -W - 1.5, -3.4, 90, 2.5, 1); K.mesaCocina(t, -W - 1.4, 2.5, 90, 2, 3); K.barriles(t, -W - 1.4, -6.5, 60); K.sacosComida(t, -W - 1.2, 7, 60); K.cajaComida(t, -W - 1.3, 5, 90, ['#d8a050', '#c88a40'], 2); K.emblema(t, -W - 3.2, 3.15, 0, 90, 0.5, '#4a6a9c');
    // Contra el muro norte: dos mesas con sus cazos, cajas, barriles y carritos.
    K.mesaCocina(t, -8.3, -D + 0.6, 0, 2.8, 0); K.utensilios(t, -8.3, 1.72, -D - 0.28, 0, 2.7); K.mesaCocina(t, 7.4, -D + 0.6, 0, 2.8, 2); K.utensilios(t, 7.4, 1.72, -D - 0.28, 0, 2.7);
    K.cajaComida(t, -10.9, -D + 0.6, 0, ['#6aa84c', '#e8c040'], 3); K.sacosComida(t, -5.7, -D + 0.65, 0); K.sacosComida(t, 5.2, -D + 0.65, 0, '#e8c070'); K.barriles(t, 10.4, -D + 0.7, 0);
    for (const s of [-1, 1]) armadura(t, s * 3.5, -D + 0.6, 0, '#e0c070', '#4a6ab0');
    // Junto a la balaustrada, y cosas caídas que se pisan.
    K.carrito(t, -W + 0.7, 4.7, 90); K.sacosComida(t, -W + 0.7, -3.3, 90); K.cajaComida(t, -W + 0.6, 6.8, 90, ['#f08838', '#8ac05c'], 2); K.cajaComida(t, -W + 0.6, -5.2, 90, ['#d84838', '#f0d060'], 2);
    K.caidos(t, -7, -4.4, 20, 0); K.caidos(t, 8.3, 3.7, 0, 1); K.caidos(t, -6.8, 4.8, 40, 2); K.caidos(t, 6.2, -4.3, 100, 1); K.caidos(t, 9.8, -2.2, 200, 0);
    // El patio de carga: más mesas, otro horno, género y carritos.
    K.mesaCocina(t, W + 1.8, -4.6, 90, 2.8, 0); K.mesaCocina(t, W + 1.8, 1.1, 90, 2.8, 2); K.carrito(t, W + 1.7, 4.3, 75, true); K.horno(t, W + 6, -2.4, 40, 0.95); K.barriles(t, W + 3.9, -5.8, 20); K.barriles(t, W + 2, 6.5, 70); K.cajaComida(t, W + 1.8, -1.8, 80, ['#d84838', '#8ac05c'], 2); K.cajaComida(t, W + 4.2, 1.2, 10, ['#e8c040', '#f08838'], 3); K.cajaComida(t, W + 4.4, 2.6, 30, ['#b85a90', '#8ac05c'], 2); K.sacosComida(t, W + 4, 4.6, 20); K.sacosComida(t, W + 3.7, -3.6, 60); K.carrito(t, W + 5, 6.3, 120);
    for (const [x, z] of [[W + 3.4, -1.2], [W + 3.2, 5.6]]) K.candelabro(t, x, z, 1.5, 3, '#ffb050');
    if (t.norte) { K.barriles(t, -8.6, -D - 1.6, 0); K.barriles(t, 8.6, -D - 1.6, 0); K.cajaComida(t, -4.6, -D - 1.5, 0, ['#6aa84c'], 4); K.cajaComida(t, 4.6, -D - 1.5, 0, ['#d84838'], 4); }
  }],
  // Riqueza y celebración: mesas servidas por tres lados y una chimenea que preside.
  banquet: ['castillo', (t) => {
    const { W, D } = t, fx = -W - 4.9, R1 = '#a02c48';
    K.chimenea(t, fx + 0.75, 0, 90); K.retrato(t, fx + 0.24, 2.5, 0, 90, 1.6, 1.15, 2);
    for (const s of [-1, 1]) { K.columna(t, fx + 0.65, s * 2.45, 3.7, 0.24, '#3c7c54'); K.retrato(t, fx + 0.24, 1.25, s * 3.6, 90, 1.05, 1.45, s > 0 ? 1 : 0); vidriera(t, fx + 0.3, 1.1, s * 5.3, 90, 1.3, 1.6); K.estandarte(t, fx + 0.3, s * 6.9, 90, 3.6, 1, 2.6, R1); K.candelabro(t, fx + 1.5, s * 2.9, 2, 5); arana(t, -W - 2.4, 3.2, s * 4.4, 1.15); }
    K.mesaReal(t, -W - 1.55, 0.6, 90, 11, 1, { ancho: 1 }); K.trono(t, -W - 1.6, -6.6, 0, 1.15);
    // Contra el muro norte, una mesa a cada lado, con guardias dorados junto a la reja y la galería de invitados encima.
    for (const s of [-1, 1]) { K.mesaReal(t, s * 8.2, -D + 0.85, 0, 5.4, 1, { desde: s > 0 ? 2 : 0 }); K.estatua(t, s * 3.6, -D + 0.6, 0, 2, 0.92); K.balcon(t, s * 8, 1.95, -D - 1.45, 0, 3, R1, 4); K.acebo(t, [s * 2.6, 1.9, -D - 0.2], [s * 7.2, 1.9, -D - 0.2], 0.22); K.acebo(t, [s * 7.2, 1.9, -D - 0.2], [s * 12, 1.9, -D - 0.2], 0.22); for (const x of [5.1, 11.4]) K.aplique(t, s * x, 1.05, -D - 0.24, 0); }
    // Junto a la balaustrada: candelabros y jarrones.
    for (const z of [-6.9, -2.3, 2.3, 6.9]) K.candelabro(t, -W + 0.5, z, 1.55); for (const z of [-4.6, 0, 4.6]) K.jarron(t, -W + 0.5, z, '#8a3048', '#ffe0a0', 0, 1.1);
    // La galería del este, con la mesa más larga de todas.
    K.mesaReal(t, W + 2.4, 0, 90, 13, 2, { ancho: 1, desde: 3 });
    for (const z of [-7, -2.4, 2.4, 7]) K.columna(t, W + 4.7, z, 3.2, 0.26, '#3c7c54'); for (const [a, b] of [[-7, -2.4], [-2.4, 2.4], [2.4, 7]]) K.acebo(t, [W + 4.7, 2.8, a], [W + 4.7, 2.8, b], 0.4);
    K.estatua(t, W + 5, -4.7, 20, 1); K.estatua(t, W + 5, 4.7, 20, 1); K.trono(t, W + 5.4, 0, 60, 1.1); K.naranjo(t, W + 1.2, 7.4, 1.4); K.naranjo(t, W + 1.2, -7.4, 1.4); for (const z of [-3.6, 3.6]) K.candelabro(t, W + 4.2, z, 1.9);
  }],
  // El gran final: medianoche, música y el Gran Reloj.
  newyear: ['castillo', (t) => {
    const { W, D } = t, fx = -W - 4.9, M = '#4a3a94';
    K.cortinaje(t, fx + 0.35, 2.4, 90, 5, 4.1, 0.2, M); K.granReloj(t, fx + 1, 2.4, 90); for (const z of [-7.3, -1.7]) K.cortinaje(t, fx + 0.35, z, 90, 1.3, 3.6, 0.4, M);
    for (const z of [-0.35, 5.1]) K.estatua(t, fx + 2.5, z, 80, 1, 0.95); arana(t, -W - 2.4, 3.3, -4.4, 1.25);
    // La orquesta, delante del órgano, y su director.
    [[-6.6, 1], [-5.4, 0], [-4.2, 2], [-3, 0], [-1.8, 1]].forEach(([z, i], n) => K.musico(t, fx + 2.45, z, 90 - (n - 2) * 8, i, 0.4, n % 2 ? '#6a2c50' : '#34305c')); K.musico(t, -W - 1.1, -4.2, 270, 3, 0, '#8a2c44'); torreCopas(t, -W - 1.3, -7);
    // Muro norte: columnas, cortinajes, mesitas de gala, estatuas con reloj y palcos con invitados.
    for (const s of [-1, 1]) {
      K.estatua(t, s * 3.5, -D + 0.6, 0, 0, 0.95); for (const x of [6.7, 9.9]) K.columna(t, s * x, -D + 0.35, 2.35, 0.19, '#c8963a'); for (const x of [5.2, 8.3, 11.2]) K.cortinaje(t, s * x, -D - 0.24, 0, 1.35, 1.6, 0.1, M);
      [5.2, 8.3, 11.2].forEach((x, i) => K.mesita(t, s * x, -D + 0.7, (i + (s > 0)) % 3, i === 1 ? '#a02c48' : M)); K.balcon(t, s * 8.2, 1.95, -D - 1.45, 0, 3, M, 4); K.acebo(t, [s * 6.7, 2, -D - 0.1], [s * 9.9, 2, -D - 0.1], 0.2, '#e8b84c');
    }
    for (const z of [-6.9, -3.5, 3.5, 6.9]) K.candelabro(t, -W + 0.5, z, 1.7); for (const z of [-1.4, 1.4]) K.jarron(t, -W + 0.5, z, '#4a3a94', '#e0c0ff', 0, 1.1);
    // La esfera del suelo reluce: cerco de luz dorada, corazón azul y el segundero, que corre.
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, x = Math.cos(a) * 5.15, z = Math.sin(a) * 5.15; t.h.en(x, z, 1.4, '#ffb840', 0.13); pon(t, x, z).l.cristal(0.1, 0.09, 0, 0.04, 0, '#ffe9a0'); }
    t.h.en(0, 0, 4.4, '#7a78ff', 0.2); for (const x of [-1, 1]) for (const z of [-1, 1]) t.h.en(x * (W - 2.7), z * (D - 2.3), 2.4, '#8a60ff', 0.24);
    movil(t, 0, 0.05, 0, (a) => a.caja(0.05, 0.012, 3.9, 0, 0, -1.6, LISO, '#ffe9a0').cil(0.16, 0.16, 0.02, 0, 0, 0, LISO, '#ffe9a0', 14).cristal(0.12, 0.05, 0, 0.01, -3.5, '#ffffff'), (m, s) => { m.rotation.y = -Math.floor(s) * (TAU / 60) - Math.min(1, (s % 1) * 6) * (TAU / 60); }, true);
    // Al este, el rincón del concierto: piano, arpa y chelo en su tarima, y mesas de cava.
    K.tarima(t, W + 3.7, -0.6, 90, 6.4, 4.4, M); K.piano(t, W + 3.7, -1.6, 35, 0.32); K.arpa(t, W + 4.4, 1.7, 40, 0.32, 1.05); K.musico(t, W + 2.6, 1.2, 60, 1, 0.32, '#6a2c50'); K.musico(t, W + 5, -3, 40, 0, 0.32);
    K.mesita(t, W + 1.8, 4.6, 2); torreCopas(t, W + 3.8, 4.6); K.mesita(t, W + 1.8, 6.8, 0, '#a02c48'); K.mesita(t, W + 1.8, -5.4, 1, '#a02c48'); K.mesita(t, W + 3.6, -6.6, 0);
    for (const z of [-4.2, 3.1]) K.candelabro(t, W + 1.1, z, 1.1, 5); for (const z of [-7, 7]) K.columna(t, W + 6.6, z, 3.4, 0.28, '#c8963a'); K.estatua(t, W + 6.8, 3, 50, 0, 1.15); K.estatua(t, W + 7, -4.6, 50, 0, 1.15);
  }],
};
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
export async function adornar(t) {
  const [zona, propio] = SALAS[t.tema] ?? [];
  if (!zona) return false;
  const q = { ...t, W: t.halfW, D: t.halfD, o: new Taller(materialArena()).aplazar(), l: new Taller(materialLuz()).aplazar(), h: new Halos() };
  ZONAS[zona](q);
  propio(q);
  await q.o.cocer(t.turno); await q.l.cocer(t.turno);
  t.add(q.o.malla());
  if (q.l.pos.length) { const m = q.l.malla(); m.castShadow = m.receiveShadow = false; m.userData.noMerge = true; t.add(m); }
  t.add(q.h.malla());
  return true;
}
// Una muestra del material de los charcos de luz, para compilarlo al abrir la pantalla.
export const muestraHalo = () => { const h = new Halos(); h.en(0, 0, 0.1, '#fff'); return h.malla(); };
