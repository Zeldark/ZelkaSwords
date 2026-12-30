// Suelos de las salas de jefe: un círculo pintado para cada uno (suelos.js). Nada de rojo vivo: avisa del peligro.
import { TAU } from './suelos.js';

const POLAR = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];
// Piedras en anillos desde r0 hasta R; `color(i, j, n)` elige la de cada una.
function anillos(p, r0, R, alto, ancho, color) {
  for (let r = r0, i = 0; r < R - 0.05; r += alto, i++) {
    const r1 = Math.min(R, r + alto), n = Math.max(6, Math.round((TAU * r) / ancho)), o = i % 2 ? 0.5 : 0;
    for (let j = 0; j < n; j++) p.arco(0, 0, r + 0.02, r1 - 0.03, ((j + o) / n) * TAU + 0.025 / r, ((j + 1 + o) / n) * TAU - 0.025 / r, color(i, j, n));
  }
}
// Grieta quebrada que sale del punto (x, z) hacia `a`; brilla si lleva `luz`.
function grieta(p, x, z, a, largo, color, luz) {
  const pts = [[x, z]];
  for (let l = 0; l < largo; l += 0.35) { a += (p.rand() - 0.5) * 1.1; x += Math.cos(a) * 0.35; z += Math.sin(a) * 0.35; pts.push([x, z]); }
  const linea = (c, w, s) => { c.strokeStyle = s; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.beginPath(); for (const [u, v] of pts) c.lineTo(u, v); c.stroke(); };
  if (luz) linea(p.g, 0.22, luz);
  linea(p.g, 0.07, color); linea(p.h, 0.08, '#101010');
  if (largo > 1.6) grieta(p, ...pts[pts.length >> 1], a + (p.rand() < 0.5 ? 1 : -1), largo * 0.45, color, luz);
}
const repartir = (p, n, r0, r1, fn) => { for (let i = 0; i < n; i++) { const a = p.rand() * TAU, r = Math.sqrt(r0 * r0 + p.rand() * (r1 * r1 - r0 * r0)); fn(...POLAR(a, r), a); } };
const estrella = (p, x, z, r, color, puntas = 5, dentro = 0.42) => p.piedra((c, m) => {
  for (let i = 0; i < puntas * 2; i++) { const q = (i % 2 ? r * dentro : r) - m, a = (i / (puntas * 2)) * TAU - TAU / 4; c.lineTo(x + Math.cos(a) * q, z + Math.sin(a) * q); }
  c.closePath();
}, color);

