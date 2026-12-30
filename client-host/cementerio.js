// Decorado de «El Cementerio Olvidado»: muro roto con hiedra y verja, cripta, ángel, calabaza gigante,
// espantapájaros, mausoleo y niebla. Todo hecho en código (una sola imagen pintada) y piezas de KayKit.
// Lo grande va fuera de la sala, al oeste: el servidor no lo conoce y no estorba.
import * as THREE from 'three';
import { canvasTexture, LIENZO } from './lienzo.js';
import { Piezas } from './obra.js';
import { TAU } from './suelos.js';

// ---------- Imagen con piedras, mármoles, puerta encendida y piel de calabaza ----------
const CELDA = 256, COLS = 4, FILAS = 3;
const MURO = [0, 0], REMATE = [1, 0], HOJA = [2, 0], HIERRO = [3, 0];
const MARMOL = [0, 1], PIZARRA = [1, 1], PUERTA = [2, 1], PIEL = [3, 1];
const CARA = [0, 2], SACO = [1, 2], TELA = [2, 2], MADERA = [3, 2];

let material = null, materialCara = null;
export function materialCementerio() {
  if (material) return material;
  const lienzo = () => { const c = document.createElement('canvas'); c.width = CELDA * COLS; c.height = CELDA * FILAS; return c.getContext('2d', LIENZO); };
  const g = lienzo(), e = lienzo();   // color y luz propia (puerta y cara de la calabaza)
  e.fillStyle = '#000'; e.fillRect(0, 0, e.canvas.width, e.canvas.height);
  let s = 11;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const en = ([col, fila], fn) => {
    for (const c of [g, e]) { c.save(); c.beginPath(); c.rect(col * CELDA, fila * CELDA, CELDA, CELDA); c.clip(); c.translate(col * CELDA, fila * CELDA); }
    fn(); g.restore(); e.restore();
  };
  const caja = (x, y, w, h, color) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
  const manchas = (n, colores, r = 20) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = colores[i % colores.length];
      g.beginPath(); g.ellipse(rnd() * CELDA, rnd() * CELDA, 3 + rnd() * r, 2 + rnd() * r * 0.45, rnd() * 3, 0, TAU); g.fill();
    }
  };
  const sillares = (alto, ancho, junta, tono) => {
    caja(0, 0, CELDA, CELDA, junta);
    for (let y = 0, n = 0; y < CELDA; y += alto, n++) {
      for (let x = n % 2 ? -ancho / 2 : 0; x < CELDA;) {
        const w = ancho * (0.75 + rnd() * 0.5), v = rnd() * 26;
        g.fillStyle = `rgb(${tono[0] + v},${tono[1] + v},${tono[2] + v})`;
        g.beginPath(); g.roundRect(x + 3, y + 3, w - 5, alto - 5, 8); g.fill();
        g.fillStyle = 'rgba(220,240,255,0.18)'; g.fillRect(x + 9, y + 6, w - 18, 4);
        g.strokeStyle = 'rgba(30,34,46,0.45)'; g.lineWidth = 2;
        if (rnd() < 0.35) { g.beginPath(); g.moveTo(x + w * 0.3, y + 6); g.lineTo(x + w * 0.45, y + alto * 0.5); g.lineTo(x + w * 0.38, y + alto - 6); g.stroke(); }
        x += w;
      }
    }
  };
  en(MURO, () => { sillares(52, 86, '#383c46', [100, 108, 118]); manchas(46, ['rgba(92,132,76,0.45)', 'rgba(70,104,62,0.4)', 'rgba(20,20,34,0.14)']); });
  en(REMATE, () => { sillares(128, 128, '#585e68', [136, 146, 154]); manchas(30, ['rgba(108,142,88,0.35)', 'rgba(255,255,255,0.07)']); });
  en(HOJA, () => { caja(0, 0, CELDA, CELDA, '#4f7a45'); manchas(90, ['#679455', '#3d6238', '#7ca45c'], 26); });
  en(HIERRO, () => { caja(0, 0, CELDA, CELDA, '#2c303c'); manchas(20, ['rgba(160,180,220,0.14)', 'rgba(130,80,50,0.18)']); });
  const vetas = (color, n) => {
    g.strokeStyle = color; g.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      let x = rnd() * CELDA, y = rnd() * CELDA;
      g.lineWidth = 1 + rnd() * 2.5; g.beginPath(); g.moveTo(x, y);
      for (let j = 0; j < 5; j++) { x += 14 + rnd() * 20; y += rnd() * 36 - 14; g.lineTo(x, y); }
      g.stroke();
    }
  };
  en(MARMOL, () => { caja(0, 0, CELDA, CELDA, '#c3bfb0'); manchas(40, ['rgba(255,248,225,0.22)', 'rgba(90,100,130,0.12)'], 34); vetas('rgba(96,104,128,0.35)', 12); });
  en(PIZARRA, () => {
    caja(0, 0, CELDA, CELDA, '#3c4458');
    for (let y = -6, n = 0; y < CELDA; y += 30, n++) {
      for (let x = n % 2 ? -20 : 0; x < CELDA; x += 40) {
        g.fillStyle = rnd() < 0.3 ? '#566180' : '#4b556e'; g.beginPath(); g.roundRect(x + 1, y, 37, 36, 10); g.fill();
        g.fillStyle = 'rgba(200,220,255,0.14)'; g.fillRect(x + 6, y + 27, 26, 4);
      }
    }
  });
  // Puerta en arco encendida por dentro, con su marco de piedra y barrotes.
  en(PUERTA, () => {
    caja(0, 0, CELDA, CELDA, '#565c68');
    const arco = (c, m) => { c.beginPath(); c.moveTo(m, CELDA); c.lineTo(m, 120); c.arc(128, 120, 128 - m, Math.PI, 0); c.lineTo(CELDA - m, CELDA); c.closePath(); };
    g.fillStyle = '#2a2630'; arco(g, 26); g.fill();
    const d = e.createRadialGradient(128, 190, 8, 128, 170, 140);
    d.addColorStop(0, '#ffd88a'); d.addColorStop(0.6, '#e88a30'); d.addColorStop(1, '#5a2a18');
    arco(e, 38); e.fillStyle = d; e.fill();
    arco(g, 38); g.fillStyle = '#c98a48'; g.fill();
    for (const c of [g, e]) {
      c.fillStyle = c === g ? '#2a2630' : '#000';
      for (const x of [72, 126, 180]) c.fillRect(x, 0, 6, CELDA);
      c.fillRect(38, 150, 180, 7);
    }
  });
  const piel = () => {
    caja(0, 0, CELDA, CELDA, '#d9771f');
    for (let x = 0; x < CELDA; x += 42.67) {
      const d = g.createLinearGradient(x, 0, x + 42.67, 0);
      d.addColorStop(0, 'rgba(90,30,10,0.5)'); d.addColorStop(0.45, 'rgba(255,196,90,0.35)'); d.addColorStop(1, 'rgba(90,30,10,0.5)');
      g.fillStyle = d; g.fillRect(x, 0, 42.67, CELDA);
    }
    manchas(36, ['rgba(255,214,130,0.14)', 'rgba(120,56,16,0.14)']);
  };
  en(PIEL, piel);
  // La cara: ojos, nariz y boca con dientes, encendidos.
  en(CARA, () => {
    piel();
    const formas = [
      [[46, 100], [80, 52], [112, 104]], [[210, 100], [176, 52], [144, 104]], [[112, 142], [128, 114], [144, 142]],
      [[34, 146], [72, 166], [90, 156], [102, 178], [128, 170], [154, 178], [166, 156], [184, 166], [222, 146], [196, 208], [160, 228], [146, 210], [128, 232], [108, 232], [100, 208], [72, 216], [52, 196]],
    ];
    const traza = (c) => { c.beginPath(); for (const f of formas) { c.moveTo(...f[0]); for (const q of f.slice(1)) c.lineTo(...q); c.closePath(); } };
    traza(g); g.lineWidth = 9; g.strokeStyle = '#6a2a0c'; g.stroke(); g.fillStyle = '#ffd15a'; g.fill();
    const d = e.createRadialGradient(128, 150, 10, 128, 150, 130);
    d.addColorStop(0, '#ffe08a'); d.addColorStop(1, '#e8701a');
    traza(e); e.fillStyle = d; e.fill();
  });
  const trama = (base, a, b) => {
    caja(0, 0, CELDA, CELDA, base);
    for (let q = 0; q < CELDA; q += 9) { caja(q, 0, 3, CELDA, a); caja(0, q, CELDA, 3, b); }
    manchas(30, ['rgba(0,0,0,0.12)', 'rgba(255,240,200,0.1)']);
  };
  en(SACO, () => trama('#bda06c', 'rgba(90,60,30,0.25)', 'rgba(255,240,200,0.18)'));
  en(TELA, () => {
    trama('#4c5f86', 'rgba(20,24,50,0.25)', 'rgba(180,200,240,0.14)');
    for (const [x, y, c] of [[30, 40, '#8a7440'], [150, 150, '#5d7d52'], [164, 34, '#7a5a86']]) {
      caja(x, y, 62, 56, c);
      g.strokeStyle = '#e6d6a8'; g.lineWidth = 4; g.setLineDash([9, 8]); g.strokeRect(x, y, 62, 56); g.setLineDash([]);
    }
  });
  en(MADERA, () => {
    caja(0, 0, CELDA, CELDA, '#6e4f38');
    g.strokeStyle = 'rgba(30,16,10,0.5)'; g.lineWidth = 4;
    for (let x = 14; x < CELDA; x += 31) { g.beginPath(); for (let y = 0; y <= CELDA; y += 16) g.lineTo(x + Math.sin(y * 0.05 + x) * 4, y); g.stroke(); }
  });
  const map = canvasTexture(g.canvas, true), emissiveMap = canvasTexture(e.canvas, true);
  map.anisotropy = 4;
  material = new THREE.MeshStandardMaterial({ map, emissiveMap, emissive: '#ffffff', emissiveIntensity: 1.1, roughness: 0.9 });
  materialCara = material.clone();   // igual, pero su brillo parpadea
  return material;
}

