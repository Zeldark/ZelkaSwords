// Decorado de «Las Mazmorras»: sillares con arcos, cadenas, un canal y una pieza grande por sala (portón,
// nichos con estatua, barricas gigantes), con una sola imagen pintada (atlas). El servidor no lo conoce.
import * as THREE from 'three';
import { canvasTexture, LIENZO } from './lienzo.js';
import { Piezas } from './obra.js';
import { TAU } from './suelos.js';
import { ROOM_SPACING } from '/shared/config.js';

// ---------- Imagen con toda la cantería, maderas y hierros ----------
const CELDA = 256, COLS = 4, FILAS = 4;
const SILLAR = [0, 0], MUSGO = [1, 0], CORNISA = [2, 0], ROCA = [3, 0];
const CIEGO = [0, 1], ARCO_LUZ = [1, 1], PORTON = [2, 1], TAPA = [3, 1];
const DUELAS = [0, 2], NICHO = [1, 2], BOTELLAS = [2, 2], HIERRO = [3, 2];
const GASTADO = [0, 3], HUMEDO = [1, 3], PARCHE = [2, 3], OSARIO = [3, 3];   // muro roto, mojado, remendado con ladrillo y de calaveras

let material = null;
// Cada sala tiñe un poco la misma piedra: la cripta, fría y oscura; el almacén, terroso.
const TONOS = { crypt: '#aeb2de', storage: '#f4dcc0' }, tonos = {};
const conTono = (tema) => (TONOS[tema] ? (tonos[tema] ??= Object.assign(materialMazmorra().clone(), { color: new THREE.Color(TONOS[tema]) })) : materialMazmorra());
let temaActual = null;
export function materialMazmorra() {
  if (material) return material;
  const lienzo = () => { const c = document.createElement('canvas'); c.width = CELDA * COLS; c.height = CELDA * FILAS; return c.getContext('2d', LIENZO); };
  const g = lienzo(), e = lienzo();   // color y luz propia (arcos y velas)
  e.fillStyle = '#000'; e.fillRect(0, 0, e.canvas.width, e.canvas.height);
  let s = 11;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const en = ([col, fila], fn) => {
    for (const c of [g, e]) { c.save(); c.beginPath(); c.rect(col * CELDA, fila * CELDA, CELDA, CELDA); c.clip(); c.translate(col * CELDA, fila * CELDA); }
    fn(); g.restore(); e.restore();
  };
  const caja = (x, y, w, h, color, c = g) => { c.fillStyle = color; c.fillRect(x, y, w, h); };
  const circulo = (x, y, r, color, c = g) => { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  const grieta = (x, y, n) => {
    g.strokeStyle = 'rgba(22,14,34,0.6)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y);
    for (let i = 0; i < n; i++) { x += (rnd() - 0.4) * 30; y += 8 + rnd() * 16; g.lineTo(x, y); }
    g.stroke();
  };
  const sillares = (musgo) => {
    caja(0, 0, CELDA, CELDA, '#332d45');
    for (let y = 0, n = 0; y < CELDA; y += 51.2, n++) {
      for (let x = n % 2 ? -46 : 0; x < CELDA;) {
        // Casi todos parecidos; alguno más oscuro (mojado) y alguno más pardo (repuesto).
        const q = rnd(), w = 74 + rnd() * 46, v = (112 + rnd() * 30) * (q < 0.2 ? 0.7 : q > 0.9 ? 1.1 : 1), pardo = q > 0.8;
        g.fillStyle = pardo ? `rgb(${v},${v * 0.9},${v * 0.98})` : `rgb(${v * 0.92},${v * 0.9},${v * 1.14})`; g.beginPath(); g.roundRect(x + 3, y + 3, w - 6, 45, 9); g.fill();
        caja(x + 9, y + 6, w - 19, 5, 'rgba(225,220,255,0.2)');
        caja(x + 9, y + 40, w - 19, 6, 'rgba(20,10,40,0.22)');
        for (let i = 0; i < 7; i++) circulo(x + 8 + rnd() * (w - 16), y + 10 + rnd() * 32, 1 + rnd() * 2.5, 'rgba(30,20,50,0.25)');
        x += w;
      }
    }
    for (let i = 0; i < 2; i++) grieta(30 + rnd() * 200, rnd() * 150, 4);
    if (musgo) {
      for (let i = 0; i < 90; i++) {
        const x = rnd() * CELDA, y = CELDA - rnd() * rnd() * 120;
        circulo(x, y, 3 + rnd() * 9, ['rgba(76,112,70,0.6)', 'rgba(104,136,74,0.5)', 'rgba(52,88,66,0.6)'][i % 3]);
      }
    }
  };
  // Forma de arco de medio punto: de la base `y1` al centro `cy`.
  const arco = (c, cx, cy, r, y1) => { c.beginPath(); c.moveTo(cx - r, y1); c.lineTo(cx - r, cy); c.arc(cx, cy, r, Math.PI, TAU); c.lineTo(cx + r, y1); c.closePath(); };
  const dovelas = (cx, cy, r0, r1) => {
    for (let i = 0; i < 9; i++) {
      g.fillStyle = i % 2 ? '#9a93b8' : '#877fa6';
      g.beginPath(); g.arc(cx, cy, r1, Math.PI + (i / 9) * Math.PI + 0.02, Math.PI + ((i + 1) / 9) * Math.PI - 0.02);
      g.arc(cx, cy, r0, Math.PI + ((i + 1) / 9) * Math.PI - 0.02, Math.PI + (i / 9) * Math.PI + 0.02, true); g.fill();
    }
  };
  const hueco = (luz) => {
    sillares(false);
    arco(g, 128, 112, 76, 240);
    const d = g.createLinearGradient(0, 40, 0, 240);
    d.addColorStop(0, luz ? '#5a3050' : '#15101f'); d.addColorStop(1, luz ? '#ffb45a' : '#3a3050');
    g.fillStyle = d; g.fill();
    if (luz) {
      arco(e, 128, 112, 76, 240);
      const q = e.createRadialGradient(128, 215, 6, 128, 190, 150);
      q.addColorStop(0, '#ffb04a'); q.addColorStop(1, '#1c0a18');
      e.fillStyle = q; e.fill();
      // Columnilla y barandilla a contraluz.
      for (const c of [g, e]) { caja(122, 40, 12, 200, '#160e1c', c); caja(52, 184, 152, 9, '#160e1c', c); for (let x = 64; x < 200; x += 28) caja(x, 190, 7, 50, '#160e1c', c); }
    }
    dovelas(128, 112, 76, 102);
    caja(26, 112, 26, 128, '#877fa6'); caja(204, 112, 26, 128, '#877fa6');
    caja(20, 236, 216, 16, '#9a93b8'); caja(20, 252, 216, 4, '#2c2540');
  };
  en(GASTADO, () => {   // faltan piedras y hay una grieta larga
    sillares(false);
    for (const [x, y, w] of [[40, 54, 84], [150, 104, 70], [96, 156, 96]]) {
      g.fillStyle = '#17111f'; g.beginPath(); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, k = 0.8 + rnd() * 0.35; g.lineTo(x + w / 2 + Math.cos(a) * w * 0.5 * k, y + 24 + Math.sin(a) * 25 * k); } g.fill();
      for (let i = 0; i < 5; i++) { g.fillStyle = ['#5c5574', '#4a4460', '#6d6688'][i % 3]; g.beginPath(); g.roundRect(x + 8 + rnd() * (w - 34), y + 24 + rnd() * 12, 12 + rnd() * 12, 9 + rnd() * 7, 4); g.fill(); }
    }
    for (const x0 of [60, 190]) { let x = x0, y = 0; g.strokeStyle = 'rgba(16,10,26,0.8)'; g.lineWidth = 5; g.beginPath(); g.moveTo(x, y); while (y < 250) { x += (rnd() - 0.5) * 38; y += 14 + rnd() * 18; g.lineTo(x, y); } g.stroke(); }
  });
  en(HUMEDO, () => {
    sillares(true); caja(0, 0, CELDA, CELDA, 'rgba(18,20,46,0.36)');
    for (let i = 0; i < 15; i++) { const x = rnd() * CELDA, l = 70 + rnd() * 170, d = g.createLinearGradient(0, 0, 0, l); d.addColorStop(0, 'rgba(12,16,34,0.6)'); d.addColorStop(1, 'rgba(12,16,34,0)'); g.fillStyle = d; g.fillRect(x, 0, 6 + rnd() * 20, l); caja(x + 3, rnd() * 40, 2, l * 0.5, 'rgba(150,190,220,0.22)'); }
  });
  en(PARCHE, () => {   // un trozo se rehízo con ladrillo, y no muy bien
    sillares(false);
    g.fillStyle = '#2f2638'; g.beginPath(); for (const [x, y] of [[36, 60], [120, 34], [214, 66], [226, 150], [190, 226], [70, 232], [26, 160]]) g.lineTo(x, y); g.fill(); g.save(); g.clip();
    for (let y = 30, n = 0; y < 236; y += 21, n++) for (let x = n % 2 ? 0 : 20; x < 236; x += 41) { const v = 92 + rnd() * 34; g.fillStyle = `rgb(${v * 1.2},${v * 0.9},${v * 0.92})`; g.beginPath(); g.roundRect(x + 2 + rnd() * 3, y + 2, 36, 17, 4); g.fill(); }
    g.restore();
  });
  en(OSARIO, () => {
    sillares(false); caja(12, 34, 232, 186, '#140e1c');
    for (let y = 58, n = 0; y < 210; y += 40, n++) for (let x = n % 2 ? 52 : 34; x < 234; x += 39) {
      const v = 176 + rnd() * 44, h = `rgb(${v},${v * 0.93},${v * 0.82})`;
      circulo(x, y, 18, h); caja(x - 10, y + 10, 20, 13, h); for (const k of [-7, 7]) circulo(x + k, y + 2, 5, '#1b1424'); caja(x - 1.5, y + 8, 3, 5, '#1b1424'); for (const k of [-6, -1, 4]) caja(x + k, y + 17, 1.5, 6, '#4a3e48');
    }
    caja(4, 22, 248, 15, '#9a93b8'); caja(4, 218, 248, 16, '#9a93b8');
  });
  en(SILLAR, () => sillares(false));
  en(MUSGO, () => sillares(true));
  en(CORNISA, () => {
    caja(0, 0, CELDA, CELDA, '#918ab0');
    for (let x = 0; x < CELDA; x += 64) { caja(x, 0, 4, CELDA, '#453d5e'); caja(x + 6, 8, 52, 10, 'rgba(240,235,255,0.2)'); }
    for (let i = 0; i < 260; i++) circulo(rnd() * CELDA, rnd() * CELDA, 1 + rnd() * 3, rnd() < 0.5 ? 'rgba(40,28,66,0.22)' : 'rgba(235,230,255,0.14)');
  });
  en(ROCA, () => {
    caja(0, 0, CELDA, CELDA, '#3a3350');
    for (let i = 0; i < 70; i++) {
      const x = rnd() * CELDA, y = rnd() * CELDA, r = 14 + rnd() * 30;
      g.fillStyle = ['#463e60', '#302a44', '#524a6c', '#3d3656'][i % 4];
      g.beginPath();
      for (let j = 0; j < 6; j++) { const a = (j / 6) * TAU, q = r * (0.6 + rnd() * 0.6); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
      g.fill();
    }
    for (let i = 0; i < 5; i++) grieta(rnd() * CELDA, rnd() * CELDA, 4);
  });
  en(CIEGO, () => hueco(false));
  en(ARCO_LUZ, () => hueco(true));
  en(PORTON, () => {
    for (let x = 0; x < CELDA; x += 36.6) {
      const v = rnd() * 18; caja(x, 0, 35, CELDA, `rgb(${104 + v},${68 + v},${52 + v * 0.7})`); caja(x + 34, 0, 3, CELDA, '#2e1c18');
      g.strokeStyle = 'rgba(40,18,12,0.4)'; g.lineWidth = 2;
      for (const q of [10, 23]) { g.beginPath(); for (let y = 0; y <= CELDA; y += 16) g.lineTo(x + q + Math.sin(y * 0.06 + x) * 3, y); g.stroke(); }
    }
    for (const y of [34, 118, 204]) {
      caja(0, y, CELDA, 22, '#2b2734'); caja(0, y + 2, CELDA, 4, '#5b556c');
      for (let x = 18; x < CELDA; x += 36.6) { circulo(x, y + 12, 7, '#14111c'); circulo(x - 2, y + 10, 4, '#8a83a0'); }
    }
  });
  en(TAPA, () => {
    caja(0, 0, CELDA, CELDA, '#6d4330');
    for (let x = 0; x < CELDA; x += 40) { caja(x, 0, 37, CELDA, (x / 40) % 2 ? '#9a6842' : '#8a5a3a'); caja(x + 37, 0, 3, CELDA, '#3c241a'); }
    g.lineWidth = 22; g.strokeStyle = '#322d3e'; g.beginPath(); g.arc(128, 128, 115, 0, TAU); g.stroke();
    g.lineWidth = 5; g.strokeStyle = '#6a637e'; g.beginPath(); g.arc(128, 128, 118, 0, TAU); g.stroke();
    for (let i = 0; i < 10; i++) circulo(128 + Math.cos((i / 10) * TAU) * 112, 128 + Math.sin((i / 10) * TAU) * 112, 6, '#a9a2bc');
    // Sello de la bodega: un racimo de uvas.
    circulo(128, 128, 52, '#e3cfa0');
    for (const [x, y] of [[-18, -10], [2, -12], [22, -10], [-8, 8], [12, 8], [2, 26]]) { circulo(128 + x, 128 + y, 11, '#5a3a72'); circulo(125 + x, 125 + y, 3.5, '#a986c0'); }
    caja(128, 92, 6, 18, '#4f6a3a');
  });
  en(DUELAS, () => {
    for (let x = 0; x < CELDA; x += 32) {
      const v = rnd() * 24; caja(x, 0, 31, CELDA, `rgb(${124 + v},${80 + v},${54 + v * 0.7})`); caja(x + 30, 0, 2, CELDA, '#3c241a');
      caja(x + 5, 0, 5, CELDA, 'rgba(255,220,170,0.1)');
    }
    for (const y of [18, 62, 172, 216]) { caja(0, y, CELDA, 22, '#322d3e'); caja(0, y + 3, CELDA, 4, '#6a637e'); }
  });
  en(NICHO, () => {
    sillares(false);
    arco(g, 128, 118, 94, 226); g.fillStyle = '#140e20'; g.fill();
    // El extremo de un ataúd asomando, y una vela a cada lado.
    const ataud = (k, color) => {
      g.fillStyle = color; g.beginPath();
      for (const [x, y] of [[-30, -66], [30, -66], [52, -34], [34, 62], [-34, 62], [-52, -34]]) g.lineTo(128 + x * k, 158 + y * k);
      g.fill();
    };
    ataud(1, '#4a2c2a'); ataud(0.86, '#7a4c38');
    caja(123, 112, 10, 74, '#d8b466'); caja(104, 130, 48, 10, '#d8b466');
    for (const x of [52, 204]) {
      caja(x - 7, 188, 14, 34, '#e9dcc0');
      for (const c of [g, e]) { circulo(x, 178, 9, '#ffb03c', c); circulo(x, 181, 5, '#fff0b0', c); }
      const d = e.createRadialGradient(x, 184, 4, x, 184, 52);
      d.addColorStop(0, 'rgba(255,150,60,0.55)'); d.addColorStop(1, 'rgba(255,150,60,0)');
      e.fillStyle = d; e.fillRect(x - 52, 132, 104, 104);
    }
    dovelas(128, 118, 94, 116);
    caja(12, 224, 232, 18, '#9a93b8');
  });
  en(BOTELLAS, () => {
    caja(0, 0, CELDA, CELDA, '#1d1420');
    for (let f = 0; f < 4; f++) {
      for (let c = 0; c < 4; c++) {
        const x = 32 + c * 64, y = 32 + f * 64;
        if (rnd() < 0.14) continue;   // huecos: alguien ha empezado la fiesta
        circulo(x, y + 2, 25, rnd() < 0.7 ? '#2f6a48' : '#6a5a2a');
        circulo(x, y + 2, 17, '#1f4632'); circulo(x, y + 2, 9, '#e8c14e');
        circulo(x - 9, y - 9, 5, 'rgba(230,255,220,0.55)');
      }
    }
    for (let q = 0; q <= CELDA; q += 64) {
      caja(q - 6, 0, 12, CELDA, '#7d5236'); caja(0, q - 6, CELDA, 12, '#8d5f3e');
      caja(0, q - 6, CELDA, 3, 'rgba(255,220,170,0.25)');
    }
  });
  en(HIERRO, () => {
    caja(0, 0, CELDA, CELDA, '#3a3548');
    for (let i = 0; i < 300; i++) circulo(rnd() * CELDA, rnd() * CELDA, 1 + rnd() * 4, rnd() < 0.5 ? 'rgba(160,150,190,0.14)' : 'rgba(10,6,18,0.3)');
    for (const y of [20, 236]) { caja(0, y - 10, CELDA, 20, '#504a62'); for (let x = 24; x < CELDA; x += 52) circulo(x, y, 6, '#8a83a0'); }
  });
  const map = canvasTexture(g.canvas, true), emissiveMap = canvasTexture(e.canvas, true);
  map.anisotropy = 4;
  material = new THREE.MeshStandardMaterial({ map, emissiveMap, emissive: '#ffffff', emissiveIntensity: 1.1, roughness: 0.92 });
  return material;
}

// ---------- Piezas ----------
class Obra extends Piezas {
  constructor() { super(() => conTono(temaActual), COLS, FILAS, CELDA); }
  // Sillar con remate de cornisa.
  bloque(x, y, z, w, h, d, celda = SILLAR) { this.caja(x, y, z, w, h, d, celda, SILLAR, CORNISA); return this; }
  cornisa(x, y, z, w, d, h = 0.16) { this.caja(x, y, z, w, h, d, CORNISA, CORNISA, CORNISA, [0, 0, 1, 0.3]); return this; }
  // Tronco de pirámide: para rocas, la estatua y los capiteles.
  tronco(x, y, z, w0, d0, w1, d1, h, celda, dx = 0) {
    const p = (w, d, yy, ox) => [[x + ox - w / 2, yy, z + d / 2], [x + ox + w / 2, yy, z + d / 2], [x + ox + w / 2, yy, z - d / 2], [x + ox - w / 2, yy, z - d / 2]];
    const a = p(w0, d0, y, 0), b = p(w1, d1, y + h, dx);
    for (let i = 0; i < 4; i++) this.cara(a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i], celda);
    this.cara(b[0], b[1], b[2], b[3], celda);
    return this;
  }
  // Tapa redonda mirando a +z, con la celda entera (no vale `cara`, que es de cuatro esquinas).
  disco(x, y, z, r, [col, fila], n = 20) {
    const punto = (a) => {
      this.pos.push(x + Math.cos(a) * r, y + Math.sin(a) * r, z);
      this.uv.push((col + 0.5 + Math.cos(a) * 0.48) / COLS, (FILAS - 1 - fila + 0.5 + Math.sin(a) * 0.48) / FILAS);
    };
    for (let i = 0; i < n; i++) {
      this.pos.push(x, y, z); this.uv.push((col + 0.5) / COLS, (FILAS - 1 - fila + 0.5) / FILAS);
      punto((i / n) * TAU); punto(((i + 1) / n) * TAU);
    }
    return this;
  }
  // Barrica tumbada, con la tapa hacia +z, sobre dos calzos.
  barrica(x, y, r, largo) {
    const n = 16, cy = y + r * 1.13;
    const anillo = (i, k, z) => { const a = (i / n) * TAU; return [x + Math.cos(a) * r * k, cy + Math.sin(a) * r * k, z]; };
    const tramos = [[-largo / 2, 0.9], [-largo / 6, 1.08], [largo / 6, 1.08], [largo / 2, 0.9]];
    for (let j = 0; j < 3; j++) {
      const [z0, k0] = tramos[j], [z1, k1] = tramos[j + 1];
      for (let i = 0; i < n; i++) {
        // Las duelas van a lo largo: la u de la celda gira alrededor y la v avanza.
        this.cara(anillo(i + 1, k1, z1), anillo(i, k1, z1), anillo(i, k0, z0), anillo(i + 1, k0, z0), DUELAS, [(i % 4) / 4, j / 3, (i % 4) / 4 + 0.25, (j + 1) / 3]);
      }
    }
    this.disco(x, cy, largo / 2, r * 0.9, TAPA, n);
    for (const z of [-largo / 4, largo / 4]) this.bloque(x, y, z, r * 1.7, r * 0.42, 0.28, HIERRO);
    return this;
  }
}