// El emblema del Portero: una calavera entre dos llaves, en mosaico gastado. Se lee del derecho desde la cámara.
function emblemaPortero(p) {
  const Q = Math.SQRT1_2, en = (u, v) => [(u - v) * Q, (-u - v) * Q];   // u: derecha de la pantalla; v: arriba
  const poli = (pts, color) => p.piedra((c) => { for (const [u, v] of pts) c.lineTo(...en(u, v)); c.closePath(); }, color);
  const ovalo = (u, v, a, b, color) => p.piedra((c, m) => c.ellipse(...en(u, v), Math.max(0.02, a - m), Math.max(0.02, b - m), -TAU / 8, 0, TAU), color);
  p.piedra((c, m) => c.arc(0, 0, 3.95 - m, 0, TAU), '#3d2e34');
  for (let j = 0; j < 36; j++) p.arco(0, 0, 3.45, 3.9, (j / 36) * TAU + 0.012, ((j + 1) / 36) * TAU - 0.012, j % 3 ? '#6b575c' : '#96796a');
  for (let j = 0; j < 12; j++) { const [x, z] = POLAR(((j + 0.5) / 12) * TAU, 3.05); p.piedra((c, m) => c.arc(x, z, 0.13 - m * 0.5, 0, TAU), '#a0826c'); }
  const LLAVE = '#8f7350';
  for (const s of [-1, 1]) {   // llaves cruzadas por detrás
    const d = [s * 0.62, 0.78], n = [-d[1] * 0.12, d[0] * 0.12], a = (k, q = 1) => [d[0] * k + n[0] * q, d[1] * k + n[1] * q];
    poli([a(-2.6), a(2.1), a(2.1, -1), a(-2.6, -1)], LLAVE);
    for (const k of [-2.5, -2.05]) poli([a(k, s), a(k + 0.26, s), a(k + 0.26, s * 5), a(k, s * 5)], LLAVE);
    const [u, v] = a(2.45, 0); ovalo(u, v, 0.46, 0.46, LLAVE); ovalo(u, v, 0.22, 0.22, '#3d2e34');
  }
  const H = '#b09c88', N = '#2c1f26';
  ovalo(0, 0.55, 1.28, 1.35, H); poli([[-0.78, -0.4], [0.78, -0.4], [0.66, -1.65], [-0.66, -1.65]], H);
  for (const s of [-1, 1]) { ovalo(s * 0.52, 0.38, 0.36, 0.46, N); ovalo(s * 0.95, -0.3, 0.3, 0.32, H); }
  poli([[0, 0], [0.2, -0.46], [-0.2, -0.46]], N);
  for (let i = -2; i <= 2; i++) poli([[i * 0.24 - 0.025, -0.95], [i * 0.24 + 0.025, -0.95], [i * 0.24 + 0.025, -1.6], [i * 0.24 - 0.025, -1.6]], N);
}
// La orilla de la arena del Champiñón: cuánto sobresale del círculo en cada ángulo (0 junto a los puentes).
// Solo es aspecto: se sigue peleando dentro del círculo, y en lo que sobra crecen musgo y setas.
export function orla(a) {
  const puerta = Math.min(1, Math.max(0, (Math.acos(Math.min(1, Math.abs(Math.sin(a)))) - 0.26) / 0.24));
  return puerta * Math.min(1.3, Math.max(0.1, 0.62 + 0.42 * Math.sin(a * 3 + 1) + 0.28 * Math.sin(a * 5 + 2.2) + 0.16 * Math.sin(a * 9)));
}
// La del Yeti: nieve y hielo sobresaliendo a trozos, más quebrada.
export const orlaNieve = (a) => (orla(a) > 0.01 ? Math.min(1, (Math.acos(Math.min(1, Math.abs(Math.sin(a)))) - 0.26) / 0.24) : 0) * Math.min(1.15, Math.max(0.05, 0.5 + 0.35 * Math.sin(a * 2 + 0.6) + 0.28 * Math.sin(a * 5) + 0.16 * Math.sin(a * 11)));
// La de Belcebú: plaza alargada hacia los lados de la pantalla.
export const orlaFeria = (a) => Math.min(1, Math.max(0, (Math.acos(Math.min(1, Math.abs(Math.sin(a)))) - 0.24) / 0.3)) * 1.35 * Math.abs(Math.cos(a + TAU / 8)) ** 2.2;
// Raíces que entran en esa arena: [ángulo en grados, tamaño]. Las usan el suelo y el decorado.
export const RAICES = [[-163, 1.2], [-148, 0.8], [-118, 1], [-60, 1], [-40, 1.25], [-22, 0.8], [6, 1], [30, 0.8], [60, 0.7], [120, 0.7], [142, 1], [172, 1.1]];
// Una raíz pintada: entra desde el radio r0 serpenteando y se va afinando.
function raiz(p, a, r0, largo, ancho, rama = true) {
  let [x, z] = POLAR(a, r0), d = a + Math.PI; const pts = [[x, z]], n = Math.round(largo / 0.22);
  for (let i = 0; i < n; i++) { d += (p.rand() - 0.5) * 0.55 + Math.sin(i * 0.7 + a * 5) * 0.12; x += Math.cos(d) * 0.22; z += Math.sin(d) * 0.22; pts.push([x, z]); }
  const pasa = (c, k, dx, estilo) => { c.strokeStyle = estilo; c.lineCap = 'round'; for (let i = 1; i < pts.length; i++) { c.lineWidth = Math.max(0.03, ancho * 2 * k * (1 - i / pts.length)); c.beginPath(); c.moveTo(pts[i - 1][0] + dx, pts[i - 1][1] + dx); c.lineTo(pts[i][0] + dx, pts[i][1] + dx); c.stroke(); } };
  pasa(p.g, 1.35, 0.05, 'rgba(24,20,12,0.4)'); pasa(p.g, 1, 0, '#6e5038'); pasa(p.g, 0.4, -0.03, '#93704c'); pasa(p.h, 1, 0, '#909090'); pasa(p.h, 0.5, 0, '#d0d0d0');
  if (rama) { const [u, v] = pts[Math.floor(n * 0.4)]; raiz(p, Math.atan2(v, u) + (p.rand() < 0.5 ? 0.12 : -0.12), Math.hypot(u, v), largo * 0.5, ancho * 0.55, false); }
}
const DIBUJOS = [
  (p, R) => {   // Huesitos: basalto agrietado con brasas por debajo
    anillos(p, 0.6, R, 0.82, 1.25, (i) => (i % 5 === 4 ? p.pick(['#8c6f62', '#96786a']) : p.pick(['#665057', '#5b474e', '#705a5e', '#614c50'])));
    // Quemaduras de otras peleas, y el centro más oscuro que el borde.
    repartir(p, 13, 4.4, R - 1.2, (x, z) => { p.mancha(x, z, 0.7 + p.rand() * 0.9, '14,8,10', 0.6); p.mancha(x + 0.5, z + 0.3, 0.5, '14,8,10', 0.5); });
    p.mancha(0, 0, R * 0.8, '12,6,12', 0.42);
    emblemaPortero(p);
    // Las grietas con brasas, solo cerca del borde.
    for (let i = 0; i < 24; i++) { const a = ((i + p.rand() * 0.7) / 24) * TAU, [x, z] = POLAR(a, R - 0.15); grieta(p, x, z, a + Math.PI + (p.rand() - 0.5), 0.9 + p.rand() * 1.5, '#ffb648', 'rgba(255,120,30,0.3)'); }
    for (let i = 0; i < 40; i++) p.mancha(...POLAR((i / 40) * TAU, R - 0.3), 1.3, '255,170,90', 0.07);
  },
  (p, R) => {   // Rey Champiñón: un claro del bosque, con todo creciendo desde la orilla hacia dentro
    const { g } = p, borde = R + 1.4;
    repartir(p, 230, 0, borde, (x, z) => p.mancha(x, z, 0.7 + p.rand() * 1.2, p.pick(['112,146,62', '70,98,44', '134,160,78', '92,82,52']), 0.4));
    repartir(p, 60, R * 0.72, borde, (x, z) => p.mancha(x, z, 0.8 + p.rand() * 0.8, '52,84,34', 0.5));
    // El claro del centro: tierra pisada y losas gastadas, con el contorno desigual. Limpio, para la pelea.
    for (let i = 0; i < 70; i++) { const a = p.rand() * TAU, r = p.rand() * 4.4 * (1 + 0.12 * Math.sin(a * 3 + 1)); p.mancha(...POLAR(a, r), 1.3, '150,140,92', 0.16); }
    const losa = (x, z, r, color) => { const o = p.rand() * 9; p.piedra((c, m) => { for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, q = (r - m) * (0.85 + 0.15 * Math.sin(a * 3 + o)); c.lineTo(x + Math.cos(a) * q, z + Math.sin(a) * q); } c.closePath(); }, color); };
    for (let r = 0.1, k = 0; r < 4.7; r += 0.92, k++) { const n = Math.max(1, Math.round((TAU * r) / 1.05)); for (let i = 0; i < n; i++) { const a = ((i + k * 0.4) / n) * TAU, q = r * (1 + 0.1 * Math.sin(a * 3 + 1)); if (k < 4 || p.rand() < 0.55) losa(...POLAR(a, q), 0.44 + p.rand() * 0.08, p.pick(['#8b9270', '#7d8566', '#969b78', '#868c68'])); } }
    repartir(p, 26, 5.6, R - 0.4, (x, z) => losa(x, z, 0.3 + p.rand() * 0.35, p.pick(['#7f8864', '#727c58'])));
    // Zonas húmedas y alguna charca verdosa.
    for (const [gr, r, q] of [[-150, 7.6, 1.05], [-15, 8, 0.9], [118, 7.4, 0.8], [38, 8.4, 1.1], [-55, 8.6, 0.6]]) { const [x, z] = POLAR((gr * TAU) / 360, r); p.mancha(x, z, q * 2, '30,52,30', 0.55); p.charco(x, z, q, '46,92,96', '200,250,220'); }
    // Manchas de esporas: polvo claro alrededor de un punto.
    for (const [gr, r] of [[-120, 6.4], [-35, 6.2], [160, 6.6], [75, 6.8], [10, 6.1], [-172, 8.8]]) {
      const [x, z] = POLAR((gr * TAU) / 360, r), c = p.pick(['214,196,110', '176,140,206', '190,226,120']);
      p.mancha(x, z, 1.2, c, 0.3);
      for (let i = 0; i < 34; i++) { const a = p.rand() * TAU, q = 1.25 * Math.sqrt(p.rand()); g.fillStyle = `rgba(${c},0.75)`; g.beginPath(); g.arc(x + Math.cos(a) * q, z + Math.sin(a) * q, 0.025 + p.rand() * 0.035, 0, TAU); g.fill(); }
    }
    repartir(p, 520, 4.4, borde, (x, z, a) => { g.strokeStyle = p.pick(['#8fae4c', '#6f9140', '#a9c45e']); g.lineWidth = 0.035; g.beginPath(); g.moveTo(x, z); g.lineTo(x + Math.cos(a) * 0.1, z - 0.24); g.stroke(); });
    p.sueltos(150, ['#b8863c', '#8a6a34', '#a8a04a', '#6f8a3c'], 0.2, (x, z) => Math.hypot(x, z) > 4.8);
    // Las raíces que entran desde la orilla (las de bulto están en champinon.js).
    for (const [gr, k] of RAICES) raiz(p, (gr * TAU) / 360, R + 0.5, 2.2 + k * 2.2, 0.2 * k);
    // Hongos pequeños pintados, en corros sueltos.
    for (let i = 0; i < 15; i++) {
      const [x, z] = POLAR((i / 15) * TAU + p.rand() * 0.3, 5.7 + p.rand() * 4), c = p.pick(['#e8b060', '#c89ad8', '#e6d6a8']);
      for (let j = 0; j < 4; j++) { const u = x + Math.cos(j * 2.2) * 0.3, v = z + Math.sin(j * 2.2) * 0.26, q = 0.1 + p.rand() * 0.08; p.piedra((d, m) => d.arc(u, v, Math.max(0.02, q - m), 0, TAU), c); g.fillStyle = 'rgba(255,250,230,0.85)'; g.beginPath(); g.arc(u - q * 0.3, v - q * 0.3, q * 0.24, 0, TAU); g.fill(); }
    }
  },
  (p, R) => {   // Archimaga: observatorio ritual, con las doce horas en fases de la luna
    const { g } = p, disco = (x, z, r, c) => p.piedra((d, m) => d.arc(x, z, Math.max(0.02, r - m), 0, TAU), c);
    anillos(p, 5.9, R, 0.82, 1.15, (i) => (i % 3 === 2 ? p.pick(['#5d5a96', '#66619f']) : p.pick(['#4b4680', '#534c8a', '#474479', '#5a4f8c'])));
    for (let i = 0; i < 9; i++) { const [x, z] = POLAR((i / 9) * TAU, R * 0.8); p.mancha(x, z, 2.6, i % 2 ? '70,110,190' : '120,60,180', 0.22); }
    // Tarima del centro: un escalón claro alrededor y, dentro, el cielo de noche.
    p.mancha(0, 0, 6.9, '10,6,24', 0.55);
    for (let j = 0; j < 36; j++) p.arco(0, 0, 5.15, 5.95, (j / 36) * TAU + 0.01, ((j + 1) / 36) * TAU - 0.01, j % 3 ? '#8a80b4' : '#a99cd0');
    disco(0, 0, 5.12, '#d0a650'); disco(0, 0, 5, '#2b2858');
    anillos(p, 1.5, 4.95, 0.86, 1.3, () => p.pick(['#36326a', '#3d3874', '#322f63', '#403a78']));
    for (const [x, z, r, c] of [[-2, 1, 2.6, '90,120,220'], [1.8, -1.6, 2.4, '160,80,220'], [1, 2.4, 1.8, '90,120,220']]) p.mancha(x, z, r, c, 0.28);
    // La gran estrella de ocho puntas, y constelaciones a su alrededor.
    estrella(p, 0, 0, 3.7, '#7f74b8', 8, 0.52); estrella(p, 0, 0, 2.5, '#b9a2dc', 8, 0.5); disco(0, 0, 1.15, '#d0a650'); disco(0, 0, 1.02, '#2b2858');
    g.fillStyle = '#efe6c4'; g.beginPath(); g.arc(0, 0, 0.78, 0, TAU); g.fill(); g.fillStyle = '#2b2858'; g.beginPath(); g.arc(0.3, -0.3, 0.66, 0, TAU); g.fill();
    for (let i = 0; i < 6; i++) {
      const pts = [0, 1, 2, 3].map((j) => POLAR((i / 6) * TAU + j * 0.2 + 0.1, 4.1 + (j % 2) * 0.55));
      g.strokeStyle = 'rgba(200,215,255,0.55)'; g.lineWidth = 0.035; g.beginPath(); for (const q of pts) g.lineTo(...q); g.stroke();
      for (const [x, z] of pts) { g.fillStyle = '#eef2ff'; g.beginPath(); g.arc(x, z, 0.075, 0, TAU); g.fill(); }
    }
    // Doce medallones: cada hora, una fase de la luna. Entre ellos, estrellas doradas.
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU, [x, z] = POLAR(a, 8), f = i / 12, r = 0.68;
      disco(x, z, 1.02, '#d0a650'); disco(x, z, 0.92, '#262350');
      // Parte iluminada: medio disco y media elipse, que crece y mengua.
      g.save(); g.translate(x, z); g.rotate(-TAU / 8); g.fillStyle = '#454080'; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
      const lado = f <= 0.5 ? 1 : -1, k = Math.cos(f * TAU); g.fillStyle = '#f4ecca'; g.beginPath(); g.arc(0, 0, r, -TAU / 4, TAU / 4, lado < 0); g.ellipse(0, 0, Math.abs(k) * r, r, 0, TAU / 4, -TAU / 4, (k > 0) === (lado > 0)); g.fill(); g.restore();
      const [u, v] = POLAR(a + TAU / 24, 8); estrella(p, u, v, 0.5, '#d9bd6c', 4, 0.36); const [q, w] = POLAR(a + TAU / 24, 9.6); disco(q, w, 0.12, '#cfc4ea');
    }
    // Grietas con energía violeta, desde la orilla.
    for (let i = 0; i < 17; i++) { const a = ((i + p.rand() * 0.7) / 17) * TAU, [x, z] = POLAR(a, R - 0.15); grieta(p, x, z, a + Math.PI + (p.rand() - 0.5), 0.9 + p.rand() * 1.3, '#e2b8ff', 'rgba(150,80,255,0.35)'); }
    repartir(p, 130, 1.6, R, (x, z) => { g.fillStyle = p.pick(['rgba(255,240,190,0.7)', 'rgba(200,215,255,0.7)', 'rgba(220,190,255,0.7)']); g.beginPath(); g.arc(x, z, 0.02 + p.rand() * 0.03, 0, TAU); g.fill(); });
  },
  (p, R) => {   // Yeti: hielo aporreado, con sus huellas y la nieve entrando por la orilla
    const { g } = p, borde = R + 1.3;
    repartir(p, 110, 0, borde, (x, z) => p.mancha(x, z, 1 + p.rand() * 1.8, p.pick(['150,196,222', '80,132,176', '196,226,240', '104,156,194']), 0.34));
    for (let i = 0; i < 20; i++) { g.strokeStyle = 'rgba(235,248,255,0.22)'; g.lineWidth = 0.05 + p.rand() * 0.12; const a = p.rand() * TAU, b = a + 1.6 + p.rand() * 1.6; g.beginPath(); g.moveTo(...POLAR(a, borde)); g.quadraticCurveTo(p.rand() * 6 - 3, p.rand() * 6 - 3, ...POLAR(b, borde)); g.stroke(); }
    // Placas de hielo rotas, con distinto tono.
    repartir(p, 22, 2.6, R - 1, (x, z, a) => { const n = 5 + Math.floor(p.rand() * 2), r = 0.8 + p.rand() * 0.8, o = p.rand() * 6; p.piedra((c, m) => { for (let i = 0; i < n; i++) { const q = o + (i / n) * TAU, k = (r - m) * (0.75 + 0.25 * Math.sin(i * 2.3 + o)); c.lineTo(x + Math.cos(q) * k, z + Math.sin(q) * k); } c.closePath(); }, p.pick(['#8fb6cc', '#a2c6d8', '#86aec8'])); });
    repartir(p, 9, 1, R * 0.9, (x, z, a) => grieta(p, x, z, a, 2 + p.rand() * 2.6, '#e4f5ff', 'rgba(50,104,150,0.4)'));
    // Puñetazos: hielo hundido, con las grietas saliendo del golpe.
    for (const [gr, r, k] of [[-20, 5.6, 1.15], [152, 6.2, 1], [66, 6.6, 0.8], [-100, 6.8, 0.75]]) {
      const [x, z] = POLAR((gr * TAU) / 360, r); p.mancha(x, z, 2.1 * k, '30,74,116', 0.6);
      for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + p.rand() * 0.3; grieta(p, x + Math.cos(a) * 0.55 * k, z + Math.sin(a) * 0.55 * k, a, (1 + p.rand() * 1.1) * k, '#eefaff', 'rgba(36,86,130,0.5)'); }
      for (let i = 0; i < 7; i++) { const a0 = (i / 7) * TAU; p.arco(x, z, 0.42 * k, 0.95 * k, a0 + 0.06, a0 + 0.8, p.pick(['#7ba6c2', '#90b8ce'])); }
      p.piedra((c, m) => c.arc(x, z, 0.4 * k - m, 0, TAU), '#4f80a4');
    }
    // Zarpazos.
    for (const [gr, r, d] of [[-62, 7, 0.4], [118, 4.6, 1.9]]) { const [x, z] = POLAR((gr * TAU) / 360, r); for (let i = -1; i <= 1; i++) { const u = x - Math.sin(d) * i * 0.3, v = z + Math.cos(d) * i * 0.3; for (const [c, w, e] of [[g, 0.16, 'rgba(36,80,122,0.75)'], [g, 0.05, '#eaf8ff'], [p.h, 0.12, '#181818']]) { c.strokeStyle = e; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(u - Math.cos(d), v - Math.sin(d)); c.quadraticCurveTo(u - Math.sin(d) * 0.15, v + Math.cos(d) * 0.15, u + Math.cos(d), v + Math.sin(d)); c.stroke(); } } }
    // Nieve que entra desde la orilla, con el contorno a su aire.
    for (let i = 0; i < 200; i++) { const a = (i / 200) * TAU, hondo = 0.7 + 0.55 * Math.sin(a * 4 + 0.7) + 0.4 * Math.sin(a * 7 + 2); const [x, z] = POLAR(a, borde - 0.6 - p.rand() * Math.max(0.3, hondo) * 1.5); p.mancha(x, z, 0.9 + p.rand() * 0.8, '232,243,250', 0.7); }
    repartir(p, 14, 3.5, R - 1.5, (x, z) => { p.mancha(x, z, 0.9 + p.rand(), '232,243,250', 0.5); p.mancha(x + 0.7, z + 0.2, 0.7, '232,243,250', 0.5); });
    // El rastro del Yeti: sale de la cueva (arriba), cruza la arena y se va por la derecha; otro vuelve por la izquierda.
    const paso = (x, z, d, s) => {   // pisada que mira hacia el ángulo d
      const en = (a, b) => [x + (Math.cos(d) * a - Math.sin(d) * b) * s, z + (Math.sin(d) * a + Math.cos(d) * b) * s];
      const ovalo = (a, b, u, v) => { const [q, w] = en(a, b); for (const [c, k, e] of [[g, 1.2, 'rgba(240,250,255,0.55)'], [g, 1, 'rgba(48,96,140,0.72)'], [p.h, 1, '#202020']]) { c.fillStyle = e; c.beginPath(); c.ellipse(q, w, u * s * k, v * s * k, d, 0, TAU); c.fill(); } };
      ovalo(0, 0, 0.58, 0.4); for (let i = 0; i < 4; i++) ovalo(0.8 - Math.abs(i - 1.5) * 0.1, -0.4 + i * 0.27, 0.17, 0.12);
    };
    const rastro = (pts, s) => { let lado = 1; for (let i = 0; i + 1 < pts.length; i++) { const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], d = Math.atan2(z1 - z0, x1 - x0), n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.75)); for (let j = 0; j < n; j++, lado *= -1) paso(x0 + ((x1 - x0) * j) / n - Math.sin(d) * lado * 0.62, z0 + ((z1 - z0) * j) / n + Math.cos(d) * lado * 0.62, d, 0.95); } };
    rastro([POLAR(-TAU * 3 / 8, 9.4), [-1.4, -1.8], [2.8, -0.6], POLAR(0.12, 10.2)]); rastro([POLAR(TAU * 0.46, 9.8), [-5.2, -1.4], POLAR(-TAU * 0.41, 9)]);
  },
  (p, R) => {   // Belcebú: pista de baile de verbena, con la fiesta por los suelos (las luces van en belcebu.js)
    const { g } = p, borde = R + 1.5, L = 1.5, C = ['#7c3f72', '#3f5f8e', '#4f7a58', '#6a4c94', '#8a6a48'];
    for (let i = -9; i < 9; i++) for (let j = -9; j < 9; j++) { const x = i * L, z = j * L, d = Math.hypot(x + L / 2, z + L / 2); if (d < 9.7) p.losa(x + 0.04, z + 0.04, L - 0.08, L - 0.08, C[(((i * 2 + j * 3) % 5) + 5) % 5], 0.07); }
    // Alrededor, la plaza: adoquín claro con cenefa.
    for (const c of [p.g, p.h]) { c.save(); c.beginPath(); c.arc(0, 0, borde + 1, 0, TAU); c.arc(0, 0, 9.05, 0, TAU, true); c.clip(); c.fillStyle = c === g ? '#4a3654' : '#303030'; c.fillRect(-borde - 1, -borde - 1, 2 * borde + 2, 2 * borde + 2); c.restore(); }
    anillos(p, 9.1, 9.75, 0.62, 0.8, (i, j) => (j % 2 ? '#d8b860' : '#3a2848')); anillos(p, 9.8, borde, 0.62, 0.95, () => p.pick(['#8a6c94', '#7c6088', '#94769c']));
    // Emblema: una estrella con cuernos y tridente.
    p.piedra((c, m) => c.arc(0, 0, 2.75 - m, 0, TAU), '#d8b860'); p.piedra((c, m) => c.arc(0, 0, 2.6 - m, 0, TAU), '#4a2458');
    { const Q = Math.SQRT1_2, en = (u, v) => [(u - v) * Q, (-u - v) * Q], poli = (pts, c) => p.piedra((d) => { for (const [u, v] of pts) d.lineTo(...en(u, v)); d.closePath(); }, c);
      const pts = []; for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + TAU / 4, q = i % 2 ? 0.85 : 1.85; pts.push([Math.cos(a) * q, Math.sin(a) * q - 0.15]); } poli(pts, '#e0689c');
      for (const s of [-1, 1]) { poli([[s * 0.5, 0.75], [s * 1.25, 1.15], [s * 1.4, 1.95], [s * 0.95, 1.5], [s * 0.4, 1.2]], '#e8d2a0'); poli([[s * 0.2, 0.05], [s * 0.7, 0.3], [s * 0.6, -0.12]], '#3a1c46'); }
      poli([[-0.5, -0.45], [0, -0.68], [0.5, -0.45], [0.25, -0.85], [-0.25, -0.85]], '#3a1c46'); }
    repartir(p, 14, 3.2, R - 0.6, (x, z) => { const c = p.pick(['90,24,70', '50,30,80', '150,110,50']); p.mancha(x, z, 0.6 + p.rand() * 0.7, c, 0.6); p.mancha(x + 0.5, z + 0.35, 0.28, c, 0.6); });   // bebida derramada
    p.sueltos(620, ['#ffe08a', '#ff8ac8', '#8adcff', '#fff4e0', '#a8f090'], 0.13);
    const linea = (pts, w, s) => { g.strokeStyle = s; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); for (const q of pts) g.lineTo(...q); g.stroke(); };
    repartir(p, 24, 3, borde - 0.6, (x, z, a) => { const c = p.pick(['#ffd860', '#ff80c0', '#80d8ff', '#a0ee88']), pts = []; for (let i = 0; i < 26; i++) { const u = i * 0.07; pts.push([x + Math.cos(a) * u + Math.sin(i * 0.9) * 0.14, z + Math.sin(a) * u + Math.cos(i * 0.9) * 0.14]); } linea(pts.map(([u, v]) => [u + 0.03, v + 0.04]), 0.07, 'rgba(20,8,30,0.45)'); linea(pts, 0.06, c); });   // serpentinas
    repartir(p, 22, 3.4, borde - 0.5, (x, z, a) => {   // vasos, gorros y matasuegras
      const k = p.rand();
      if (k < 0.45) { p.piedra((c, m) => c.arc(x, z, 0.17 - m * 0.6, 0, TAU), p.pick(['#f4e8f0', '#ff9ac8', '#9adcff'])); g.fillStyle = 'rgba(70,20,60,0.7)'; g.beginPath(); g.arc(x, z, 0.1, 0, TAU); g.fill(); }
      else if (k < 0.75) { const [u, v] = [Math.cos(a), Math.sin(a)]; p.piedra((c) => { c.moveTo(x + u * 0.5, z + v * 0.5); c.lineTo(x - v * 0.24, z + u * 0.24); c.lineTo(x + v * 0.24, z - u * 0.24); c.closePath(); }, p.pick(['#ffd24a', '#6ac8f0', '#b080f0'])); }
      else p.losa(x, z, 0.34, 0.26, '#d8b080', 0.03);
    });
  },
  (p, R) => {   // Tragauvas: la tapa de una barrica gigante, con mosto derramado
    const { g } = p;
    p.tarima(-R, -R, 2 * R, 2 * R, ['#94694a', '#8a6043', '#9f7452', '#805a3e'], 0.86);
    for (const r of [R - 0.35, R * 0.62]) for (const [w, s] of [[0.42, '#3b3236'], [0.3, '#6d6266'], [0.06, '#a2979a']]) { g.strokeStyle = s; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); }
    for (let i = 0; i < 28; i++) { const [x, z] = POLAR((i / 28) * TAU, R - 0.35); p.piedra((c, m) => c.arc(x, z, 0.1 - m * 0.5, 0, TAU), '#b7abad'); }
    repartir(p, 12, 2, R - 1, (x, z) => { p.mancha(x, z, 0.8 + p.rand() * 0.8, '92,28,84', 0.6); p.mancha(x + 0.6, z + 0.5, 0.35, '92,28,84', 0.6); });
    repartir(p, 40, 2, R - 0.7, (x, z) => p.piedra((c, m) => c.arc(x, z, 0.12 - m * 0.4, 0, TAU), p.pick(['#7b4a92', '#8f5aa4', '#8fa850'])));
  },
  (p, R) => {   // El Último Hueso: el reloj de la Puerta del Sol, a punto de dar las doce
    const { g } = p;
    anillos(p, 0.7, 6.2, 0.78, 1.15, (i, j) => ((i + j) % 2 ? p.pick(['#4d4256', '#463c50']) : p.pick(['#6a5d70', '#62566a'])));
    anillos(p, 6.2, 8.1, 1.9, 3.3, (i, j) => (j % 2 ? '#c7b483' : '#d2c092'));
    anillos(p, 8.1, R, R - 8.1, 0.95, (i, j) => (j % 2 ? '#4d4256' : '#a98d4e'));
    const N = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    g.fillStyle = '#33283c'; g.textAlign = 'center'; g.textBaseline = 'middle';
    // Las letras se pintan en píxeles: con la escala del mundo saldrían a tamaño 1.
    N.forEach((t, i) => { const [x, z] = POLAR((i / 12) * TAU - TAU * 3 / 8, 7.15); g.save(); g.translate(x, z); g.rotate(-TAU / 8); g.scale(0.02, 0.02); g.font = 'bold 44px Georgia, serif'; g.fillText(t, 0, 0); g.restore(); });
    for (const [a, l, w] of [[-TAU * 3 / 8 - 0.09, 5.9, 0.3], [-TAU * 3 / 8 - 0.02, 4, 0.42]]) p.piedra((c, m) => {
      const [x, z] = POLAR(a, l - m), [u, v] = POLAR(a + TAU / 4, w / 2 - m * 0.5), [q, s] = POLAR(a, l * 0.8);
      c.moveTo(-u, -v); c.lineTo(q - u * 1.6, s - v * 1.6); c.lineTo(x, z); c.lineTo(q + u * 1.6, s + v * 1.6); c.lineTo(u, v); c.closePath();
    }, '#d9bd6c');
    p.piedra((c, m) => c.arc(0, 0, 0.55 - m, 0, TAU), '#d9bd6c');
  },
];

// Pinta el círculo de radio R del jefe número `n` (el mismo orden que BOSS_LOOKS en scene.js).
export function pintarJefe(p, R, n, fondo) {
  const fuera = { 1: orla, 3: orlaNieve, 4: orlaFeria }[n] ?? (() => 0);
  for (const c of [p.g, p.h]) { c.save(); c.beginPath(); for (let i = 0; i < 240; i++) { const a = (i / 240) * TAU; c.lineTo(...POLAR(a, R + 0.05 + fuera(a))); } c.closePath(); c.clip(); }
  p.fondo(-R - 2, -R - 2, 2 * R + 4, 2 * R + 4, fondo);
  DIBUJOS[n](p, R);
  for (let i = 0; i < 26; i++) p.mancha(...POLAR(p.rand() * TAU, p.rand() * R), 1 + p.rand() * 2, p.pick(['24,14,30', '255,236,210']), 0.12);
  // El borde se oscurece un poco, junto al foso.
  for (let i = 0; i < 60; i++) p.mancha(...POLAR((i / 60) * TAU, R + fuera((i / 60) * TAU)), 1.1, '20,10,24', 0.22);
  p.grano();
  for (const c of [p.g, p.h]) c.restore();
}