// ---------- Piezas ----------
class Obra extends Piezas { constructor() { super(materialCementerio, COLS, FILAS, CELDA); } }

// Figura torneada (columnas, túnicas, cabezas): el perfil [radio, altura] gira y coge una celda del atlas.
function torneado(perfil, [col, fila], x, z, seg = 14) {
  const geo = new THREE.LatheGeometry(perfil.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (col + 0.02 + uv.getX(i) * 0.96) / COLS, (FILAS - 1 - fila + 0.02 + uv.getY(i) * 0.96) / FILAS);
  const m = new THREE.Mesh(geo, materialCementerio());
  m.position.set(x, 0, z); m.castShadow = m.receiveShadow = true;
  return m;
}
const bola = (r, y) => Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI; return [Math.sin(a) * r, y - Math.cos(a) * r]; });

// Tramos de muro caídos en cada sala: [lado, desde, hasta]. Dejan ver lo de detrás y rompen el rectángulo.
// Las piedras del suelo las pone adornos.js.
export const DERRUMBES = {
  cemetery: [['oeste', 2.4, 5], ['norte', -4.6, -3.4], ['norte', 9.9, 11]],
  pumpkins: [['oeste', 2.8, 5.2], ['norte', 3.4, 4.6], ['norte', -11, -10]],
  mausoleum: [['oeste', -2.6, 1], ['norte', 3.5, 4.6]],
};
// Muro roto con hiedra y verja encima, de (x0, z0) a (x1, z1).
function muroViejo(t, x0, z0, x1, z1) {
  const o = new Obra(), enX = z0 === z1, largo = enX ? x1 - x0 : z1 - z0, n = Math.max(1, Math.round(largo / 1.1)), l = largo / n;
  const hoja = (s, y, fuera) => {   // una hoja: rombo pegado a la cara del muro
    const r = 0.08 + t.rand() * 0.07, k = 0.21 + fuera;
    const p = (ds, dy) => (enX ? [x0 + s + ds, y + dy, z0 + k] : [x0 + k, y + dy, z0 + s - ds]);
    o.cara(p(-r, 0), p(0, -r), p(r, 0), p(0, r), HOJA);
  };
  const tramo = (s, y, w, h, d, celda) => {
    const x = enX ? x0 + s : x0, z = enX ? z0 : z0 + s;
    o.caja(x, y, z, enX ? w : d, h, enX ? d : w, celda);
  };
  for (let i = 0; i < n; i++) {
    const s = (i + 0.5) * l, q = (enX ? x0 : z0) + s;
    const caido = DERRUMBES[t.tema].some(([lado, a, b]) => (lado === 'norte') === enX && q > a && q < b);
    const roto = caido || t.rand() < 0.16, alto = caido ? 0.08 + t.rand() * 0.2 : roto ? 0.3 + t.rand() * 0.15 : 0.66 + t.rand() * 0.16;
    tramo(s, -0.3, l, alto + 0.3, 0.38, MURO);
    if (!roto) {
      tramo(s, alto, l - 0.05, 0.1, 0.48, REMATE);
      // Verja: tres barrotes con punta y el travesaño.
      for (const q of [-0.3, 0, 0.3]) {
        tramo(s + q * l, alto + 0.1, 0.055, 1.0 - alto * 0.3, 0.055, HIERRO);
        tramo(s + q * l, alto + 1.1 - alto * 0.3, 0.11, 0.1, 0.11, HIERRO);
      }
      tramo(s, alto + 0.62, l, 0.05, 0.04, HIERRO);
    } else {
      for (let j = 0; j < 3; j++) tramo(s + (t.rand() - 0.5) * l, alto - 0.04, 0.22, 0.12 + t.rand() * 0.1, 0.3, REMATE);
    }
    if (!caido && t.rand() < 0.62) {   // mata de hiedra que cuelga
      const c = s + (t.rand() - 0.5) * 0.4;
      for (let j = 0; j < 22; j++) {
        const caida = t.rand();
        hoja(c + (t.rand() - 0.5) * 0.9 * (1 - caida * 0.6), alto + 0.14 - caida * alto, t.rand() * 0.05);
      }
    }
  }
  // Pilares con remate cada cuatro metros.
  const m = Math.max(1, Math.round(largo / 4));
  for (let i = 0; i <= m; i++) {
    tramo((i / m) * largo, -0.3, 0.46, 1.6, 0.52, MURO);
    tramo((i / m) * largo, 1.3, 0.58, 0.14, 0.64, REMATE);
  }
  t.add(o.malla(0, 0));
}
// Bordillo mellado: faltan piedras y otras están hundidas o torcidas.
function bordillo(rand, x0, z0, x1, z1) {
  const o = new Obra(), enX = z0 === z1, largo = enX ? x1 - x0 : z1 - z0, n = Math.max(1, Math.round(largo / 1.3)), l = largo / n;
  for (let i = 0; i < n; i++) {
    const s = (i + 0.5) * l, q = rand(), fuera = (rand() - 0.5) * (q < 0.4 ? 0.26 : 0.05);
    if (q < 0.13 && i && i < n - 1) continue;
    const h = q < 0.3 ? 0.34 : 0.43 + (i % 3) * 0.02, lp = l - 0.05 - (q < 0.4 ? rand() * 0.3 : 0);
    o.caja(enX ? x0 + s : x0 + fuera, -0.3, enX ? z0 + fuera : z0 + s, enX ? lp : 0.32, h, enX ? 0.32 : lp, REMATE);
  }
  return o.malla(0, 0);
}