// Muro de sillares de `largo`, centrado, con la cara buena hacia +z. Cada tres paños, un hueco (según la sala:
// arco con reja, nicho o botellero); los demás alternan piedra sana, rota, mojada y remendada.
const HUECOS = { entrance: [CIEGO], crypt: [NICHO, NICHO, OSARIO], storage: [CIEGO, BOTELLAS] };
const PANOS = { entrance: [MUSGO, GASTADO, SILLAR, HUMEDO, PARCHE], crypt: [HUMEDO, OSARIO, GASTADO, MUSGO, HUMEDO], storage: [PARCHE, SILLAR, GASTADO, PARCHE, MUSGO] };
function muro(largo, alto = 2, grueso = 0.5, rand = null, tema = 'entrance') {
  const o = new Obra(), n = Math.max(1, Math.round(largo / 1.7)), w = largo / n;
  for (let i = 0, j = Math.floor((rand?.() ?? 0) * 5); i < n; i++) {
    const x = -largo / 2 + (i + 0.5) * w, hueco = i % 3 === 1;
    const celda = hueco ? HUECOS[tema][(i + j) % HUECOS[tema].length] : rand ? PANOS[tema][j++ % 5] : i % 3 ? MUSGO : SILLAR;
    o.caja(x, -0.2, 0, w, alto + 0.04, grueso, celda, SILLAR, CORNISA);
    if (!rand) { o.cornisa(x, alto - 0.16, 0, w - 0.03, grueso + 0.14); continue; }
    if (celda === CIEGO && tema === 'entrance') {   // reja oxidada en el arco
      for (let q = -2; q <= 2; q++) o.bloque(x + q * 0.17, 0, grueso / 2 + 0.03, 0.045, 1.5 - Math.abs(q) * 0.13, 0.045, HIERRO);
      for (const y of [0.45, 1]) o.bloque(x, y, grueso / 2 + 0.04, 0.95, 0.06, 0.05, HIERRO);
    }
    // Remate en dos o tres piedras desiguales; de vez en cuando falta una y asoma el relleno.
    const m = rand() < 0.5 ? 2 : 3, falta = rand() < 0.32 ? Math.floor(rand() * m) : -1;
    for (let q = 0; q < m; q++) {
      const cx = x - w / 2 + ((q + 0.5) * w) / m;
      if (q === falta) { o.bloque(cx - 0.1, alto - 0.16, (rand() - 0.5) * 0.2, 0.2, 0.09, 0.26, ROCA); continue; }
      o.cornisa(cx, alto - 0.16 + (rand() - 0.5) * 0.05, (rand() - 0.5) * 0.09, w / m - 0.03, grueso + 0.1 + rand() * 0.09, 0.15 + rand() * 0.05);
    }
    // Algún sillar que sobresale o se ha movido.
    if (!hueco && rand() < 0.6) o.bloque(x + (rand() - 0.5) * w * 0.6, 0.25 + Math.floor(rand() * 4) * 0.36, grueso / 2 + 0.01, 0.42 + rand() * 0.2, 0.3, 0.1 + rand() * 0.1, CORNISA);
  }
  return o;
}
function contrafuerte(o, x, grueso, alto = 2) {
  o.bloque(x, -0.2, grueso / 2 + 0.08, 0.46, alto * 0.62, 0.3, MUSGO);
  o.tronco(x, alto * 0.62 - 0.2, grueso / 2 + 0.08, 0.46, 0.3, 0.34, 0.16, 0.42, CORNISA);
  o.cornisa(x, alto - 0.1, 0.04, 0.6, grueso + 0.26, 0.18);
}

