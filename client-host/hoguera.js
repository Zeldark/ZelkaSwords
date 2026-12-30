// El Campamento de las Campanadas: el descanso entre jefe y jefe. Es siempre el mismo claro, con el fuego en medio,
// la tienda, el puesto, los bancos y la mesa del mapa. Lo que cambia con el acto (0 a 5):
//   · los recuerdos: uno más por cada jefe vencido, sobre su piedra;
//   · el campamento, que va creciendo, y la hoguera con él;
//   · la salida, que ya huele a la zona siguiente. En la última, el cielo violeta y el Gran Reloj se lo empiezan a tragar.
import * as THREE from 'three';
import { TAU } from './suelos.js';
import { puesto } from './pueblo.js';
import { Halos } from './halos.js';
import { banco } from './cementerio.js';
import { letrero } from './aldea.js';
import { suelto } from './archimaga.js';
import { Taller, materialArena, materialLuz, campana, barrica, racimo, pino, seta, SILLAR, LISO, TABLA, METAL, TELA } from './arenas.js';

const TIERRA = ['#8a6a4c', '#7d5f44', '#957455'], PIEDRA = ['#a39684', '#968a7a', '#8a8078'];
const ORO = '#f2b83a', MADERA = '#8a5f40', CLARA = '#b08458', VIOLETA = '#b884ff', FIESTA = ['#ff7ab0', '#ffd45a', '#78d0ff', '#9aea88', '#c89aff'];
const DESTINO = ['El Bosque', 'El Cementerio', 'La Nieve', 'El Pueblo', 'El Castillo', 'Las Doce'];
const CLARO = { x: -0.3, z: 0.5, rx: 9.2, rz: 6.1 };   // hasta dónde llega la hierba

// ---------- El suelo ----------
function hierba(p, x, z, w, d, n, vale = () => true) {
  const { g } = p;
  for (let i = 0; i < n; i++) {
    const a = x + p.rand() * w, b = z + p.rand() * d, q = (p.rand() - 0.5) * 0.14;
    if (!vale(a, b)) continue;
    g.strokeStyle = p.pick(['#7f9a48', '#64803c', '#97ad58']); g.lineWidth = 0.035;
    g.beginPath(); g.moveTo(a, b); g.lineTo(a + q, b - 0.2 - p.rand() * 0.12); g.stroke();
  }
}
function calle(p, x, z, w, d) {
  p.fondo(x, z, w, d, '#4c5232');
  for (let i = 0; i < w * d * 2.2; i++) p.mancha(x + p.rand() * w, z + p.rand() * d, 0.5 + p.rand() * 0.8, p.pick(['84,104,52', '56,74,40', '104,120,62', '110,84,56']), 0.4);
  hierba(p, x, z, w, d, w * d * 5);
}
const caja = (W, D) => ({ x0: -W - 4.6, x1: W + 4.2, z0: -D - 2.4, z1: D + 3.6 });

function pintar(p, W, D, tema, acto = 0) {
  const { g } = p;
  calle(p, p.x0, p.z0, p.x1 - p.x0, p.z1 - p.z0);
  // La plaza: tierra pisada alrededor del fuego, y caminos a las dos puertas, a la tienda y al puesto.
  for (let i = 0; i < 260; i++) { const a = p.rand() * TAU, r = Math.sqrt(p.rand()) * 3.5; p.mancha(Math.cos(a) * r * 1.15, Math.sin(a) * r, 0.8 + p.rand() * 0.5, p.pick(['150,114,80', '134,100,70']), 0.4); }
  const senda = (a, b, ancho) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let s = 0; s < L; s += 0.3) p.mancha(a[0] + ((b[0] - a[0]) * s) / L + Math.sin(s * 1.3) * 0.2, a[1] + ((b[1] - a[1]) * s) / L, ancho, '146,112,78', 0.4); };
  senda([0, 0], [0, -D - 2.4], 1.7); senda([0, 0], [0, D + 3], 1.6); senda([-2, -1], [-6.4, -2.2], 1); senda([2, -1.4], [4.6, -3.2], 1.1); senda([-2.4, 0.8], [-4.8, 1.7], 0.9);
  for (let i = 0; i < 70; i++) { const a = p.rand() * TAU, q = 1.6 + p.rand() * 2.6, r = 0.05 + p.rand() * 0.11; p.piedra((c, m) => c.ellipse(Math.cos(a) * q * 1.15, Math.sin(a) * q, Math.max(0.02, r - m * 0.5), Math.max(0.02, r * 0.75 - m * 0.5), 0, 0, TAU), p.pick(TIERRA)); }
  // El borde de la plaza: piedras planas, con huecos en los caminos.
  for (let i = 0; i < 44; i++) {
    const a = (i / 44) * TAU, x = Math.cos(a) * 4.05, z = Math.sin(a) * 3.45, r = 0.2 + p.rand() * 0.12;
    if (Math.abs(x) < 1.5) continue;
    p.piedra((c, m) => c.ellipse(x, z, r * 1.25 - m, r - m, a + TAU / 4, 0, TAU), p.pick(PIEDRA));
  }
  // Losas de paso en los caminos y tablones donde se hace barro.
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const x = i % 2 ? 0.42 : -0.38, z = s * (1.8 + i * 0.68); p.piedra((c, m) => c.ellipse(x, z, 0.44 - m, 0.29 - m, i, 0, TAU), p.pick(PIEDRA)); }
  p.tarima(-5.9, -2.75, 1.5, 1.2, ['#8a6446', '#7d5a40', '#96704e'], 0.4);
  p.tarima(3.4, -3.35, 2.2, 0.8, ['#8a6446', '#7d5a40', '#96704e'], 0.4);
  // Huellas de quien va y viene, hojas y la ceniza del fuego.
  g.fillStyle = 'rgba(70,46,34,0.4)';
  for (let i = 0; i < 26 + acto * 8; i++) { const a = p.rand() * TAU, q = 1.7 + p.rand() * 1.7; for (const s of [0, 1]) { g.beginPath(); g.ellipse(Math.cos(a) * q + s * 0.16, Math.sin(a) * q + s * 0.24, 0.07, 0.13, a, 0, TAU); g.fill(); } }
  p.sueltos(90, ['#b8763a', '#a08a3c', '#8a5a34', '#7a8a40'], 0.17);
  p.mancha(0, 0, 1.6, '30,22,22', 0.8);
  if (acto > 3) p.sueltos(1500, FIESTA, 0.24, (x, z) => Math.hypot(x - 1.2, z - 2.9) < 2.3);   // confeti de Belcebú
  if (acto > 4) for (const [x, z, r] of [[-4.6, 3.8, 0.6], [-3.8, 3.2, 0.35], [-5.3, 3.3, 0.28]]) { p.mancha(x, z, r * 1.5, '110,24,70', 0.6); }   // vino de Tragauvas
  if (acto > 2) {   // la huella gigante del Yeti, escarchada
    const [x, z] = [0.1, 4.35]; p.mancha(x, z, 1.5, '70,104,150', 0.75); g.fillStyle = '#eaf5ff';
    g.beginPath(); g.ellipse(x, z, 0.42, 0.58, 0.5, 0, TAU); g.fill(); for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(x + 0.02 + i * 0.24, z - 0.82 + i * 0.14, 0.14, 0, TAU); g.fill(); }
  }
}
// El claro no acaba en línea recta: se borra todo lo que queda fuera de una mancha irregular.
function recortar(p) {
  const { g } = p, r = (a) => 0.94 + 0.05 * Math.sin(a * 3 + 1) + 0.04 * Math.sin(a * 5 + 2), en = (a, k = 1) => [CLARO.x + Math.cos(a) * CLARO.rx * r(a) * k, CLARO.z + Math.sin(a) * CLARO.rz * r(a) * k];
  g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000';
  g.beginPath(); g.rect(p.x0 - 1, p.z0 - 1, p.x1 - p.x0 + 2, p.z1 - p.z0 + 2); for (let i = 0; i <= 80; i++) { const [x, z] = en((i / 80) * TAU); g[i ? 'lineTo' : 'moveTo'](x, z); } g.fill('evenodd');
  for (let i = 0; i < 130; i++) { const [x, z] = en((i / 130) * TAU, 1.02), q = 0.7 + p.rand() * 0.8, d = g.createRadialGradient(x, z, q * 0.3, x, z, q); d.addColorStop(0, 'rgba(0,0,0,1)'); d.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = d; g.fillRect(x - q, z - q, 2 * q, 2 * q); }
  g.restore();
}