// Ángel de piedra clara sobre su pedestal. Mira a +x.
function angel(t, x, z) {
  const o = new Obra();
  o.caja(x, 0, z, 1.2, 0.3, 1.2, REMATE);
  o.caja(x, 0.3, z, 0.85, 0.75, 0.85, MURO);
  o.caja(x, 1.05, z, 1.05, 0.15, 1.05, REMATE);
  // Alas abiertas: tres filas de plumas en escalera, por las dos caras.
  const ala = [[0.08, 2.15], [0.42, 2.72], [0.78, 2.78], [0.98, 2.4], [0.86, 2.2], [0.84, 1.9], [0.68, 1.85], [0.62, 1.55], [0.46, 1.6], [0.36, 1.35], [0.1, 1.6]];
  for (const s of [-1, 1]) {
    for (let i = 1; i < ala.length - 1; i++) {
      const [a, b, c] = [ala[0], ala[i], ala[i + 1]].map(([d, y]) => [x - 0.16 - d * 0.18, y, z + s * d]);
      o.cara(a, b, c, c, MARMOL); o.cara(b, a, c, c, MARMOL);
    }
  }
  t.add(o.malla(0, 0));
  t.add(torneado([[0, 1.2], [0.4, 1.2], [0.36, 1.3], [0.24, 1.7], [0.17, 1.9], [0.24, 2.12], [0.2, 2.24], [0.07, 2.32], [0, 2.34]], MARMOL, x, z));
  t.add(torneado(bola(0.15, 2.46), MARMOL, x + 0.03, z));
  t.add(torneado([[0.17, 2.74], [0.22, 2.77], [0.17, 2.8]], PUERTA, x, z));   // aureola encendida
}

// Capilla pequeña al fondo, con rosetón de luna y puerta encendida. Mira a +x.
function capilla(t, x, z) {
  const o = new Obra(), w = 1.6;
  o.caja(0, 0, 0, 2 * w, 2.6, 2.2, MURO);
  o.pico([-w, 2.6, 1.1], [w, 2.6, 1.1], [0, 4.4, 1.1], MURO);
  o.cara([w + 0.2, 2.4, 1.3], [w + 0.2, 2.4, -1.3], [0, 4.45, -1.3], [0, 4.45, 1.3], PIZARRA);
  o.cara([-w - 0.2, 2.4, -1.3], [-w - 0.2, 2.4, 1.3], [0, 4.45, 1.3], [0, 4.45, -1.3], PIZARRA);
  o.cara([-0.55, 0, 1.12], [0.55, 0, 1.12], [0.55, 1.5, 1.12], [-0.55, 1.5, 1.12], PUERTA);
  o.cara([-0.35, 2.3, 1.12], [0.35, 2.3, 1.12], [0.35, 3.2, 1.12], [-0.35, 3.2, 1.12], PUERTA);
  o.caja(0, 4.4, 0.9, 0.1, 0.8, 0.1, HIERRO);
  o.caja(0, 4.85, 0.9, 0.46, 0.1, 0.1, HIERRO);
  t.add(o.malla(x, z, 90));
}

// Calabaza enorme de gajos. La cara mira a +x antes de girarla `rot` grados.
function calabaza(t, x, z, R, rot) {
  const geo = new THREE.SphereGeometry(R, 48, 20).toNonIndexed();
  const p = geo.attributes.position, uv = geo.attributes.uv, alto = R * 0.78;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i)), gajo = 0.88 + 0.12 * Math.pow(Math.abs(Math.sin(a * 5 + 0.4)), 0.5);
    p.setXYZ(i, p.getX(i) * gajo, (p.getY(i) / R) * alto + alto, p.getZ(i) * gajo);
  }
  const pon = (i, [col, fila], u, v) => uv.setXY(i, (col + 0.02 + Math.min(1, Math.max(0, u)) * 0.96) / COLS, (FILAS - 1 - fila + 0.02 + Math.min(1, Math.max(0, v)) * 0.96) / FILAS);
  for (let i = 0; i < p.count; i += 3) {   // por triángulos: los de delante llevan la cara
    const delante = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3 > R * 0.35;
    for (let j = i; j < i + 3; j++) {
      if (delante) pon(j, CARA, 0.5 - p.getZ(j) / (1.7 * R), p.getY(j) / (2 * alto));
      else pon(j, PIEL, uv.getX(j), uv.getY(j));
    }
  }
  geo.computeVertexNormals();
  materialCementerio();
  const m = new THREE.Mesh(geo, materialCara);
  m.position.set(x, -0.1, z); m.rotation.y = (rot * Math.PI) / 180;
  m.castShadow = m.receiveShadow = true;
  m.userData.noMerge = true;
  m.onBeforeRender = () => { materialCara.emissiveIntensity = 1.15 + Math.sin(t.time.value * 8) * 0.18 + Math.sin(t.time.value * 21) * 0.1; };
  t.add(m);
  t.add(torneado([[0.3, 2 * alto - 0.3], [0.19, 2 * alto + 0.1], [0.15, 2 * alto + 0.45], [0, 2 * alto + 0.47]], MADERA, x, z, 7));
}