// ---------- Lo que se mueve: cadenas, telarañas, gotas y el agua del canal ----------
// Una sola malla por sala. mov = (vaivén, 0) se balancea; (fase, altura) cae como una gota; (0, -1) es agua.
let vivo = null;
function materialVivo(time) {
  return (vivo ??= new THREE.ShaderMaterial({
    uniforms: { time }, side: THREE.DoubleSide,
    vertexShader: `uniform float time; attribute vec3 tono; attribute vec2 mov; varying vec3 vC, vP; varying float vAgua;
      void main() {
        vec3 p = position;
        vAgua = step(mov.y, -0.5);
        if (mov.y > 0.0) { float f = fract(time * 0.6 + mov.x); p.y -= f * f * mov.y; }
        else if (vAgua < 0.5) {
          float f = p.x * 0.7 + p.z * 0.9;
          p.x += sin(time * 1.5 + f) * mov.x;
          p.z += cos(time * 1.2 + f) * mov.x * 0.7;
        }
        vC = tono; vP = p;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `uniform float time; varying vec3 vC, vP; varying float vAgua;
      void main() {
        vec3 c = vC;
        if (vAgua > 0.5) {
          float a = sin(vP.z * 3.6 - time * 2.4 + sin(vP.x * 5.0 + time) * 1.4);
          float b = sin(vP.z * 6.1 - time * 3.3 + vP.x * 7.0);
          c = mix(c, vec3(0.3, 0.55, 0.85), smoothstep(0.82, 1.0, a) * 0.7 + smoothstep(0.9, 1.0, b) * 0.4);
        }
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
}
class Vivo {
  pos = []; tono = []; mov = [];
  c = new THREE.Color();
  tri(puntos, color, movs) {
    this.c.set(color);
    puntos.forEach((p, i) => { this.pos.push(...p); this.tono.push(this.c.r, this.c.g, this.c.b); this.mov.push(...movs[i]); });
  }
  quad(a, b, c, d, color, ma, mb = ma, mc = ma, md = ma) { this.tri([a, b, c], color, [ma, mb, mc]); this.tri([a, c, d], color, [ma, mc, md]); }
  // Cadena colgada de (x, y, z): eslabones cruzados que oscilan más cuanto más abajo.
  cadena(x, y, z, largo) {
    const paso = 0.13, n = Math.round(largo / paso);
    for (let i = 0; i < n; i++) {
      const y1 = y - i * paso, y0 = y1 - paso * 1.25, k = ((i + 1) / n) ** 2 * 0.09;
      const [dx, dz] = i % 2 ? [0.06, 0] : [0, 0.06];
      for (const s of [-1, 1]) {   // los dos lados del eslabón (hueco en medio)
        this.quad([x + s * dx, y0, z + s * dz], [x + s * dx * 0.4, y0, z + s * dz * 0.4], [x + s * dx * 0.4, y1, z + s * dz * 0.4], [x + s * dx, y1, z + s * dz],
          i % 2 ? '#a8a2c0' : '#6f6888', [k, 0]);
      }
      if (i === n - 1) this.quad([x - 0.13, y0 - 0.06, z], [x, y0 - 0.2, z], [x + 0.13, y0 - 0.06, z], [x, y0 + 0.02, z], '#565070', [k, 0]);
    }
  }
  hilo(a, b, color = '#8d89a8', k = 0) {
    this.quad(a, b, [b[0], b[1] + 0.022, b[2]], [a[0], a[1] + 0.022, a[2]], color, [k, 0]);
  }
  // Telaraña en la esquina (x, y, z): `u` va a lo largo del muro y cuelga hacia abajo.
  telarana(x, y, z, [ux, uz], r) {
    const p = (a, q) => [x + ux * Math.cos(a) * q, y - Math.sin(a) * q, z + uz * Math.cos(a) * q];
    const radios = 5;
    for (let i = 0; i < radios; i++) this.hilo(p(0, 0), p((i / (radios - 1)) * (Math.PI / 2), r));
    for (const q of [0.35, 0.62, 0.9]) for (let i = 0; i < radios - 1; i++) {
      const a = (i / (radios - 1)) * (Math.PI / 2), b = ((i + 1) / (radios - 1)) * (Math.PI / 2);
      this.hilo(p(a, r * q), p((a + b) / 2, r * q * 0.86), '#8d89a8', 0.015);
      this.hilo(p((a + b) / 2, r * q * 0.86), p(b, r * q), '#8d89a8', 0.015);
    }
  }
  // Gota que cae `h` desde (x, y, z) una y otra vez.
  gota(x, y, z, h, fase) {
    const r = 0.06, m = [fase, h];
    for (const [dx, dz] of [[r, 0], [0, r]]) {
      this.tri([[x - dx, y, z - dz], [x + dx, y, z + dz], [x, y + r * 2.6, z]], '#8fd0ff', [m, m, m]);
      this.tri([[x - dx, y, z - dz], [x + dx, y, z + dz], [x, y - r, z]], '#8fd0ff', [m, m, m]);
    }
  }
  canal(x0, x1, z0, z1, y) {
    const m = [0, -1], xm = x0 + (x1 - x0) * 0.35;
    this.quad([x0, y, z1], [xm, y, z1], [xm, y, z0], [x0, y, z0], '#1c3358', m);
    this.quad([xm, y, z1], [x1, y, z1], [x1, y, z0], [xm, y, z0], '#2a4c7c', m);
  }
  malla(mat) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    geo.setAttribute('tono', new THREE.Float32BufferAttribute(this.tono, 3));
    geo.setAttribute('mov', new THREE.Float32BufferAttribute(this.mov, 2));
    const m = new THREE.Mesh(geo, mat);
    m.userData.noMerge = true;
    return m;
  }
}

// ---------- Montaje alrededor de una sala ----------
const PUERTA = 2.3;                       // medio hueco del muro para la reja y sus pilares
const LLAMA_VERDE = ['#6a3cff', '#d8c8ff'];

function antorcha(t, x, z, rot, colores) {
  const a = (rot * Math.PI) / 180;
  t.P('dungeon/torch_mounted.gltf', x, z, { y: 1.1, rot });
  t.flame(x + Math.sin(a) * 0.25, 1.38, z + Math.cos(a) * 0.25, 0.3, colores);
}
function brasero(t, x, z, colores) {
  const o = new Obra();
  o.bloque(x, 0, z, 0.66, 0.9, 0.66);
  o.cornisa(x, 0.9, z, 0.86, 0.86);
  o.tronco(x, 1.06, z, 0.5, 0.5, 1, 1, 0.34, HIERRO);
  t.add(o.malla(0, 0));
  t.flame(x, 1.36, z, 0.85, colores);
}

// El borde de la sala: muro alto al norte y al oeste, bordillo al sur y al este.
function borde(t) {
  const { add, rand, halfW: W, halfD: D, tema, vivo: v } = t, cripta = tema === 'crypt';
  const luz = cripta ? '#a884ff' : tema === 'storage' ? '#ffb040' : '#ffa550', fuego = cripta ? LLAMA_VERDE : undefined;
  const zN = -D - 0.3, xO = -W - 0.3, cara = -D - 0.05, caraO = -W - 0.05;

  // Muro norte, en dos trozos a los lados de la reja.
  for (const s of [-1, 1]) {
    const x0 = PUERTA, x1 = s < 0 ? W + 0.55 : W + 0.3, largo = x1 - x0, xc = s * (x0 + largo / 2);
    const o = muro(largo, 2, 0.5, rand, tema);
    for (const x of [x0 + 0.23, 7.8, x1 - 0.23]) contrafuerte(o, s * x - xc, 0.5);
    add(o.malla(xc, zN));
  }
  // En la cripta, la mitad de las antorchas arde en violeta. Los estandartes los pone ruinas.js (en la Entrada, los del portero).
  (cripta ? [-9.4, 9.4] : [-9.4, -5, 5, 9.4]).forEach((x) => antorcha(t, x, cara, 0, fuego));
  if (tema === 'entrance') [-6.4, 6.4].forEach((x) => t.P('dungeon/banner_patternA_blue.gltf', x, cara - 0.14));
  t.light(-6, 1.8, -D + 0.6, luz, 8);
  t.light(6, 1.8, -D + 0.6, luz, 8);
  for (const x of [-10.6, 10.6]) v.cadena(x, 1.95, cara + 0.2, 1.3);
  for (const x of [-2.75, 2.75]) v.cadena(x, 1.95, cara + 0.22, 0.95);

  // Muro oeste.
  const largo = 2 * D + 0.85, zc = (-D - 0.55 + D + 0.3) / 2;
  const o = muro(largo, 2, 0.5, rand, tema);
  for (const z of [-D + 0.1, -D / 3, D / 3, D]) contrafuerte(o, zc - z, 0.5);   // girado 90: la x local es -z
  add(o.malla(xO, zc, 90));
  [-D / 2, D / 2].forEach((z) => { antorcha(t, caraO, z, 90); t.light(-W + 0.7, 1.8, z, cripta ? '#ffa860' : luz, cripta ? 6 : 7); });
  if (!cripta) antorcha(t, caraO, 0, 90);
  for (const z of [-6.6, -3.9, 3.9, 6.6]) v.cadena(caraO + 0.22, 1.95, z, 1.05 + (Math.abs(z) % 2) * 0.25);
  v.telarana(caraO, 1.85, cara, [1, 0], 1.2);
  v.telarana(caraO, 1.85, cara, [0, 1], 1.2);
  v.telarana(W + 0.25, 1.85, cara, [-1, 0], 1);

  // Bordillos bajos (no tapan a nadie), con hueco en la puerta del sur.
  const bordillo = (x, z, w, d) => {
    const b = new Obra(), n = Math.max(1, Math.round(Math.max(w, d) / 1.8));
    for (let i = 0; i < n; i++) {
      const k = (i + 0.5) / n - 0.5;
      if (rand() < 0.1) continue;   // falta alguna piedra, y las demás no están a la misma altura
      const l = rand() < 0.25 ? 0.5 : 0.05, q = (rand() - 0.5) * 0.14;
      b.cornisa(x + (w > d ? k * w : q), -0.05 + rand() * 0.05, z + (d > w ? k * d : q), w > d ? w / n - l : w, d > w ? d / n - l : d, 0.16 + rand() * 0.06);
    }
    add(b.malla(0, 0));
  };
  for (const s of [-1, 1]) bordillo(s * (PUERTA + W + 0.3) / 2, D + 0.25, W + 0.3 - PUERTA, 0.36);
  bordillo(W + 0.25, 0, 0.36, 2 * D + 0.2);
}

// Fuera, al oeste: canal, galería de arriba con arcos encendidos y la roca de la montaña detrás.
function fondo(t) {
  const { add, rand, halfD: D, vivo: v } = t;
  const z1 = D + 1.2, z0 = z1 - ROOM_SPACING;   // justo lo que hay entre dos salas
  const o = new Obra();

  // Canal con sus dos orillas de piedra.
  v.canal(-14.4, -13.1, z0, z1, 0.07);
  for (const x of [-14.55, -12.95]) for (let z = z0; z < z1 - 0.1; z += 2) o.cornisa(x, -0.02, z + 1, 0.3, 1.94, 0.2);
  // Gárgolas sobre postes que gotean en el canal.
  for (const [z, f] of [[-6.4, 0], [6.2, 0.5]]) {
    o.bloque(-14.85, 0, z, 0.3, 2.1, 0.3, HIERRO);
    o.bloque(-14.4, 1.85, z, 1.1, 0.2, 0.22, HIERRO);
    v.gota(-13.9, 1.72, z, 1.6, f);
    v.gota(-13.9, 1.72, z, 1.6, f + 0.45);
    v.cadena(-14.55, 1.85, z + 0.25, 0.9);
  }

  // Galería: un zócalo, columnas y detrás la pared de arcos con luz. Deja sitio en medio a la pieza grande.
  for (const [a, b] of [[z0, -3.8], [3.8, z1]]) {
    const largo = b - a, zc = (a + b) / 2, n = Math.round(largo / 2.3), w = largo / n;
    const m = muro(largo, 1.4, 0.7);
    add(m.malla(-16.5, zc, 90));
    for (let i = 0; i < n; i++) {
      const z = a + (i + 0.5) * w;
      o.caja(-18.1, 0, z, 0.5, 3.9, w, SILLAR);
      // La cara que mira a la sala.
      o.cara([-17.83, 1.35, z + w / 2], [-17.83, 1.35, z - w / 2], [-17.83, 3.75, z - w / 2], [-17.83, 3.75, z + w / 2], ARCO_LUZ);
      o.cornisa(-18, 3.75, z, 0.85, w, 0.24);
    }
    for (let i = 0; i <= n; i++) {
      const z = a + i * w;
      o.cornisa(-16.5, 1.4, z, 0.52, 0.52, 0.14);
      o.tronco(-16.5, 1.54, z, 0.36, 0.36, 0.28, 0.28, 1.6, CORNISA);
      o.tronco(-16.5, 3.14, z, 0.28, 0.28, 0.6, 0.6, 0.26, CORNISA);
    }
    o.cornisa(-16.5, 3.4, zc, 0.5, largo + 0.5, 0.2);
  }
  // La roca: picos irregulares detrás de todo.
  for (let z = z0 + 0.8; z < z1; z += 1.6) {
    const h = 3.4 + rand() * 2.6, w = 2.2 + rand() * 1.2;
    o.tronco(-19.4 - rand() * 0.8, -0.2, z, 2.6, w, 0.8 + rand(), 0.5 + rand(), h, ROCA, rand() - 0.7);
  }
  add(o.malla(0, 0));
  for (let i = 0; i < 7; i++) {
    t.P(i % 2 ? 'forest/Rock_3_E_Color1.gltf' : 'forest/Rock_2_C_Color1.gltf', -15.2 - rand() * 0.8, (i % 2 ? 1 : -1) * (4.4 + rand() * 4.2),
      { scale: 1.2 + rand() * 0.7, rot: rand() * 360, tint: '#8a82ac' });
  }
}

// Lo propio de cada sala: su pieza grande (fuera, al oeste) y su género (pegado a los muros).
const PIEZAS = {
  // Un portón enorme con dos braseros y un puente sobre el canal.
  entrance(t) {
    const { P, add, halfW: W, halfD: D, vivo: v } = t;
    const o = new Obra(), cy = 2.3, ri = 1.85, ro = 2.6;
    const p = (a, r, z) => [Math.cos(a) * r, cy + Math.sin(a) * r, z];
    for (const s of [-1, 1]) {
      o.bloque(s * 2.25, -0.2, 0, 0.8, cy + 0.2, 1, MUSGO);
      o.cornisa(s * 2.25, cy - 0.12, 0, 1, 1.16, 0.22);
      o.bloque(s * 3.15, -0.2, -0.2, 0.9, 3.5, 0.8);
      o.cornisa(s * 3.15, 3.3, -0.2, 1.12, 1, 0.26);
      o.tronco(s * 3.15, 3.56, -0.2, 0.8, 0.7, 0.1, 0.1, 0.9, CORNISA);
    }
    for (let i = 0; i < 11; i++) {   // dovelas del arco, y las puertas por tiras hasta su curva
      const a = (i / 11) * Math.PI, b = ((i + 1) / 11) * Math.PI, z = i === 5 ? 0.58 : 0.46 + (i % 2) * 0.05;
      const celda = i === 5 ? CORNISA : SILLAR, r1 = i === 5 ? ro + 0.25 : ro;
      o.cara(p(b, ri, z), p(a, ri, z), p(a, r1, z), p(b, r1, z), celda);
      o.cara(p(b, r1, z), p(a, r1, z), p(a, r1, -0.5), p(b, r1, -0.5), CORNISA);
      o.cara(p(a, ri, z), p(b, ri, z), p(b, ri, 0), p(a, ri, 0), SILLAR);
      // Las tablas con sus herrajes hasta el arranque del arco; encima, solo madera.
      const xa = Math.cos(b) * ri, xb = Math.cos(a) * ri, u = [(xa + ri) / (2 * ri), (xb + ri) / (2 * ri)];
      o.cara([xa, 0, 0.05], [xb, 0, 0.05], [xb, cy, 0.05], [xa, cy, 0.05], PORTON, [u[0], 0, u[1], 1]);
      o.cara([xa, cy, 0.05], [xb, cy, 0.05], p(a, ri, 0.05), p(b, ri, 0.05), PORTON, [u[0], 0.6, u[1], 0.74]);
    }
    o.bloque(0, 0, 0.09, 0.14, cy + ri, 0.06, HIERRO);
    for (const s of [-1, 1]) { o.bloque(s * 0.42, 1.55, 0.14, 0.34, 0.34, 0.14, HIERRO); o.bloque(s * 0.42, 1.35, 0.18, 0.24, 0.08, 0.06, CORNISA); }
    add(o.malla(-15.7, 0, 90));
    const puente = new Obra();
    for (let i = 0; i < 4; i++) puente.cornisa(-12.95 - i * 0.55, 0.06, 0, 0.51, 2.6, 0.14);
    add(puente.malla(0, 0));
    for (const z of [-3.3, 3.3]) { brasero(t, -14.95, z); t.light(-14.2, 2.2, z, '#ff8a30', 9); }
    for (const z of [-2.3, 2.3]) v.cadena(-15, 2.35, z, 1.4);

    P('dungeon/barrel_large.gltf', -W + 0.6, -D + 1.3);
    P('dungeon/barrel_small_stack.gltf', -W + 0.6, -D + 2.7);
    P('dungeon/crates_stacked.gltf', -W + 2.2, -D + 0.6);
    P('dungeon/keg.gltf', W - 0.9, -D + 0.8);
    P('dungeon/trunk_medium_A.gltf', W - 2.1, -D + 0.65);
  },
  // Nichos con ataúdes, una estatua encapuchada sobre el altar y velas.
  crypt(t) {
    const { P, add, halfW: W, halfD: D, vivo: v } = t;
    const o = new Obra();
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
      const x = -2.7 + i * 1.8, y = j * 1.7;
      o.caja(x, y, -0.4, 1.8, 1.7, 0.7, NICHO, SILLAR, CORNISA);
    }
    o.cornisa(0, 3.4, -0.4, 7.5, 1, 0.24);
    for (const x of [-3.75, 3.75]) { o.bloque(x, -0.2, -0.3, 0.45, 3.9, 0.9, MUSGO); o.tronco(x, 3.7, -0.3, 0.6, 1, 0.1, 0.1, 0.7, CORNISA); }
    add(o.malla(-16.1, 0, 90));
    // Altar y estatua (mira a la sala).
    const a = new Obra();
    a.cornisa(0, 0, 0, 2.6, 1.5, 0.22);
    a.bloque(0, 0.22, 0, 1.9, 0.62, 0.95);
    a.cornisa(0, 0.84, 0, 2.15, 1.15, 0.14);
    a.tronco(0, 0.98, -0.1, 1.05, 0.75, 0.55, 0.45, 1.45, CORNISA);   // túnica
    a.tronco(0, 2.43, -0.1, 0.8, 0.55, 0.52, 0.5, 0.2, CORNISA);      // hombros
    a.tronco(0, 2.63, -0.08, 0.5, 0.5, 0.12, 0.12, 0.6, CORNISA);     // capucha
    a.bloque(0, 2.68, 0.14, 0.26, 0.26, 0.06, HIERRO);                 // la cara, a oscuras
    a.bloque(0, 1.5, 0.33, 0.12, 1.05, 0.1, HIERRO);                   // espada
    a.bloque(0, 2.3, 0.33, 0.52, 0.11, 0.12, HIERRO);
    for (const s of [-1, 1]) {   // alas plegadas
      const q = [[s * 0.28, 1.3, -0.3], [s * 1.25, 2.1, -0.35], [s * 1.1, 3.15, -0.35], [s * 0.25, 2.55, -0.3]];
      if (s > 0) a.cara(q[0], q[1], q[2], q[3], CORNISA); else a.cara(q[1], q[0], q[3], q[2], CORNISA);
    }
    add(a.malla(-14.95, 0, 90));
    for (const z of [-1, -0.55, 0.6, 1.05]) t.flame(-14.6, 1.1 + Math.abs(z) * 0.05, z, 0.16, LLAMA_VERDE);
    for (const z of [-2.5, 2.5]) {
      P('halloween/shrine_candles.gltf', -15, z, { rot: 90 });
      t.flame(-15, 0.9, z, 0.35, LLAMA_VERDE);
      t.light(-14.4, 1.9, z, '#8a6cff', 10);
    }
    P('halloween/coffin_decorated.gltf', -15.3, -5.4, { rot: 70, scale: 1.1 });
    P('halloween/coffin.gltf', -15.4, 5.6, { rot: 112, scale: 1.1 });
    v.telarana(-16.1, 3.4, 3.5, [0, -1], 1.3);
    v.telarana(-16.1, 3.4, -3.5, [0, 1], 1.3);

    P('halloween/skull_candle.gltf', -W + 0.6, D - 2.6);
    P('halloween/ribcage.gltf', -W + 0.9, D - 1.4, { rot: 70 });
    P('halloween/shrine_candles.gltf', W - 1, -D + 0.7);
  },
  // Botelleros y barricas gigantes.
  storage(t) {
    const { P, add, halfW: W, halfD: D } = t;
    const o = new Obra();
    o.barrica(0, 0, 1.45, 1.7).barrica(-2.6, 0, 1.05, 1.5).barrica(2.6, 0, 1.05, 1.5);
    add(o.malla(-15.45, 0, 90));
    const b = new Obra();
    for (let i = 0; i < 5; i++) {
      const x = -3.2 + i * 1.6;
      for (let j = 0; j < 2; j++) b.caja(x, j * 1.6, 0, 1.6, 1.6, 0.6, BOTELLAS, DUELAS, PORTON);
      b.bloque(x - 0.8, 0, 0.05, 0.14, 3.3, 0.74, PORTON);
    }
    b.bloque(4, 0, 0.05, 0.14, 3.3, 0.74, PORTON);
    b.cornisa(0, 3.2, 0, 8.3, 0.9, 0.18);
    add(b.malla(-17, 0, 90));
    for (const z of [-4.3, 4.3]) { brasero(t, -15, z, ['#ff9a18', '#fff0a0']); t.light(-14.2, 2.2, z, '#ffc040', 9); }
    P('dungeon/keg.gltf', -15.2, -6.9, { rot: 100, scale: 1.3 });
    P('dungeon/barrel_small_stack.gltf', -15.3, 7.4, { rot: 20, scale: 1.3 });

    const cosas = ['dungeon/barrel_large.gltf', 'dungeon/keg.gltf', 'dungeon/crates_stacked.gltf', 'dungeon/barrel_small_stack.gltf', 'dungeon/box_stacked.gltf'];
    let n = 0;
    for (const x of [-8.6, 6.9, 10.9]) P(cosas[n++ % cosas.length], x, -D + 0.65, { rot: n * 33, scale: 0.9 });
    for (const z of [-6.9, -4.6]) P(cosas[n++ % cosas.length], -W + 0.65, z, { rot: n * 51, scale: 0.9 });
    for (const [x, z] of [[-10.9, 1.3], [-10.6, 1.8], [W - 1, -D + 1.6]]) P('dungeon/bottle_A_green.gltf', x, z, { rot: x * 40 });
  },
};

// t: { P, add, light, flame, time, rand, halfW, halfD, tema }
function montar(t) {
  temaActual = t.tema;
  const v = new Vivo(), todo = { ...t, vivo: v };
  borde(todo);
  fondo(todo);
  PIEZAS[t.tema](todo);
  t.add(v.malla(materialVivo(t.time)));
}

// ---------- Suelos ----------
const PIEDRA = ['#726d8a', '#696481', '#7a7592', '#635e7b', '#6f6c8c'];
const CLARA = ['#958ea8', '#8b849f', '#9d96ae'];
const CALLE = ['#46415a', '#3f3a52', '#4e4963', '#3a364e'];
const JUNTA = '#322c44';

// Grieta a tramos, en el color y en el relieve.
function grieta(p, x, z, n) {
  const puntos = [[x, z]];
  let a = p.rand() * TAU;
  for (let i = 0; i < n; i++) {
    a += (p.rand() - 0.5) * 1.6;
    x += Math.cos(a) * 0.28; z += Math.sin(a) * 0.28;
    puntos.push([x, z]);
  }
  for (const [c, estilo, ancho] of [[p.g, 'rgba(24,16,40,0.55)', 0.035], [p.h, '#202020', 0.05]]) {
    c.strokeStyle = estilo; c.lineWidth = ancho; c.beginPath();
    puntos.forEach(([px, pz], i) => (i ? c.lineTo(px, pz) : c.moveTo(px, pz)));
    c.stroke();
  }
}
// Calavera tallada en la piedra, con la coronilla hacia -z antes de girarla `a`.
function calavera(p, x, z, r, a = 0) {
  for (const [c, hueso, hondo] of [[p.g, 'rgba(178,170,196,0.75)', 'rgba(38,28,56,0.75)'], [p.h, '#d8d8d8', '#404040']]) {
    c.save(); c.translate(x, z); c.rotate(a);
    c.fillStyle = hueso;
    c.beginPath(); c.arc(0, -r * 0.15, r, 0, TAU); c.fill();
    c.fillRect(-r * 0.55, r * 0.55, r * 1.1, r * 0.65);
    c.fillStyle = hondo;
    for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * r * 0.42, 0, r * 0.28, r * 0.32, s * 0.3, 0, TAU); c.fill(); }
    c.beginPath(); c.moveTo(0, r * 0.25); c.lineTo(r * 0.14, r * 0.55); c.lineTo(-r * 0.14, r * 0.55); c.fill();
    for (let i = -2; i <= 2; i++) c.fillRect(i * r * 0.2 - r * 0.03, r * 0.8, r * 0.06, r * 0.4);
    c.restore();
  }
}
const anillo = (p, r0, r1, n, colores) => {
  for (let j = 0; j < n; j++) p.arco(0, 0, r0, r1, (j / n) * TAU + 0.012, ((j + 1) / n) * TAU - 0.012, p.pick(colores));
};