// El camino hacia la zona siguiente: empieza siendo tierra del campamento y acaba siendo suelo de allí.
function salida(p, acto, siguiente) {
  const { g } = p, L = p.z1 - p.z0, w = p.x1 - p.x0;
  if (siguiente) siguiente.calle(p, p.x0, p.z0, w, L);
  else {
    p.fondo(p.x0, p.z0, w, L, '#2c2244');
    for (let i = 0; i < 26; i++) { const x = p.x0 + 0.5 + p.rand() * (w - 1), z = p.z0 + p.rand() * L, r = 0.35 + p.rand() * 0.4; p.piedra((c, m) => { for (let j = 0; j < 6; j++) { const a = (j / 6) * TAU + i; c[j ? 'lineTo' : 'moveTo'](x + Math.cos(a) * (r - m) * 1.2, z + Math.sin(a) * (r - m)); } c.closePath(); }, p.pick(['#6a5a80', '#5c4e74', '#7a688c'])); }
  }
  for (let i = 0; i < 130; i++) { const k = p.rand() ** 1.9, x = p.x0 + p.rand() * w; p.mancha(x, p.z1 - k * L * 0.75, 0.5 + p.rand() * 0.7, '142,108,76', 0.5 * (1 - k)); }
  if (acto === 0) for (let i = 0; i < 16; i++) { const k = i / 16, x = (p.rand() - 0.5) * 2.6; if (p.rand() > k) p.losa(x - 0.4, p.z1 - 0.8 - k * L * 0.7, 0.75, 0.42, p.pick(['#8a8494', '#7a7486', '#96909e'])); }
  if (acto === 2) for (let i = 0; i < 24; i++) p.mancha(p.x0 + p.rand() * w, p.z1 - 1 - p.rand() * L * 0.6, 0.35 + p.rand() * 0.5, '226,238,250', 0.6);
  p.grano();
  g.save(); g.globalCompositeOperation = 'destination-out';
  const borra = (x, z, q) => { const d = g.createRadialGradient(x, z, q * 0.3, x, z, q); d.addColorStop(0, 'rgba(0,0,0,1)'); d.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = d; g.fillRect(x - q, z - q, 2 * q, 2 * q); };
  for (let z = p.z0; z <= p.z1; z += 0.3) for (const x of [p.x0, p.x1]) borra(x, z, 0.45 + p.rand() * 0.5);
  for (let x = p.x0; x <= p.x1; x += 0.3) borra(x, p.z1, 0.8 + p.rand() * 0.6);
  g.restore();
}

