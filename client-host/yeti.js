// Jefe 4, el Yeti Cuñado: la boca de su guarida. Aquí no hay magia, hay fuerza bruta: huellas, golpes y cosas lanzadas.
// Se apunta en la lista de jefes de arenas.js. Lo alto va al fondo y a los lados; por delante, todo bajito.
import * as THREE from 'three';
import { JEFES, punto, pino, calavera, FOSO, LISO, TABLA, METAL, TELA } from './arenas.js';
import { orlaNieve } from './jefes.js';
import { TAU } from './suelos.js';
import { banco } from './cementerio.js';
import * as E from './escarcha.js';
import * as R from './ruinas.js';

const ROCA = ['#5c7694', '#4d6684', '#6c88a6', '#435a78'], HIELO = ['#a8d2ea', '#8cc0e0', '#c6e6f6'], NIEVE = '#eef6fd', TRONCO = '#6a4c3a', CLARO = '#c49a68', HUELLA = '#6f9cc0';
const tumbado = [-Math.PI / 2, 0, 0];

// Sin las vetas de la piedra: la imagen se coge de un solo punto liso.
const lisa = (geo) => { const u = geo.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, 0.52, 0.52); return geo; };
const monton = (o, x, y, z, a, b, c, color = NIEVE) => o.forma(lisa(new THREE.IcosahedronGeometry(1, 2)), LISO, color, [x, y, z], [0, x * 3 + z, 0], [a, b, c]);
// Roca con la nieve posada encima: la misma forma, en blanco y un poco más arriba.
function nevada(o, r, x, y, z, color, esc = [1, 1, 1], rot = [x, z * 2, 0], capa = 0.3) {
  o.forma(new THREE.DodecahedronGeometry(r, 0), LISO, color, [x, y, z], rot, esc);
  if (capa) o.forma(lisa(new THREE.DodecahedronGeometry(r * 0.93, 0)), LISO, NIEVE, [x, y + r * capa * esc[1], z - r * 0.08], rot, esc);
}
const carambano = (o, x, y, z, h, r = 0.18, color = '#dff4ff') => o.forma(new THREE.ConeGeometry(r, h, 6), LISO, color, [x, y - h / 2, z], [Math.PI, x, 0]);
const pua = (o, x, y, z, h, r, color, rx = 0, rz = 0) => o.forma(new THREE.ConeGeometry(r, h, 5), LISO, color, [x, y + h / 2, z], [rx, x * 3, rz]);
const bloque = (o, x, y, z, w, h, d, color, rot) => o.caja(w, h, d, x, y, z, LISO, color, rot);
// Pisada del Yeti en relieve: planta, cuatro dedos y sus uñas. `y`: altura del suelo.
function pisada(o, x, y, z, s, giro) {
  const c = Math.cos(giro), n = Math.sin(giro), q = (a, b) => [x + (a * c + b * n) * s, y, z + (b * c - a * n) * s];
  const disco = (a, b, r, largo, alto, color) => { const [u, v, w] = q(a, b); o.forma(new THREE.CircleGeometry(r * s, 14), LISO, color, [u, v + alto, w], [-Math.PI / 2, 0, giro], [1, largo, 1]); };
  disco(0, 0, 0.5, 1.35, 0.012, '#f6fbff'); disco(0, 0, 0.43, 1.35, 0.024, HUELLA);
  for (let i = 0; i < 4; i++) { const a = -0.42 + i * 0.28, b = -0.86 + Math.abs(i - 1.5) * 0.1; disco(a, b, 0.17, 1.2, 0.012, '#f6fbff'); disco(a, b, 0.135, 1.2, 0.024, HUELLA); disco(a * 1.08, b - 0.27, 0.05, 2, 0.026, '#456f94'); }
}
// Tronco partido de cuajo: tocón con astillas.
function astillado(o, x, z, h, r) {
  o.cil(r * 1.25, r, h, x, 0, z, TABLA, TRONCO, 9);
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; o.forma(new THREE.ConeGeometry(r * 0.3, 0.35 + (i % 3) * 0.25, 4), LISO, CLARO, [x + Math.cos(a) * r * 0.65, h + 0.14, z + Math.sin(a) * r * 0.65], [0.1 * Math.sin(a), a, 0]); }
  monton(o, x, 0, z, r * 2.6, 0.3, r * 2.2);
}
// Pino arrancado, a lo largo de su x: el cepellón con las raíces al aire a la izquierda y la copa a la derecha.
function arrancado(t, gr, r, gira, s) {
  const { o } = t, [x, z, rot] = punto(gr, r); o.marco(x, z, rot + gira, s);
  o.cil(0.3, 0.22, 3, 0, -0.9, 0, TABLA, TRONCO, 9, [0, 0, -Math.PI / 2]);
  o.roca(0.8, -1.6, 0.65, 0, '#6b5548', 1.1, 2);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; o.tubo([[-1.6, 0.65, 0], [-1.95, 0.65 + Math.sin(a) * 0.7, Math.cos(a) * 0.7], [-2.1 - (i % 3) * 0.2, 0.65 + Math.sin(a + 0.3) * 1.25, Math.cos(a + 0.3) * 1.2]], 0.08, TABLA, TRONCO, 6); }
  for (let i = 0; i < 3; i++) { const q = 1.15 - i * 0.28; o.cil(q, 0.1, 1.3, 1.5 + i * 0.75, -0.05, 0, LISO, ['#3f7264', '#4a8070', '#3f7264'][i], 9, [0, 0, -Math.PI / 2]); monton(o, 1.4 + i * 0.75, 0.6 + q * 0.55, 0, 0.45, 0.16, q * 0.6); }
  monton(o, -1.4, 0, 0.7, 1.1, 0.35, 0.6); monton(o, 0.6, 0, -0.5, 1.3, 0.28, 0.5);
}
// Mochila de explorador, con su esterilla.
function mochila(o, x, z, giro, color) { o.caja(0.5, 0.62, 0.34, x, 0.02, z, TELA, color, [-0.35, giro, 0.15]).caja(0.4, 0.24, 0.16, x + Math.sin(giro) * 0.24, 0.08, z + Math.cos(giro) * 0.24, LISO, '#8a6242', [-0.35, giro, 0.15]).cil(0.12, 0.12, 0.66, x, 0.4, z - 0.12, LISO, '#d8a850', 9, [0, giro, Math.PI / 2 + 0.15]); monton(o, x, 0.62, z - 0.1, 0.24, 0.07, 0.16); }
function pico(o, x, z, giro) { o.cil(0.035, 0.035, 1.05, x, 0.02, z, TABLA, CLARO, 6, [0.5, giro, 0.25]); o.forma(new THREE.TorusGeometry(0.42, 0.05, 5, 10, 1.7), METAL, '#8c98a8', [x - 0.12, 0.66, z + 0.28], [0, giro, 0.75]); }

