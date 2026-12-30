// Maleza del bosque: matas, helechos, flores, troncos, raíces, tocones y restos de campamento.
// Como en adornos.js, cada pieza se coloca con (x, z, giro en grados) sobre los talleres t.o (sólido) y t.l (luz).
import * as THREE from 'three';
import { LISO, TABLA, METAL, TELA, seta } from './arenas.js';
import { TAU } from './suelos.js';

export const VERDES = ['#5f9a3c', '#76ae48', '#4a853a', '#8aba50'];
const CORTEZA = '#8a6244', MUSGO = '#6f9a44', CORTE = '#d8b078';
const pon = (t, x, z, rot = 0, s = 1) => { t.o.marco(x, z, rot, s); t.l.marco(x, z, rot, s); return t; };
const elige = (t, l) => l[Math.floor(t.rand() * l.length)];

// Hoja curva: sale del suelo, sube y cae hacia fuera. `ancho(u)` da su forma de la base a la punta.
function hoja(o, a, largo, alto, w, color, dentada = false) {
  const n = dentada ? 10 : 5, geo = new THREE.PlaneGeometry(1, 1, 1, n), p = geo.attributes.position, c = Math.cos(a), s = Math.sin(a);
  for (let i = 0; i < p.count; i++) {
    const u = p.getY(i) + 0.5, lado = p.getX(i) * 2, paso = Math.round(u * n);
    const b = w * Math.sin(Math.PI * Math.min(1, u * 0.85 + 0.15)) * (dentada && paso % 2 ? 0.5 : 1), r = largo * u;
    p.setXYZ(i, c * r - s * lado * b, Math.sin(u * 2.3) * alto + 0.03 - Math.abs(lado) * b * 0.25, s * r + c * lado * b);
  }
  geo.computeVertexNormals();
  o.forma(geo, LISO, color, [0, 0, 0]);
}
export function helecho(t, x, z, s = 1) {
  const { o } = pon(t, x, z, t.rand() * 360, s), n = 8, c = elige(t, ['#5c9a3e', '#6fae46', '#4c8a44']);
  for (let i = 0; i < n; i++) hoja(o, (i / n) * TAU + t.rand() * 0.3, 0.6 + t.rand() * 0.25, 0.34 + t.rand() * 0.14, 0.13, i % 3 ? c : '#86b850', true);
}
export function hierbaAlta(t, x, z, s = 1, n = 11) {
  const { o } = pon(t, x, z, t.rand() * 360, s);
  for (let i = 0; i < n; i++) { const a = t.rand() * TAU; hoja(o, a, 0.16 + t.rand() * 0.28, 0.35 + t.rand() * 0.3, 0.04, elige(t, ['#7ab048', '#5f983c', '#9cc05a'])); }
}
// Arbusto redondeado, de varias bolas desiguales; a veces con bayas.
export function mata(t, x, z, s = 1, bayas = null) {
  const { o } = pon(t, x, z, t.rand() * 360, s), c = elige(t, VERDES), claro = '#' + new THREE.Color(c).lerp(new THREE.Color('#d8e880'), 0.3).getHexString();
  const bolas = [[0, 0.36, 0, 0.42]];
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + t.rand() * 0.6, k = 0.3 + t.rand() * 0.18; bolas.push([Math.cos(a) * k, 0.18 + t.rand() * 0.16, Math.sin(a) * k, 0.2 + t.rand() * 0.12]); }
  bolas.forEach(([a, b, d, r], i) => o.forma(new THREE.IcosahedronGeometry(r, 1), LISO, i % 2 ? c : claro, [a, b, d], [i, i * 2, 0], [1, 0.85, 1]));
  if (bayas) for (let i = 0; i < 7; i++) { const a = i * 2.4, k = 0.2 + (i % 3) * 0.13; o.bola(0.05, Math.cos(a) * k, 0.72 - k * 0.6, Math.sin(a) * k + 0.05, LISO, bayas); }
}
export function florecillas(t, x, z, color = '#f4eede', n = 6) {
  const { o } = pon(t, x, z);
  for (let i = 0; i < n; i++) {
    const a = i * 2.4, k = 0.1 + i * 0.07, h = 0.2 + t.rand() * 0.16, u = Math.cos(a) * k, v = Math.sin(a) * k;
    o.cil(0.014, 0.014, h, u, 0, v, LISO, '#5f983c', 4).cil(0.075, 0.09, 0.035, u, h, v, LISO, color, 6).cil(0.035, 0.03, 0.03, u, h + 0.03, v, LISO, '#f0b83c', 6);
  }
}
// Seta pequeña, de color liso y con motas: a este tamaño los lunares de la imagen se verían oscuros.
function setita(o, x, z, h, r, color) {
  o.cil(r * 0.4, r * 0.28, h, x, 0, z, LISO, '#f0e4c8', 7).torno([[r * 0.25, r * 0.1], [r, 0], [r * 0.92, r * 0.32], [r * 0.55, r * 0.7], [0, r * 0.82]], x, h - 0.02, z, LISO, color, 10);
  for (const [a, k, y] of [[0.8, 0.62, 0.62], [2.6, 0.5, 0.7], [4.6, 0.68, 0.55], [0, 0, 0.8]]) o.bola(r * 0.15, x + Math.cos(a) * r * k, h + r * y, z + Math.sin(a) * r * k, LISO, '#fff4dc', [1, 0.5, 1]);
}
// Corro desigual de setitas; con `luz` brillan un poco.
export function setitas(t, x, z, n = 5, colores = ['#f08a5a', '#f4bc58', '#b886dc'], luz = null, abierto = 0.5) {
  const { o, l } = pon(t, x, z);
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + t.rand() * 0.5, k = abierto * Math.sqrt((i + 0.3) / n), r = 0.09 + t.rand() * 0.11, h = 0.12 + t.rand() * 0.2, u = Math.cos(a) * k, v = Math.sin(a) * k;
    if (luz) { o.cil(r * 0.35, r * 0.25, h, u, 0, v, LISO, '#e8e4cc', 6); l.bola(r * 0.85, u, h, v, LISO, luz, [1, 0.65, 1]); } else setita(o, u, v, h, r, colores[i % colores.length]);
  }
  if (luz) t.h.en(x, z, 0.7 + abierto, luz, 0.17);
}
export function musgosa(t, x, z, r = 0.4) {   // piedra con su gorro de musgo
  const { o } = pon(t, x, z, t.rand() * 360);
  o.roca(r, 0, r * 0.3, 0, '#8f948c', 0.7, 1).roca(r * 0.5, r * 0.95, r * 0.12, r * 0.3, '#a0a498', 0.7, 2).bola(r * 0.72, -r * 0.08, r * 0.62, 0, LISO, MUSGO, [1, 0.36, 0.9]);
}
// Corte de un tronco: disco claro con anillos, mirando a +y antes de girar.
const corte = (o, r, p, rot) => { o.disco(r, ...p, LISO, CORTE, rot); for (const k of [0.68, 0.36]) o.aro(r * k, 0.014, ...p, LISO, '#a87a4c', rot); };
export function tocon(t, x, z, r = 0.42, hacha = false) {
  const { o } = pon(t, x, z, t.rand() * 60);
  o.torno([[r * 1.35, 0], [r * 1.05, 0.12], [r * 0.95, 0.3], [r, 0.5]], 0, 0, 0, TABLA, CORTEZA, 10); corte(o, r * 0.99, [0, 0.505, 0], [-Math.PI / 2, 0, 0]);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.4; o.tubo([[Math.cos(a) * r, 0.16, Math.sin(a) * r], [Math.cos(a) * r * 1.6, 0.07, Math.sin(a) * r * 1.6], [Math.cos(a + 0.2) * r * 2.1, -0.05, Math.sin(a + 0.2) * r * 2.1]], 0.08, TABLA, CORTEZA, 4); }
  o.bola(r * 0.5, -r * 0.65, 0.42, r * 0.5, LISO, MUSGO, [1, 0.5, 1]);
  if (hacha) o.cil(0.035, 0.03, 0.8, 0.28, 0.6, 0, TABLA, '#b8844e', 6, [0, 0, -0.75]).caja(0.3, 0.2, 0.06, 0.02, 0.5, 0, METAL, '#b8c0cc', [0, 0, -0.75]); else seta(o, r * 1.05, 0.15, 0.22, 0.14, '#e2a03a', -0.2);
}
// Cilindro con la veta de la madera a lo largo.
function leno(r0, r1, largo) { const g = new THREE.CylinderGeometry(r0, r1, largo, 10), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i), u.getX(i)); return g; }
// Tronco caído, a lo largo de su x: hueco por una punta, con musgo, ramas rotas y setitas encima.
export function troncoCaido(t, x, z, rot, largo = 2.6, r = 0.32) {
  const { o } = pon(t, x, z, rot), tumbado = [0, 0, Math.PI / 2];
  o.forma(leno(r * 0.86, r, largo), TABLA, CORTEZA, [0, r * 0.85, 0], tumbado);
  corte(o, r * 0.99, [largo / 2 + 0.004, r * 0.85, 0], [0, Math.PI / 2, 0]); o.disco(r * 0.6, largo / 2 + 0.014, r * 0.85, 0, LISO, '#3a2a22', [0, Math.PI / 2, 0]);
  corte(o, r * 0.85, [-largo / 2 - 0.004, r * 0.85, 0], [0, -Math.PI / 2, 0]);
  for (const [k, s] of [[-0.24, 1], [0.2, -1]]) o.tubo([[largo * k, r, s * r * 0.5], [largo * k + 0.1, r * 1.8, s * r * 1.5], [largo * k + 0.28, r * 2.3, s * r * 1.9]], 0.07, TABLA, CORTEZA, 4);
  for (const [k, w] of [[-0.32, 0.4], [0.03, 0.55], [0.34, 0.34]]) o.bola(w, largo * k, r * 1.45, 0.03, LISO, MUSGO, [1, 0.3, 0.6]);
  for (const k of [-0.12, -0.05, 0.14]) seta(o, largo * k, r * 0.4, r * 1.5 + 0.2, 0.12, '#e2a03a', 0.1);
}
// Raíces que salen y se vuelven a meter en la tierra.
export function raices(t, x, z, rot, s = 1) {
  const { o } = pon(t, x, z, rot, s);
  for (const [dx, l, h, r] of [[-0.35, 1.7, 0.3, 0.1], [0, 2.2, 0.38, 0.13], [0.4, 1.4, 0.24, 0.09]]) o.tubo([[dx * 0.5, 0.32, -0.3], [dx, h, l * 0.25], [dx * 1.5 + 0.1, 0.02, l * 0.52], [dx * 1.8, h * 0.45, l * 0.75], [dx * 2.3, -0.08, l]], r, TABLA, CORTEZA, 10);
}
// Árbol de copa irregular con el tronco torcido. `echa`: hacia dónde se inclina la copa.
export function arbol(t, x, z, h, echa = [0, 0], color = null) {
  const { o } = pon(t, x, z), [ex, ez] = echa, c = new THREE.Color(color ?? elige(t, VERDES)), r = h * 0.3, y = h - r * 0.75;
  const tono = (k) => '#' + c.clone().lerp(new THREE.Color(k < 0 ? '#24502e' : '#dcec84'), Math.abs(k)).getHexString();
  o.tubo([[0, -0.1, 0], [-ex * 0.12, h * 0.25, -ez * 0.12], [ex * 0.5, h * 0.5, ez * 0.5], [ex, y, ez]], h * 0.055, TABLA, CORTEZA, 7);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.6; o.tubo([[0, h * 0.09, 0], [Math.cos(a) * h * 0.09, h * 0.035, Math.sin(a) * h * 0.09], [Math.cos(a) * h * 0.17, -0.05, Math.sin(a) * h * 0.17]], h * 0.028, TABLA, CORTEZA, 4); }
  o.tubo([[ex * 0.5, h * 0.5, ez * 0.5], [ex * 0.6 + r * 0.5, h * 0.6, ez * 0.6 + r * 0.4]], h * 0.025, TABLA, CORTEZA, 3);
  const copa = (a, b, d, q, k) => o.forma(new THREE.IcosahedronGeometry(q, 2), LISO, tono(k), [ex + a, b, ez + d], [a, d, 0], [1, 0.78, 1]);
  const giro = t.rand() * TAU, n = 4 + Math.floor(t.rand() * 3);
  copa(0, y, 0, r * 0.85, 0);
  for (let i = 0; i < n; i++) { const a = giro + (i / n) * TAU + t.rand() * 0.6, k = r * (0.5 + t.rand() * 0.4); copa(Math.cos(a) * k, y - r * (0.35 - t.rand() * 0.5), Math.sin(a) * k, r * (0.38 + t.rand() * 0.24), i % 2 ? -0.16 : 0.06); }
  copa(Math.cos(giro) * r * 0.3, y + r * 0.36, Math.sin(giro) * r * 0.3, r * 0.52, 0.12);
}
// Señal de madera con dos flechas torcidas.
export function senal(t, x, z, rot) {
  const { o } = pon(t, x, z, rot);
  o.cil(0.08, 0.065, 1.55, 0, 0, 0, TABLA, CORTEZA, 7, [0, 0, 0.07]);
  for (const [y, s, g, c] of [[1.08, 1, 0.08, '#c8965a'], [0.68, -1, -0.12, '#b8844e']]) {
    const f = new THREE.Shape(); f.moveTo(-0.42 * s, -0.14); f.lineTo(0.42 * s, -0.14); f.lineTo(0.66 * s, 0); f.lineTo(0.42 * s, 0.14); f.lineTo(-0.42 * s, 0.14);
    o.forma(new THREE.ExtrudeGeometry(f, { depth: 0.07, bevelEnabled: false }), LISO, c, [0.08 * s, y + 0.12, 0.06], [0, 0, g]);
    for (const k of [-0.05, 0.05]) o.caja(0.5, 0.025, 0.02, 0.06 * s, y + 0.11 + k, 0.135, LISO, '#7a5030', [0, 0, g]);
  }
  o.bola(0.2, 0.05, 0.02, 0.05, LISO, MUSGO, [1, 0.4, 1]);
}