// ---------- Los recuerdos de los jefes ----------
// Cada uno sobre su piedra, con una velita. Se construyen alrededor del origen, mirando a +z.
const RECUERDOS = [
  [-3.5, -3.75, (o, l) => {   // Portero: escudo roto, hueso, cadena y piedra quemada
    o.cil(0.52, 0.52, 0.1, -0.05, 0.72, 0, TABLA, '#9a4a40', 14, [1.25, 0, 0.15]).aro(0.52, 0.06, -0.05, 0.78, 0.02, METAL, '#8a8894', [-0.3, 0, 0]).bola(0.13, -0.05, 0.78, 0.1, METAL, '#c8c4cc');
    o.caja(0.1, 0.6, 0.14, 0.18, 0.55, 0.05, LISO, '#2a1c20', [-0.3, 0, 0.5]); for (let i = 0; i < 5; i++) o.aro(0.1, 0.03, -0.5 + i * 0.17, 0.3, 0.42, METAL, '#7a7886', [i % 2 ? 1.4 : 0.2, 0.4, 0]);
    o.cil(0.06, 0.06, 0.6, 0.34, 0.06, 0.27, LISO, '#efe6cc', 6, [0, 0.5, 1.5]); for (const s of [0, 1]) o.bola(0.1, 0.06 + s * 0.56, 0.36, 0.3 - s * 0.05, LISO, '#efe6cc'); o.roca(0.2, 0.52, 0.32, -0.15, '#3a2c30', 0.8, 1); l.bola(0.05, 0.55, 0.44, -0.05, LISO, '#ff8a3a');
  }],
  [-5.6, -0.6, (o, l, h) => {   // Champiñón: una seta, esporas en un farolillo verde y una raíz
    seta(o, -0.12, 0, 0.95, 0.42, '#d84a3a'); seta(o, 0.32, 0.2, 0.55, 0.2, '#e8a03a', -0.2); o.tubo([[-0.6, 0.25, 0.3], [-0.3, 0.42, 0.35], [0, 0.28, 0.42], [0.3, 0.38, 0.45], [0.62, 0.24, 0.35]], 0.06, TABLA, '#6a4a34', 8);
    o.cil(0.15, 0.15, 0.06, 0.5, 0.26, -0.1, METAL, '#6a5a40', 8).cil(0.15, 0.03, 0.1, 0.5, 0.62, -0.1, METAL, '#6a5a40', 8); l.cil(0.12, 0.12, 0.3, 0.5, 0.32, -0.1, LISO, '#b4ff6a', 8); h.push([0.5, 0, 1.1, '#8aff50', 0.3]);
  }],
  [5.75, -1.1, (o, l, h) => {   // Maga: libro abierto, campanita y cristal violeta
    for (const s of [-1, 1]) o.caja(0.36, 0.05, 0.5, -0.2 + s * 0.17, 0.36, 0.15, LISO, '#f4e8cc', [0.35, 0, s * 0.18]); o.caja(0.8, 0.04, 0.56, -0.2, 0.31, 0.15, LISO, '#7a3a8a', [0.35, 0, 0]);
    o.cil(0.04, 0.04, 0.95, 0.42, 0.25, -0.05, TABLA, MADERA, 6).caja(0.34, 0.05, 0.05, 0.3, 1.16, -0.05, TABLA, MADERA); campana(o, 0.18, 1.14, -0.05, 0.19); l.cristal(0.17, 0.7, -0.42, 0.24, -0.25, '#c88aff'); l.cristal(0.1, 0.4, -0.22, 0.24, -0.32, '#e6c0ff'); h.push([-0.4, -0.2, 1.1, '#a860ff', 0.32]);
  }],
  [5.75, 1.3, (o, l) => {   // Yeti: montón de nieve, hielo y un mechón de piel
    o.bola(0.5, 0, 0.3, 0, LISO, '#eef5fc', [1.1, 0.55, 0.9]).bola(0.3, 0.32, 0.36, 0.2, LISO, '#e2eef8', [1, 0.6, 1]); o.cristal(0.2, 0.85, -0.2, 0.35, -0.12, '#8fd4f0', [0, 0, 0.2]).cristal(0.13, 0.55, 0.08, 0.4, -0.2, '#b4e6f8', [0, 0, -0.25]); l.cristal(0.07, 0.5, -0.18, 0.42, 0, '#e8fbff', [0, 0, 0.2]);
    for (let i = 0; i < 7; i++) o.cil(0.06, 0.01, 0.34, 0.36 + (i % 3) * 0.07, 0.42, 0.12 + i * 0.035, LISO, i % 2 ? '#c4d4e4' : '#a8bcd2', 5, [0.5, 0, -0.5 + i * 0.12]);
  }],
  [3.6, 4.35, (o, l, h) => {   // Belcebú: gorrito, mini bola de discoteca y globos desinflados
    o.cil(0.26, 0.01, 0.62, -0.28, 0.25, 0.1, LISO, '#e84a9a', 12, [0, 0, 0.14]).bola(0.08, -0.37, 0.88, 0.1, LISO, '#ffe27a'); for (let i = 0; i < 3; i++) o.aro(0.21 - i * 0.065, 0.025, -0.3 - i * 0.025, 0.36 + i * 0.17, 0.1, LISO, '#ffe27a', [Math.PI / 2, 0.14, 0]);
    o.cil(0.03, 0.03, 0.2, 0.3, 0.24, 0, METAL, '#8a8894', 6).bola(0.26, 0.3, 0.68, 0, METAL, '#cdd4ea'); for (let i = 0; i < 16; i++) { const a = i * 2.4, y = 0.9 - (i / 15) * 1.6, q = Math.sqrt(Math.max(0, 1 - y * y)); l.caja(0.07, 0.07, 0.02, 0.3 + Math.cos(a) * q * 0.265, 0.65 + y * 0.26, Math.sin(a) * q * 0.265, LISO, FIESTA[i % 5], [0, -a + Math.PI / 2, 0]); }
    for (const [x, z, c] of [[0.62, 0.4, '#ff6a8a'], [-0.6, 0.45, '#6ac8ff'], [0.05, 0.55, '#ffd45a']]) o.bola(0.15, x, 0.07, z, LISO, c, [1.3, 0.45, 0.9]).tubo([[x + 0.18, 0.06, z], [x + 0.3, 0.04, z + 0.1], [x + 0.42, 0.04, z]], 0.012, LISO, '#efe6d0', 4); h.push([0.3, 0, 1, '#ff70c0', 0.22]);
  }],
  [-4.5, 4.3, (o, l, h) => {   // Tragauvas: barrica, uvas y una copa
    barrica(o, -0.2, 0.22, -0.12, 0.38, 0.85, '#c08048'); racimo(o, 0.42, 0.72, 0.12, 0.4, '#b060d8'); o.cil(0.1, 0.1, 0.03, 0.28, 0.22, 0.42, METAL, ORO, 9).cil(0.025, 0.025, 0.2, 0.28, 0.25, 0.42, METAL, ORO, 6).torno([[0.03, 0], [0.13, 0.08], [0.14, 0.24]], 0.28, 0.44, 0.42, METAL, ORO).cil(0.12, 0.12, 0.02, 0.28, 0.62, 0.42, LISO, '#8a1a50', 9);
    for (let i = 0; i < 7; i++) o.bola(0.075, -0.4 + i * 0.12, 0.28, 0.4 + (i % 2) * 0.1, LISO, i % 2 ? '#9a50c0' : '#c078e0'); h.push([0, 0, 1.3, '#d060ff', 0.3]);
  }],
];

