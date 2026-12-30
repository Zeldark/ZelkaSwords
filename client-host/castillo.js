// Decorado de «El Castillo en Fiesta» (salas 25 a 27): muros con ventanales a la noche, chimenea, mesa de
// banquete, órgano y reloj, hechos con cajas y una sola imagen pintada (atlas). Todo lo grande va fuera de
// la sala, al oeste; detrás del muro oeste, fuegos artificiales. El servidor no sabe nada de esto.
import * as THREE from 'three';
import { canvasTexture, LIENZO } from './lienzo.js';
import { Piezas } from './obra.js';
import { TAU } from './suelos.js';

// ---------- Imagen con paredes, ventanales, maderas y metales ----------
const CELDA = 256, COLS = 5, FILAS = 3;
const TEMAS = { kitchen: 0, banquet: 1, newyear: 2 };   // columna de cada sala en las dos primeras filas
const SILLAR = [3, 0], MADERA = [4, 0], LADRILLO = [3, 1], TUBOS = [4, 1];
const ORO = [0, 2], TELA = [1, 2], HIERRO = [2, 2], RELOJ = [3, 2], COBRE = [4, 2];
const ROMANOS = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];

let material = null;
function materialCastillo() {
  if (material) return material;
  const lienzo = () => { const c = document.createElement('canvas'); c.width = CELDA * COLS; c.height = CELDA * FILAS; return c.getContext('2d', LIENZO); };
  const g = lienzo(), e = lienzo();   // color y luz propia (cristales y ascuas)
  e.fillStyle = '#000'; e.fillRect(0, 0, e.canvas.width, e.canvas.height);
  let s = 11;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const en = ([col, fila], fn) => {
    for (const c of [g, e]) { c.save(); c.beginPath(); c.rect(col * CELDA, fila * CELDA, CELDA, CELDA); c.clip(); c.translate(col * CELDA, fila * CELDA); }
    fn(); g.restore(); e.restore();
  };
  const caja = (x, y, w, h, color, c = g) => { c.fillStyle = color; c.fillRect(x, y, w, h); };
  const disco = (x, y, r, color, c = g) => { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  const sillares = (y0, y1, alto = 32) => {
    caja(0, y0, CELDA, y1 - y0, '#4f4548');
    for (let y = y0, n = 0; y < y1; y += alto, n++) {
      for (let x = n % 2 ? -32 : 0; x < CELDA; x += 64) {
        const v = 138 + rnd() * 30;
        g.fillStyle = `rgb(${v},${v * 0.91},${v * 0.83})`; g.beginPath(); g.roundRect(x + 2, y + 2, 60, alto - 4, 4); g.fill();
        caja(x + 7, y + 5, 50, 3, 'rgba(255,240,220,0.18)');
      }
    }
  };
  const tablas = (y0, y1, ancho = 32) => {
    for (let x = 0; x < CELDA; x += ancho) {
      const v = rnd() * 20; caja(x, y0, ancho, y1 - y0, `rgb(${96 + v},${58 + v * 0.7},${38 + v * 0.5})`); caja(x, y0, 3, y1 - y0, '#321c14');
      g.strokeStyle = 'rgba(40,20,10,0.35)'; g.lineWidth = 2;
      g.beginPath(); for (let y = y0; y <= y1; y += 14) g.lineTo(x + ancho * 0.55 + Math.sin(y * 0.06 + x) * 3, y); g.stroke();
    }
  };
  // Zócalo de madera con cuarterones y filete dorado.
  const zocalo = (y) => {
    tablas(y, 256, 64);
    for (let x = 0; x < CELDA; x += 64) { g.strokeStyle = '#c89a48'; g.lineWidth = 2.5; g.strokeRect(x + 11, y + 13, 42, 256 - y - 24); }
    caja(0, y, CELDA, 7, '#d8ab52'); caja(0, y + 7, CELDA, 3, '#3a2416');
  };
  const fondo = [
    () => sillares(0, 256),
    () => {   // papel granate con rombos dorados
      caja(0, 0, CELDA, CELDA, '#5c2333');
      for (let y = 0, n = 0; y < 220; y += 32, n++) {
        for (let x = n % 2 ? 16 : 0; x <= CELDA; x += 32) {
          g.fillStyle = 'rgba(224,176,96,0.28)'; g.beginPath(); g.moveTo(x, y + 6); g.lineTo(x + 7, y + 16); g.lineTo(x, y + 26); g.lineTo(x - 7, y + 16); g.fill();
        }
      }
    },
    () => {   // seda marfil con molduras de oro
      caja(0, 0, CELDA, CELDA, '#d9c8a6');
      for (let x = 0; x < CELDA; x += 24) caja(x, 0, 10, CELDA, 'rgba(255,250,230,0.22)');
      for (const x of [10, 138]) { g.strokeStyle = '#b8903f'; g.lineWidth = 5; g.strokeRect(x, 26, 108, 164); g.lineWidth = 2; g.strokeRect(x + 9, 35, 90, 146); }
    },
  ];
  const remate = () => { caja(0, 0, CELDA, 14, '#d8ab52'); caja(0, 14, CELDA, 4, '#6a4a20'); for (let x = 8; x < CELDA; x += 20) disco(x, 7, 4, '#f4d488'); };

  for (const i of [0, 1, 2]) {
    // Ventanal: arco con la noche nevada y un cohete lejano, y cortinas recogidas.
    en([i, 0], () => {
      fondo[i]();
      const arco = (c, m) => { c.beginPath(); c.moveTo(62 - m, 196 + m); c.lineTo(62 - m, 96); c.arc(128, 96, 66 + m, Math.PI, TAU); c.lineTo(194 + m, 196 + m); c.closePath(); };
      arco(g, 10); g.fillStyle = '#c89a48'; g.fill();
      for (const c of [g, e]) {
        c.save(); arco(c, 0); c.clip();
        const d = c.createLinearGradient(0, 30, 0, 196); d.addColorStop(0, c === g ? '#111a40' : '#0c1434'); d.addColorStop(1, c === g ? '#3a4f86' : '#263a6c');
        c.fillStyle = d; c.fillRect(40, 20, 180, 190);
        for (let n = 0; n < 40; n++) disco(64 + rnd() * 128, 40 + rnd() * 150, 0.8 + rnd() * 1.8, '#dfe8ff', c);
        const fx = 92 + i * 30, color = ['#ffd27a', '#ff9ac0', '#8ae0d0'][i];
        for (let a = 0; a < 12; a++) for (const r of [13, 21]) disco(fx + Math.cos((a / 12) * TAU) * r, 86 + Math.sin((a / 12) * TAU) * r, 2, color, c);
        c.fillStyle = c === g ? '#c4d2ee' : '#3c4c74'; c.beginPath(); c.moveTo(62, 196);
        for (let x = 62; x <= 194; x += 22) c.quadraticCurveTo(x + 11, 168 + (x % 44 ? 10 : 0), x + 22, 184);
        c.lineTo(194, 196); c.fill();
        c.restore();
      }
      for (const c of [g, e]) { const col = c === g ? '#8a6a3a' : '#000'; caja(125, 30, 6, 166, col, c); for (const y of [96, 146]) caja(62, y, 132, 5, col, c); }
      // Cortinas con pliegues y alzapaños dorados.
      for (const lado of [-1, 1]) {
        for (const c of [g, e]) {
          c.save(); c.translate(128, 0); c.scale(lado, 1);
          c.beginPath(); c.moveTo(108, 18); c.lineTo(30, 18); c.quadraticCurveTo(46, 100, 84, 138); c.quadraticCurveTo(66, 170, 62, 202); c.lineTo(108, 202); c.closePath();
          c.fillStyle = c === g ? ['#7e2b3c', '#2f4a5e', '#7a2540'][i] : '#000'; c.fill();
          if (c === g) { c.clip(); for (let x = 40; x < 112; x += 17) { caja(x, 0, 6, 210, 'rgba(0,0,0,0.25)'); caja(x + 8, 0, 4, 210, 'rgba(255,220,200,0.16)'); } caja(68, 132, 40, 10, '#e2b453'); }
          c.restore();
        }
      }
      remate(); zocalo(200);
    });
    // Paño liso: cazos de cobre en la cocina, cuadro en el banquete, aplique en el baile.
    en([i, 1], () => {
      fondo[i]();
      if (i === 0) {
        caja(22, 52, 212, 9, '#3a2a22');
        [[54, 30], [118, 38], [190, 26]].forEach(([x, r]) => {
          caja(x - 3, 58, 6, 52, '#8a4e2c'); disco(x, 110 + r, r, '#b0663a'); disco(x, 110 + r, r * 0.72, '#c87c48'); disco(x - r * 0.3, 104 + r * 0.8, r * 0.18, 'rgba(255,230,200,0.5)');
        });
      } else if (i === 1) {
        caja(62, 40, 132, 148, '#c89a48'); caja(74, 52, 108, 124, '#2e2a3a');
        caja(74, 130, 108, 46, '#3f4a3a'); disco(128, 104, 24, '#d0a488'); caja(98, 128, 60, 48, '#54406a'); disco(128, 134, 10, '#e2b453');
      } else {
        disco(128, 96, 30, '#c9a14e'); disco(128, 96, 22, '#efe0b8');
        for (let a = 0; a < 16; a++) disco(128 + Math.cos((a / 16) * TAU) * 40, 96 + Math.sin((a / 16) * TAU) * 40, 4, '#b8903f');
      }
      remate(); zocalo(200);
    });
  }
  en(SILLAR, () => sillares(0, 256));
  en(MADERA, () => tablas(0, 256, 42.7));
  en(LADRILLO, () => {
    caja(0, 0, CELDA, CELDA, '#57403a');
    for (let y = 0, n = 0; y < CELDA; y += 25.6, n++) {
      for (let x = n % 2 ? -32 : 0; x < CELDA; x += 64) { const v = rnd() * 28; caja(x + 2, y + 2, 60, 21, `rgb(${128 + v},${78 + v * 0.7},${58 + v * 0.5})`); }
    }
  });
  en(TUBOS, () => {   // un tubo de órgano: metal dorado con su boca
    const d = g.createLinearGradient(0, 0, CELDA, 0);
    d.addColorStop(0, '#6a4c22'); d.addColorStop(0.35, '#ffe6a4'); d.addColorStop(0.6, '#cc9c44'); d.addColorStop(1, '#5a3e1c');
    caja(0, 0, CELDA, CELDA, d);
    g.fillStyle = '#2c1c10'; g.beginPath(); g.moveTo(60, 214); g.quadraticCurveTo(128, 176, 196, 214); g.fill();
  });
  en(ORO, () => {
    const d = g.createLinearGradient(0, 0, CELDA, CELDA);
    for (let i = 0; i <= 6; i++) d.addColorStop(i / 6, i % 2 ? '#f6da8c' : '#a87c30');
    caja(0, 0, CELDA, CELDA, d);
  });
  en(TELA, () => {
    for (let x = 0; x < CELDA; x += 4) { const v = Math.sin(x * 0.12) * 0.5 + 0.5; caja(x, 0, 4, CELDA, `rgb(${70 + v * 66},${20 + v * 24},${36 + v * 28})`); }
    caja(0, 236, CELDA, 20, '#d8ab52');
  });
  en(HIERRO, () => {
    caja(0, 0, CELDA, CELDA, '#2b262c');
    for (let i = 0; i < 90; i++) disco(rnd() * CELDA, rnd() * CELDA, 2 + rnd() * 8, 'rgba(255,255,255,0.05)');
    caja(0, 30, CELDA, 14, '#453e48');
  });
  en(COBRE, () => {
    const d = g.createLinearGradient(0, 0, CELDA, 0);
    for (let i = 0; i <= 8; i++) d.addColorStop(i / 8, i % 2 ? '#d88a54' : '#8a4a2a');
    caja(0, 0, CELDA, CELDA, d); caja(0, 20, CELDA, 12, '#e8a870');
  });
  en(RELOJ, () => {
    caja(0, 0, CELDA, CELDA, '#4a2c1c');
    disco(128, 128, 124, '#d8ab52'); disco(128, 128, 110, '#f0e6c8'); disco(128, 128, 104, '#3a2a18', e);
    g.fillStyle = '#2a1c14'; g.font = 'bold 22px serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    ROMANOS.forEach((n, i) => { const a = (i / 12) * TAU - TAU / 4; g.fillText(n, 128 + Math.cos(a) * 88, 128 + Math.sin(a) * 88); });
    g.strokeStyle = '#2a1c14'; g.lineCap = 'round';
    for (const [a, l, w] of [[-0.03, 50, 10], [-0.3, 76, 6]]) { g.lineWidth = w; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.sin(a) * l, 128 - Math.cos(a) * l); g.stroke(); }
    disco(128, 128, 9, '#a87c30');
  });
  const map = canvasTexture(g.canvas, true), emissiveMap = canvasTexture(e.canvas, true);
  map.anisotropy = 4;
  material = new THREE.MeshStandardMaterial({ map, emissiveMap, emissive: '#ffffff', emissiveIntensity: 0.9, roughness: 0.85 });
  return material;
}