// Hueco donde falta la losa: tierra, trozos sueltos y borde partido.
function hoyo(p, x, z, r, color = PIEDRA) {
  const forma = (c, k) => { c.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU, q = r * k * (0.78 + 0.3 * Math.abs(Math.sin(i * 2.7 + x))); c.lineTo(x + Math.cos(a) * q * 1.15, z + Math.sin(a) * q * 0.9); } c.closePath(); };
  p.mancha(x, z, r * 1.9, '16,10,24', 0.4);
  forma(p.g, 1.06); p.g.fillStyle = '#241c2e'; p.g.fill(); forma(p.g, 0.92); p.g.fillStyle = '#453a48'; p.g.fill(); forma(p.h, 1); p.h.fillStyle = '#181818'; p.h.fill();
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, d = r * 0.85 * Math.sqrt(i / 9), q = r * (0.13 + p.rand() * 0.15), u = x + Math.cos(a) * d, v = z + Math.sin(a) * d * 0.8, g = p.rand() * 3;
    p.piedra((c, m) => { for (let j = 0; j < 5; j++) { const b = g + (j / 5) * TAU, k = Math.max(0.02, q - m) * (j % 2 ? 0.75 : 1.1); c.lineTo(u + Math.cos(b) * k, v + Math.sin(b) * k); } c.closePath(); }, p.pick(color));
  }
  for (let i = 0; i < 3; i++) grieta(p, x + Math.cos(i * 2.1) * r, z + Math.sin(i * 2.1) * r * 0.8, 5);
}
// Remiendo de ladrillo pequeño, de otro tono.
function remiendo(p, x, z, w, d, colores) { p.g.fillStyle = JUNTA; p.g.fillRect(x, z, w, d); p.h.fillStyle = '#303030'; p.h.fillRect(x, z, w, d); p.hiladas(x, z, w, d, colores, { alto: 0.36, largo: 0.6, junta: 0.045 }); }
// Humedad: mancha oscura azulada con un brillo.
function mojado(p, x, z, r) { p.mancha(x, z, r, '16,22,48', 0.5); p.mancha(x + r * 0.2, z - r * 0.1, r * 0.55, '16,22,48', 0.35); p.mancha(x - r * 0.25, z - r * 0.25, r * 0.4, '130,160,210', 0.16); }
// Losas de la Entrada: los tonos de siempre y alguna más oscura, mojada o gastada.
const PIEDRA_VARIA = ['#726d8a', '#696481', '#7a7592', '#635e7b', '#524d68', '#5a546f', '#7d7384', '#847c96'];

