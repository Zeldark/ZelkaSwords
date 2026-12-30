// Decorado de las salas de jefe: el borde de la arena, los puentes, lo que asoma del foso y una construcción
// grande para cada jefe. Todo en código, con una sola imagen en grises que se colorea pieza a pieza.
// Dentro del círculo (radio R) no hay nada, y encima del foso solo lo que tiene sentido que esté ahí.
// Lo alto va al fondo (noroeste): delante taparía la pelea. El suelo pintado está en jefes.js.
import * as THREE from 'three';
import { canvasTexture, LIENZO } from './lienzo.js';
import { TAU } from './suelos.js';
import { Guirnalda, puesto } from './pueblo.js';
import { materialCielo } from './castillo.js';
import { Halos } from './halos.js';

export const FOSO = 2.1;   // ancho del foso
const CELDA = 256, COLS = 4, FILAS = 3;
export const SILLAR = [0, 0], LISO = [1, 0], TABLA = [2, 0], METAL = [3, 0];
export const TELA = [0, 1], LUNARES = [1, 1], RELOJ = [2, 1], ALTAVOZ = [3, 1];
export const MONEDAS = [0, 2], TEJA = [1, 2], VENTANA = [2, 2], LAMINAS = [3, 2];

let solido = null, luz = null, haz = null;
export function materialArena() {
  if (solido) return solido;
  const lienzo = document.createElement('canvas'); lienzo.width = CELDA * COLS; lienzo.height = CELDA * FILAS;
  const g = lienzo.getContext('2d', LIENZO);
  let s = 23;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const gris = (v) => `rgb(${v | 0},${v | 0},${v | 0})`;
  const en = ([c, f], base, fn) => { g.save(); g.beginPath(); g.rect(c * CELDA, f * CELDA, CELDA, CELDA); g.clip(); g.translate(c * CELDA, f * CELDA); g.fillStyle = gris(base); g.fillRect(0, 0, CELDA, CELDA); fn(); g.restore(); };
  const manchas = (n, r, a) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '255,255,255' : '0,0,0'},${a})`; g.beginPath(); g.ellipse(rnd() * CELDA, rnd() * CELDA, 4 + rnd() * r, 3 + rnd() * r * 0.5, rnd() * 3, 0, TAU); g.fill(); } };
  const bloques = (alto, ancho, radio) => {
    for (let y = 0, n = 0; y < CELDA; y += alto, n++) for (let x = n % 2 ? -ancho / 2 : 0; x < CELDA; x += ancho) {
      g.fillStyle = gris(178 + rnd() * 50); g.beginPath(); g.roundRect(x + 3, y + 3, ancho - 5, alto - 5, radio); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x + 9, y + 6, ancho - 18, 4);
      g.fillStyle = 'rgba(0,0,0,0.16)'; g.fillRect(x + 8, y + alto - 9, ancho - 16, 5);
    }
  };
  en(SILLAR, 96, () => { bloques(42.67, 85.33, 7); manchas(30, 18, 0.05); });
  en(LISO, 212, () => { manchas(60, 34, 0.05); g.strokeStyle = 'rgba(0,0,0,0.16)'; g.lineWidth = 3; for (let i = 0; i < 5; i++) { let x = rnd() * 256, y = rnd() * 200; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 4; j++) g.lineTo(x += rnd() * 40 - 16, y += 8 + rnd() * 18); g.stroke(); } });
  en(TABLA, 110, () => { for (let y = 0; y < CELDA; y += 51.2) { g.fillStyle = gris(180 + rnd() * 45); g.fillRect(0, y + 3, CELDA, 46); g.strokeStyle = 'rgba(0,0,0,0.16)'; g.lineWidth = 3; for (let i = 0; i < 3; i++) { const v = y + 12 + i * 13; g.beginPath(); for (let x = 0; x <= CELDA; x += 16) g.lineTo(x, v + Math.sin(x * 0.04 + y) * 3); g.stroke(); } g.fillStyle = 'rgba(0,0,0,0.4)'; for (const x of [12, 244]) { g.beginPath(); g.arc(x, y + 26, 5, 0, TAU); g.fill(); } } });
  en(METAL, 200, () => { const d = g.createLinearGradient(0, 0, 0, 256); d.addColorStop(0, 'rgba(255,255,255,0.7)'); d.addColorStop(0.45, 'rgba(0,0,0,0.12)'); d.addColorStop(0.6, 'rgba(255,255,255,0.4)'); d.addColorStop(1, 'rgba(0,0,0,0.35)'); g.fillStyle = d; g.fillRect(0, 0, 256, 256); manchas(14, 12, 0.08); });
  en(TELA, 180, () => { for (let x = 0; x < CELDA; x += 32) { const d = g.createLinearGradient(x, 0, x + 32, 0); d.addColorStop(0, 'rgba(0,0,0,0.5)'); d.addColorStop(0.5, 'rgba(255,255,255,0.45)'); d.addColorStop(1, 'rgba(0,0,0,0.5)'); g.fillStyle = d; g.fillRect(x, 0, 32, 256); } g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillRect(0, 232, 256, 12); });
  en(LUNARES, 120, () => { manchas(30, 30, 0.05); for (const [x, y, r] of [[30, 60, 22], [90, 120, 30], [160, 50, 26], [215, 130, 24], [60, 190, 20], [140, 200, 26], [230, 220, 18], [128, 20, 14], [10, 150, 14]]) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, y, r, r * 0.8, 0, 0, TAU); g.fill(); } });
  en(RELOJ, 245, () => {
    g.translate(128, 128); g.lineWidth = 14; g.strokeStyle = '#6b5a34'; g.beginPath(); g.arc(0, 0, 119, 0, TAU); g.stroke();
    g.fillStyle = '#2a2230'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 30px Georgia, serif';
    ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((t, i) => { const a = (i / 12) * TAU - TAU / 4; g.fillText(t, Math.cos(a) * 90, Math.sin(a) * 90); });
    g.strokeStyle = '#2a2230'; g.lineCap = 'round'; for (const [a, l, w] of [[-0.1, 52, 12], [-0.42, 76, 8]]) { g.lineWidth = w; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.sin(a) * l, -Math.cos(a) * l); g.stroke(); }
  });
  en(ALTAVOZ, 60, () => { g.strokeStyle = gris(120); g.lineWidth = 8; g.strokeRect(6, 6, 244, 244); for (const [y, r] of [[160, 78], [48, 32]]) for (const [k, v] of [[1, 150], [0.86, 40], [0.45, 95], [0.2, 200]]) { g.fillStyle = gris(v); g.beginPath(); g.arc(128, y, r * k, 0, TAU); g.fill(); } });
  en(MONEDAS, 130, () => { for (let i = 0; i < 260; i++) { const x = rnd() * 256, y = rnd() * 256; g.fillStyle = gris(90); g.beginPath(); g.ellipse(x, y + 3, 15, 10, 0, 0, TAU); g.fill(); g.fillStyle = gris(190 + rnd() * 65); g.beginPath(); g.ellipse(x, y, 15, 10, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, 9, 6, 0, 0, TAU); g.stroke(); } });
  en(TEJA, 90, () => { for (let y = -10, n = 0; y < CELDA; y += 32, n++) for (let x = n % 2 ? -20 : 0; x < CELDA; x += 42.67) { g.fillStyle = gris(165 + rnd() * 60); g.beginPath(); g.roundRect(x + 1, y, 40, 40, 12); g.fill(); } });
  en(VENTANA, 205, () => { g.fillStyle = gris(150); g.fillRect(52, 40, 152, 200); g.fillStyle = gris(60); g.fillRect(64, 52, 128, 176); g.fillStyle = gris(235); g.fillRect(40, 226, 176, 16); });
  en(LAMINAS, 225, () => { g.strokeStyle = 'rgba(0,0,0,0.28)'; g.lineWidth = 4; for (let x = 0; x < CELDA; x += 14) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); } });
  const map = canvasTexture(lienzo, true); map.anisotropy = 4;
  return (solido = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.82, side: THREE.DoubleSide, shadowSide: THREE.BackSide }));
}
export const materialLuz = () => (luz ??= new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
let brillo = null;   // como el haz, pero late despacio
const materialBrillo = () => (brillo ??= materialHaz().clone());
export const materialHaz = () => (haz ??= new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.13, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));

// ---------- Constructor: formas de color que acaban en una sola malla ----------
const V0 = [0, 0, 0], V1 = [1, 1, 1];
const FORMAS = ['forma', 'caja', 'cil', 'bola', 'roca', 'cristal', 'aro', 'disco', 'torno', 'tubo'];
export class Taller {
  constructor(material) { this.material = material; }
  // Modo aplazado: apunta las piezas (con su sitio) en vez de hacerlas; `cocer` las hace luego a trocitos.
  aplazar() {
    this.cola = [];
    for (const n of FORMAS) this[n] = (...args) => { this.cola.push([n, args, this.M.clone()]); return this; };
    return this;
  }
  async cocer(turno) {
    for (const n of FORMAS) delete this[n];   // vuelven los métodos de verdad
    for (const [n, args, M] of this.cola) { this.M = M; this[n](...args); if (turno.tarde()) await turno.cede(); }
    this.cola = null;
    return this;
  }
  pos = []; nor = []; uv = []; col = []; M = new THREE.Matrix4(); c = new THREE.Color();
  // Sitio desde el que se mide: centro (x, z) y giro en grados. La pieza mira a +z.
  marco(x = 0, z = 0, rot = 0, escala = 1) { this.M.compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (rot * Math.PI) / 180), new THREE.Vector3(escala, escala, escala)); return this; }
  forma(geo, [cc, f], color, p, rot = V0, esc = V1) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...esc)).premultiply(this.M);
    const q = geo.index ? geo.toNonIndexed() : geo;
    q.applyMatrix4(m);
    this.c.set(color);
    const { position: P, normal: N, uv: U } = q.attributes;
    for (let i = 0; i < P.count; i++) {
      this.pos.push(P.getX(i), P.getY(i), P.getZ(i)); this.nor.push(N.getX(i), N.getY(i), N.getZ(i)); this.col.push(this.c.r, this.c.g, this.c.b);
      this.uv.push((cc + 0.015 + U.getX(i) * 0.97) / COLS, (FILAS - 1 - f + 0.015 + U.getY(i) * 0.97) / FILAS);
    }
    geo.dispose(); if (q !== geo) q.dispose();
    return this;
  }
  caja(w, h, d, x, y, z, celda, color, rot) { return this.forma(new THREE.BoxGeometry(w, h, d), celda, color, [x, y + h / 2, z], rot); }
  cil(abajo, arriba, h, x, y, z, celda, color, lados = 14, rot) { return this.forma(new THREE.CylinderGeometry(arriba, abajo, h, lados), celda, color, [x, y + h / 2, z], rot); }
  bola(r, x, y, z, celda, color, esc, rot) { return this.forma(new THREE.SphereGeometry(r, 16, 11), celda, color, [x, y, z], rot, esc); }
  roca(r, x, y, z, color, alto = 0.7, giro = 0) { return this.forma(new THREE.DodecahedronGeometry(r, 0), LISO, color, [x, y, z], [giro * 0.3, giro, 0], [1, alto, 1]); }
  cristal(r, h, x, y, z, color, rot) { return this.forma(new THREE.OctahedronGeometry(r, 0), LISO, color, [x, y, z], rot, [1, h / r / 2, 1]); }
  aro(r, grueso, x, y, z, celda, color, rot, arco = TAU) { return this.forma(new THREE.TorusGeometry(r, grueso, 7, 26, arco), celda, color, [x, y, z], rot); }
  disco(r, x, y, z, celda, color, rot) { return this.forma(new THREE.CircleGeometry(r, 26), celda, color, [x, y, z], rot); }
  torno(perfil, x, y, z, celda, color, lados = 20) { return this.forma(new THREE.LatheGeometry(perfil.map(([r, h]) => new THREE.Vector2(r, h)), lados), celda, color, [x, y, z]); }
  tubo(pts, r, celda, color, n = 12) { return this.forma(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n, r, 7), celda, color, V0); }
  malla() {
    const geo = new THREE.BufferGeometry();
    for (const [n, l, k] of [['position', this.pos, 3], ['normal', this.nor, 3], ['uv', this.uv, 2], ['color', this.col, 3]]) geo.setAttribute(n, new THREE.Float32BufferAttribute(l, k));
    const m = new THREE.Mesh(geo, this.material);
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}

// Punto del círculo a `gr` grados (0 = este, -90 = norte) y radio r, con el giro para mirar al centro.
export const punto = (gr, r) => { const a = (gr * Math.PI) / 180; return [Math.cos(a) * r, Math.sin(a) * r, 270 - gr]; };
const FONDO = -135;   // noroeste: justo enfrente de la cámara

// ---------- Piezas que se repiten ----------
// Pedestal con cuenco y fuego (y su luz) del color del jefe.
export function brasero(t, gr, r, h, piedra, metal = '#4a4650') {
  const [x, z, rot] = punto(gr, r), { o } = t;
  o.marco(x, z, rot).caja(1.1, 0.25, 1.1, 0, 0, 0, LISO, piedra).cil(0.42, 0.34, h, 0, 0.25, 0, SILLAR, piedra, 8).caja(0.95, 0.18, 0.95, 0, h + 0.2, 0, LISO, piedra)
    .torno([[0.2, 0], [0.5, 0.14], [0.62, 0.4], [0.54, 0.4], [0, 0.24]], 0, h + 0.38, 0, METAL, metal);
  t.flame(x, h + 0.7, z, 1.05, t.L.flame);
  // La luz, a medio camino entre el color del fuego y el blanco: si no, todo sale de un solo color.
  t.light(x * 0.96, h + 1.6, z * 0.96, '#' + new THREE.Color(t.L.flame[0]).lerp(new THREE.Color('#fff0dc'), 0.5).getHexString(), 11);
}
export function barrica(o, x, y, z, r, largo, color = '#a8703f', tumbada = true) {
  const p = [[0, 0], [r * 0.82, 0], [r, largo * 0.35], [r, largo * 0.65], [r * 0.82, largo], [0, largo]];
  const geo = new THREE.LatheGeometry(p.map(([a, b]) => new THREE.Vector2(a, b - largo / 2)), 16), rot = tumbada ? [Math.PI / 2, 0, 0] : V0, cy = tumbada ? y + r : y + largo / 2;
  o.forma(geo, TABLA, color, [x, cy, z], rot);
  for (const k of [-0.36, -0.14, 0.14, 0.36]) { const q = k * largo; o.aro(r * (Math.abs(k) > 0.3 ? 0.9 : 1), 0.045, x, tumbada ? cy : cy + q, tumbada ? z + q : z, METAL, '#4c4a52', tumbada ? V0 : [Math.PI / 2, 0, 0]); }
}
export function calavera(t, x, y, z, r, ojos = t.L.flame[0]) {
  const { o, l } = t, H = '#e6dcc2';
  o.bola(r, x, y, z, LISO, H, [1, 0.92, 0.95]).caja(r * 1.05, r * 0.62, r * 0.7, x, y - r * 1.2, z + r * 0.42, LISO, H);
  for (const s of [-1, 1]) {
    o.bola(r * 0.3, x + s * r * 0.66, y - r * 0.42, z + r * 0.55, LISO, H);
    o.disco(r * 0.33, x + s * r * 0.4, y - r * 0.1, z + r * 0.97, LISO, '#1c1216');
    l.disco(r * 0.13, x + s * r * 0.4, y - r * 0.1, z + r * 0.99, LISO, ojos);
  }
  o.forma(new THREE.ConeGeometry(r * 0.13, r * 0.26, 3), LISO, '#1c1216', [x, y - r * 0.46, z + r * 0.96], V0, [1, 1, 0.3]);
  for (let i = -2; i <= 2; i++) o.caja(r * 0.15, r * 0.24, r * 0.08, x + i * r * 0.19, y - r * 1.12, z + r * 0.79, LISO, '#fff6dc');
}
export function seta(o, x, z, h, r, color, giro = 0) {
  o.cil(r * 0.36, r * 0.24, h, x, 0, z, LAMINAS, '#e8d8b4', 12, [0, 0, giro]);
  const cx = x - Math.sin(giro) * h * 0.5;
  o.torno([[r, 0], [r * 0.97, r * 0.2], [r * 0.78, r * 0.48], [r * 0.42, r * 0.68], [0, r * 0.75]], cx, h - 0.04, z, LUNARES, color);
  o.torno([[r * 0.2, r * 0.16], [r, 0]], cx, h - 0.04, z, LAMINAS, '#d8c090');
}
export function campana(o, x, y, z, r) {   // y: de dónde cuelga
  o.torno([[r, 0], [r * 0.95, r * 0.12], [r * 0.68, r * 0.5], [r * 0.56, r * 1.1], [r * 0.3, r * 1.4], [0, r * 1.45]], x, y - r * 1.5, z, METAL, '#e8b23c').bola(r * 0.2, x, y - r * 1.5, z, METAL, '#8a6420').aro(r * 0.14, r * 0.05, x, y, z, METAL, '#e8b23c');
}
export function montonOro(o, x, z, r, h) {   // por gajos, para que las monedas de la imagen no salgan estiradas; y unas cuantas sueltas
  const p = [[r, 0], [r * 0.8, h * 0.3], [r * 0.46, h * 0.72], [r * 0.16, h * 0.96], [0, h]].map(([a, b]) => new THREE.Vector2(a, b)), n = r > 2 ? 8 : 5;
  for (let i = 0; i < n; i++) o.forma(new THREE.LatheGeometry(p, 3, (i / n) * TAU, TAU / n), MONEDAS, '#ffcc4a', [x, 0, z]);
  for (let i = 0; i < r * 22; i++) { const a = i * 2.4, k = 0.25 + ((i * 7) % 10) / 12, y = h * (1 - k) * (1.1 - k * 0.1); o.cil(0.13, 0.13, 0.05, x + Math.cos(a) * r * k, Math.max(0, y), z + Math.sin(a) * r * k, METAL, i % 4 ? '#ffd24a' : '#ffe89a', 9, [Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6]); }
}
export function racimo(o, x, y, z, k, color) { for (let i = 0, n = 5; n > 0; n--, i++) for (let j = 0; j < n; j++) o.bola(0.3 * k, x + (j - (n - 1) / 2) * 0.46 * k, y - i * 0.42 * k, z + ((i + j) % 2) * 0.16 * k, LISO, color); o.cil(0.06 * k, 0.06 * k, 0.5 * k, x, y + 0.2 * k, z, LISO, '#6d7a3a', 6); }
export function pino(o, x, z, h, nieve = '#dcebf5') { o.cil(0.14, 0.1, h * 0.25, x, 0, z, LISO, '#5a4030', 6); for (let i = 0; i < 3; i++) { const r = h * (0.3 - i * 0.07), y = h * (0.18 + i * 0.25); o.cil(r, 0, h * 0.38, x, y, z, TEJA, '#3f7264', 9).cil(r * 0.62, 0, h * 0.25, x, y + h * 0.145, z, LISO, nieve, 9); } }

// ---------- Los siete jefes ----------
// piedra: color del borde y los puentes. orilla: rocas de fuera. grande: lo del fondo. lados: a izquierda y derecha.
export const JEFES = [
  { // Huesitos, el portero: su puerta con calavera, costillas de gigante y el llavero.
    piedra: '#8c7a80', orilla: '#54454c', dado: [4, 1],
    foso(t, x, z) { t.o.marco().roca(0.3 + t.rand() * 0.35, x, 0, z, '#33262a', 0.6, t.rand() * 6); },
    grande(t) {
      const { o, l, P } = t, S = '#85757c', C = '#a3939a';
      o.caja(11, 3.3, 1, 0, 0, 0, SILLAR, S).caja(11.3, 0.3, 1.3, 0, 3.3, 0, LISO, C);
      for (let i = -5; i <= 5; i++) if (Math.abs(i) > 1) o.caja(0.6, 0.5, 1.1, i, 3.6, 0, SILLAR, S);
      for (const s of [-1, 1]) {
        o.cil(1.25, 1.1, 4.3, s * 5.4, 0, 0.1, SILLAR, S).cil(1.15, 1.4, 0.4, s * 5.4, 4.3, 0.1, LISO, C).cil(1.5, 0, 1.5, s * 5.4, 4.7, 0.1, TEJA, '#6a3a40', 14);
        l.caja(0.34, 0.8, 0.1, s * 5.4, 2.4, 1.3, LISO, '#ffb450');
        o.caja(0.7, 3.4, 0.7, s * 2.05, 0, 0.55, SILLAR, C).caja(1.5, 3, 0.2, s * 0.78, 0, 0.62, TABLA, '#8a5a38', [0, 0, 0]);
        for (const y of [0.5, 1.6, 2.5]) o.caja(1.5, 0.2, 0.08, s * 0.78, y, 0.76, METAL, '#59545e');
        for (let i = 0; i < 9; i++) o.aro(0.13, 0.04, s * (1.9 + i * 0.36), 3.35 - Math.sin((i / 8) * Math.PI) * 0.9, 0.75, METAL, '#8a8490', [0, i % 2 ? Math.PI / 2 : 0, 0]);
      }
      o.caja(4.9, 0.6, 1.2, 0, 3.1, 0.4, LISO, C).disco(0.42, 0, 1.75, 0.8, METAL, '#e0b04a').disco(0.17, 0, 1.85, 0.82, LISO, '#1c1216').caja(0.14, 0.34, 0.02, 0, 1.45, 0.82, LISO, '#1c1216');
      calavera(t, 0, 5, 0.45, 1.15);
    },
    lados(t) {
      const { o } = t;
      // Costillas enormes que salen de la orilla y se curvan sobre el foso, solo al fondo.
      for (const gr of [-190, -178, -166, -52, -38, -24]) { const [x, z, r] = punto(gr, 12.3); o.marco(x, z, r).tubo([[0, -0.3, 0], [0, 2, -0.7], [0, 3.6, -0.1], [0, 4.2, 1.3]], 0.24, LISO, '#e2d7bb').bola(0.42, 0, 0.1, 0, LISO, '#d2c6a8'); }
      const [x, z, r] = punto(-8, 15); o.marco(x, z, r);   // llavero gigante apoyado en una jaula
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; o.cil(0.06, 0.06, 2.4, Math.cos(a) * 1.1, 0.2, Math.sin(a) * 1.1, METAL, '#6b6570', 6); }
      o.cil(1.3, 1.3, 0.2, 0, 0, 0, METAL, '#5a545e', 16).cil(1.3, 0.3, 0.6, 0, 2.6, 0, METAL, '#5a545e', 12);
      calavera(t, 0, 1.05, 0, 0.55);
      for (const [x1, c] of [[1.9, '#e0b04a'], [2.6, '#b8b2bc']]) o.aro(0.4, 0.12, x1, 2.2, 0.2, METAL, c).cil(0.11, 0.11, 1.8, x1, 0, 0.2, METAL, c, 8).caja(0.5, 0.18, 0.14, x1 + 0.28, 0.15, 0.2, METAL, c).caja(0.4, 0.18, 0.14, x1 + 0.22, 0.5, 0.2, METAL, c);
      const [a, b] = punto(168, 15); o.marco(a, b, 0); for (let i = 0; i < 16; i++) o.tubo([[t.rand() * 3 - 1.5, 0.1 + t.rand() * 0.5, t.rand() * 2 - 1], [t.rand() * 3 - 1.5, 0.2 + t.rand() * 0.6, t.rand() * 2 - 1]], 0.12, LISO, '#ddd2b6', 2); calavera(t, 0, 1.1, 0.2, 0.6);
    },
  },
  { // Rey Champiñón: trono de musgo bajo setas gigantes.
    piedra: '#7f9058', orilla: '#5a6b3c', dado: null,
    foso(t, x, z, i) {   // nenúfares y burbujas
      if (i % 3) { const r = 0.35 + t.rand() * 0.3; t.o.marco().forma(new THREE.CylinderGeometry(r, r * 0.9, 0.06, 14, 1, false, t.rand() * 6, 5.4), LISO, '#5f9a3a', [x, 0.02, z]); if (i % 2) t.o.bola(0.13, x, 0.12, z, LISO, '#f2c8e0', [1, 0.8, 1]); }
      else t.l.marco().bola(0.18 + t.rand() * 0.16, x, 0.02, z, LISO, '#a8e04a', [1, 0.7, 1]);
    },
    grande(t) {
      const { o, l } = t, M = '#7d9650';
      seta(o, 0, -1.4, 3.6, 3.3, '#e0683a'); seta(o, -4.3, -0.8, 2.7, 1.9, '#9a5cc0', 0.12); seta(o, 4.4, -0.6, 2.3, 1.8, '#e2a03a', -0.12); seta(o, -6.4, 0.4, 1.4, 1.1, '#e0683a'); seta(o, 6.3, 0.5, 1.6, 1.1, '#9a5cc0');
      // Trono: escalones, asiento, brazos y respaldo con corona.
      o.cil(2.6, 2.4, 0.35, 0, 0, 0.6, LISO, M, 18).cil(1.9, 1.75, 0.35, 0, 0.35, 0.5, LISO, '#8fa85c', 18).caja(1.7, 0.6, 1.2, 0, 0.7, 0.3, LISO, '#a08a5a').caja(1.8, 2.1, 0.35, 0, 0.7, -0.35, TABLA, '#7a5a3a');
      for (const s of [-1, 1]) { o.caja(0.35, 1.1, 1.2, s * 0.98, 0.7, 0.3, TABLA, '#7a5a3a').bola(0.28, s * 0.98, 1.9, 0.85, LUNARES, '#e0683a'); o.tubo([[s * 0.9, 0.2, -0.4], [s * 2.2, 0.9, 0.5], [s * 3.4, 0.25, 1.2], [s * 4.8, -0.1, 1.5]], 0.24, TABLA, '#6a4c32'); o.tubo([[s * 0.8, 2.6, -0.5], [s * 1.5, 3.2, -0.3], [s * 1.3, 3.9, 0]], 0.13, TABLA, '#6a4c32'); }
      o.caja(1.45, 0.16, 0.9, 0, 1.3, 0.42, TELA, '#8a4a9a');
      o.cil(0.55, 0.62, 0.3, 0, 2.8, -0.35, METAL, '#f0c040', 12); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; o.forma(new THREE.ConeGeometry(0.17, 0.4, 5), METAL, '#f0c040', [Math.cos(a) * 0.5, 3.25, -0.35 + Math.sin(a) * 0.5]); }
      for (const [x, z, k] of [[-2.9, 1.7, 1], [-3.4, 1.3, 0.7], [3, 1.6, 0.9], [3.6, 1.8, 0.6], [2.5, 2, 0.5]]) { o.cil(0.08 * k, 0.06 * k, 0.5 * k, x, 0, z, LISO, '#d8f0b0', 7); l.bola(0.26 * k, x, 0.52 * k, z, LISO, '#c8ff70', [1, 0.7, 1]); }
    },
    lados(t) {
      const { o, l, P, rand } = t;
      for (const [gr, r] of [[-176, 13.4], [-20, 13.8], [2, 15.5], [165, 15]]) { const [x, z, rot] = punto(gr, r); o.marco(x, z, rot); seta(o, 0, 0, 2 + rand(), 1.4, ['#9a5cc0', '#e0683a', '#e2a03a'][gr & 1 ? 0 : 1 + (r > 14)]); seta(o, 1.5, 0.5, 1, 0.75, '#e2a03a', -0.1); seta(o, -1.2, 0.7, 0.7, 0.55, '#e0683a', 0.15); l.marco(x, z, rot).bola(0.2, 0.4, 0.4, 1.3, LISO, '#c8ff70'); o.cil(0.07, 0.05, 0.35, 0.4, 0, 1.3, LISO, '#d8f0b0', 6); }
      for (const gr of [-160, -172, 176, -50, -36, -12, 10]) { const [x, z] = punto(gr, 17.5 + rand() * 1.5); P(rand() < 0.5 ? 'forest/Tree_1_A_Color1.gltf' : 'forest/Tree_3_A_Color1.gltf', x, z, { scale: 1.3 + rand() * 0.5, rot: rand() * 360, tint: '#9fc07a' }); }
      const [x, z] = punto(-34, 13.2); o.marco(x, z, 20).cil(0.6, 0.55, 2.6, 0, -0.7, 0, TABLA, '#7a5a3a', 12, [0, 0, Math.PI / 2]).disco(0.42, -1.31, 0.6, 0, LISO, '#2c2018', [0, -Math.PI / 2, 0]);
    },
  },
  { // La Archimaga de las Campanadas: torre con reloj, campanario y su observatorio.
    piedra: '#8478a6', orilla: '#4e4668', dado: [8, 3],
    foso(t, x, z, i) { if (i % 2) t.flota(0.45 + t.rand() * 0.3, x, z, (l, y) => l.cristal(0.2, 0.7, 0, y, 0, i % 4 === 1 ? '#c890ff' : '#8ab8ff')); else t.o.marco().roca(0.3 + t.rand() * 0.2, x, 0, z, '#3c3456', 0.6, t.rand() * 6); },
    grande(t) {
      const { o, l } = t, S = '#8a7eac', C = '#aba0c8';
      o.cil(1.9, 1.6, 4.4, 0, 0, -0.6, SILLAR, S, 8).cil(1.6, 1.95, 0.4, 0, 4.4, -0.6, LISO, C, 8).cil(2.05, 0, 2.6, 0, 4.8, -0.6, TEJA, '#5a48a0', 8).bola(0.2, 0, 7.5, -0.6, METAL, '#f0c040');
      o.caja(2.3, 2.5, 0.3, 0, 2.05, 0.98, LISO, C).disco(1.02, 0, 3.25, 1.15, RELOJ, '#ffffff').aro(1.04, 0.09, 0, 3.25, 1.15, METAL, '#e8b23c');
      o.caja(1.3, 1.6, 0.3, 0, 0, 0.98, TABLA, '#6a4a78').caja(1.7, 0.2, 0.7, 0, 1.6, 1, LISO, C).cil(1.5, 1.5, 0.15, 0, 0, 1.6, LISO, C, 16);
      l.caja(0.5, 0.6, 0.05, 0, 0.7, 1.15, LISO, '#d8a8ff');
      for (const s of [-1, 1]) {
        for (const x of [2.5, 5.5]) o.caja(0.95, 0.3, 0.95, s * x, 0, 0, LISO, C).cil(0.36, 0.3, 2.7, s * x, 0.3, 0, LISO, S, 10).caja(0.85, 0.28, 0.85, s * x, 3, 0, LISO, C);
        o.caja(4, 0.42, 0.75, s * 4, 3.28, 0, SILLAR, S).forma(new THREE.CylinderGeometry(0.62, 0.62, 4.1, 3), TEJA, '#5a48a0', [s * 4, 3.98, 0], [0, 0, Math.PI / 2]);
        campana(o, s * 4, 3.2, 0, 0.95);
        o.caja(1.6, 1.5, 0.5, s * 6.9, 0, 0, TABLA, '#5c4068'); for (let i = 0; i < 12; i++) o.caja(0.2, 0.42 + (i % 3) * 0.06, 0.3, s * 6.9 - 0.62 + (i % 6) * 0.25, 0.15 + (i > 5 ? 0.7 : 0), 0.18, LISO, ['#c86a8a', '#6a9ac8', '#d8b860', '#7ab08a'][i % 4]);
      }
    },
    lados(t) {
      const { o, l } = t;
      let [x, z, r] = punto(-14, 14.2);   // esfera con planetas
      o.marco(x, z, r).cil(1.1, 0.8, 0.5, 0, 0, 0, LISO, '#aba0c8', 8).cil(0.2, 0.2, 0.9, 0, 0.5, 0, METAL, '#e8b23c', 8); l.marco(x, z, r).bola(0.42, 0, 2.3, 0, LISO, '#ffe6a0').bola(0.17, 1.2, 2.6, 0.2, LISO, '#8ac8ff').bola(0.13, -0.8, 2.9, 0.5, LISO, '#ff9ad0');
      o.aro(1, 0.05, 0, 2.3, 0, METAL, '#e8b23c', [1.2, 0.3, 0]).aro(1.3, 0.05, 0, 2.3, 0, METAL, '#e8b23c', [1.7, -0.4, 0]).aro(1.5, 0.06, 0, 2.3, 0, METAL, '#c89830');
      for (const [gr, k] of [[-180, 1.2], [-168, 0.8], [-40, 1], [-28, 0.7], [8, 0.8], [170, 0.8]]) { [x, z, r] = punto(gr, 13.4); o.marco(x, z, r, k); l.marco(x, z, r, k); for (const [dx, h, g] of [[0, 3, 0.05], [0.6, 2, -0.3], [-0.6, 1.7, 0.35], [0.1, 1.2, -0.7]]) l.cristal(0.36, h, dx, h * 0.35, 0, dx ? '#8a5ae0' : '#b48aff', [0, dx * 3, g]); o.roca(0.8, 0, 0, 0, '#4e4668', 0.4); }
    },
  },
  { // El Yeti Cuñado: su cueva de hielo, con la barbacoa y la sombrilla fuera.
    piedra: '#b4d2e4', orilla: '#dfeef8', dado: [6, 2],
    foso(t, x, z, i) { const r = 0.4 + t.rand() * 0.45; t.o.marco().cil(r, r * 0.92, 0.2, x, -0.08, z, LISO, i % 2 ? '#eef8ff' : '#cfe6f4', 6 + (i % 3), [0, t.rand() * 6, 0]); },
    grande(t) {
      const { o, l, rand } = t, H = ['#a8cfe6', '#8fbcdc', '#c4e2f2'];
      // Bloques de hielo en arco alrededor de la boca, con nieve encima y carámbanos.
      l.disco(2.4, 0, 1.3, -0.9, LISO, '#0e2c4c'); l.disco(1.5, 0, 1, -0.85, LISO, '#1c5c94'); l.disco(0.7, 0, 0.8, -0.8, LISO, '#48b0ec');
      for (let i = 0; i <= 10; i++) { const a = Math.PI * (i / 10), x = Math.cos(a) * 3, y = Math.sin(a) * 2.9; o.forma(new THREE.DodecahedronGeometry(1.05 + rand() * 0.25, 0), LISO, H[i % 3], [x, y, -0.2], [rand() * 3, rand() * 3, 0]); }
      for (const [x, h, r] of [[-4.6, 3.6, 1.3], [-6.2, 2.4, 1.1], [4.6, 3.3, 1.3], [6.2, 2.7, 1.1], [-3.3, 4.9, 1.2], [3.2, 4.6, 1.2], [0, 5.3, 1.5]]) { const z = x ? -1.3 : -2.8; o.cil(r, r * 0.45, h, x, 0, z, LISO, H[Math.abs(x | 0) % 3], 6).forma(new THREE.ConeGeometry(r * 0.75, 1, 7), LISO, '#f2faff', [x, h + 0.1, z]); }
      for (let i = -4; i <= 4; i++) { const h = 0.6 + rand() * 0.8; o.forma(new THREE.ConeGeometry(0.17, h, 6), LISO, '#dff4ff', [i * 0.5, 2.5 - Math.abs(i) * 0.14 - h / 2 + 0.3, 0.65], [Math.PI, 0, 0]); }
      for (const [x, r] of [[-3.8, 1.2], [3.9, 1.3], [-5.8, 0.9], [6, 0.9]]) o.bola(r, x, 0, 1, LISO, '#eef7fd', [1, 0.5, 0.8]);
      o.caja(2.3, 0.75, 0.12, 0, 3.75, 1.15, TABLA, '#a87548', [0, 0, 0.05]); for (const x of [-0.7, 0, 0.7]) l.cristal(0.18, 0.4, x, 4.13, 1.25, '#ffe08a');
    },
    lados(t) {
      const { o } = t;
      let [x, z, r] = punto(-14, 14.6); o.marco(x, z, r);   // barbacoa, sombrilla, tumbona y nevera
      o.torno([[0, 0], [0.5, 0.12], [0.72, 0.5], [0.66, 0.5], [0, 0.42]], -1.6, 0.75, 0.4, METAL, '#d0503c').disco(0.64, -1.6, 1.24, 0.4, METAL, '#5a5458', [-Math.PI / 2, 0, 0]); for (const a of [0.5, 2.6, 4.7]) o.cil(0.05, 0.05, 0.85, -1.6 + Math.cos(a) * 0.4, 0, 0.4 + Math.sin(a) * 0.4, METAL, '#5a5458', 6);
      for (const [a, b] of [[-1.8, 0.3], [-1.45, 0.55], [-1.5, 0.2]]) o.bola(0.16, a, 1.32, b, LISO, '#a85a38', [1.5, 0.6, 0.8]);
      o.cil(0.07, 0.07, 3, 1, 0, 0, METAL, '#e8e4dc', 7); for (let i = 0; i < 10; i++) o.forma(new THREE.ConeGeometry(1.8, 0.8, 3, 1, true, (i / 10) * TAU, TAU / 10), LISO, i % 2 ? '#f4eee0' : '#e0783c', [1, 3, 0]);
      o.caja(0.8, 0.12, 1.9, 1, 0.4, 0.5, TELA, '#4a9ac0').caja(0.8, 1.1, 0.12, 1, 0.45, -0.5, TELA, '#4a9ac0', [-0.5, 0, 0]).caja(1, 0.55, 0.6, 2.4, 0, 0.6, LISO, '#4a80c8').caja(1.05, 0.14, 0.65, 2.4, 0.55, 0.6, LISO, '#f4f8fa');
      for (const [gr, k] of [[-182, 3.4], [-174, 2.6], [-166, 3], [-48, 2.8], [-38, 3.6], [6, 2.4], [14, 3], [168, 2.6]]) { [x, z] = punto(gr, 14 + (k % 1) * 3); o.marco(x, z, 0); pino(o, 0, 0, k); }
      for (const gr of [-28, -156 + 4, 172]) { [x, z, r] = punto(gr, 12.9); o.marco(x, z, r); for (const [dx, h] of [[0, 2.2], [0.6, 1.4], [-0.55, 1.1]]) o.cristal(0.42, h * 1.4, dx, h * 0.4, 0, '#bfe6fa', [0, dx, -dx * 0.4]); }
    },
  },
  { // Belcebú del Cotillón: escenario con cortinas, focos, altavoces y bola de espejos.
    piedra: '#9a78a8', orilla: '#5a4668', dado: [5, 2],
    foso(t, x, z, i) { t.o.marco().roca(0.28 + t.rand() * 0.28, x, 0, z, i % 2 ? '#5c3058' : '#6e3a68', 0.7, t.rand() * 6); },
    grande(t) {
      const { o, l, h } = t, B = ['#ff5aa8', '#ffd24a', '#5ad8ff', '#8aff7a'];
      o.caja(11, 0.8, 3.4, 0, 0, -0.4, TABLA, '#7a4a5c').caja(11.2, 0.14, 3.6, 0, 0.8, -0.4, TABLA, '#b8785a');
      for (let i = 0; i < 22; i++) l.bola(0.09, -5.25 + i * 0.5, 0.62, 1.4, LISO, B[i % 4]);
      o.caja(10.4, 3.7, 0.2, 0, 0.9, -1.9, TELA, '#5a2a78');
      for (const s of [-1, 1]) {
        o.caja(2.2, 3.7, 0.3, s * 4.2, 0.9, -1.4, TELA, '#d8488a'); o.cil(0.14, 0.14, 4.3, s * 5.5, 0.4, 1.1, METAL, '#b8b4c4', 8);
        for (const [y, k] of [[0.94, 1.3], [2.24, 1]]) { o.caja(k, k, 0.9, s * 4.45, y, 0.5, LISO, '#4a4054').disco(k * 0.5, s * 4.45, y + k / 2, 0.96, ALTAVOZ, '#d8c8e8').caja(k, k, 0.02, s * 4.45, y, 0.955, ALTAVOZ, '#d8c8e8'); }
        for (const [x, c] of [[1.4, '#ff70c0'], [3.2, '#70d8ff']]) { o.cil(0.26, 0.17, 0.5, s * x, 4.25, 1, METAL, '#4a4654', 10); l.disco(0.24, s * x, 4.24, 1, LISO, c, [Math.PI / 2, 0, 0]); h.cil(1.1, 0.22, 3.3, s * x * 0.8, 0.95, 0.8, LISO, c, 18, [0, 0, s * 0.1]); }
        // Cuernos del rótulo.
        o.tubo([[s * 1.5, 5.1, 1], [s * 2.3, 5.5, 1], [s * 2.4, 6.3, 1]], 0.2, LISO, '#e8d8b0', 8);
      }
      o.caja(11.3, 0.3, 0.3, 0, 4.7, 1.1, METAL, '#b8b4c4').caja(3.3, 1.05, 0.3, 0, 4.55, 1.2, LISO, '#7a2a70'); for (let i = 0; i < 26; i++) { const u = i / 26, p = u < 0.38 ? [-1.55 + (u / 0.38) * 3.1, 5.5] : u < 0.5 ? [1.55, 5.5 - ((u - 0.38) / 0.12) * 0.85] : u < 0.88 ? [1.55 - ((u - 0.5) / 0.38) * 3.1, 4.65] : [-1.55, 4.65 + ((u - 0.88) / 0.12) * 0.85]; l.bola(0.08, ...p, 1.4, LISO, '#ffe89a'); }
      l.forma(estrella(0.38), LISO, '#ffd24a', [0, 5.08, 1.38]); for (const s of [-1, 1]) l.forma(estrella(0.24), LISO, '#ff8ad0', [s * 0.9, 5.08, 1.38]);
      o.cil(0.03, 0.03, 0.7, 0, 4, 0.6, METAL, '#ddd', 5).forma(new THREE.IcosahedronGeometry(0.62, 2), METAL, '#e8ecff', [0, 3.5, 0.6]); for (let i = 0; i < 16; i++) { const a = i * 2.4, y = 1 - (i / 15) * 2, q = Math.sqrt(1 - y * y); l.bola(0.055, Math.cos(a) * q * 0.62, 3.5 + y * 0.62, 0.6 + Math.sin(a) * q * 0.62, LISO, B[i % 4]); }
      o.cil(0.3, 0.3, 0.06, 0, 0.94, 0.9, METAL, '#4a4654').cil(0.04, 0.04, 1.3, 0, 0.94, 0.9, METAL, '#ccc', 6).bola(0.13, 0, 2.3, 0.95, METAL, '#4a4654');
    },
    lados(t) {
      const { o, l, add } = t, globos = ['#ff6aa8', '#ffd24a', '#6ad0ff', '#9ae070', '#c08aff'];
      let [x, z, r] = punto(-16, 14); add(puesto(0).malla(x, z, r)); { const [a, b, c] = punto(-1, 14.6); add(puesto(1).malla(a, b, c)); }
      for (const [gr, n] of [[-172, 7], [-32, 6], [12, 5], [168, 5]]) { [x, z, r] = punto(gr, 13.2); o.marco(x, z, r).cil(0.35, 0.3, 0.4, 0, 0, 0, LISO, '#7a4a8a'); for (let i = 0; i < n; i++) { const a = i * 2.4, q = i ? 0.55 : 0, y = 2.5 + (i % 3) * 0.45; o.bola(0.36, Math.cos(a) * q, y, Math.sin(a) * q, LISO, globos[i % 5], [1, 1.2, 1]).tubo([[0, 0.4, 0], [Math.cos(a) * q, y - 0.4, Math.sin(a) * q]], 0.015, LISO, '#f0e8f0', 2); } }
      for (const gr of [-182, -160 + 2]) { [x, z, r] = punto(gr, 14.6); o.marco(x, z, r).caja(1.6, 1.6, 1.1, 0, 0, 0, LISO, '#4a4054').caja(1.6, 1.6, 0.02, 0, 0, 0.57, ALTAVOZ, '#d8c8e8').caja(1.3, 1.3, 1, 0, 1.6, 0, LISO, '#5a4c66').caja(1.3, 1.3, 0.02, 0, 1.6, 0.52, ALTAVOZ, '#d8c8e8'); }
    },
    cuerdas: '#7a5a80',
  },
  { // Tragauvas, la dragona: tesoro, barricas gigantes, jamones y uvas.
    piedra: '#a0826a', orilla: '#64504a', dado: [3, 1],
    foso(t, x, z, i) { const c = i % 3 ? '#8a4a9c' : '#a0b850'; for (let j = 0; j < 3; j++) t.o.marco().bola(0.24, x + Math.cos(j * 2.1 + i) * 0.24, 0.04, z + Math.sin(j * 2.1 + i) * 0.24, LISO, c, [1, 0.85, 1]); },
    grande(t) {
      const { o, l, P, rand } = t, S = '#9c7f6c';
      o.caja(12, 3.6, 0.8, 0, 0, -1.8, SILLAR, S).caja(12.3, 0.3, 1.1, 0, 3.6, -1.8, LISO, '#b89a84');
      for (const s of [-1, 1]) {
        barrica(o, s * 4.4, 0.35, -0.3, 1.55, 2.6); o.disco(1.2, s * 4.4, 1.9, 1.01, TABLA, '#bf8450').cil(0.09, 0.09, 0.4, s * 4.4, 0.9, 1.2, METAL, '#e8b23c', 8, [Math.PI / 2, 0, 0]); for (const x of [-0.9, 0.9]) o.caja(0.35, 0.6, 2.2, s * 4.4 + x, 0, -0.3, TABLA, '#6a4630');
        racimo(o, s * 4.4, 2.35, 1.12, 0.42, '#7b4a92');
        o.cil(0.45, 0.4, 4.2, s * 2.5, 0, -1.2, LISO, '#b89a84', 10).caja(1.1, 0.3, 1.1, s * 2.5, 4.2, -1.2, LISO, '#cbb09a');
      }
      o.tubo([[-2.5, 4.1, -0.7], [0, 3.9, -0.7], [2.5, 4.1, -0.7]], 0.06, LISO, '#6a4630', 6); for (const [x, y] of [[-1.7, 3], [-0.6, 2.9], [0.6, 2.9], [1.7, 3]]) o.bola(0.3, x, y, -0.7, LISO, '#a84e38', [0.9, 1.7, 0.8]).cil(0.05, 0.05, 0.5, x, y + 0.4, -0.7, LISO, '#eadfc8', 6);
      montonOro(o, 0, 0, 2.6, 2); montonOro(o, -2, 1.1, 1.4, 0.9); montonOro(o, 2.1, 1, 1.5, 1);
      // Huevos de dragón, corona y copa sobre el oro.
      for (const [x, y, z, c] of [[-0.7, 1.75, 0.6, '#8a5ac0'], [0.35, 2, 0.3, '#5aa890'], [0.95, 1.5, 0.9, '#c0607a']]) o.bola(0.42, x, y, z, TEJA, c, [1, 1.35, 1], [0, 0, x * -0.25]);
      for (let i = 0; i < 9; i++) l.cristal(0.13, 0.3, rand() * 4 - 2, 0.5 + rand() * 0.6, 1.5 + rand() * 0.4, ['#ff8ab0', '#8ae0ff', '#b0ff9a'][i % 3]);
      P('dungeon/chest_gold.gltf', ...t.sitio(-2.9, 2), { rot: 45 + 20 }); P('dungeon/sword_shield_gold.gltf', ...t.sitio(2.9, 1.9), { rot: 30 });
    },
    lados(t) {
      const { o, P } = t;
      let [x, z, r] = punto(-13, 14.4); o.marco(x, z, r);   // prensa de uva
      o.cil(1.5, 1.5, 0.3, 0, 0, 0, TABLA, '#6a4630', 18).cil(1.2, 1.2, 1.2, 0, 0.3, 0, TABLA, '#a8703f', 18).aro(1.22, 0.06, 0, 0.6, 0, METAL, '#4c4a52', [Math.PI / 2, 0, 0]).aro(1.22, 0.06, 0, 1.2, 0, METAL, '#4c4a52', [Math.PI / 2, 0, 0]);
      for (let i = 0; i < 26; i++) { const a = i * 2.4, q = Math.sqrt(i / 26) * 1.05; o.bola(0.22, Math.cos(a) * q, 1.55, Math.sin(a) * q, LISO, i % 5 ? '#7b4a92' : '#8f5aa4'); }
      for (const s of [-1, 1]) o.caja(0.24, 3, 0.24, s * 1.45, 0, 0, TABLA, '#6a4630'); o.caja(3.3, 0.35, 0.4, 0, 2.9, 0, TABLA, '#7a5238').cil(0.12, 0.12, 1.3, 0, 1.9, 0, METAL, '#8a8490', 8).cil(0.9, 0.9, 0.16, 0, 1.85, 0, TABLA, '#8a5a38', 16);
      for (const gr of [-176, 4]) { [x, z, r] = punto(gr, 14.2); o.marco(x, z, r); for (const [a, b] of [[-1.25, 0], [0, 0], [1.25, 0], [-0.62, 1.05], [0.62, 1.05]]) barrica(o, a, b, 0, 0.6, 1.5); }
      for (const [gr, f] of [[-34, 'restaurant/crate_cheese.gltf'], [-28, 'restaurant/crate_ham.gltf'], [-164, 'restaurant/crate_tomatoes.gltf'], [168, 'restaurant/crate_ham.gltf']]) { [x, z, r] = punto(gr, 12.9); P(f, x, z, { rot: r + 10, scale: 1.2 }); }
      [x, z, r] = punto(-46, 13.4); o.marco(x, z, r); montonOro(o, 0, 0, 1.6, 1.1);
    },
  },
  { // El Último Hueso: la casa del reloj de Nochevieja, cava, uvas y fuegos artificiales.
    piedra: '#b09a68', orilla: '#4c4264', dado: [12, 5],
    foso(t, x, z, i) { t.flota(0.35 + t.rand() * 0.2, x, z, (l, y, o) => o.roca(0.3 + (i % 3) * 0.08, 0, y - 0.25, 0, '#8a7ca8', 0.8, i)); },
    grande(t) {
      const { o, l, add, rand } = t, A = '#d8b890', C = '#efe2c8';
      const cielo = new THREE.Mesh(new THREE.PlaneGeometry(34, 12), materialCielo(t.time)), [cx, cz] = t.sitio(0, -4.6);
      cielo.position.set(cx, 5, cz); cielo.rotation.y = Math.PI / 4; cielo.userData.noMerge = true; add(cielo);
      // Tejados de la ciudad delante del cielo.
      for (let i = -11; i <= 11; i++) { const a = 1 + rand() * 1.6, x = i * 1.75; o.caja(1.7, a, 1, x, 0, -3.7, LISO, i % 2 ? '#5a5080' : '#6a5c8c').cil(1.25, 0, 0.8, x, a, -3.7, TEJA, '#4a4070', 4, [0, Math.PI / 4, 0]); if (rand() < 0.8) l.caja(0.28, 0.36, 0.02, x + rand() * 0.5 - 0.25, a - 0.65, -3.18, LISO, '#ffc868'); }
      o.caja(12.5, 3.1, 2, 0, 0, -1, LISO, A).caja(12.9, 0.28, 2.4, 0, 3.1, -1, LISO, C).caja(12.7, 0.35, 2.2, 0, 0, -1, SILLAR, '#a89a88');
      for (let i = -5; i <= 5; i++) if (i) { const x = i * 1.12; for (const y of [0.5, 1.8]) { o.caja(0.8, 1.1, 0.06, x, y, 0.02, VENTANA, C); l.caja(0.34, 0.68, 0.02, x, y + 0.2, 0.06, LISO, (i + y * 10) % 3 ? '#ffd27a' : '#ffb860'); } }
      for (let i = -6; i <= 6; i++) if (Math.abs(i) > 1) o.cil(0.1, 0.07, 0.45, i, 3.38, 0, LISO, C, 7);
      // Torre del reloj con su bola dorada, a punto de caer.
      o.caja(2.7, 4.3, 2.5, 0, 0, -0.7, LISO, '#e2c8a0').caja(3.1, 0.25, 2.9, 0, 4.3, -0.7, LISO, C).caja(1.3, 1.9, 0.1, 0, 0, 0.58, TABLA, '#6a4a34').disco(1.05, 0, 3.15, 0.6, RELOJ, '#ffffff').aro(1.08, 0.1, 0, 3.15, 0.6, METAL, '#e8b23c');
      for (const x of [-0.9, 0.9]) for (const z of [-1.5, 0.1]) o.caja(0.22, 1.1, 0.22, x, 4.55, z, LISO, C); campana(o, 0, 5.7, -0.7, 0.55); o.caja(2.3, 0.2, 2.1, 0, 5.65, -0.7, LISO, C).cil(1.4, 0.1, 0.9, 0, 5.85, -0.7, TEJA, '#5a4a78', 4, [0, Math.PI / 4, 0]).cil(0.05, 0.05, 1.3, 0, 6.6, -0.7, METAL, '#ccc', 6); l.bola(0.3, 0, 7.3, -0.7, LISO, '#ffe07a');
    },
    lados(t) {
      const { o, l, rand } = t;
      let [x, z, r] = punto(-15, 14.4); o.marco(x, z, r);   // botella de cava y copas gigantes
      o.torno([[0, 0], [0.75, 0], [0.8, 0.2], [0.8, 1.7], [0.6, 2.2], [0.28, 2.7], [0.27, 3.3], [0, 3.3]], -1, 0, 0, LISO, '#3f7a4a').cil(0.31, 0.29, 0.9, -1, 2.6, 0, METAL, '#e8b23c').cil(0.82, 0.82, 0.8, -1, 0.7, 0, LISO, '#f2e6c4', 18);
      for (const [a, b] of [[0.7, 0.3], [1.9, -0.1]]) { o.cil(0.5, 0.42, 0.08, a, 0, b, LISO, '#e8f0f4', 16).cil(0.05, 0.05, 0.9, a, 0.08, b, LISO, '#e8f0f4', 6).torno([[0.06, 0], [0.3, 0.2], [0.36, 1.2]], a, 0.95, b, LISO, '#dfeaf0'); l.marco(x, z, r).cil(0.12, 0.31, 0.85, a, 1.08, b, LISO, '#f0c860', 14); }
      [x, z, r] = punto(-178, 13.8); o.marco(x, z, r);   // las doce uvas en su copa
      o.torno([[0, 0], [0.9, 0], [0.3, 0.25], [0.22, 0.9], [0.9, 1.2], [1.35, 1.75], [1.25, 1.75], [0, 1.3]], 0, 0, 0, METAL, '#e8b23c'); for (let i = 0; i < 12; i++) { const a = i * 2.4, q = i < 8 ? 0.85 : 0.35; o.bola(0.36, Math.cos(a) * q, i < 8 ? 1.85 : 2.35, Math.sin(a) * q, LISO, i % 2 ? '#a8c050' : '#b8d060'); }
      for (const gr of [-36, 4, 169]) { [x, z] = punto(gr, 13.6); o.marco(x, z, 0); montonOro(o, 0, 0, 1.3, 0.9); campana(o, 0.3, 1.9, 0.2, 0.55); }
      for (const gr of [-26, -166 + 1, 14]) { [x, z, r] = punto(gr, 13.2); o.marco(x, z, r).roca(0.9, 0, 0.1, 0, '#4c4264', 0.7, rand() * 6).roca(0.6, 0.9, 0, 0.3, '#5a4e74', 0.7, rand() * 6); }
    },
    cuerdas: '#8a7a50',
  },
];

// Estrella plana de cinco puntas.
function estrella(r) { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + TAU / 4, q = i % 2 ? r * 0.45 : r; s.lineTo(Math.cos(a) * q, Math.sin(a) * q); } return new THREE.ShapeGeometry(s); }

export const dadoDe = (n) => JEFES[n].dado;   // polígono estrellado de las runas del suelo (scene.js)

// Monta el decorado del jefe `n`. t: { P, add, light, flame, rand, time, R, hasNext, L }.
export async function montarArena(t, n) {
  const J = JEFES[n], { R, rand, add, hasNext } = t;
  const [o, l, h] = [materialArena(), materialLuz(), materialHaz()].map((m) => new Taller(m).aplazar());
  Object.assign(t, { o, l, h });
  // `halos`: charcos de luz; `brillo`: resplandor que late; `con`: para piezas de las zonas, que usan t.h como charcos.
  t.halos = new Halos(); t.con = { ...t, h: t.halos }; t.brillo = new Taller(materialBrillo()).aplazar();
  const puertas = hasNext ? [1, -1] : [1];   // 1 = sur (entrada), -1 = norte (salida)
  const enPuerta = (x, z, m) => Math.abs(x) < m && puertas.includes(Math.sign(z));
  // Borde de la arena: piedras a ras por delante y algo más altas al fondo, con una gema de luz de vez en cuando.
  const g = J.grueso ?? 0, nBorde = Math.round(48 * (R / 9)), nOrilla = Math.round(62 * (R / 9));   // `grueso`: borde doble y roto
  if (J.borde) J.borde(t, enPuerta);   // el jefe que quiera otro borde lo hace a su manera
  else for (let i = 0; i < nBorde; i++) {
    const gr = (i + 0.5) * (360 / nBorde), [x, z, r] = punto(gr, R + 0.22), alto = x + z < -4 ? 0.34 : 0.2;
    if (enPuerta(x, z, 2.5)) continue;
    o.marco(x, z, r).caja(1.16, alto + 0.3, 0.46, 0, -0.3, 0, LISO, J.piedra);
    if (i % 4 === 1) l.marco(x, z, r).cristal(0.13, 0.22, 0, alto + 0.03, 0, t.L.rune);
    if (g) {   // segunda hilada, a trozos: unas piedras hundidas, otras levantadas y alguna que falta
      const [u, v, q] = punto(gr + 360 / nBorde / 2, R + 0.72), k = rand();
      if (k > 0.14) o.marco(u, v, q).caja(0.95 + rand() * 0.35, 0.5 + rand() * 0.25, 0.6, 0, -0.4 + k * 0.25, 0, LISO, k > 0.6 ? J.piedra : J.orilla, [(rand() - 0.5) * 0.35, (rand() - 0.5) * 0.3, (rand() - 0.5) * 0.25]);
    }
  }
  // Orilla de fuera: rocas irregulares que cierran el foso.
  for (let i = 0; i < nOrilla; i++) {
    if (J.hueco?.((i / nOrilla) * 360)) continue;
    const [x, z] = punto((i + rand() * 0.5) * (360 / nOrilla), R + FOSO + 0.42 + rand() * 0.25 + (J.ondas?.((i / nOrilla) * 360) ?? 0));
    if (enPuerta(x, z, 2.7)) continue;
    o.marco().roca(0.5 + rand() * 0.25, x, 0, z, J.orilla, x + z < -4 ? 0.85 : 0.5, rand() * 6);
  }
  // Puentes con tablero, pretil bajo y cuatro postes.
  if (!J.sinPuente) for (const s of puertas) {
    const z0 = R - 0.25, largo = FOSO + 0.95, zc = s * (z0 + largo / 2);
    o.marco(); const tablas = 6;
    for (let i = 0; i < tablas; i++) o.caja(4.3, 0.2, largo / tablas - 0.05, 0, -0.17, s * (z0 + (i + 0.5) * (largo / tablas)), n === 0 || n === 2 || n === 6 ? LISO : TABLA, n === 0 || n === 2 || n === 6 ? J.piedra : ['', '#8a6a42', '', '#a88a6c', '#a06a78', '#94694a'][n]);
    for (const x of [-2.3, 2.3]) {
      o.caja(0.26, 0.3, largo, x, 0, zc, LISO, J.piedra);
      for (const z of [z0 + 0.15, z0 + largo - 0.15]) { const alto = s > 0 ? 0.7 : 1.1; if (s < 0 && z < z0 + 1) continue; o.caja(0.46, alto, 0.46, x, 0, s * z, LISO, J.piedra); l.marco().cristal(0.17, 0.42, x, alto + 0.2, s * z, t.L.rune); }
    }
  }
  // Lo que asoma del foso. `flota`: mallas sueltas que suben y bajan.
  t.flota = (y, x, z, fn) => {
    const a = new Taller(materialLuz()), b = new Taller(materialArena()), fase = rand() * 6;
    fn(a, 0, b);
    for (const q of [a, b]) {
      if (!q.pos.length) continue;
      const m = q.malla(); m.position.set(x, y, z); m.castShadow = false; m.userData.noMerge = true;
      m.onBeforeRender = () => { m.position.y = y + Math.sin(t.time.value * 1.3 + fase) * 0.13; m.rotation.y = t.time.value * 0.3 + fase; m.updateMatrixWorld(); };
      add(m);
    }
  };
  for (let i = 0; i < 20; i++) {
    const [x, z] = punto((i + 0.2 + rand() * 0.6) * 18, R + 0.95 + rand() * (FOSO - 1.35) + (J.oval?.((i + 0.5) * 18) ?? 0));
    if (!enPuerta(x, z, 3.1) && !J.hueco?.((i + 0.5) * 18)) J.foso(t, x, z, i);
  }
  // La construcción del fondo, de cara a la cámara, y lo de los lados.
  const [gx, gz, gr] = punto(FONDO, R + FOSO + (J.lejos ?? 2.1)), k = J.escala ?? 0.74, c = Math.cos((gr * Math.PI) / 180), s = Math.sin((gr * Math.PI) / 180);
  t.sitio = (x, z) => [gx + k * (x * c + z * s), gz + k * (z * c - x * s)];
  for (const q of [o, l, h, t.brillo]) q.marco(gx, gz, gr, k);   // a esta escala cabe entera en pantalla
  J.grande(t);
  J.lados(t);
  // Fuegos: dos junto a la obra grande, dos a los lados y dos en la puerta (seis luces en total).
  for (const [g, alto] of J.fuegos ?? [[-162, 1.5], [-111, 1.5], [-69, 1.3], [-25, 1.1], [172, 0.7], [18, 0.5]]) brasero(t, g, R + FOSO + 1.5, alto, J.piedra);
  // Piedras sueltas por delante, bajas, para que el terreno no quede vacío.
  if (!J.sinPuente) for (let i = 0; i < 22; i++) { const [x, z] = punto(-20 + rand() * 200, R + 5 + rand() * 6); if (Math.abs(x) > 3.2 && z < R + 2) o.marco().roca(0.16 + rand() * 0.3, x, 0, z, J.orilla, 0.6, rand() * 6); }
  if (J.cuerdas) {
    const g = new Guirnalda(), postes = [[-186, 4], [-160, 5.4], [-110, 5.4], [-64, 4.2], [-42, 4.2], [-8, 3.6]].map(([a, y]) => { const [x, z] = punto(a, 15.6); o.marco().cil(0.1, 0.07, y, x, 0, z, LISO, J.cuerdas, 7); return [x, y, z]; });
    postes.slice(1).forEach((p, i) => { if (i !== J.sinCuerda) g.cuerda(postes[i], p, 0.9); });
    add(g.malla(t.fiesta));
  }
  for (const q of [o, l, h, t.brillo]) await q.cocer(t.turno);
  add(o.malla());
  if (t.halos.pos.length) add(t.halos.malla());
  for (const q of [l, h, t.brillo]) if (q.pos.length) {
    const m = q.malla(); m.castShadow = m.receiveShadow = false; m.userData.noMerge = true; if (q !== l) m.renderOrder = 5;
    if (q === t.brillo) m.onBeforeRender = () => { m.material.opacity = 0.11 + Math.sin(t.time.value * 1.4) * 0.06; };
    add(m);
  }
}

// Una muestra de cada material, para compilarlos al abrir la pantalla (scene.js).
export const muestrasArena = () => [materialArena(), materialLuz(), materialHaz(), materialBrillo()].map((m) => new Taller(m).caja(0.1, 0.1, 0.1, 0, 0, 0, LISO, '#fff').malla());