// Espantapájaros. Mira a +z antes de girarlo.
function espantapajaros(t, x, z, rot) {
  const o = new Obra();
  o.caja(0, 0, 0, 0.14, 1.2, 0.14, MADERA);
  o.caja(0, 1.0, 0, 0.75, 1.0, 0.4, TELA);
  o.caja(0, 1.68, 0, 2.0, 0.24, 0.26, TELA);
  for (const s of [-1, 1]) {
    for (let i = -1; i <= 1; i++) o.caja(s * 1.1, 1.66 + i * 0.09, i * 0.06, 0.28, 0.06, 0.06, SACO);
    o.caja(s * 0.2, 0.86, 0.02, 0.12, 0.2, 0.12, SACO);
  }
  o.caja(0, 2.0, 0, 0.6, 0.55, 0.5, SACO);
  for (const s of [-1, 1]) o.caja(s * 0.14, 2.3, 0.26, 0.1, 0.1, 0.02, HIERRO);
  o.caja(0, 2.13, 0.26, 0.28, 0.05, 0.02, HIERRO);
  o.caja(0, 2.53, 0, 1.05, 0.08, 0.95, MADERA);
  o.caja(0, 2.6, 0, 0.55, 0.45, 0.5, MADERA);
  const m = o.malla(x, z, rot); m.scale.setScalar(1.25); t.add(m);
}

// Mausoleo con escalera, columnas, frontón y puerta que brilla. Mira a +x.
function mausoleo(t, x, z) {
  const o = new Obra();
  for (let i = 0; i < 3; i++) o.caja(0, i * 0.2, 0.3 - i * 0.14, 6.2 - i * 0.4, 0.2, 4.2 - i * 0.28, REMATE);
  o.caja(0, 0.6, -0.55, 4.6, 2.6, 2.1, MARMOL);
  o.cara([-0.85, 0.6, 0.52], [0.85, 0.6, 0.52], [0.85, 2.75, 0.52], [-0.85, 2.75, 0.52], PUERTA);
  o.caja(0, 3.2, 0.05, 5.3, 0.45, 3.4, MARMOL, MARMOL, REMATE);
  o.pico([-2.65, 3.65, 1.75], [2.65, 3.65, 1.75], [0, 4.75, 1.75], MARMOL);
  o.cara([2.85, 3.6, 1.9], [2.85, 3.6, -1.8], [0, 4.8, -1.8], [0, 4.8, 1.9], PIZARRA);
  o.cara([-2.85, 3.6, -1.8], [-2.85, 3.6, 1.9], [0, 4.8, 1.9], [0, 4.8, -1.8], PIZARRA);
  o.cara([-0.3, 3.85, 1.77], [0.3, 3.85, 1.77], [0.3, 4.4, 1.77], [-0.3, 4.4, 1.77], PUERTA);
  t.add(o.malla(x, z, 90));
  // Cuatro columnas en la fachada (ya giradas: la fachada queda en x + 1.35).
  for (const q of [-2.1, -1.15, 1.15, 2.1]) {
    t.add(torneado([[0, 0.6], [0.34, 0.6], [0.34, 0.75], [0.25, 0.82], [0.2, 2.95], [0.32, 3.05], [0.32, 3.2], [0, 3.2]], MARMOL, x + 1.35, z + q));
  }
}