const CRIPTA = ['#5c5878', '#514d6c', '#66628a', '#474360', '#5f5a7c', '#6e6a8c'];
const SUELOS = {
  // Losas grandes, un camino central claro y un mosaico con la llave del Portero.
  entrance(p, W, D) {
    p.fondo(-W, -D, 2 * W, 2 * D, JUNTA);
    p.hiladas(-W, -D, W - 2.4, 2 * D, PIEDRA_VARIA, { alto: 1.6, largo: 2.1, junta: 0.07 });
    p.hiladas(2.4, -D, W - 2.4, 2 * D, PIEDRA_VARIA, { alto: 1.6, largo: 2.1, junta: 0.07 });
    for (const x of [-2.4, 2]) for (let z = -D; z < D - 0.1; z += 1) p.losa(x + 0.03, z + 0.03, 0.34, 0.94, p.pick(['#5c5676', '#55506e']));
    p.hiladas(-2, -D, 4, 2 * D, CLARA, { alto: 1.15, largo: 1.6, junta: 0.06 });
    p.piedra((c, m) => c.arc(0, 0, 3.05 - m, 0, TAU), '#3c3654');
    anillo(p, 2.62, 3, 34, CLARA);
    anillo(p, 2.18, 2.56, 40, ['#8a7658', '#7d6c54']);
    anillo(p, 1.74, 2.12, 24, ['#55628c', '#4c5880']);
    p.piedra((c, m) => c.arc(0, 0, 1.68 - m, 0, TAU), '#8d86a2');
    for (let j = 0; j < 8; j++) {
      const a = (j / 8) * TAU, largo = j % 2 ? 1.1 : 1.62;
      p.piedra((c, m) => {
        c.moveTo(0, 0); c.lineTo(Math.cos(a - 0.3) * 0.62, Math.sin(a - 0.3) * 0.62);
        c.lineTo(Math.cos(a) * (largo - m), Math.sin(a) * (largo - m)); c.lineTo(Math.cos(a + 0.3) * 0.62, Math.sin(a + 0.3) * 0.62); c.closePath();
      }, j % 2 ? '#6a648a' : '#56628e');
    }
    p.piedra((c, m) => c.arc(0, 0, 0.66 - m, 0, TAU), '#9d96ae');
    p.piedra((c, m) => c.arc(0, -0.2, 0.22 - m, 0, TAU), '#8a7658');
    p.losa(-0.07, -0.05, 0.14, 0.55, '#8a7658', 0.02);
    for (const z of [0.24, 0.4]) p.losa(0.05, z, 0.2, 0.09, '#8a7658', 0.02);
    // Los dos accesos, pulidos de tanto pasar, y arañazos de arrastrar cosas.
    for (const z of [-D, D]) { for (let i = 0; i < 4; i++) p.mancha((i - 1.5) * 0.7, z - Math.sign(z) * (0.6 + i % 2), 1.5, '222,212,240', 0.17); for (let i = 0; i < 4; i++) grieta(p, -1.6 + i, z - Math.sign(z) * 1.2, 6); }
    remiendo(p, -8.4, 1.6, 1.9, 1.6, ['#7c6c72', '#6e6068', '#86767a']); remiendo(p, 6, -4.8, 2.1, 1.6, ['#7c6c72', '#6e6068', '#86767a']);
    for (const [x, z, q] of [[-5.6, -4.4, 0.95], [8.6, 3.9, 1.05], [-9.6, 6, 0.8], [4.4, 6.3, 0.7]]) hoyo(p, x, z, q);
    for (const [x, z, q] of [[-10, -5.8, 2.2], [9.8, -1, 2], [-4.4, 4.4, 1.7]]) mojado(p, x, z, q);
    p.g.strokeStyle = 'rgba(226,218,250,0.2)'; p.g.lineWidth = 0.05; for (const k of [0, 0.13, 0.3]) { p.g.beginPath(); p.g.moveTo(-6.6, 0.2 + k); p.g.quadraticCurveTo(-8.4, 0.4 + k, -10.4, -0.6 + k); p.g.stroke(); }
  },
  // Losas de tumba alrededor de un círculo de calaveras.
  crypt(p, W, D) {
    p.fondo(-W, -D, 2 * W, 2 * D, JUNTA);
    for (let i = 0; i < 12; i++) {
      for (let j = 0; j < 5; j++) {
        const x = -W + i * 2, z = -D + j * 3.2;
        const rota = (i * 7 + j * 5) % 11 === 3, tono = CRIPTA[(i * 5 + j * 3 + Math.floor(p.rand() * 3)) % CRIPTA.length];
        p.losa(x + 0.05, z + 0.05, 1.9, 3.1, p.pick(CRIPTA), 0.12);
        p.losa(x + 0.3, z + 0.3, 1.4, 2.6, tono, 0.55);
        if (rota) { for (let q = 0; q < 3; q++) grieta(p, x + 0.6 + q * 0.4, z + 0.8 + q * 0.6, 7); }
        if (p.rand() < 0.4) calavera(p, x + 1, z + 0.95, 0.22);
        else { p.losa(x + 0.93, z + 0.62, 0.14, 0.8, '#57516e', 0.02); p.losa(x + 0.74, z + 0.82, 0.52, 0.13, '#57516e', 0.02); }
        p.g.strokeStyle = 'rgba(35,24,54,0.35)'; p.g.lineWidth = 0.05; p.g.beginPath();   // la inscripción, borrada
        for (const [k, l] of [[1.9, 0.8], [2.15, 0.56], [2.4, 0.68]]) { p.g.moveTo(x + 1 - l / 2, z + k); p.g.lineTo(x + 1 + l / 2, z + k); }
        p.g.stroke();
      }
    }
    p.piedra((c, m) => c.arc(0, 0, 3.9 - m, 0, TAU), '#3a3352');
    anillo(p, 3.45, 3.85, 36, CLARA);
    anillo(p, 2.55, 3.38, 12, ['#767090', '#6e6888']);
    for (let j = 0; j < 12; j++) {
      const a = ((j + 0.5) / 12) * TAU;
      calavera(p, Math.cos(a) * 2.97, Math.sin(a) * 2.97, 0.27, a + Math.PI / 2);
    }
    anillo(p, 2.15, 2.48, 28, ['#55628c', '#4c5880']);
    anillo(p, 1.1, 2.08, 9, PIEDRA);
    p.piedra((c, m) => c.arc(0, 0, 1.02 - m, 0, TAU), '#8a849e');
    calavera(p, 0, 0, 0.55);
    // Sombras hondas en las esquinas y tierra removida.
    for (const [x, z] of [[-W, -D], [W, -D], [-W, D], [W, D]]) for (const [q, a] of [[6.5, 0.5], [4, 0.5]]) p.mancha(x, z, q, '8,4,22', a);
    for (const [x, z, q] of [[-7.2, -3.4, 0.85], [6.8, 5.2, 0.9], [9.6, -5.2, 0.7]]) hoyo(p, x, z, q, CRIPTA);
    for (const [x, z, q] of [[-9.4, 5.4, 2], [5.4, -5.6, 1.9], [10, 1.6, 1.8]]) mojado(p, x, z, q);
    // Cera derretida y un cerco de polvo violeta alrededor del círculo.
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; p.mancha(Math.cos(a) * 4.15, Math.sin(a) * 4.15, 0.6, '150,110,230', 0.2); }
  },
  // Losa pequeña con dos carriles de carreta de puerta a puerta y un ramal hacia el canal.
  storage(p, W, D) {
    p.fondo(-W, -D, 2 * W, 2 * D, JUNTA);
    p.hiladas(-W, -D, 2 * W, 2 * D, ['#76696e', '#6a5f68', '#82747a', '#5e545f', '#524a58', '#8a7a78'], { alto: 0.72, largo: 0.9, junta: 0.055 });
    const rail = (x, z, w, d) => {
      p.losa(x, z, w, d, '#2c2638', 0.04);
      const largoZ = d > w;
      p.losa(x + (largoZ ? w * 0.3 : 0), z + (largoZ ? 0 : d * 0.3), largoZ ? w * 0.4 : w, largoZ ? d : d * 0.4, '#8f89a6', 0.02);
    };
    for (let z = -D + 0.2; z < D - 0.2; z += 0.75) p.losa(-1.35, z, 2.7, 0.34, p.pick(['#75564a', '#6a4e44']), 0.04);
    for (let x = -W; x < -1.6; x += 0.75) p.losa(x, 1.65, 0.34, 2.1, p.pick(['#75564a', '#6a4e44']), 0.04);
    rail(-W, 2, W - 0.95, 0.22); rail(-W, 3.2, W - 0.95, 0.22);
    rail(-1.06, -D, 0.22, 2 * D); rail(0.84, -D, 0.22, 2 * D);
    // Polvo, grasa y tierra pisada junto a los raíles; alguna traviesa partida.
    for (let z = -D; z <= D; z += 0.7) for (const s of [-1, 1]) p.mancha(s * (1.5 + p.rand() * 0.5), z, 0.6 + p.rand() * 0.6, p.pick(['34,24,26', '34,24,26', '150,120,92']), 0.26);
    for (let x = -W; x < -1.6; x += 0.7) for (const v of [1.6, 3.8]) p.mancha(x, v + (p.rand() - 0.5) * 0.5, 0.6 + p.rand() * 0.6, p.pick(['34,24,26', '34,24,26', '150,120,92']), 0.26);
    for (const [x, z] of [[-0.95, -4.2], [0.95, 3], [-6.4, 2.1], [0.95, -1.4]]) for (let i = 0; i < 9; i++) p.mancha(x + (p.rand() - 0.5) * 0.9, z + (p.rand() - 0.5) * 1.4, 0.08 + p.rand() * 0.16, '16,10,14', 0.6);
    // Zona de carga: recuadro de tablones junto al ramal, con marcas de arrastre hasta la vía.
    p.tarima(-W + 0.1, 4.6, 4.6, 3.1, ['#8a6248', '#7a5540', '#94694c'], 0.5);
    for (const [x, z, q] of [[-6.2, -4.8, 0.85], [7.4, 5.4, 0.95], [5.2, -2.6, 0.7]]) hoyo(p, x, z, q, ['#76696e', '#5e545f', '#8a7a78']);
    remiendo(p, 7.4, -1.4, 2.2, 1.44, ['#8a6c60', '#7a5e56', '#94766a']); remiendo(p, -9.8, -3, 1.8, 1.44, ['#8a6c60', '#7a5e56', '#94766a']);
    for (const [x, z, q] of [[10, 4.8, 1.8], [-9.4, -6.2, 1.9]]) mojado(p, x, z, q);
    // Manchas de cava y tapones.
    for (const [x, z, r] of [[-7.5, -3.5, 1.5], [6.2, 2.4, 1.8], [3.4, -5.6, 1], [-4.6, 5.8, 1.2], [9.6, -2.2, 0.9]]) {
      p.mancha(x, z, r, '222,200,110', 0.28);
      for (let i = 0; i < 14; i++) p.mancha(x + (p.rand() - 0.5) * r * 2.4, z + (p.rand() - 0.5) * r * 1.8, 0.09 + p.rand() * 0.1, '236,220,140', 0.4);
    }
    for (let i = 0; i < 55; i++) {
      const x = (p.rand() * 2 - 1) * (W - 0.6), z = (p.rand() * 2 - 1) * (D - 0.6), g = p.g;
      g.save(); g.translate(x, z); g.rotate(p.rand() * TAU);
      g.fillStyle = 'rgba(20,12,28,0.4)'; g.fillRect(-0.09, -0.03, 0.2, 0.13);
      g.fillStyle = '#b58a5e'; g.fillRect(-0.11, -0.055, 0.17, 0.11);
      g.fillStyle = '#c9a06e'; g.beginPath(); g.ellipse(0.08, 0, 0.055, 0.082, 0, 0, TAU); g.fill();
      g.restore();
    }
  },
};