// ---------- El campamento ----------
function tienda(o, l, x, z, rot, s, color, franja) {   // canadiense, con la boca hacia +z
  for (const q of [o, l]) q.marco(x, z, rot, s);
  const H = 2.05, w = 1.45, L = 2.9, a = Math.atan2(w, H), lado = Math.hypot(w, H);
  for (const k of [-1, 1]) { o.forma(new THREE.BoxGeometry(0.07, lado + 0.12, L), LISO, color, [k * w * 0.5, H / 2, 0], [0, 0, k * a]); for (const q of [-0.95, 0, 0.95]) o.forma(new THREE.BoxGeometry(0.09, lado + 0.14, 0.24), LISO, franja, [k * w * 0.5, H / 2, q], [0, 0, k * a]); o.forma(new THREE.BoxGeometry(0.08, 1.6, 0.62), LISO, franja, [k * 1.02, 0.78, L / 2 + 0.16], [0, k * 0.9, k * a * 0.8]); }
  const tri = (y, k) => { const f = new THREE.Shape(); f.moveTo(-w * k, 0); f.lineTo(w * k, 0); f.lineTo(0, H * k); const g = new THREE.ShapeGeometry(f), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, 0.5, 0.5); return g; };
  o.forma(tri(0, 0.98), LISO, color, [0, 0, -L / 2]); l.forma(tri(0, 0.9), LISO, '#c8743a', [0, 0.02, -L / 2 + 0.12]);
  o.cil(0.05, 0.05, H + 0.3, 0, 0, L / 2, TABLA, MADERA, 6).cil(0.05, 0.05, L + 0.3, 0, H - (L + 0.3) / 2, 0, TABLA, MADERA, 6, [Math.PI / 2, 0, 0]);
  for (const k of [-1, 1]) for (const q of [-1.1, 1.1]) o.tubo([[k * w, 0.35, q], [k * (w + 0.7), 0, q * 1.2]], 0.018, LISO, '#d8c49a', 2);
  o.caja(1.1, 0.14, 1.9, 0.1, 0.02, -0.2, TELA, '#7a5ac0').caja(0.7, 0.2, 0.4, 0.1, 0.1, -0.9, LISO, '#f0e4cc');
  for (const q of [o, l]) q.marco();
}
function farol(o, l, h, x, z, alto = 2.2, luz = '#ffc870', halo = '#ff9a40') {
  o.cil(0.09, 0.06, alto, x, 0, z, TABLA, '#6a4a38', 6).caja(0.62, 0.07, 0.07, x + 0.2, alto - 0.12, z, TABLA, '#6a4a38').cil(0.015, 0.015, 0.16, x + 0.44, alto - 0.3, z, METAL, '#4a4450', 4).cil(0.17, 0.04, 0.12, x + 0.44, alto - 0.42, z, METAL, '#4a4450', 6).cil(0.15, 0.15, 0.05, x + 0.44, alto - 0.77, z, METAL, '#4a4450', 6);
  l.cil(0.12, 0.12, 0.3, x + 0.44, alto - 0.72, z, LISO, luz, 6); h.en(x + 0.3, z + 0.2, 1.7, halo, 0.32);
}
function asiento(o, gr, r, silla, manta) {   // banco de medio tronco, mirando al fuego; más adelante, con respaldo y manta
  const a = (gr * Math.PI) / 180; o.marco(Math.cos(a) * r * 1.1, Math.sin(a) * r, 270 - gr);
  o.caja(1.7, 0.14, 0.44, 0, 0.32, 0, TABLA, CLARA); for (const x of [-0.6, 0.6]) o.cil(0.15, 0.15, 0.34, x, 0, 0, TABLA, MADERA, 7);
  if (silla) { for (const x of [-0.7, 0, 0.7]) o.caja(0.1, 0.6, 0.08, x, 0.42, -0.22, TABLA, MADERA, [-0.15, 0, 0]); o.caja(1.7, 0.16, 0.07, 0, 0.82, -0.27, TABLA, CLARA, [-0.15, 0, 0]); }
  if (manta) o.caja(0.62, 0.05, 0.5, -0.35, 0.46, 0.02, TELA, manta).caja(0.62, 0.3, 0.04, -0.35, 0.18, 0.27, TELA, manta);
  o.marco();
}