// ---------- Restos del campamento ----------
// Fuego casi apagado: corro de piedras, troncos quemados y cuatro brasas.
export function rescoldo(t, x, z, s = 1) {
  const { o, l } = pon(t, x, z, 0, s);
  for (let i = 0; i < 9; i++) { if (i === 4) continue; const a = (i / 9) * TAU; o.roca(0.15 + (i % 3) * 0.025, Math.cos(a) * 0.62, 0.05, Math.sin(a) * 0.62, i % 2 ? '#8a8488' : '#75706f', 0.75, i); }
  o.disco(0.52, 0, 0.025, 0, LISO, '#4a4440', [-Math.PI / 2, 0, 0]);
  for (const g of [0.4, 1.5, 2.6]) o.forma(new THREE.CylinderGeometry(0.06, 0.075, 0.85, 7), TABLA, '#4a3a34', [0, 0.1 + g * 0.03, 0], [0, g, Math.PI / 2]);
  for (const [a, b] of [[0.12, 0.1], [-0.16, 0.05], [0.03, -0.17], [-0.05, 0.2]]) l.roca(0.055, a, 0.06, b, '#ff9a40', 0.7, a * 9);
  t.h.en(x, z, 1.5 * s, '#ff9a48', 0.26);
}
export function tiendaCaida(t, x, z, rot, color) {   // un palo aguanta y la otra punta se ha venido abajo
  const { o } = pon(t, x, z, rot), g = new THREE.BufferGeometry();
  const A = [-1, 0, -1], B = [1, 0, -1], C = [0, 1.45, -0.9], E = [-1.15, 0, 1.1], F = [0.95, 0, 1.25], G = [0.25, 0.42, 1], M = [-0.45, 0.45, 0.2], N = [0.62, 0.4, 0.15];
  const v = [A, M, C, A, E, M, C, M, G, M, E, G, B, C, N, B, N, F, C, G, N, N, G, F, A, C, B].flat();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(v.flatMap((_, i) => (i % 3 ? [] : [(v[i] + 1.2) / 2.4, (v[i + 2] + 1.3) / 2.6])), 2)); g.computeVertexNormals();
  o.forma(g, TELA, color, [0, 0, 0]).cil(0.05, 0.045, 1.7, 0, 0, -0.95, TABLA, CORTEZA, 6).cil(0.045, 0.045, 1.5, 1.25, 0.03, 0.6, TABLA, CORTEZA, 6, [1.5, 0, 0.3]);
  o.tubo([[0, 1.5, -0.95], [-0.5, 0.7, -1.4], [-0.9, 0.02, -1.6]], 0.018, LISO, '#d8c8a0', 5);
}
export function mochila(t, x, z, rot, color = '#a0b070') {
  const { o } = pon(t, x, z, rot);
  o.caja(0.5, 0.55, 0.3, 0, 0, 0, TELA, color, [-0.15, 0, 0]).caja(0.54, 0.2, 0.36, 0, 0.42, -0.03, LISO, '#a8784a', [-0.15, 0, 0]).caja(0.32, 0.24, 0.12, 0, 0.06, 0.2, LISO, '#a8784a', [-0.15, 0, 0]);
  o.forma(new THREE.CylinderGeometry(0.13, 0.13, 0.66, 10), TELA, '#c86a5a', [0, 0.72, -0.06], [0, 0, Math.PI / 2]);
}
export function saco(t, x, z, s = 1, color = '#c8a870') { pon(t, x, z, t.rand() * 360, s).o.torno([[0.24, 0], [0.33, 0.12], [0.3, 0.36], [0.12, 0.52], [0.17, 0.64], [0, 0.6]], 0, 0, 0, TELA, color, 11).aro(0.12, 0.022, 0, 0.52, 0, LISO, '#8a6238', [Math.PI / 2, 0, 0]); }
export function cajon(t, x, z, rot, s = 1, roto = false) {
  const { o } = pon(t, x, z, rot, s);
  for (const y of [0, 0.26, 0.52]) if (!(roto && y > 0.5)) for (const k of [-1, 1]) o.caja(0.8, 0.22, 0.05, 0, y, k * 0.375, TABLA, '#b8844e').caja(0.05, 0.22, 0.7, k * 0.375, y, 0, TABLA, '#a87444');
  for (const a of [-1, 1]) for (const b of [-1, 1]) o.caja(0.09, 0.76, 0.09, a * 0.36, 0, b * 0.36, TABLA, '#8a5e3c');
  if (roto) o.caja(0.8, 0.05, 0.22, 0.55, 0.01, 0.6, TABLA, '#b8844e', [0, 0.5, 0.05]); else o.caja(0.84, 0.05, 0.84, 0, 0.74, 0, TABLA, '#c08c54');
}
// La merienda que dejaron: plato, pan mordido, manzana y botella.
export function merienda(t, x, z, rot) {
  const { o } = pon(t, x, z, rot);
  o.cil(0.2, 0.26, 0.05, 0, 0, 0, LISO, '#d8d4c8', 14).bola(0.13, -0.03, 0.1, 0, TELA, '#d89a50', [1.3, 0.75, 0.8]).bola(0.09, 0.34, 0.08, 0.14, LISO, '#d8603a').cil(0.012, 0.012, 0.07, 0.34, 0.15, 0.14, LISO, '#5a4030', 4);
  o.torno([[0.08, 0], [0.085, 0.24], [0.03, 0.33], [0.035, 0.44], [0, 0.44]], -0.36, 0, 0.06, LISO, '#4a8a68', 9);
}
// Poste con la cuerda partida: cuelga y acaba en el suelo.
export function cuerdaRota(t, x, z, rot, h = 1.9) {
  const { o } = pon(t, x, z, rot);
  o.cil(0.08, 0.06, h, 0, 0, 0, TABLA, CORTEZA, 7, [0, 0, 0.09]).aro(0.09, 0.025, -0.14, h - 0.12, 0, LISO, '#d8c8a0', [Math.PI / 2, 0, 0]);
  o.tubo([[-0.08, h - 0.12, 0], [0.12, h * 0.55, 0.05], [0.22, 0.12, 0.1], [0.6, 0.03, 0.25], [0.95, 0.03, 0.05], [1.25, 0.03, 0.2]], 0.025, LISO, '#d8c8a0', 16);
  [['#d85a4a', 0.75], ['#e8c040', 0.42]].forEach(([c, k]) => { const f = new THREE.Shape(); f.moveTo(-0.12, 0); f.lineTo(0.12, 0); f.lineTo(0, -0.26); o.forma(new THREE.ShapeGeometry(f), LISO, c, [0.12 - k * 0.1, h * k, 0.07], [0, 0, 1.2]); });
}