// Calle de fuera (alrededor de la sala y en el pasillo): roca más oscura, para que se lea dónde acaba la sala.
function calle(p, x, z, w, d) {
  p.fondo(x, z, w, d, '#221e30');
  p.hiladas(x, z, w, d, CALLE, { alto: 0.9, largo: 1.15, junta: 0.08 });
  for (let i = 0; i < (w * d) / 9; i++) {
    const px = x + p.rand() * w, pz = z + p.rand() * d;
    if (i % 3 === 0) grieta(p, px, pz, 4);
    else p.mancha(px, pz, 0.4 + p.rand() * 0.9, i % 3 === 1 ? '74,104,80' : '18,12,32', 0.3);
  }
}

// Lo común a las tres salas: desgaste, manchas, grietas, musgo en los bordes, charcos y cascotes.
const CHARCOS = { entrance: [[-10, 3.6, 0.8], [9.9, 0.2, 0.7]], crypt: [[9.6, 6, 0.8]], storage: [[5.6, 1.6, 0.6], [10, 4.9, 0.8]] };
function gastar(p, W, D, tema) {
  for (let z = -D; z <= D; z += 1.5) p.mancha(Math.sin(z * 0.6) * 0.5, z, 2.4, '214,206,255', 0.07);
  for (let i = 0; i < 34; i++) p.mancha((p.rand() * 2 - 1) * W, (p.rand() * 2 - 1) * D, 1.2 + p.rand() * 2, p.pick(['30,18,50', '200,190,240', '64,92,84']), 0.16);
  for (let i = 0; i < 28; i++) grieta(p, (p.rand() * 2 - 1) * W, (p.rand() * 2 - 1) * D, 3 + Math.floor(p.rand() * 6));
  for (let i = 0; i < 60; i++) {
    const norte = p.rand() < 0.5, t = p.rand() * 2 - 1;
    const x = norte ? t * W : -W + p.rand() * 0.7, z = norte ? -D + p.rand() * 0.7 : t * D;
    p.mancha(x, z, 0.5 + p.rand() * 0.9, p.pick(['76,112,70', '50,86,66', '20,12,34']), 0.45);
    if (i % 3 === 0) for (let j = 0; j < 14; j++) p.mancha(x + (p.rand() - 0.5), z + (p.rand() - 0.5), 0.05 + p.rand() * 0.07, '118,148,82', 0.75);
  }
  for (const [x, z, r] of CHARCOS[tema]) p.charco(x, z, r);
  p.sueltos(150, ['#4a4462', '#8a84a0', '#5c5674'], 0.09, (x, z) => Math.hypot(x / W, z / D) > 0.55);
}

// Lo que usa buildZona (scene.js), con la misma forma que PUEBLO.
export const MAZMORRA = {
  // Al este y al sur: losas viejas que se van perdiendo en la roca.
  fuera(p) {
    const w = p.x1 - p.x0, d = p.z1 - p.z0;
    calle(p, p.x0, p.z0, w, d);
    for (let i = 0; i < (w * d) / 3.2; i++) {   // cuanto más lejos de la sala, más tierra
      const x = p.x0 + p.rand() * w, z = p.z0 + p.rand() * d, lejos = d > w ? (x - p.x0) / w : (z - p.z0) / d;
      if (p.rand() < lejos * 1.3) { p.mancha(x, z, 0.9 + p.rand() * 1.2, '40,33,46', 0.85); if (p.rand() < 0.4) hoyo(p, x, z, 0.4 + p.rand() * 0.5, CALLE); }
    }
    p.deshilachar(p.x1, p.z0, p.z1, 2.4);
  },
  calle,
  pintar(p, W, D, tema) { SUELOS[tema](p, W, D); gastar(p, W, D, tema); },
  montar,
  muestras(time) {
    const v = new Vivo();
    v.canal(0, 0.2, 0, 0.2, 0);
    return [v.malla(materialVivo(time))];
  },
};