// ---------- Niebla ----------
const nieblas = {};   // por fuerza: 0.42 fuera de la sala, menos dentro
function materialNiebla(time, fuerza = 0.42, tono = [0.55, 0.72, 0.76]) {
  return (nieblas[fuerza + '/' + tono] ??= new THREE.ShaderMaterial({
    uniforms: { time, fuerza: { value: fuerza }, tono: { value: new THREE.Vector3(...tono) } }, transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 vUv; varying vec2 vW; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float time, fuerza; uniform vec3 tono; varying vec2 vUv; varying vec2 vW;
      float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y); }
      void main() {
        vec2 q = vW * 0.42;
        float n = noise(q + vec2(time * 0.16, time * 0.05)) * 0.65 + noise(q * 2.4 - vec2(time * 0.22, 0.0)) * 0.35;
        vec2 b = smoothstep(vec2(0.0), vec2(0.22), vUv) * smoothstep(vec2(0.0), vec2(0.22), 1.0 - vUv);
        gl_FragColor = vec4(tono, smoothstep(0.38, 0.8, n) * b.x * b.y * fuerza);
        #include <colorspace_fragment>
      }`,
  }));
}
export function banco(time, x, y, z, w, d, fuerza, tono) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), materialNiebla(time, fuerza, tono));
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z);
  m.renderOrder = -5;
  m.userData.noMerge = true;
  return m;
}

// ---------- Montaje alrededor de una sala ----------
function montar(t) {
  const { P, add, light, halfW: W, halfD: D, tema } = t, puerta = 2;
  // Borde: muro con verja al norte y al oeste; bordillo bajo al sur y al este.
  muroViejo(t, -W - 0.3, -D - 0.3, -W - 0.3, D + 0.3);
  muroViejo(t, -W - 0.3, -D - 0.3, -puerta - 0.5, -D - 0.3);
  muroViejo(t, puerta + 0.5, -D - 0.3, W + 0.3, -D - 0.3);
  for (const s of [-1, 1]) add(bordillo(t.rand, ...(s < 0 ? [-W - 0.3, D + 0.25, -puerta - 0.3, D + 0.25] : [puerta + 0.3, D + 0.25, W + 0.3, D + 0.25])));
  add(bordillo(t.rand, W + 0.25, -D - 0.3, W + 0.25, D + 0.3));

  // Árboles muertos al oeste, al fondo, y unos pocos cerca.
  const arboles = ['halloween/tree_dead_large.gltf', 'halloween/tree_dead_medium.gltf', 'halloween/tree_dead_large_decorated.gltf'];
  for (let i = 0; i < 9; i++) {
    P(arboles[i % 3], -W - 6.6 - t.rand() * 3, -D + i * 2.2 + t.rand(), { scale: 1.3 + t.rand() * 0.6, rot: t.rand() * 360 });
  }
  // Niebla: al oeste (dos alturas), al este y al sur, y una pizca pegada al muro de dentro.
  add(banco(t.time, -W - 4.4, 0.3, 0, 8, 2 * D + 2));
  add(banco(t.time, -W - 6, 0.75, 1, 7, 2 * D));
  add(banco(t.time, W + 3.6, 0.2, 0, 6, 2 * D + 2));
  add(banco(t.time, 0, 0.12, D + 2.2, 2 * W, 3));
  add(banco(t.time, -W + 0.9, 0.08, 0, 2.6, 2 * D));
  // Dentro, bajita y tenue, solo alrededor de algunas tumbas: que se siga viendo el suelo (y los avisos rojos).
  for (const [x, z, w, d] of { cemetery: [[-7.6, 4.4, 8.5, 5.5], [8.4, -3.8, 7, 5]], pumpkins: [[-7, 4.6, 9, 5], [8, -5, 7, 4.4]], mausoleum: [[-8.6, 4.8, 6.5, 5.5], [8.6, -4.4, 6.5, 5.5]] }[tema]) add(banco(t.time, x, 0.1, z, w, d, 0.24));

  // Farol-calabaza en el muro: naranja. Dos junto al muro norte y uno al oeste.
  for (const x of [-W + 3.5, W - 3.5]) {
    P('halloween/pumpkin_orange_jackolantern.gltf', x, -D + 0.6);
    light(x, 1.5, -D + 1.1, '#ff9a38', 9);
  }
  light(-W + 1.1, 1.5, D / 2 - 1, '#ff9a38', 7);
  // Lo que hay más allá de la sala siguiente.
  if (t.norte) {
    for (const [i, x] of [-9.5, -7.8, -6.1, 5.8, 7.5, 9.2].entries()) {
      P(i % 2 ? 'halloween/gravestone.gltf' : 'halloween/gravemarker_A.gltf', x, -D - 1.6, { rot: (i % 3 - 1) * 8, scale: 1.1 });
    }
  }
  SALAS[tema](t);
}

// Velas con su llamita (la altura de candle_triple a media escala es 0.4).
function velas(t, x, z) {
  t.P('halloween/candle_triple.gltf', x, z);
  t.flame(x, 0.4, z, 0.14);
}
function filasDeLapidas(t, W) {
  const lapidas = ['halloween/gravemarker_A.gltf', 'halloween/gravemarker_B.gltf', 'halloween/gravestone.gltf'];
  let n = 0;
  for (const x of [-W - 1.5, -W - 5.6]) {
    for (let z = -6.6; z <= 7; z += 1.9) {
      if (z > -4.2 && (z < 1 || x > -W - 3 || z > 2)) continue;   // ahí van la cripta, la estatua y el árbol
      t.P(lapidas[n++ % 3], x + (t.rand() - 0.5) * 0.3, z + (t.rand() - 0.5) * 0.3, { rot: 90 + (t.rand() - 0.5) * 50, scale: 0.9 + t.rand() * 0.4 });
    }
  }
}

// Lo propio de cada sala: su pieza grande (fuera, al oeste) y lo que va pegado a los muros.
const SALAS = {
  cemetery(t) {
    const { P, light, halfW: W, halfD: D } = t;
    P('halloween/crypt.gltf', -W - 3.7, -1.6, { rot: 90, scale: 1.3 });
    light(-W - 0.9, 1.6, -1.6, '#ffa040', 12);   // la luz de dentro
    for (const z of [-4, 0.8]) velas(t, -W - 0.9, z);   // a los lados de la entrada
    light(-W - 1, 2.6, 3.8, '#c8e8e8', 7);
    capilla(t, -W - 6.4, -6.2);
    filasDeLapidas(t, W);
    // Dentro, junto a los muros.
    for (const [z, f] of [[-4.8, 'grave_A'], [-1.9, 'grave_B'], [6.3, 'grave_B']]) P(`halloween/${f}.gltf`, -W + 0.55, z, { rot: 90 + z * 4 });
    for (const [x, f] of [[-7.1, 'grave_B'], [-6, 'grave_A'], [4.6, 'grave_A'], [7.3, 'grave_B']]) P(`halloween/${f}.gltf`, x, -D + 0.45, { rot: x * 2.5 });
    velas(t, -W + 0.6, -3.4);
    P('halloween/bench_decorated.gltf', W - 1.5, -D + 0.6);
    P('halloween/coffin_decorated.gltf', -W + 0.7, -D + 1.4);
    light(-W + 1.3, 1.4, -D / 2, '#8fd8ff', 5);
  },
  pumpkins(t) {
    const { P, light, halfW: W, halfD: D } = t;
    calabaza(t, -W - 3.3, -1.8, 1.9, -38);
    light(-W - 0.7, 1.4, -0.4, '#ff8a20', 13);
    espantapajaros(t, -W - 2, 3.9, 55);
    light(-W - 0.8, 2.2, 3.4, '#8fd8ff', 7);
    capilla(t, -W - 7, -6.2);
    const calabazas = ['halloween/pumpkin_orange.gltf', 'halloween/pumpkin_orange_small.gltf',
      'halloween/pumpkin_orange_jackolantern.gltf', 'halloween/pumpkin_yellow_jackolantern.gltf'];
    for (const [x, z, s] of [[-1.3, -4.8, 1.6], [-1.6, 0.9, 1.3], [-4.6, 1.4, 2], [-1.4, 6.4, 1.5], [-3.6, 5.8, 1.2], [-5.3, -4.4, 1.4], [-5.5, 4.4, 1.7]]) {
      P(calabazas[Math.floor(t.rand() * 4)], -W + x, z, { scale: s, rot: 60 + t.rand() * 60 });
    }
    // Vallado roto del huerto.
    for (const z of [-6, 1.6, 6.8]) P('halloween/fence_broken.gltf', -W - 5.7, z, { rot: 90 });
    // En montoncitos desiguales, no en fila.
    for (const [z, n, s] of [[-5.8, 0, 1.1], [-5, 1, 0.8], [-2.4, 3, 1], [1.6, 1, 0.9], [6.4, 0, 1.2]]) P(calabazas[n], -W + 0.6, z, { rot: 80 + z * 17, scale: s });
    for (const [x, n, s] of [[-9.2, 0, 1.2], [-8.4, 1, 0.9], [-4.2, 2, 1], [7.2, 1, 1], [8.1, 0, 0.8]]) P(calabazas[n], x, -D + 0.6, { rot: x * 25, scale: s });
    P('resource/Wood_Log_Stack.gltf', W - 1, -D + 1, { rot: 90 });
  },
  mausoleum(t) {
    const { P, light, halfW: W, halfD: D } = t;
    mausoleo(t, -W - 4, -0.8);
    light(-W - 1, 1.8, -0.8, '#ffb050', 13);
    for (const z of [-4.4, 2.8]) { P('halloween/shrine_candles.gltf', -W - 1.4, z); t.flame(-W - 1.4, 0.9, z, 0.18); }
    angel(t, -W - 2.4, 5.6);
    light(-W - 0.8, 2.4, 5.4, '#7fe0d0', 7);
    for (const z of [-6.8, 4.2, 6.6]) P('halloween/pillar.gltf', -W - 5.4, z);
    // Dentro, junto a los muros.
    for (const z of [-4.6, 3]) P('halloween/pillar.gltf', -W + 0.55, z, { scale: 0.8 });
    P('halloween/coffin.gltf', -W + 0.65, 1.1);
    P('halloween/coffin_decorated.gltf', -W + 0.65, 5.4);
    for (const x of [-7.5, 7.5]) { P('halloween/shrine_candles.gltf', x, -D + 0.5); t.flame(x, 0.9, -D + 0.5, 0.18); }
    for (const x of [-5.6, 5.6]) velas(t, x, -D + 0.5);
    P('halloween/bench_decorated.gltf', W - 1.5, -D + 0.6);
    light(-W + 1.3, 1.4, -D / 2, '#8fd8ff', 5);
  },
};

// ---------- Suelos ----------
const TIERRA = '#8a8068', JUNTA = '#4f524c';
const LOSA = ['#a2a698', '#979c90', '#aaa999', '#8f968c'];
const HOJARASCA = ['#a9783f', '#8a6238', '#a89350', '#6f6a3a'];

// Tierra con musgo y hierba muerta dentro del rectángulo.
function campo(p, x, z, w, d, base, densidad) {
  p.fondo(x, z, w, d, base);
  const { g } = p, n = w * d;
  g.save(); g.beginPath(); g.rect(x, z, w, d); g.clip();
  for (let i = 0; i < n * 0.22; i++) p.mancha(x + p.rand() * w, z + p.rand() * d, 0.7 + p.rand() * 1.6, p.pick(['88,128,72', '74,112,70', '176,160,122', '58,48,44']), 0.34);
  g.lineCap = 'round'; g.lineWidth = 0.035;
  for (let i = 0; i < n * densidad; i++) {   // matas de hierba seca
    const a = x + p.rand() * w, b = z + p.rand() * d;
    g.strokeStyle = p.pick(['#b3a870', '#8f9c5c', '#6f8a54']);
    for (const q of [-0.09, 0, 0.09]) { g.beginPath(); g.moveTo(a + q * 0.4, b); g.lineTo(a + q * 1.6, b - 0.13 - p.rand() * 0.1); g.stroke(); }
  }
  for (let i = 0; i < n * 0.6; i++) {   // chinas
    g.fillStyle = p.pick(['rgba(190,190,170,0.5)', 'rgba(40,34,30,0.35)']);
    g.beginPath(); g.arc(x + p.rand() * w, z + p.rand() * d, 0.02 + p.rand() * 0.04, 0, TAU); g.fill();
  }
  g.restore();
}
// Camino de losas rotas; `enX` si va de este a oeste.
function camino(p, x, z, w, d, enX = false) {
  p.mancha(x + w / 2, z + d / 2, Math.min(w, d) * 0.7, '190,170,130', 0.2);
  const largo = enX ? w : d, ancho = enX ? d : w;
  for (let s = 0; s < largo - 0.2; s += 0.95) {
    for (let q = 0; q < 2; q++) {
      if (p.rand() < 0.09) continue;   // falta una losa
      const corte = ancho / 2 + (p.rand() - 0.5) * 0.7, a = q ? corte : 0, b = q ? ancho : corte;
      const u = s + p.rand() * 0.14, lu = 0.72 + p.rand() * 0.16, v = a + 0.06 + p.rand() * 0.06, lv = b - a - 0.16;
      const rx = enX ? x + u : x + v, rz = enX ? z + v : z + u, rw = enX ? lu : lv, rd = enX ? lv : lu;
      p.losa(rx, rz, rw, rd, p.pick(LOSA), 0.2);
      if (p.rand() < 0.3) {   // grieta
        p.g.strokeStyle = 'rgba(50,56,52,0.55)'; p.g.lineWidth = 0.03;
        p.g.beginPath(); p.g.moveTo(rx, rz + rd * p.rand()); p.g.lineTo(rx + rw * 0.5, rz + rd * p.rand()); p.g.lineTo(rx + rw, rz + rd * p.rand()); p.g.stroke();
      }
    }
  }
}
function hojas(p, W, D, n) {
  const { g } = p;
  for (let i = 0; i < n; i++) {
    // La mayoría se amontonan junto a los bordes.
    let x = (p.rand() * 2 - 1) * W, z = (p.rand() * 2 - 1) * D;
    if (i % 2) { if (p.rand() < 0.5) x = (x < 0 ? -W : W) * (1 - p.rand() * 0.1); else z = (z < 0 ? -D : D) * (1 - p.rand() * 0.14); }
    g.save(); g.translate(x, z); g.rotate(p.rand() * TAU);
    g.fillStyle = p.pick(HOJARASCA); g.beginPath(); g.ellipse(0, 0, 0.14, 0.065, 0, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(50,30,20,0.5)'; g.lineWidth = 0.014; g.beginPath(); g.moveTo(-0.17, 0); g.lineTo(0.13, 0); g.stroke();
    g.restore();
  }
}
// Tumba pintada, girada `giro`: montón de tierra removida y su lápida tumbada con una cruz.
// tipo: 0 entera, 1 lápida partida, 2 medio hundida en la hierba, 3 sin nombre, con piedras alrededor.
function tumba(p, x, z, giro = 0, tipo = 0, k = 1) {
  const { g, h } = p;
  p.mancha(x, z + 0.2, 2 * k, '64,50,38', 0.42);   // tierra gastada alrededor
  for (const c of [g, h]) { c.save(); c.translate(x, z); c.rotate(giro); c.scale(k, k); }
  p.piedra((c, m) => c.roundRect(-0.6 + m, -0.9 + m, 1.2 - 2 * m, 2.1 - 2 * m, 0.55), tipo === 2 ? '#6b6650' : '#75664f');
  for (let i = 0; i < 26; i++) {
    g.fillStyle = p.pick(['rgba(180,160,120,0.4)', 'rgba(50,40,34,0.35)']);
    g.beginPath(); g.arc((p.rand() - 0.5) * 0.9, (p.rand() - 0.35) * 1.4, 0.04 + p.rand() * 0.05, 0, TAU); g.fill();
  }
  const cruz = (a, b) => { g.fillStyle = 'rgba(60,66,66,0.7)'; g.fillRect(a - 0.045, b, 0.09, 0.38); g.fillRect(a - 0.15, b + 0.09, 0.3, 0.08); };
  if (tipo === 1) {   // partida en dos, con esquirlas
    const color = p.pick(LOSA);
    p.piedra((c) => { c.moveTo(-0.46, -1.35); c.lineTo(0.06, -1.38); c.lineTo(-0.06, -1.08); c.lineTo(0.04, -0.8); c.lineTo(-0.44, -0.8); c.closePath(); }, color);
    p.piedra((c) => { c.moveTo(0.2, -1.3); c.lineTo(0.62, -1.16); c.lineTo(0.5, -0.66); c.lineTo(0.14, -0.72); c.lineTo(0.08, -1); c.closePath(); }, color);
    for (const [a, b] of [[0.72, -0.6], [0.1, -0.55], [-0.6, -0.66]]) p.losa(a, b, 0.15, 0.12, color, 0.03);
  } else if (tipo === 3) {
    for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU; p.losa(Math.cos(a) * 0.72 - 0.12, 0.15 + Math.sin(a) * 1.15 - 0.1, 0.24, 0.2, p.pick(LOSA), 0.08); }
  } else { p.losa(-0.42, -1.35, 0.84, 0.55, p.pick(LOSA), 0.22); cruz(0, -1.27); }
  for (const c of [g, h]) c.restore();
  if (tipo === 2) for (let i = 0; i < 3; i++) p.mancha(x + (p.rand() - 0.5), z + (p.rand() - 0.5) * 1.6, 0.7, '78,104,62', 0.6);
}
// Detalle pequeño por toda la sala: ronchas de tierra, grietas secas y piedrecitas sueltas.
function microdetalle(p, W, D, { tierra = 14, grietas = 16, piedras = 70 } = {}) {
  const { g } = p, en = () => [(p.rand() * 2 - 1) * W, (p.rand() * 2 - 1) * D];
  for (let i = 0; i < tierra; i++) { const [x, z] = en(); for (let j = 0; j < 3; j++) p.mancha(x + (p.rand() - 0.5) * 1.2, z + (p.rand() - 0.5), 0.5 + p.rand() * 0.8, '70,54,40', 0.3); }
  g.lineCap = 'round';
  for (let i = 0; i < grietas; i++) {
    let [x, z] = en(), a = p.rand() * TAU;
    g.strokeStyle = 'rgba(34,28,26,0.5)'; g.lineWidth = 0.035; g.beginPath(); g.moveTo(x, z);
    for (let j = 0; j < 5; j++) { a += (p.rand() - 0.5) * 1.5; x += Math.cos(a) * 0.3; z += Math.sin(a) * 0.3; g.lineTo(x, z); if (j === 2) { g.lineTo(x + Math.cos(a + 1) * 0.3, z + Math.sin(a + 1) * 0.3); g.moveTo(x, z); } }
    g.stroke();
  }
  for (let i = 0; i < piedras; i++) { const [x, z] = en(), k = 0.08 + p.rand() * 0.12; p.losa(x, z, k * 1.3, k, p.pick(LOSA), k * 0.45); }
}
// Zonas más oscuras, para que la luz de faroles y calabazas destaque.
const sombras = (p, lista) => { for (const [x, z, r] of lista) { p.mancha(x, z, r, '16,20,34', 0.42); p.mancha(x, z, r * 0.6, '16,20,34', 0.2); } };

const SUELOS = {
  // Las Tumbas: caminos en cruz, una rotonda en medio y tumbas a los lados.
  cemetery(p, W, D) {
    campo(p, -W, -D, 2 * W, 2 * D, TIERRA, 0.9);
    sombras(p, [[-6.8, 5, 4.6], [9, 5.6, 4], [5.4, -5.4, 3.6]]);
    microdetalle(p, W, D);
    // En grupos desiguales: [x, z, giro, tipo, tamaño].
    for (const q of [
      [-9.9, -4.3, -0.12], [-8.2, -3.1, 0.2, 2], [-4, -4.6, -0.42, 1, 0.95],
      [-10, 3.6, 0.1, 3], [-8.5, 5, -0.22], [-6.9, 3.3, 0.34, 1], [-3.6, 5.4, 0.06, 2, 0.85],
      [4, -4.4, 0.16, 2], [8.3, -3.2, -0.1], [9.9, -4.4, 0.28, 1],
      [4.6, 3.5, -0.3, 1, 0.9], [6, 5.2, 0.12], [9.8, 4.4, 0.6, 3, 0.9],
    ]) tumba(p, ...q);
    camino(p, -1.4, -D, 2.8, 2 * D);
    camino(p, -W, -1.1, W - 1.4, 2.2, true);
    camino(p, 1.4, -1.1, W - 1.4, 2.2, true);
    for (let j = 0; j < 18; j++) p.arco(0, 0, 1.75, 2.35, (j / 18) * TAU + 0.015, ((j + 1) / 18) * TAU - 0.015, p.pick(LOSA));
    hojas(p, W, D, 420);
  },
  // El Huerto: dos campos arados con matas de calabaza.
  pumpkins(p, W, D) {
    const { g } = p;
    campo(p, -W, -D, 2 * W, 2 * D, TIERRA, 0.5);
    for (const [x0, x1] of [[-W + 1.6, -2.4], [2.4, W - 1.2]]) {
      for (let z = -D + 1.3; z < D - 1.4; z += 1.5) {
        p.piedra((c, m) => c.roundRect(x0 + m, z + m, x1 - x0 - 2 * m, 0.85 - 2 * m, 0.4), '#7b634c');
        g.fillStyle = 'rgba(190,160,116,0.3)'; g.fillRect(x0 + 0.3, z + 0.16, x1 - x0 - 0.6, 0.14);
        // Guía que serpentea, con sus hojas y alguna flor.
        g.strokeStyle = '#5f7f46'; g.lineWidth = 0.06; g.lineCap = 'round';
        g.beginPath();
        for (let x = x0 + 0.3; x <= x1 - 0.3; x += 0.25) g.lineTo(x, z + 0.45 + Math.sin(x * 2.2 + z) * 0.22);
        g.stroke();
        for (let x = x0 + 0.6; x < x1 - 0.4; x += 0.55 + p.rand() * 0.6) {
          const y = z + 0.45 + Math.sin(x * 2.2 + z) * 0.22 + (p.rand() - 0.5) * 0.35, a = p.rand() * TAU;
          g.fillStyle = p.pick(['#688c4c', '#7c9a54', '#56783f']);
          for (const q of [-0.9, 0, 0.9]) { g.beginPath(); g.ellipse(x + Math.cos(a + q) * 0.11, y + Math.sin(a + q) * 0.11, 0.15, 0.11, a + q, 0, TAU); g.fill(); }
          if (p.rand() < 0.18) { g.fillStyle = '#d8bc58'; g.beginPath(); g.arc(x, y, 0.07, 0, TAU); g.fill(); }
        }
      }
    }
    sombras(p, [[-7, 5.4, 4.4], [6, -3, 3.8], [10, 6, 3.6]]);
    microdetalle(p, W, D, { grietas: 10, piedras: 50 });
    camino(p, -1.4, -D, 2.8, 2 * D);
    hojas(p, W, D, 340);
  },
  // El Mausoleo: patio de mármol gris y crema con un círculo de luna y estrellas.
  mausoleum(p, W, D) {
    const { g } = p, L = 1.6;
    p.fondo(-W, -D, 2 * W, 2 * D, '#5c605c');
    for (let i = 0; i < 2 * W / L; i++) {
      for (let j = 0; j < 2 * D / L; j++) {
        const x = -W + i * L, z = -D + j * L;
        p.losa(x + 0.025, z + 0.025, L - 0.05, L - 0.05, (i + j) % 2 ? p.pick(['#a7a89e', '#9fa29a']) : p.pick(['#bcb59f', '#b5ae99']), 0.05);
        g.strokeStyle = 'rgba(240,236,220,0.28)'; g.lineWidth = 0.025;
        g.beginPath(); g.moveTo(x + 0.2, z + 0.2 + p.rand()); g.quadraticCurveTo(x + L * p.rand(), z + L * p.rand(), x + L - 0.2, z + 0.4 + p.rand()); g.stroke();
      }
    }
    // Círculo central.
    for (let j = 0; j < 32; j++) p.arco(0, 0, 3.7, 4.2, (j / 32) * TAU + 0.008, ((j + 1) / 32) * TAU - 0.008, j % 2 ? '#c4bca4' : '#8e9496');
    p.piedra((c, m) => c.arc(0, 0, 3.65 - m, 0, TAU), '#73808e');
    for (let j = 0; j < 40; j++) p.arco(0, 0, 3.1, 3.25, (j / 40) * TAU + 0.02, ((j + 1) / 40) * TAU - 0.02, '#c9c0a6');
    // Luna creciente: un disco claro y otro del color del fondo encima.
    g.fillStyle = '#d3cbb0'; g.beginPath(); g.arc(-0.2, 0, 1.9, 0, TAU); g.fill();
    g.fillStyle = '#73808e'; g.beginPath(); g.arc(0.6, -0.35, 1.65, 0, TAU); g.fill();
    for (const [x, z, r] of [[1.2, 0.2, 0.5], [0.3, -1.1, 0.3], [2, -1.2, 0.26], [1.9, 1.5, 0.34], [-0.4, 2.3, 0.2], [-2.4, -1.4, 0.22], [0.9, -2.3, 0.2]]) {
      p.piedra((c, m) => {
        for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU - Math.PI / 2, q = i % 2 ? r * 0.42 : r - m; c.lineTo(x + Math.cos(a) * q, z + Math.sin(a) * q); }
        c.closePath();
      }, '#d8cea8');
    }
    // Paso de losas oscuras de puerta a puerta.
    for (const [z0, z1] of [[-D, -4.3], [4.3, D]]) camino(p, -1.4, z0, 2.8, z1 - z0);
    // Marco junto a los bordes.
    for (const z of [-D, D - 0.5]) p.hiladas(-W, z, 2 * W, 0.5, ['#7d8280', '#878a85'], { alto: 0.5, largo: 1.2 });
    for (const x of [-W, W - 0.5]) p.hiladas(x, -D + 0.5, 0.5, 2 * D - 1, ['#7d8280', '#878a85'], { alto: 1.1, largo: 0.5 });
    // Losas partidas, con hierba y tierra asomando por las juntas.
    sombras(p, [[-8.6, 5.4, 4.2], [8.8, 5, 4], [8.6, -4.6, 3.4]]);
    for (const [x, z] of [[-9.6, 4.8], [-6.4, 6.4], [8, -4.8], [9.6, 3.2], [6.4, 6.4], [-8, -4.8], [4.8, -6.4]]) {
      for (let j = 0; j < 4; j++) p.mancha(x + (p.rand() - 0.5) * 1.4, z + (p.rand() - 0.5) * 1.4, 0.5 + p.rand() * 0.5, p.pick(['70,92,58', '66,54,42']), 0.55);
      g.strokeStyle = '#7f9a58'; g.lineWidth = 0.035;
      for (let j = 0; j < 9; j++) { const a = x + (p.rand() - 0.5) * 1.6, b = z + (p.rand() - 0.5) * 0.2; g.beginPath(); g.moveTo(a, b); g.lineTo(a + (p.rand() - 0.5) * 0.14, b - 0.2); g.stroke(); }
    }
    microdetalle(p, W, D, { tierra: 5, grietas: 24, piedras: 34 });
    hojas(p, W, D, 260);
  },
};

// Fuera de la sala y en el pasillo: tierra más oscura, para que se lea dónde acaba la sala.
function calle(p, x, z, w, d) {
  campo(p, x, z, w, d, '#59604e', 0.7);
  if (w < 6) camino(p, x + w / 2 - 1.3, z, 2.6, d);
}

// Lo común: musgo y sombra en los bordes, para juntar el suelo con los muros.
function gastar(p, W, D) {
  for (let i = 0; i < 70; i++) {
    const norte = p.rand() < 0.5, t = p.rand() * 2 - 1;
    p.mancha(norte ? t * W : -W + p.rand() * 0.8, norte ? -D + p.rand() * 0.8 : t * D, 0.6 + p.rand(), p.pick(['76,112,66', '30,34,46']), 0.4);
  }
}

// Lo que usa buildZona (scene.js).
export const CEMENTERIO = {
  calle,
  pintar(p, W, D, tema) { SUELOS[tema](p, W, D); gastar(p, W, D); },
  montar,
  muestras(time) { return [new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), materialNiebla(time))]; },
};