// ---------- Fuegos artificiales en el cielo (detrás del muro oeste) ----------
let cielo = null;
export const materialCielo = (time) => (cielo ??= new THREE.ShaderMaterial({
  uniforms: { time }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform float time; varying vec2 vUv;
    float h(float n) { return fract(sin(n) * 43758.5453); }
    void main() {
      vec2 p = vUv * vec2(20.0, 8.0);
      vec3 c = mix(vec3(0.09, 0.12, 0.27), vec3(0.02, 0.03, 0.1), vUv.y);
      float estrella = step(0.985, h(dot(floor(p * 4.0), vec2(12.9, 78.2))));
      c += estrella * 0.5 * (1.0 - smoothstep(0.1, 0.4, length(fract(p * 4.0) - 0.5)));
      for (int i = 0; i < 6; i++) {
        float fi = float(i), t = time / 2.6 + fi * 0.37, n = floor(t) + fi * 17.0, k = fract(t);
        vec2 centro = vec2(2.0 + fi * 3.1 + h(n) * 1.6, 4.3 + h(n + 3.0) * 2.0);
        vec2 q = p - centro + vec2(0.0, k * k * 0.8);
        float r = 1.5 * (1.0 - pow(1.0 - k, 3.0)), paso = 6.28318 / 16.0;
        float a = floor(atan(q.y, q.x) / paso + 0.5) * paso;
        vec2 d = q - vec2(cos(a), sin(a)) * r;
        float brillo = exp(-dot(d, d) * 90.0) + exp(-dot(q - vec2(cos(a), sin(a)) * r * 0.62, q - vec2(cos(a), sin(a)) * r * 0.62) * 160.0) * 0.6;
        vec3 tono = 0.55 + 0.45 * cos(6.28318 * (h(n + 7.0) + vec3(0.0, 0.33, 0.67)));
        c += tono * brillo * (1.0 - k) * 1.2;
      }
      float a = smoothstep(0.0, 0.1, vUv.x) * smoothstep(1.0, 0.9, vUv.x) * smoothstep(1.0, 0.72, vUv.y);
      gl_FragColor = vec4(c, a);
      #include <colorspace_fragment>
    }`,
}));

// ---------- Piezas ----------
class Obra extends Piezas { constructor() { super(materialCastillo, COLS, FILAS, CELDA); } }
const FINO = [0, 0, 0.2, 1], BAJO = [0, 0, 1, 0.3];
const bloque = (o, x, y, z, w, h, d, c, trozo) => o.caja(x, y, z, w, h, d, c, c, c, trozo);

// Muro alto con ventanales y paños, mirando a +z. Va de x = x0 a x1.
function muro(x0, x1, z, alto, col, rot = 0, ox = 0, oz = 0) {
  const o = new Obra(), n = Math.max(1, Math.round((x1 - x0) / 2.2)), l = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * l;
    o.caja(x, -0.3, z, l, alto + 0.2, 0.3, [col, i % 2 ? 1 : 0], SILLAR, ORO);
    bloque(o, x, alto - 0.1, z, l, 0.1, 0.42, ORO, BAJO);
  }
  // Pilastras entre paños y en los extremos.
  for (let i = 0; i <= n; i++) {
    const x = x0 + i * l;
    o.caja(x, -0.3, z + 0.04, 0.24, alto + 0.3, 0.38, SILLAR, SILLAR, ORO, FINO);
    bloque(o, x, alto, z + 0.04, 0.32, 0.1, 0.46, ORO, BAJO);
  }
  return o.malla(ox, oz, rot);
}

// Bordillo de piedra con remate dorado, recto, de (x0, z0) a (x1, z1).
function bordillo(x0, z0, x1, z1, alto) {
  const o = new Obra(), enX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
  const largo = enX ? x1 - x0 : z1 - z0, n = Math.max(1, Math.round(largo / 2)), l = largo / n;
  for (let i = 0; i < n; i++) {
    const x = enX ? x0 + (i + 0.5) * l : x0, z = enX ? z0 : z0 + (i + 0.5) * l;
    bloque(o, x, -0.3, z, enX ? l - 0.03 : 0.3, alto + 0.25, enX ? 0.3 : l - 0.03, SILLAR, BAJO);
    bloque(o, x, alto - 0.05, z, enX ? l : 0.38, 0.05, enX ? 0.38 : l, ORO, BAJO);
  }
  return o.malla(0, 0);
}

// Solido torneado con una celda del atlas (olla, jarrón, bolas).
function torno(perfil, [col, fila], x, y, z) {
  const geo = new THREE.LatheGeometry(perfil.map(([r, h]) => new THREE.Vector2(r, h)), 16);
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (col + 0.03 + uv.getX(i) * 0.94) / COLS, (FILAS - 1 - fila + 0.03 + uv.getY(i) * 0.94) / FILAS);
  const m = new THREE.Mesh(geo, materialCastillo());
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true;
  return m;
}
const OLLA = [[0, 0], [0.45, 0.04], [0.72, 0.35], [0.72, 0.7], [0.6, 0.92], [0.72, 1], [0.66, 1.06], [0.55, 0.98], [0, 0.95]];
const CAZUELA = [[0, 0], [0.26, 0.02], [0.3, 0.26], [0.34, 0.3], [0.26, 0.3], [0, 0.26]];

// ---------- Montaje alrededor de una sala ----------
function montar(t) {
  const { P, add, light, halfW: W, halfD: D, tema } = t, puerta = 2, col = TEMAS[tema];
  const fondoX = -W - 4.9, zn = -D - 0.45;

  // Cielo con fuegos, muro alto del fondo y muro norte bajo.
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2 * D + 4, 8), materialCielo(t.time));
  sky.position.set(fondoX - 0.7, 4, 0); sky.rotation.y = Math.PI / 2; sky.userData.noMerge = true;
  add(sky);
  add(muro(-D - 0.4, D + 0.4, 0, 3.4, col, 90, fondoX, 0));
  add(muro(fondoX + 0.2, -puerta - 0.55, zn, 1.9, col));
  add(muro(puerta + 0.55, W + 0.3, zn, 1.9, col));
  // Borde de la sala: balaustrada baja al oeste; bordillo al sur y al este.
  add(bordillo(-W - 0.25, -D - 0.2, -W - 0.25, D + 0.2, 0.35));
  for (let z = -D; z <= D; z += 4) {
    const o = new Obra(); o.caja(-W - 0.25, 0, z, 0.34, 0.6, 0.34, SILLAR, SILLAR, ORO, FINO); add(o.malla(0, 0));
    add(torno([[0, 0], [0.13, 0.04], [0.17, 0.17], [0.11, 0.29], [0, 0.32]], ORO, -W - 0.25, 0.6, z));
  }
  for (const s of [-1, 1]) add(bordillo(s < 0 ? -W - 0.3 : puerta + 0.3, D + 0.22, s < 0 ? -puerta - 0.3 : W + 0.3, D + 0.22, 0.18));
  add(bordillo(W + 0.22, -D - 0.2, W + 0.22, D + 0.2, 0.18));

  // Estandartes en las pilastras del fondo y antorchas en el muro norte.
  const color = { kitchen: 'yellow', banquet: 'red', newyear: 'white' }[tema];
  const n = Math.round((2 * D + 0.8) / 2.2), l = (2 * D + 0.8) / n;
  for (let i = 1; i < n; i += 2) P(`dungeon/banner_patternA_${color}.gltf`, fondoX + 0.02, -D - 0.4 + i * l, { rot: 90, y: 1.0, scale: 1.1 });
  for (const x of [-W + 3.2, -5.4, 5.4, W - 3.2]) P('dungeon/torch_mounted.gltf', x, zn + 0.18, { y: 0.95 });
  for (const x of [-W + 3.6, W - 3.6]) light(x, 1.6, -D + 0.5, '#ffb45c', 8);
  light(-W - 0.2, 2.2, D - 3, '#7f9cff', 6);   // claro de luna de los ventanales

  // Guirnaldas por lo alto del muro norte y del fondo.
  const g = t.guirnalda;
  const xs = [-W - 0.3, -W + 4.7, -puerta - 0.55];
  for (const lista of [xs, xs.map((x) => -x).reverse()]) for (let i = 1; i < lista.length; i++) g.cuerda([lista[i - 1], 2.08, zn + 0.3], [lista[i], 2.08, zn + 0.3], 0.45);
  for (let i = 0; i < 4; i++) g.cuerda([fondoX + 0.35, 3.45, -D + (i * D) / 2], [fondoX + 0.35, 3.45, -D + ((i + 1) * D) / 2], 0.6);

  PIEZAS[tema](t, fondoX);
}

// Lo propio de cada sala: su pieza grande (al oeste, fuera) y su género pegado a los muros.
const PIEZAS = {
  kitchen(t, fx) {
    const { P, add, light, flame, halfW: W, halfD: D } = t;
    // Chimenea gigante: dos jambas de ladrillo, dintel, repisa y campana.
    const o = new Obra();
    for (const x of [-2.1, 2.1]) bloque(o, x, 0, 0, 1, 2, 1.5, LADRILLO);
    bloque(o, 0, 0, -0.62, 3.2, 2, 0.2, HIERRO);
    bloque(o, 0, 0, 0.2, 3.4, 0.14, 1.6, SILLAR, BAJO);
    bloque(o, 0, 2, 0, 5.4, 0.5, 1.6, SILLAR, [0, 0, 1, 0.5]);
    bloque(o, 0, 2.5, 0.05, 5.6, 0.14, 1.85, MADERA, BAJO);
    bloque(o, 0, 2.64, -0.2, 3.4, 0.8, 1.1, LADRILLO, [0, 0, 1, 0.5]);
    bloque(o, 0, 3.44, -0.35, 2.4, 0.7, 0.8, LADRILLO, [0, 0, 1, 0.5]);
    for (const x of [-1.1, -0.2, 0.7]) bloque(o, x, 0.14, 0.15 + x * 0.1, 0.7, 0.18, 0.22, MADERA);
    add(o.malla(fx + 0.95, 0, 90));
    add(torno(OLLA, HIERRO, fx + 1.45, 0.45, 0));
    for (const [z, s] of [[-1.05, 0.7], [0, 0.55], [1.05, 0.75]]) flame(fx + 1.2, 0.2, z, s);
    flame(fx + 2, 0.15, 0.3, 0.4);
    light(fx + 2.4, 1.4, 0, '#ff8a30', 13);
    // Estantes con cazuelas de cobre a los lados.
    for (const z of [-5.2, 5.2]) {
      const e = new Obra();
      for (const y of [0.75, 1.55]) bloque(e, 0, y, 0, 3.4, 0.1, 0.7, MADERA, BAJO);
      for (const x of [-1.7, 1.7]) bloque(e, x, 0, 0, 0.14, 1.9, 0.7, MADERA, FINO);
      add(e.malla(fx + 0.55, z, 90));
      for (const y of [0.85, 1.65]) for (const [i, dz] of [-1.05, 0, 1.05].entries()) add(torno(CAZUELA, (i + (y > 1)) % 2 ? COBRE : HIERRO, fx + 0.6, y, z + dz));
    }
    P('restaurant/kitchencounter_straight_decorated.gltf', -W - 1.8, -3.4, { rot: 90 });
    P('restaurant/stove_multi_decorated.gltf', -W - 1.8, 3.4, { rot: 90 });
    P('dungeon/barrel_large.gltf', -W - 2, 6.6);
    P('dungeon/keg_decorated.gltf', -W - 2, -6.8, { rot: 90 });
    P('restaurant/kitchencounter_straight_decorated.gltf', -W + 2.2, -D + 0.55, { scale: 0.9 });
    P('restaurant/kitchencounter_sink_backsplash.gltf', W - 4.4, -D + 0.55, { scale: 0.9 });
    P('restaurant/crate_tomatoes.gltf', -W + 0.65, -1, { rot: 90 });
    P('restaurant/crate_cheese.gltf', -W + 0.65, 0.4, { rot: 90 });
    P('restaurant/crate_ham.gltf', -W + 0.65, 1.8, { rot: 90 });
    P('restaurant/stew_pot.gltf', -W + 0.7, D - 2.4);
    P('dungeon/barrel_small_stack.gltf', W - 1.1, -D + 0.6);
  },
  banquet(t, fx) {
    const { P, add, light, flame, halfW: W, halfD: D } = t;
    // Mesa larguísima llena de comida.
    const x = -W - 2.6, comida = ['restaurant/food_dinner.gltf', 'dungeon/plate_food_A.gltf', 'restaurant/food_burger.gltf', 'dungeon/plate_food_B.gltf'];
    for (let i = 0; i < 4; i++) {
      const z = -3.6 + i * 2.4;
      P('dungeon/table_long_tablecloth_decorated_A.gltf', x, z, { scale: 1.2 });
      P(comida[i], x + 0.15, z - 0.55, { y: 0.6, scale: 0.7 });
      P(comida[(i + 2) % 4], x - 0.15, z + 0.55, { y: 0.6, scale: 0.7 });
      for (const lado of [-1, 1]) P('dungeon/chair.gltf', x + lado * 1.05, z, { rot: lado * -90 });
    }
    // Arco de piedra delante de la mesa: dos pilares y dovelas en medio punto rebajado.
    const o = new Obra();
    for (const s of [-1, 1]) {
      bloque(o, s * 5.3, 0, 0, 0.6, 2.3, 0.6, SILLAR);
      bloque(o, s * 5.3, 2.3, 0, 0.8, 0.14, 0.8, ORO, BAJO);
    }
    for (let i = 0; i <= 20; i++) {
      const a = (i / 20) * Math.PI;
      bloque(o, Math.cos(a) * 5.3, 2.35 + Math.sin(a) * 1.25, 0, 0.62, 0.34, 0.45, i % 4 === 2 ? ORO : SILLAR, [0, 0, 0.6, 0.4]);
    }
    add(o.malla(-W - 1, 0, 90));
    for (const z of [-6.6, 6.6]) {
      add(torno([[0, 0], [0.35, 0], [0.12, 0.2], [0.1, 0.8], [0.45, 1.05], [0.4, 1.12], [0, 1.05]], ORO, fx + 1, 0, z));
      flame(fx + 1, 1.15, z, 0.45);
      light(fx + 1.5, 1.8, z, '#ffc060', 7);
    }
    light(x, 2.2, 0, '#ffd090', 8);
    P('furniture/couch_pillows.gltf', -W + 3.2, -D + 0.75);
    P('furniture/armchair_pillows.gltf', -W + 0.9, -D + 0.9, { rot: 45 });
    P('furniture/lamp_standing.gltf', -W + 5, -D + 0.55);
    P('furniture/shelf_B_large_decorated.gltf', W - 4, -D + 0.45);
    P('restaurant/table_round_A_decorated.gltf', W - 1.2, -D + 0.9, { scale: 0.8 });
    P('dungeon/candle_triple.gltf', -W + 0.5, -2.5);
    P('dungeon/candle_triple.gltf', -W + 0.5, 2.5);
  },
  newyear(t, fx) {
    const { P, add, light, halfW: W, halfD: D } = t;
    // Escenario con el órgano y el gran reloj.
    const o = new Obra();
    o.caja(0, 0, 0, 10, 0.4, 2.8, TELA, TELA, MADERA);
    bloque(o, 0, 0.36, 1.4, 10.1, 0.08, 0.12, ORO, BAJO);
    add(o.malla(fx + 1.6, -2, 90));
    const org = new Obra();
    bloque(org, 0, 0.4, 0, 3.8, 0.9, 0.9, MADERA);
    bloque(org, 0, 1.0, 0.5, 2.6, 0.12, 0.35, ORO, BAJO);
    for (let i = 0; i < 13; i++) {
      const x = (i - 6) * 0.29, h = 1.1 + Math.abs(Math.abs(i - 6) - 3) * 0.3 + (i === 6 ? 0.5 : 0);
      org.caja(x, 1.3, -0.15, 0.24, h, 0.24, TUBOS, TUBOS, ORO);
    }
    add(org.malla(fx + 0.85, -4.6, 90));
    const reloj = new Obra();
    bloque(reloj, 0, 0.4, 0, 0.7, 1.7, 0.4, MADERA);
    bloque(reloj, 0, 2.0, 0, 2.1, 2.1, 0.3, MADERA);
    reloj.cara([-1, 2.05, 0.16], [1, 2.05, 0.16], [1, 4.05, 0.16], [-1, 4.05, 0.16], RELOJ);
    bloque(reloj, 0, 4.1, 0, 2.4, 0.16, 0.5, ORO, BAJO);
    add(reloj.malla(fx + 0.55, -0.3, 90));
    // Árbol gigante con regalos.
    P('holiday/christmas_tree_decorated.gltf', -W - 2.6, 5, { scale: 1.8 });
    const regalos = ['present_A_red', 'present_B_green', 'present_C_white', 'present_D_yellow', 'present_E_blue'];
    [[-1.2, 3.6], [-0.9, 4.9], [-1.3, 6.4], [-2.8, 7], [-2.2, 3.1]].forEach(([dx, z], i) =>
      P(`holiday/${regalos[i]}.gltf`, -W + dx, z, { rot: i * 37, scale: 1.2 }));
    light(fx + 2.6, 2.4, -2.6, '#ffd070', 10);
    light(-W - 1.4, 2.4, 5, '#8affc0', 7);
    P('holiday/lantern_decorated.gltf', -W + 0.6, -D + 1.6);
    P('holiday/lantern_decorated.gltf', -W + 0.6, D - 1.6);
    P('holiday/present_sphere_A_red.gltf', -W + 2, -D + 0.6);
    P('holiday/bell_decorated.gltf', -W + 3.4, -D + 0.6);
    P('holiday/present_A_red.gltf', W - 3, -D + 0.6, { rot: 20 });
    P('holiday/present_B_green.gltf', W - 0.8, -D + 0.8, { rot: -15 });
    P('holiday/gingerbread_house_decorated.gltf', -W + 0.65, 0, { rot: 90 });
  },
};

// ---------- Suelos ----------
function rombo(c, x, z, r) { c.moveTo(x, z - r); c.lineTo(x + r, z); c.lineTo(x, z + r); c.lineTo(x - r, z); c.closePath(); }
const relleno = (g, color, traza) => { g.fillStyle = color; g.beginPath(); traza(g); g.fill(); };
// Recorta color y relieve al rectángulo de la sala mientras se dibuja `fn`.
function dentro(p, W, D, fn) {
  for (const c of [p.g, p.h]) { c.save(); c.beginPath(); c.rect(-W, -D, 2 * W, 2 * D); c.clip(); }
  fn();
  p.g.restore(); p.h.restore();
}

const SUELOS = {
  // Cocinas: baldosa hidráulica en damero crema y azul grisáceo, con harina y salsa.
  kitchen(p, W, D) {
    const { g } = p, L = 1;
    p.fondo(-W, -D, 2 * W, 2 * D, '#5c544e');
    for (let i = 0; i < (2 * W) / L; i++) {
      for (let j = 0; j < (2 * D) / L; j++) {
        const x = -W + i * L, z = -D + j * L, azul = (i + j) % 2;
        const tinta = azul ? 'rgba(214,206,182,0.34)' : 'rgba(84,104,126,0.34)';
        p.losa(x + 0.015, z + 0.015, L - 0.03, L - 0.03, azul ? p.pick(['#76869a', '#728296']) : p.pick(['#c2b598', '#bdb094']), 0.02);
        g.save(); g.beginPath(); g.rect(x, z, L, L); g.clip();
        g.strokeStyle = tinta; g.lineWidth = 0.05;
        for (const [a, b] of [[0, 0], [L, 0], [L, L], [0, L]]) for (const r of [0.2, 0.31]) { g.beginPath(); g.arc(x + a, z + b, r, 0, TAU); g.stroke(); }
        for (let k = 0; k < 4; k++) {
          g.save(); g.translate(x + L / 2, z + L / 2); g.rotate((k / 4) * TAU);
          relleno(g, tinta, (c) => { c.moveTo(0, 0); c.quadraticCurveTo(0.15, -0.1, 0.27, 0); c.quadraticCurveTo(0.15, 0.1, 0, 0); });
          g.restore();
        }
        g.restore();
      }
    }
    for (const [x, z] of [[-9, -5], [6.5, -5.5], [-5, 4.8], [9, 2.5], [2, 6]]) {   // harina derramada
      for (let i = 0; i < 5; i++) p.mancha(x + p.rand() * 1.6 - 0.8, z + p.rand() * 1.2 - 0.6, 0.5 + p.rand() * 0.5, '240,234,220', 0.34);
      for (let i = 0; i < 60; i++) {
        const a = p.rand() * TAU, r = p.rand() * 1.5;
        relleno(g, 'rgba(240,234,220,0.6)', (c) => c.arc(x + Math.cos(a) * r, z + Math.sin(a) * r, 0.015 + p.rand() * 0.035, 0, TAU));
      }
    }
    for (const [x, z] of [[-7.5, 1.5], [4.5, -2.8], [8.5, 5.5], [-2.5, -6]]) {   // salsa
      p.mancha(x, z, 0.7, '150,86,36', 0.45);
      for (let i = 0; i < 14; i++) {
        const a = p.rand() * TAU, r = 0.25 + p.rand() * 0.7;
        relleno(g, 'rgba(136,74,32,0.55)', (c) => c.arc(x + Math.cos(a) * r, z + Math.sin(a) * r, 0.02 + p.rand() * 0.07, 0, TAU));
      }
    }
  },
  // Banquete: parqué en espiga y alfombra granate con cenefa dorada de puerta a puerta.
  banquet(p, W, D) {
    const { g } = p, A = 0.4, N = 4, R = Math.ceil(((W + D) / A) * 0.75);
    p.fondo(-W, -D, 2 * W, 2 * D, '#3a2418');
    dentro(p, W, D, () => {
      for (const c of [p.g, p.h]) c.rotate(TAU / 8);
      const tablas = ['#8c5c38', '#825432', '#96653e', '#7a4e30'];
      for (let i = -R; i < R; i++) {
        for (let j = -R; j < R; j++) {
          const d = (((i - j) % (2 * N)) + 2 * N) % (2 * N);
          if (d === 0) p.losa(i * A + 0.012, j * A + 0.012, N * A - 0.024, A - 0.024, p.pick(tablas), 0.02);
          else if (d === 2 * N - 1) p.losa(i * A + 0.012, j * A + 0.012, A - 0.024, N * A - 0.024, p.pick(tablas), 0.02);
        }
      }
    });
    const X = 2.3;
    p.fondo(-X, -D, 2 * X, 2 * D, '#4e2030');
    for (const s of [-1, 1]) {
      const banda = (x, w, color) => { g.fillStyle = color; g.fillRect(s < 0 ? -x - w : x, -D, w, 2 * D); };
      banda(X - 0.52, 0.52, '#3a1826'); banda(X - 0.56, 0.07, '#a8843f'); banda(X - 0.13, 0.07, '#a8843f');
      for (let z = -D + 0.3; z < D; z += 0.6) relleno(g, '#9a783a', (c) => rombo(c, s * (X - 0.31), z, 0.15));
      for (let z = -D + 0.1; z < D; z += 0.14) { g.fillStyle = '#b09458'; g.fillRect(s < 0 ? -X - 0.14 : X, z, 0.14, 0.05); }
    }
    for (let z = -D + 2; z < D; z += 4) {   // medallones apagados
      g.strokeStyle = 'rgba(176,138,66,0.45)'; g.lineWidth = 0.07;
      for (const r of [1.3, 0.85]) { g.beginPath(); rombo(g, 0, z, r); g.stroke(); }
      relleno(g, 'rgba(176,138,66,0.35)', (c) => c.arc(0, z, 0.22, 0, TAU));
    }
  },
  // Baile: mármol pulido, un gran reloj en el centro (casi las doce) y confeti.
  newyear(p, W, D) {
    const { g } = p;
    p.fondo(-W, -D, 2 * W, 2 * D, '#55505a');
    for (let i = 0; i < W; i++) {
      for (let j = 0; j < D; j++) p.losa(-W + i * 2 + 0.01, -D + j * 2 + 0.01, 1.98, 1.98, (i + j) % 2 ? '#8c8594' : '#b4aca2', 0.01);
    }
    dentro(p, W, D, () => {
      g.lineCap = 'round';
      for (let i = 0; i < 70; i++) {   // vetas
        let x = (p.rand() * 2 - 1) * W, z = (p.rand() * 2 - 1) * D, a = p.rand() * TAU;
        g.strokeStyle = p.rand() < 0.5 ? 'rgba(255,250,240,0.2)' : 'rgba(60,48,72,0.2)'; g.lineWidth = 0.015 + p.rand() * 0.035;
        g.beginPath(); g.moveTo(x, z);
        for (let k = 0; k < 7; k++) { a += p.rand() - 0.5; x += Math.cos(a) * 0.4; z += Math.sin(a) * 0.4; g.lineTo(x, z); }
        g.stroke();
      }
    });
    const anillo = (r, color, ancho) => { g.strokeStyle = color; g.lineWidth = ancho; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); };
    p.piedra((c, m) => c.arc(0, 0, 5.4 - m, 0, TAU), '#4a4058');
    p.piedra((c, m) => c.arc(0, 0, 4.9 - m, 0, TAU), '#a9a196');
    p.piedra((c, m) => c.arc(0, 0, 3.6 - m, 0, TAU), '#8f8894');
    anillo(5.15, '#b8954c', 0.16); anillo(4.85, '#b8954c', 0.07); anillo(3.62, '#b8954c', 0.09);
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * TAU;
      g.strokeStyle = 'rgba(58,46,62,0.6)'; g.lineWidth = i % 5 ? 0.03 : 0.08;
      g.beginPath(); g.moveTo(Math.cos(a) * 4.75, Math.sin(a) * 4.75); g.lineTo(Math.cos(a) * 4.55, Math.sin(a) * 4.55); g.stroke();
    }
    // Los números miran hacia la cámara (girados 45°) y las doce caen en lo alto de la pantalla.
    g.fillStyle = '#3c3048'; g.textAlign = 'center'; g.textBaseline = 'middle';
    ROMANOS.forEach((n, i) => {
      const a = (i / 12) * TAU - (3 * TAU) / 8;
      g.save(); g.translate(Math.cos(a) * 4.1, Math.sin(a) * 4.1); g.rotate(-TAU / 8); g.scale(0.01, 0.01);
      g.font = 'bold 66px serif'; g.fillText(n, 0, 0); g.restore();
    });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      relleno(g, 'rgba(184,149,76,0.35)', (c) => { c.moveTo(0, 0); c.lineTo(Math.cos(a - 0.12) * 1.1, Math.sin(a - 0.12) * 1.1); c.lineTo(Math.cos(a) * (i % 2 ? 2 : 2.9), Math.sin(a) * (i % 2 ? 2 : 2.9)); c.lineTo(Math.cos(a + 0.12) * 1.1, Math.sin(a + 0.12) * 1.1); });
    }
    for (const [hora, largo, ancho] of [[11.93, 2.4, 0.26], [11.5 - 0.2, 3.5, 0.15]]) {   // agujas
      g.save(); g.rotate(-TAU / 8 + (hora / 12) * TAU);
      relleno(g, '#40304a', (c) => { c.moveTo(-ancho, 0.4); c.lineTo(0, -largo); c.lineTo(ancho, 0.4); });
      g.restore();
    }
    relleno(g, '#b8954c', (c) => c.arc(0, 0, 0.32, 0, TAU));
    for (let i = 0; i < 18; i++) p.mancha((p.rand() * 2 - 1) * W, (p.rand() * 2 - 1) * D, 1 + p.rand() * 1.8, '255,248,236', 0.09);   // brillo del pulido
    p.sueltos(420, ['#c8a04a', '#7a9ac0', '#b8708c', '#e8e0cc', '#8a6aa8', '#6a9a78'], 0.11,
      (x, z) => Math.abs(x) < W && Math.abs(z) < D && Math.hypot(x / W, z / D) > 0.5);
  },
};

// Galerías y pasillo de fuera: losas oscuras con algo de nieve que se cuela.
function calle(p, x, z, w, d) {
  p.fondo(x, z, w, d, '#2e2428');
  p.hiladas(x, z, w, d, ['#6a585a', '#605054', '#736060', '#584a50'], { alto: 0.8, largo: 1.2 });
  for (let i = 0; i < (w * d) / 14; i++) p.mancha(x + p.rand() * w, z + p.rand() * d, 0.4 + p.rand() * 0.8, '214,224,250', 0.12);
}

// Lo que usa buildZona (scene.js).
export const CASTILLO = {
  calle,
  pintar(p, W, D, tema) {
    SUELOS[tema](p, W, D);
    // Sombra junto a los muros y reflejo cálido de las antorchas.
    for (let x = -W; x <= W; x += 1.4) p.mancha(x, -D, 1.4, '30,16,26', 0.3);
    for (let z = -D; z <= D; z += 1.4) p.mancha(-W, z, 1.4, '30,16,26', 0.3);
    for (const x of [-W + 3.6, W - 3.6]) p.mancha(x, -D + 1.2, 3, '255,190,110', 0.14);
  },
  montar,
  muestras: (time) => [new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), materialCielo(time))],
};