JEFES[3] = {
  piedra: '#a9c8dc', orilla: '#7f9ab4', dado: null, escala: 0.9, lejos: 2.5, fuegos: [],
  hueco: (gr) => Math.abs(((gr + 135 + 540) % 360) - 180) < 17,   // sin rocas delante de la cueva
  ondas: (gr) => Math.sin((gr * Math.PI) / 24) * 0.25 + Math.sin((gr * Math.PI) / 41 + 1) * 0.2,

  // El borde: témpanos partidos y ventisqueros que se comen la orilla.
  borde(t, enPuerta) {
    const { o, rand, R: RR } = t;
    for (let i = 0; i < 58; i++) {
      const gr = (i + rand() * 0.5) * (360 / 58), [x, z, rot] = punto(gr, RR + 0.25 + orlaNieve((gr * Math.PI) / 180)), k = rand();
      if (enPuerta(x, z, 2.5) || this.hueco(gr)) continue;   // la lengua de la cueva queda abierta
      const alto = x + z < -4 ? 1 : 0.6; o.marco(x, z, rot);
      if (k < 0.55) bloque(o, 0, -0.3, 0, 0.6 + rand() * 0.7, (0.5 + rand() * 0.45) * alto + 0.2, 0.5, HIELO[i % 3], [(rand() - 0.5) * 0.7, rand() * 0.8, (rand() - 0.5) * 0.6]);
      if (k > 0.35) monton(o, 0, 0, 0.15, 0.7 + rand() * 0.5, 0.3 * alto + 0.08, 0.55 + rand() * 0.3);
    }
  },
  foso(t, x, z, i) {
    const { o, rand } = t, r = 0.4 + rand() * 0.45; o.marco();
    if (i % 4 === 1) { for (const s of [-1, 1]) pua(o, x + s * 0.22, -0.2, z, 0.8 + rand() * 0.5, 0.26, HIELO[1], 0, s * -0.35); }
    else o.cil(r, r * 0.92, 0.2, x, -0.08, z, LISO, i % 2 ? '#eef8ff' : '#cfe6f4', 5 + (i % 3), [(rand() - 0.5) * 0.35, rand() * 6, (rand() - 0.5) * 0.35]);
  },

  grande(t) {
    const { o, l, rand } = t, F = (x, z) => t.sitio(x, z);
    // La lengua de hielo: prolonga la arena hasta dentro de la cueva, un poco más alta que ella.
    const lengua = (ancho, z0, z1, y, h, color) => { const f = new THREE.Shape(), n = 7; for (let i = 0; i <= n; i++) f.lineTo(-ancho(i / n) - rand() * 0.25, -(z0 + ((z1 - z0) * i) / n)); for (let i = n; i >= 0; i--) f.lineTo(ancho(i / n) + rand() * 0.25, -(z0 + ((z1 - z0) * i) / n)); o.forma(lisa(new THREE.ExtrudeGeometry(f, { depth: h, bevelEnabled: false })), LISO, color, [0, y, 0], tumbado); };
    lengua((k) => 4 + k * 0.3, -3, 5.3, -0.3, 0.36, '#9cc6de'); lengua((k) => 3.8 + k * 0.1, -3, 3.4, 0.05, 0.2, '#b2d6ea');
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) monton(o, s * (4.5 + rand() * 0.5), 0, 0.8 + i * 0.85, 0.8 + rand() * 0.4, 0.45 + rand() * 0.2, 0.6);
    for (let i = 0; i < 9; i++) monton(o, -3.7 + i * 0.92, 0, 5.3 + rand() * 0.2, 0.75, 0.07, 0.35 + rand() * 0.2);
    pisada(o, -0.8, 0.26, 0.4, 0.95, 0.12); pisada(o, 0.95, 0.26, 1.7, 0.95, -0.08); pisada(o, -0.85, 0.26, 2.75, 0.95, 0.1); pisada(o, 0.8, 0.07, 4.3, 0.95, -0.05);
    // El fondo de la cueva: cada vez más azul y más hondo.
    o.caja(9, 4.6, 0.3, 0, 0, -3.2, LISO, '#0c1c30');
    for (const [r, c, z] of [[3.9, '#0e2a48', -3], [2.9, '#134066', -2.95], [1.9, '#1c639a', -2.9], [1, '#3a9ad8', -2.85]]) l.disco(r, 0, 1.7, z, LISO, c);
    for (const [x, h, g] of [[-2.2, 2, 0.2], [-1.7, 1.3, -0.1], [2.1, 2.2, -0.2], [1.6, 1.2, 0.15]]) l.cristal(0.3, h, x, h * 0.4, -2.3, '#5cc0f4', [0, x, g]);
    // Dos arcos de roca: uno de hielo por dentro y otro más bruto por fuera.
    for (let i = 0; i <= 12; i++) { const a = Math.PI * (i / 12), x = Math.cos(a) * 4.35, y = Math.sin(a) * 4.3 + 0.2; o.forma(new THREE.DodecahedronGeometry(0.85 + rand() * 0.35, 0), LISO, HIELO[i % 3], [x, y, -0.5 + rand() * 0.3], [rand() * 3, rand() * 3, 0]); }
    for (let i = 0; i <= 11; i++) { const a = Math.PI * (i / 11), x = Math.cos(a) * 5.8, y = Math.sin(a) * 5.3 + 0.1; nevada(o, 1.5 + rand() * 0.45, x, y, -1.3 - rand() * 0.5, ROCA[i % 4], [1, 1.1, 1], [rand() * 3, rand() * 3, 0], y > 2 ? 0.34 : 0); }
    // La montaña de detrás y los riscos de los lados, que bajan hacia la arena.
    for (const [x, h, r, z] of [[0, 8.4, 4, -4.6], [-4.6, 7, 3.2, -3.8], [4.6, 6.6, 3.2, -3.8]]) { o.forma(new THREE.ConeGeometry(r, h, 6), LISO, ROCA[3], [x, h / 2, z], [0, x, 0]); o.forma(new THREE.ConeGeometry(r * 0.42, h * 0.4, 6), LISO, NIEVE, [x, h * 0.81, z], [0, x, 0]); }
    for (const s of [-1, 1]) for (const [x, r, z, a] of [[7.5, 1.75, -0.9, 1.7], [9, 1.4, 0.2, 1.35], [10, 1.05, 1.5, 1], [6.9, 1.05, 1.1, 0.95]]) nevada(o, r, s * x, r * 0.55, z, ROCA[(x | 0) % 4], [1, a, 1], [0.2, x * s, 0.1], 0.32);
    // Colmillos: carámbanos arriba y púas de hielo abajo. La cueva también enseña los dientes.
    for (let i = -7; i <= 7; i++) { const x = i * 0.53, y = Math.sqrt(Math.max(0, 1 - (x / 4.35) ** 2)) * 4.3 + 0.1; carambano(o, x, y - 0.35, 0.35, (i % 2 ? 0.8 : 1.5) + (Math.abs(i) === 4 ? 0.9 : 0) + rand() * 0.3, Math.abs(i) === 4 ? 0.28 : 0.19); }
    for (const s of [-1, 1]) for (const [x, h, r] of [[3.5, 1.8, 0.38], [4.2, 2.5, 0.48], [4.9, 1.5, 0.42]]) pua(o, s * x, 0, 0.7 + (x - 3.5) * 0.4, h, r, HIELO[(x * 2 | 0) % 3], 0.1, s * 0.16);
    for (const x of [-6.4, -5.8, 5.7, 6.3]) carambano(o, x, 3.6, 0.4, 0.9 + rand() * 0.5);
    // Zarpazos en la roca.
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) o.caja(0.12, 1.5 - Math.abs(i - 1) * 0.3, 0.05, s * (7.1 + i * 0.36), 0.9, 0.85 - i * 0.05, LISO, '#1c2c42', [0, s * 0.2, s * -0.35]);
    // La despensa: huesos y un cráneo a la entrada.
    calavera(t, 2.35, 0.5, 1.3, 0.3, '#22344c'); for (const [x, z, g] of [[1.9, 1.9, 0.4], [2.7, 2, 1.4], [-2.5, 1.5, 0.9]]) o.cil(0.06, 0.06, 0.8, x, -0.05, z, LISO, '#e2dcc8', 6, [Math.PI / 2, 0, g]);
    let [u, v] = F(0, 1.2); t.light(u, 2.4, v, '#78c4ff', 15); t.halos.en(u, v, 3.4, '#58b4ff', 0.24); [u, v] = F(-4.5, 4); t.light(u, 4.2, v, '#d4ecff', 12);
  },

  lados(t) {
    const { o, l, rand, R: RR, add, con } = t, fuera = RR + FOSO, en = (gr, r) => punto(gr, fuera + r);
    // Ventisqueros por todas partes, unos encima de la orilla.
    for (let i = 0; i < 34; i++) { const gr = i * 10.6 + rand() * 6, [x, z, rot] = en(gr, 0.5 + rand() * 2.4); if (Math.abs(x) < 3.4 || (gr > 205 && gr < 262)) continue; o.marco(x, z, rot); const a = 0.9 + rand() * 1.1; monton(o, 0, 0, 0, a, (x + z < 0 ? 0.6 : 0.34) * a * 0.6, a * 0.65); }

    // A la izquierda, la fuerza bruta: árboles arrancados y partidos, y la roca que lanzó.
    arrancado(t, 171, fuera + 2.9, 12, 1.15); arrancado(t, 141, fuera + 2.5, -20, 0.85);
    for (const [gr, r, h] of [[-176, 1.6, 1.3], [-168, 3.8, 1.8], [160, 1.3, 0.7], [-60, 2.2, 1.6], [128, 3.6, 0.6]]) { const [x, z] = en(gr, r); o.marco(x, z); astillado(o, 0, 0, h, 0.32); }
    { const [x, z, rot] = en(-161, 1.5); o.marco(x, z, rot); nevada(o, 1.3, 0, 0.85, 0, ROCA[0], [1, 0.95, 1], [0.4, 1, 0.2], 0.28); for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; pua(o, Math.cos(a) * 1.35, -0.15, Math.sin(a) * 1.35, 0.7 + rand() * 0.4, 0.28, HIELO[i % 3], Math.sin(a) * 0.7, -Math.cos(a) * 0.7); } }
    // El tronco lanzado, clavado de punta en la orilla de la derecha.
    { const [x, z, rot] = en(-52, 0.7); o.marco(x, z, rot); o.cil(0.34, 0.27, 3.6, 0.2, -0.3, 0, TABLA, TRONCO, 9, [-0.5, 0, 0.45]); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; o.forma(new THREE.ConeGeometry(0.1, 0.5, 4), LISO, CLARO, [-0.62 + Math.cos(a) * 0.17, 3.05, -0.82 + Math.sin(a) * 0.17], [-0.5, 0, 0.45]); } monton(o, 0.6, 0, 0.4, 0.9, 0.35, 0.8); for (const s of [-1, 1]) pua(o, 0.7 + s * 0.55, -0.1, 0.5, 0.8, 0.26, HIELO[1], 0.3, -s * 0.6); }

    // A la derecha, lo que queda de la expedición: tienda rajada, trineo volcado y sus trastos.
    { const [x, z, rot] = en(-22, 3.6); o.marco(x, z, rot + 25, 1.15); t.l.marco(x, z, rot + 25, 1.15);
      o.cil(0.05, 0.05, 1.9, -1.1, 0, 0, TABLA, CLARO, 6, [0, 0, 0.12]).cil(0.05, 0.05, 1.3, 1.1, 0, 0, TABLA, CLARO, 6, [0, 0, -0.5]);
      const tela = (pts, color) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(pts.flatMap((_, i) => [[0, 0], [1, 0], [0.5, 1]][i % 3]), 2)); g.computeVertexNormals(); o.forma(g, TELA, color, [0, 0, 0]); };
      tela([[-1.2, 1.85, 0], [-1.7, 0, 1.2], [0.3, 0, 1.25], [-1.2, 1.85, 0], [0.3, 0, 1.25], [0.55, 0.95, 0.1]], '#d88a48'); tela([[0.55, 0.95, 0.1], [0.7, 0, 1.2], [1.5, 0, 1.05], [0.55, 0.95, 0.1], [1.5, 0, 1.05], [1.4, 1.1, 0]], '#c87a40'); tela([[-1.2, 1.85, 0], [1.4, 1.1, 0], [1.5, 0, -1.2], [-1.2, 1.85, 0], [1.5, 0, -1.2], [-1.6, 0, -1.2]], '#b86c3a');
      monton(o, -1.3, 0, 1, 0.9, 0.3, 0.5); monton(o, 1.5, 0, 0.6, 0.8, 0.35, 0.7); }
    { const [x, z, rot] = en(-8, 1.9); o.marco(x, z, rot - 20, 1.1);   // el trineo, patas arriba
      for (let i = 0; i < 4; i++) o.caja(1.9, 0.07, 0.17, 0, 0.42, -0.36 + i * 0.24, TABLA, '#a06a40', [0.25, 0, 0.12]);
      for (const s of [-0.42, 0.42]) o.tubo([[-1.05, 0.72, s], [0.6, 0.98, s], [1.15, 0.85, s], [1.3, 0.5, s]], 0.045, METAL, '#b8c4d0', 10).cil(0.04, 0.04, 0.42, -0.5, 0.42, s, TABLA, CLARO, 5).cil(0.04, 0.04, 0.42, 0.5, 0.52, s, TABLA, CLARO, 5);
      monton(o, -0.7, 0, 0.3, 0.9, 0.4, 0.7); }
    for (const [gr, r, roto] of [[-14, 1.3, true], [2, 3, true], [-30, 1.5, false], [10, 1.7, true]]) { const [x, z] = en(gr, r); E.cajaNevada(con, x, z, rand() * 90, 0.95, roto); }
    for (const [gr, r, c] of [[-17, 2.3, '#4a7ab0'], [6, 1.6, '#c86048'], [150, 1.4, '#58a070']]) { const [x, z, rot] = en(gr, r); o.marco(x, z, rot); mochila(o, 0, 0, 0.3, c); }
    for (const [gr, r] of [[-4, 3.4], [15, 2.6], [122, 1.7]]) { const [x, z, rot] = en(gr, r); o.marco(x, z, rot); pico(o, 0, 0, 0.4); }
    { const [x, z] = en(-1, 1.4); E.sacoNevado(con, x, z, 0.9); }
    // El farol, que sigue encendido: el único punto cálido de la sala.
    { const [x, z, rot] = en(-12, 2.9); o.marco(x, z, rot); l.marco(x, z, rot); o.cil(0.2, 0.2, 0.08, 0, 0.05, 0, METAL, '#4c5460', 8).cil(0.2, 0.08, 0.14, 0, 0.5, 0, METAL, '#4c5460', 8).aro(0.13, 0.02, 0, 0.72, 0, METAL, '#4c5460'); l.cil(0.14, 0.14, 0.37, 0, 0.13, 0, LISO, '#ffd070', 8); t.halos.en(x, z, 2.8, '#ffb050', 0.34); t.light(x, 1.5, z, '#ffb868', 11); }
    // Un explorador congelado, con sentido del humor: del bloque solo asoman la mano, el gorro y las botas.
    { const [x, z, rot] = en(-37, 2.6); o.marco(x, z, rot, 1.1); bloque(o, 0, -0.1, 0, 1.15, 1.75, 0.95, '#a4d6f0', [0.05, 0.2, -0.06]); bloque(o, 0.1, 1.55, 0, 0.7, 0.35, 0.65, '#c6e8f8', [0.1, 0.5, 0.1]); o.disco(0.3, 0.02, 0.85, 0.53, LISO, '#6a9cbc').caja(0.42, 0.75, 0.02, 0.02, 0.02, 0.52, LISO, '#6a9cbc');
      o.bola(0.27, 0.05, 1.92, 0.02, LISO, '#c86048', [1, 0.75, 1]).bola(0.09, 0.05, 2.16, 0.02, LISO, '#f4eee0').cil(0.07, 0.07, 0.45, 0.72, 1, 0.1, LISO, '#c86048', 7, [0, 0, -1]).bola(0.1, 0.98, 1.38, 0.1, LISO, '#e8b840'); for (const s of [-0.2, 0.2]) o.caja(0.18, 0.15, 0.42, s, 0, 0.62, LISO, '#5a4030'); monton(o, 0, 0, 0.1, 1.2, 0.18, 0.9); }
    // Huesos discretos y ramas.
    for (const [gr, r, n] of [[178, 1.3, 5], [22, 3, 4], [114, 2.6, 5]]) { const [x, z] = en(gr, r); R.huesos(con, x, z, 0.45, n, 1); }
    for (const [gr, r, g] of [[152, 3.2, 20], [36, 2.2, 80], [62, 2, 10], [104, 1.9, 60], [-184, 4, 40]]) { const [x, z] = en(gr, r); E.ramaCaida(con, x, z, g, 1.1); }
    // Bloques de hielo partidos y cristales.
    for (const [gr, r, s] of [[-154, 3.6, 1.3], [-186, 1.5, 0.9], [-44, 4.4, 1.3], [-28, 1, 0.8], [132, 1.4, 0.8], [20, 1.3, 0.8], [48, 1.8, 0.6], [74, 1.7, 0.5]]) {
      const [x, z, rot] = en(gr, r); o.marco(x, z, rot, s); l.marco(x, z, rot, s);
      for (const [dx, h, g] of [[0, 1.9, 0.08], [0.55, 1.2, -0.38], [-0.5, 1, 0.42]]) pua(o, dx, -0.1, 0, h, 0.36, HIELO[(dx > 0) + (dx < 0) * 2], 0, g); bloque(o, 0.8, -0.1, 0.6, 0.7, 0.4, 0.5, HIELO[0], [0.3, 0.5, 0.2]); bloque(o, -0.75, -0.1, 0.55, 0.5, 0.5, 0.45, HIELO[2], [0.5, 1.1, 0.3]);
      l.cristal(0.14, 0.5, 0.1, 0.35, 0.4, '#a8ecff'); t.halos.en(x, z, 1.9 * s, '#70c8ff', 0.2);
    }
    for (const [gr, r, c] of [[-170, 1.6, '#bfe2ff'], [135, 1.6, '#bfe2ff'], [35, 1.8, '#cfe8ff']]) { const [x, z] = en(gr, r); t.light(x, 3, z, c, 9); }
    // Bosque de detrás, con algún pino descabezado.
    for (const [gr, r, h] of [[-178, 5.4, 3.6], [-172, 6.8, 4.2], [165, 5.6, 3], [-46, 7, 4], [-33, 6.4, 3.6], [-14, 6.4, 3.8], [4, 5.6, 3], [156, 6, 3.4]]) { const [x, z] = en(gr, r); o.marco(x, z); pino(o, 0, 0, h); }
    // Niebla fría, baja.
    for (const [gr, r, w, d] of [[-135, 1.5, 13, 8], [-168, 3, 11, 9], [-25, 3, 11, 9], [135, 3, 12, 8], [45, 3.2, 14, 8]]) { const [x, z] = en(gr, r); add(banco(t.time, x, 0.4, z, w, d, 0.34)); }
  },
};
