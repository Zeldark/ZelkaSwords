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

const DIBUJOS = [
  (p, R) => {   // Huesitos: basalto agrietado con brasas por debajo
    anillos(p, 0.6, R, 0.82, 1.25, (i) => (i % 5 === 4 ? p.pick(['#8c6f62', '#96786a']) : p.pick(['#665057', '#5b474e', '#705a5e', '#614c50'])));
    p.piedra((c, m) => c.arc(0, 0, 0.57 - m, 0, TAU), '#8c6f62');
    repartir(p, 15, R * 0.55, R * 0.95, (x, z, a) => grieta(p, x, z, a, 1.4 + p.rand() * 1.4, '#ffb648', 'rgba(255,120,30,0.28)'));
  },
  (p, R) => {   // Rey Champiñón: hierba húmeda, losas con musgo y corros de setas
    repartir(p, 170, 0, R, (x, z) => p.mancha(x, z, 0.7 + p.rand() * 1.1, p.pick(['112,146,62', '70,98,44', '140,168,80', '92,82,52']), 0.4));
    repartir(p, 46, 0.6, R - 0.8, (x, z) => {
      const r = 0.35 + p.rand() * 0.4, o = p.rand() * 9;
      p.piedra((c, m) => { for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, q = (r - m) * (0.85 + 0.15 * Math.sin(a * 3 + o)); c.lineTo(x + Math.cos(a) * q, z + Math.sin(a) * q); } c.closePath(); }, p.pick(['#8b9270', '#7d8566', '#969b78']));
    });
    for (const [r, n] of [[3.2, 20], [7.6, 44]]) for (let i = 0; i < n; i++) {
      const [x, z] = POLAR((i / n) * TAU + p.rand() * 0.1, r + (p.rand() - 0.5) * 0.35), q = 0.13 + p.rand() * 0.1;
      p.piedra((c, m) => c.arc(x, z, Math.max(0.02, q - m), 0, TAU), p.pick(['#e6d6a8', '#d9b96a', '#cfe0a0']));
    }
    repartir(p, 420, 0, R, (x, z, a) => { const g = p.g; g.strokeStyle = p.pick(['#8fae4c', '#6f9140', '#a9c45e']); g.lineWidth = 0.035; g.beginPath(); g.moveTo(x, z); g.lineTo(x + Math.cos(a) * 0.1, z - 0.24); g.stroke(); });
  },
  (p, R) => {   // Archimaga: mosaico violeta con fases de la luna y estrellas
    anillos(p, 0.8, R, 0.7, 0.95, (i) => (i % 4 === 3 ? p.pick(['#a896c8', '#b4a4d2']) : p.pick(['#655784', '#5c4f79', '#6f608f'])));
    p.piedra((c, m) => c.arc(0, 0, 0.77 - m, 0, TAU), '#b4a4d2');
    for (let i = 0; i < 8; i++) {
      const [x, z] = POLAR((i / 8) * TAU, 7.1);
      p.piedra((c, m) => c.arc(x, z, 0.72 - m, 0, TAU), '#3d3360');
      const { g } = p; g.save(); g.beginPath(); g.arc(x, z, 0.52, 0, TAU); g.clip(); g.fillStyle = '#efe6c4'; g.fillRect(x - 1, z - 1, 2, 2);
      g.fillStyle = '#3d3360'; g.beginPath(); g.arc(x + (i - 4) * 0.27, z, 0.54, 0, TAU); if (i !== 0) g.fill(); g.restore();
      const [u, v] = POLAR(((i + 0.5) / 8) * TAU, 7.1); estrella(p, u, v, 0.36, '#d8c88e');
    }
  },
  (p, R) => {   // Yeti: hielo con vetas, grietas y nieve en la orilla
    const { g } = p;
    repartir(p, 90, 0, R, (x, z) => p.mancha(x, z, 1 + p.rand() * 1.8, p.pick(['150,196,222', '96,150,190', '206,232,244', '120,172,206']), 0.32));
    for (let i = 0; i < 26; i++) { g.strokeStyle = 'rgba(235,248,255,0.28)'; g.lineWidth = 0.05 + p.rand() * 0.12; const a = p.rand() * TAU, b = a + 1.6 + p.rand() * 1.6; g.beginPath(); g.moveTo(...POLAR(a, R)); g.quadraticCurveTo(p.rand() * 6 - 3, p.rand() * 6 - 3, ...POLAR(b, R)); g.stroke(); }
    repartir(p, 13, 0.5, R * 0.9, (x, z, a) => grieta(p, x, z, a, 2 + p.rand() * 2.4, '#e4f5ff', 'rgba(60,120,170,0.35)'));
    for (let i = 0; i < 90; i++) { const [x, z] = POLAR((i / 90) * TAU, R - p.rand() * 0.7); p.mancha(x, z, 0.8 + p.rand() * 0.7, '232,243,250', 0.75); }
  },
  (p, R) => {   // Belcebú: pista de baile de colores en gajos
    const C = ['#a85a80', '#4f86a8', '#b39a55', '#5f9a5c', '#7d62a8'];
    anillos(p, 0.9, R - 0.7, 1.05, 1.5, (i, j) => C[(j + i * 2) % C.length]);
    p.piedra((c, m) => c.arc(0, 0, 0.87 - m, 0, TAU), '#d9c98a');
    anillos(p, R - 0.68, R, 0.68, 0.72, (i, j) => (j % 2 ? '#3a2c44' : '#c9b56e'));
    p.sueltos(260, ['#e6d27a', '#d98ab8', '#8accde', '#f4ead2'], 0.13, (x, z) => Math.hypot(x, z) < R - 0.2);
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
  for (const c of [p.g, p.h]) { c.save(); c.beginPath(); c.arc(0, 0, R + 0.05, 0, TAU); c.clip(); }
  p.fondo(-R - 1, -R - 1, 2 * R + 2, 2 * R + 2, fondo);
  DIBUJOS[n](p, R);
  for (let i = 0; i < 26; i++) p.mancha(...POLAR(p.rand() * TAU, p.rand() * R), 1 + p.rand() * 2, p.pick(['24,14,30', '255,236,210']), 0.12);
  // El borde se oscurece un poco, junto al foso.
  for (let i = 0; i < 60; i++) p.mancha(...POLAR((i / 60) * TAU, R), 1.1, '20,10,24', 0.22);
  p.grano();
  for (const c of [p.g, p.h]) c.restore();
}