async function montar(t) {
  const { P, add, light, flame, rand, halfW: W, halfD: D, guirnalda, acto, largo, time } = t;
  const o = new Taller(materialArena()).aplazar(), l = new Taller(materialLuz()).aplazar(), h = new Halos(), M = Math.PI;
  const ultimo = acto === 5;

  // La hoguera: anillo de piedras y troncos. Crece un poco en cada descanso.
  const k = 1 + acto * 0.07;
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; o.roca(0.27, Math.cos(a) * 1.08 * k, 0.05, Math.sin(a) * 1.08 * k, ['#8c8580', '#7a746f', '#9a928b'][i % 3], 0.8, i); }
  for (let i = 0; i < 4 + acto; i++) { const a = (i / (4 + acto)) * TAU + 0.3; o.cil(0.12, 0.1, 1.15 * k, Math.cos(a) * 0.55, 0.05, Math.sin(a) * 0.55, TABLA, i % 2 ? '#6a4630' : '#54382c', 7, [-Math.sin(a) * 0.75, 0, Math.cos(a) * 0.75]); }
  for (let i = 0; i < 10; i++) l.bola(0.09, Math.cos(i * 2.4) * 0.5, 0.06, Math.sin(i * 2.4) * 0.5, LISO, i % 2 ? '#ff7a2a' : '#ffb04a');
  flame(0, 0.1, 0, 1.15 + acto * 0.13); if (acto > 2) for (const [x, z] of [[0.42, 0.25], [-0.4, 0.2]]) flame(x, 0.08, z, 0.6 + acto * 0.05);
  light(0, 1.8, 0, '#ff9a40', 14 + acto); h.en(0, 0, 4.6, '#ff8a30', ultimo ? 0.3 : 0.2);

  // Bancos: dos al empezar, luego cuatro, y al final con respaldo y mantas. Y un tocón.
  const mantas = ['#c0506a', '#5a7ac0', '#d8a040', '#6a9a5a'];
  [215, 325, 145, 35].slice(0, acto < 1 ? 2 : acto < 2 ? 3 : 4).forEach((g, i) => asiento(o, g, 2.55, acto > 2 && i < 2, acto > i + 1 ? mantas[i] : null));
  if (acto < 2) P('resource/Wood_Log_A.gltf', 2.3, 1.7, { rot: 45, scale: 1.1 });

  // Tienda (y otra más pequeña a partir de la mitad), leña y mochila.
  tienda(o, l, -7.2, -3.1, 48, 1.05, '#d8c49a', '#c0604a'); h.en(-6, -2.2, 1.9, '#ff9a40', 0.3); light(-6.2, 1.3, -2.2, '#ffa24a', 5);
  if (acto > 1) tienda(o, l, -8.1, 1.4, 66, 0.82, '#a8b8c8', '#5a7aa8');
  for (let i = 0; i < 3 + Math.min(acto, 3); i++) o.cil(0.15, 0.15, 1.1, -4.55 + (i % 3) * 0.32 + (i > 2 ? 0.16 : 0), -0.4 + (i > 2 ? 0.27 : 0), -4.75, TABLA, i % 2 ? '#8a6040' : '#7a5236', 7, [M / 2, 0, 0]);
  o.marco(-6, -1.45, 30).bola(0.34, 0, 0.36, 0, LISO, '#a8643c', [1, 1.15, 0.75]).caja(0.5, 0.2, 0.2, 0, 0.18, 0.24, LISO, '#8a4e30').caja(0.62, 0.1, 0.36, 0, 0.66, 0, LISO, '#c8844a').cil(0.13, 0.13, 0.66, 0, 0.53, 0, TELA, '#5a9a8a', 8, [0, 0, -M / 2]).marco();

  // Mesa con el mapa del viaje: el camino en rojo llega hasta donde vais.
  o.marco(-5.1, 1.75, 40); o.caja(1.7, 0.1, 1.05, 0, 0.72, 0, TABLA, CLARA); for (const x of [-0.7, 0.7]) for (const z of [-0.38, 0.38]) o.caja(0.11, 0.72, 0.11, x, 0, z, TABLA, MADERA);
  o.caja(1.25, 0.02, 0.8, 0, 0.82, 0, LISO, '#f2e2b8').cil(0.05, 0.05, 0.86, -0.64, 0.43, 0, LISO, '#e4d09c', 7, [M / 2, 0, 0]).cil(0.05, 0.05, 0.86, 0.64, 0.43, 0, LISO, '#e4d09c', 7, [M / 2, 0, 0]);
  const ruta = [0, 1, 2, 3, 4, 5, 6].map((i) => [-0.48 + i * 0.16, 0.85, Math.sin(i * 1.7) * 0.2]);
  ruta.forEach((q, i) => { o.cil(0.045, 0.045, 0.02, q[0], q[1], q[2], LISO, i <= acto ? '#c83a3a' : '#a89468', 8); if (i && i <= acto + 1) o.tubo([ruta[i - 1], q], 0.014, LISO, i <= acto ? '#c83a3a' : '#a89468', 2); });
  o.cil(0.05, 0.05, 0.16, 0.72, 0.82, 0.38, LISO, '#f4ead0', 6); o.marco(); l.marco(-5.1, 1.75, 40).bola(0.055, 0.72, 1.03, 0.38, LISO, '#ffd878', [1, 1.6, 1]).marco(); h.en(-5, 1.8, 1.2, '#ffb050', 0.25);

  // El puesto del mercader, con su género, su cofre y su farol.
  add(puesto(0).malla(W - 1.5, -D - 0.1, 0));
  P('restaurant/crate_cheese.gltf', W - 2.1, -D + 0.25, { y: 0.8, scale: 0.7 }); P('restaurant/crate_ham.gltf', W - 0.9, -D + 0.25, { y: 0.8, scale: 0.7 });
  P('dungeon/chest_gold.gltf', W + 0.7, -D + 1.1, { rot: -30, scale: 0.8 }); if (acto > 1) P('dungeon/barrel_small_stack.gltf', W + 1.4, -D - 0.2, { rot: -20 });
  o.caja(0.7, 0.6, 0.7, W + 0.6, 0, -D - 0.3, TABLA, '#a07850', [0, 0.3, 0]).caja(0.5, 0.42, 0.5, W + 0.65, 0.6, -D - 0.3, TABLA, '#b88a5c', [0, -0.2, 0]);
  light(W - 1.5, 1.7, -D + 0.9, '#ffb25c', 6); h.en(W - 1.5, -D + 1, 1.8, '#ffb050', 0.28);

  // El arco de la salida, con el nombre de lo que viene, y los faroles.
  const Z = -D - 0.55, frio = acto === 2, [la, ha] = ultimo ? ['#dcb8ff', '#9a50ff'] : frio ? ['#c8ecff', '#60a8ff'] : ['#ffc870', '#ff9a40'];
  for (const x of [-2.75, 2.75]) o.cil(0.2, 0.15, 3, x, 0, Z, TABLA, '#6a4a38', 8).cil(0.3, 0.34, 0.28, x, 0, Z, SILLAR, '#8a8494', 8).caja(0.1, 0.9, 0.1, x * 0.86, 2.15, Z, TABLA, '#6a4a38', [0, 0, x > 0 ? 0.75 : -0.75]);
  o.cil(0.13, 0.13, 6.3, 0, -0.2, Z, TABLA, '#7a5640', 8, [0, 0, -M / 2]);
  letrero({ add, o, l, h, time, rand }, 0, 2.55, Z + 0.18, 0, 3.6, DESTINO[acto], ultimo ? '#4a2478' : '#6a4630');
  farol(o, l, h, -3.35, -D + 0.35, 2.2, la, ha); farol(o, l, h, 2.85, D + 0.75, 1.5); if (acto > 0) farol(o, l, h, -2.9, D + 0.75, 1.5); if (acto > 2) farol(o, l, h, W + 1.2, 0.1, 1.7);

  // Guirnaldas: primero una, y cada vez más.
  const G = (a, b, c = 0.35) => guirnalda.cuerda(a, b, c); G([-2.75, 2.9, Z], [-6.3, 2.2, -D + 0.3]); if (acto > 0) G([2.75, 2.9, Z], [W - 2.7, 2, -D - 0.2], 0.12);
  if (acto > 1) { o.cil(0.1, 0.07, 2.7, -7, 0, 0, TABLA, '#6a4a38', 6); G([-6.3, 2.2, -D + 0.3], [-7, 2.6, 0], 0.4); }
  if (acto > 3) { o.cil(0.1, 0.07, 2.7, W + 1.9, 0, -D + 2, TABLA, '#6a4a38', 6); G([W - 0.2, 2, -D - 0.2], [W + 1.9, 2.6, -D + 2], 0.25); G([-7, 2.6, 0], [-7.6, 1.6, 4], 0.4); o.cil(0.1, 0.07, 1.7, -7.6, 0, 4, TABLA, '#6a4a38', 6); }

  // La olla del campamento, cuando ya es casa.
  if (acto > 1) { o.marco(2.0, -2.35, 0); for (const a of [0.3, 2.4, 4.5]) o.tubo([[Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55], [0, 1.5, 0]], 0.04, TABLA, MADERA, 2); o.cil(0.012, 0.012, 0.6, 0, 0.88, 0, METAL, '#4a4450', 4).torno([[0, 0], [0.22, 0.03], [0.33, 0.2], [0.27, 0.42]], 0, 0.42, 0, METAL, '#4a4654').cil(0.26, 0.26, 0.02, 0, 0.78, 0, LISO, '#c8743a', 12).marco(); l.bola(0.12, 2, 0.08, -2.35, LISO, '#ff8a3a', [1, 0.5, 1]); }
  if (acto > 3) { barrica(o, -6.9, 0, 2.9, 0.4, 0.95, '#a8703f', false); for (const [x, z] of [[-6.8, 2.8], [-7.05, 3.05]]) o.cil(0.09, 0.09, 0.18, x, 0.96, z, METAL, '#c8c4cc', 8); }

  // Los recuerdos, cada uno en su piedra y con su vela.
  RECUERDOS.slice(0, acto + 1).forEach(([x, z, hace]) => {
    const luces = []; for (const q of [o, l]) q.marco(x, z, 45, 1.65);
    o.cil(0.72, 0.64, 0.12, 0, 0, 0, LISO, '#7e766e', 9).cil(0.62, 0.58, 0.12, 0, 0.12, 0, LISO, '#968c82', 9); hace(o, l, luces);
    o.cil(0.055, 0.055, 0.16, -0.62, 0.12, 0.42, LISO, '#f4ead0', 6); l.bola(0.05, -0.62, 0.34, 0.42, LISO, '#ffd878', [1, 1.6, 1]);
    for (const q of [o, l]) q.marco(); h.en(x, z, 1.9, '#ffb860', 0.42); for (const [a, b, r, c, f] of luces) h.en(x + (a + b) * 0.75, z + (b - a) * 0.75, r, c, f);
  });

  // Y algo suelto por el campamento, para que se note que ya sois de la casa.
  o.cil(0.07, 0.07, 0.7, -5.35, -0.12, -1.0, LISO, '#f4ecd4', 6, [M / 2, 0, 0.7]); for (const k of [-1, 1]) for (const q of [-0.07, 0.07]) o.bola(0.11, -5.35 - k * 0.23 + q, 0.22, -1.0 + k * 0.27 + q, LISO, '#f4ecd4');   // un hueso del Portero junto a la tienda
  // Su escudo partido en dos, apoyado en el suelo delante de la tienda, y un tramo de cadena.
  o.marco(-4.5, -1.75, 45, 1.15);
  for (const k of [-1, 1]) {
    const f = new THREE.Shape(); f.moveTo(0.05 * k, 0.62); f.lineTo(0.5 * k, 0.55); f.lineTo(0.46 * k, 0); f.lineTo(0.06 * k, -0.62); f.lineTo(0.13 * k, -0.25); f.lineTo(0.02 * k, 0); f.lineTo(0.12 * k, 0.28);
    const pieza = (e) => { const g = new THREE.ExtrudeGeometry(f, { depth: e, bevelEnabled: false }), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, 0.5, 0.5); return g; };
    const rot = [-0.95, 0, -0.22 * k], x = 0.16 * k, y = 0.42 - (k > 0 ? 0.08 : 0);
    o.forma(pieza(0.07), LISO, '#c9c4d2', [x, y, 0], rot, [1.1, 1.08, 1]); o.forma(pieza(0.07), LISO, '#c8403a', [x + 0.02 * k, y + 0.03, 0.03], rot, [0.9, 0.88, 1.1]);
  }
  for (let i = 0; i < 9; i++) o.aro(0.13, 0.04, -0.5 + i * 0.17, 0.12, 0.72 + Math.sin(i * 0.8) * 0.1, METAL, '#c4c0d0', [i % 2 ? 1.5 : 0.5, 0.3, 0]);
  o.marco(); h.en(-4.3, -1.5, 1.3, '#ffc070', 0.35);
  if (acto > 0) for (const [x, z, a, r] of [[-3.75, -2.75, 0.5, 0.26], [-4.05, -2.5, 0.32, 0.17]]) seta(o, x, z, a, r, '#e0503c');   // setitas que han brotado
  if (acto > 1) o.marco(-2.05, -2.75, 30).caja(0.62, 0.13, 0.46, 0, 0, 0, LISO, '#8a4aa8').caja(0.56, 0.12, 0.42, 0, 0.13, 0, LISO, '#4a7ac0', [0, 0.4, 0]).marco();   // libros de la Maga
  if (acto > 1) {   // y uno de sus cristales, que sigue flotando sobre un círculo de runas al lado del fuego
    const [x, z] = [3.35, 0.15]; l.aro(0.52, 0.025, x, 0.03, z, LISO, '#c48aff', [M / 2, 0, 0]).aro(0.36, 0.015, x, 0.03, z, LISO, '#e0c0ff', [M / 2, 0, 0]); for (let i = 0; i < 6; i++) l.caja(0.05, 0.015, 0.12, x + Math.cos((i / 6) * TAU) * 0.44, 0.025, z + Math.sin((i / 6) * TAU) * 0.44, LISO, '#e0c0ff', [0, -(i / 6) * TAU, 0]);
    for (const [a, q] of [[0.5, 0.62], [3.4, 0.6]]) o.cristal(0.1, 0.36, x + Math.cos(a) * q, 0.14, z + Math.sin(a) * q, '#8a4ad0', [0.2, 0, 0.25]);
    suelto(t, [x, 0.75, z], 0, 1, (a, b) => { a.cristal(0.2, 0.78, 0, 0, 0, '#9a50e8'); b.cristal(0.12, 0.52, 0, 0, 0.1, '#e0b4ff'); }, (m, q) => { m.position.y = Math.sin(q * 1.6) * 0.1; m.rotation.y = q * 0.7; }); h.en(x, z, 1.25, '#a050ff', ultimo ? 0.14 : 0.42);
  }
  if (acto > 2) { o.marco(4.75, 2.75, 25).caja(0.72, 0.6, 0.62, 0, 0, 0, LISO, '#86c8ee').caja(0.6, 0.05, 0.5, 0, 0.6, 0, LISO, '#e8f6ff').caja(0.34, 0.3, 0.34, 0.6, 0, 0.2, LISO, '#a4daf4', [0, 0.5, 0]).marco(); h.en(4.75, 2.75, 1.1, '#70c0ff', 0.35); }   // bloque de hielo
  if (acto > 3) for (const [x, z, c] of [[1.5, 2.95, '#ff5a8a'], [-1.9, 3.3, '#58c0ff']]) o.bola(0.27, x, 0.16, z, LISO, c, [1.25, 0.6, 1]).cil(0.07, 0.01, 0.12, x + 0.36, 0.08, z, LISO, c, 6, [0, 0, 1.5]).tubo([[x + 0.4, 0.05, z], [x + 0.6, 0.04, z + 0.14], [x + 0.85, 0.04, z - 0.05]], 0.02, LISO, '#f4ecd8', 6);   // globos caídos

  // ---- La salida: lo que ya asoma de la zona siguiente. Todo a los lados del camino, que tiene que quedar libre.
  const fin = -D - largo, lados = [-1, 1];
  if (acto === 0) {   // Bosque: raíces, setas y hiedra
    for (const s of lados) { o.tubo([[s * 2.95, 0, Z + 0.2], [s * 3.05, 1.2, Z + 0.15], [s * 2.6, 2.2, Z + 0.15], [s * 2.2, 3.05, Z + 0.1]], 0.07, TABLA, '#5a7a3a', 10); for (let i = 0; i < 9; i++) o.bola(0.16, s * (2.9 - Math.max(0, i - 4) * 0.2), 0.5 + i * 0.31, Z + 0.22, LISO, i % 2 ? '#6a9a48' : '#82b058', [1, 0.7, 0.6]); for (let i = 0; i < 3; i++) o.tubo([[s * 3.8, 0, -6 - i * 1.8], [s * 3.2, 0.3, -6.3 - i * 1.8], [s * 2.5, 0.12, -6.1 - i * 1.8], [s * 2, -0.05, -6.4 - i * 1.8]], 0.12, TABLA, '#6a4c38', 8); }
    seta(o, -3.1, -6.8, 1, 0.55, '#d84a3a'); seta(o, 3.2, -7.8, 0.8, 0.45, '#e8a03a', 0.1); seta(o, -3, -9, 0.6, 0.35, '#c84a7a');
  } else if (acto === 1) {   // Cementerio: verja de hierro, hierba seca y niebla
    for (const s of lados) { for (let z = -5.6; z > fin + 0.5; z -= 0.42) o.cil(0.03, 0.03, 1.1, s * 2.9, 0, z, METAL, '#3c3a48', 5).cil(0.06, 0, 0.16, s * 2.9, 1.1, z, METAL, '#3c3a48', 4); for (const y of [0.3, 0.9]) o.caja(0.05, 0.05, -5.6 - fin, s * 2.9, y, (fin - 5.6) / 2, METAL, '#3c3a48'); o.caja(0.42, 1.3, 0.42, s * 2.9, 0, -5.4, SILLAR, '#8a8a9c').caja(0.54, 0.12, 0.54, s * 2.9, 1.3, -5.4, LISO, '#a4a4b4'); }
    P('halloween/tree_dead_medium.gltf', -4.3, -7.4, { scale: 0.9, rot: 40 }); add(banco(time, 0, 0.3, -8.4, 9, 6.5, 0.5, '#aebcd8')); o.caja(0.6, 0.8, 0.16, 3.7, 0, -7.2, SILLAR, '#9a9aaa', [0, 0.2, 0.1]);
  } else if (acto === 2) {   // Nieve: primeros montones, pinos blancos y luz fría
    for (const s of lados) for (let i = 0; i < 6; i++) o.bola(0.5 + (i % 3) * 0.14, s * (2.75 + (i % 2) * 0.5), 0, -5.7 - i * 1.05, LISO, i % 2 ? '#dfeaf6' : '#eef5fc', [1.2, 0.5, 1]);
    pino(o, -4.1, -6.6, 2.7); pino(o, 4.2, -8, 2.3); pino(o, -4.4, -9.4, 3); farol(o, l, h, -3, -8, 2.2, la, ha); for (let i = 0; i < 7; i++) o.bola(0.2, -2.7 + i * 0.9, 3.08, Z, LISO, '#eef5fc', [1.7, 0.5, 1]);
  } else if (acto === 3) {   // Pueblo: farolas y banderines cruzando la calle
    for (const s of lados) for (const z of [-6.6, -9.6]) { o.cil(0.14, 0.07, 2.7, s * 2.8, 0, z, METAL, '#4a4458', 8).cil(0.2, 0.05, 0.16, s * 2.8, 3.02, z, METAL, '#4a4458', 6); l.cil(0.13, 0.17, 0.34, s * 2.8, 2.7, z, LISO, '#ffdc8a', 6); h.en(s * 2.6, z, 1.7, '#ffb050', 0.3); }
    G([-2.8, 2.7, -6.6], [2.8, 2.7, -6.6], 0.4); G([-2.8, 2.7, -9.6], [2.8, 2.7, -9.6], 0.4);
  } else if (acto === 4) {   // Castillo: pilares nobles con bola de oro y estandartes
    for (const s of lados) for (const z of [-5.9, -8.4, -10.9]) { o.caja(0.62, 2, 0.62, s * 2.9, 0, z, SILLAR, '#b4a8b8').caja(0.8, 0.16, 0.8, s * 2.9, 2, z, LISO, '#e0d0c0').bola(0.24, s * 2.9, 2.38, z, METAL, ORO).caja(0.5, 1.2, 0.05, s * 2.9, 0.62, z + 0.34, TELA, '#8a3a9a').caja(0.5, 0.08, 0.07, s * 2.9, 1.82, z + 0.35, METAL, ORO); }
    for (const x of [-1, 0, 1]) o.caja(0.14, 0.7, 0.05, x * 0.9, 3.12, Z, METAL, ORO);
  } else {   // Las doce: el camino se deshace, el suelo se abre en violeta y asoma el Gran Reloj
    // Cuanto más cerca del fuego, más apagadas: el naranja manda y la amenaza queda detrás.
    const grieta = (q, brillo = 1) => { l.tubo(q.map(([x, z]) => [x, 0.035, z]), 0.03 + 0.015 * brillo, LISO, brillo < 1 ? '#7a4ab8' : '#cfa4ff', 14); q.forEach(([x, z], i) => i % 2 || h.en(x, z, 0.8 + 0.3 * brillo, '#8a38f0', 0.3 * brillo)); };
    grieta([[0.2, -7], [-0.5, -5.6], [0.5, -4.7]]); grieta([[0.5, -4.7], [-0.2, -4.1], [-0.6, -3.7]], 0.3); grieta([[0.5, -4.7], [1.7, -4.3], [2.6, -4.5], [3.4, -3.6], [4.4, -2.7]], 0.3); grieta([[-0.5, -5.6], [-1.9, -5.1], [-3, -5.3], [-4.6, -4.2], [-5.6, -4.4], [-7.3, -5]]); grieta([[4.4, -2.7], [6.4, -2.3], [7.6, -0.6]], 0.45);
    for (let i = 0; i < 9; i++) suelto(t, [(i % 2 ? 1 : -1) * (3.3 + (i % 3) * 0.8), 0.5 + (i % 4) * 0.55, -5.6 - i * 0.35], i * 40, 0.8, (a) => a.caja(0.8, 0.26, 0.6, 0, 0, 0, LISO, i % 2 ? '#7a688c' : '#a08aa8', [0.2, 0, 0.2]), (m, q) => { m.position.y = Math.sin(q * 0.8 + i) * 0.22; m.rotation.y = q * 0.15 + i; });
    const [cx, cz] = [-8.7, -7.1];
    suelto(t, [cx, 1.2, cz], 45, 0.85, (a, b) => { a.cil(3, 3, 0.3, 0, 0, -0.35, METAL, '#8a6a4a', 32, [M / 2, 0, 0]).aro(3, 0.24, 0, 0, 0, METAL, '#e0a848'); b.disco(2.88, 0, 0, 0, LISO, '#d8b4f0').disco(1.9, 0, 0, 0.02, LISO, '#c49ae6'); for (let i = 0; i < 12; i++) { const q = (i / 12) * TAU; a.caja(i % 3 ? 0.12 : 0.2, i % 3 ? 0.4 : 0.62, 0.08, Math.cos(q) * 2.4, Math.sin(q) * 2.4 - (i % 3 ? 0.2 : 0.31), 0.06, LISO, '#4a2466', [0, 0, q - M / 2]); }
      for (const [L, w, q] of [[2.2, 0.16, 0.16], [1.4, 0.24, 0.05]]) a.caja(w, L, 0.08, -Math.sin(q) * L * 0.5, Math.cos(q) * L * 0.5 - L / 2, 0.14, LISO, '#4a2466', [0, 0, q]); a.bola(0.2, 0, 0, 0.16, METAL, ORO); }, (m, q) => { m.position.y = Math.sin(q * 0.5) * 0.15; m.rotation.z = Math.sin(q * 0.37) * 0.04; });
    h.en(-8.6, -6.8, 3.2, '#a050ff', 0.35); light(-7.6, 3, -6.2, '#b070ff', 9);
  }

  // Orilla del claro: piedras y matas, siempre bajas por delante para no tapar a nadie.
  for (let i = 0; i < 46; i++) {
    const a = (i / 46) * TAU, x = CLARO.x + Math.cos(a) * 7.9, z = CLARO.z + Math.sin(a) * 5.25;
    if (Math.abs(x) < 2.8 || rand() < 0.3 || (x < -6 && z < 4.2)) continue;
    P(['forest/Rock_1_A_Color1.gltf', 'forest/Rock_3_E_Color1.gltf', 'forest/Grass_2_B_Color1.gltf'][i % 3], x + rand() * 0.4, z + rand() * 0.4, { rot: rand() * 360, scale: 0.45 + rand() * 0.4 });
  }
  // El bosque abraza el claro por detrás.
  const arboles = ['forest/Tree_1_A_Color1.gltf', 'forest/Tree_2_B_Color1.gltf', 'forest/Tree_3_A_Color1.gltf', 'forest/Tree_4_A_Color1.gltf'];
  for (let f = 0; f < 3; f++) for (let z = -D - 3.4; z < 3.4; z += 1.8) {
    if (ultimo && z < -2.6) continue;   // aquí asoma el Gran Reloj
    P(arboles[Math.floor(rand() * 4)], -W - 4.4 - f * 2.1 - rand(), z + rand(), { scale: 1.2 + f * 0.25 + rand() * 0.5, rot: rand() * 360, tint: ultimo ? ['#a89ad0', '#8678b0', '#665a90'][f] : ['#b8c8b0', '#8fa596', '#6d8480'][f] });
  }
  await o.cocer(t.turno); await l.cocer(t.turno); add(o.malla()); { const m = l.malla(); m.castShadow = m.receiveShadow = false; m.userData.noMerge = true; add(m); } add(h.malla());
}

export const HOGUERA = { calle, pintar, montar, caja, recortar, salida };
