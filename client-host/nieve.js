// Decorado de «Las Montañas Nevadas»: murete de hielo, pinos, montañas, cascada helada, cabañas y telesilla,
// hechos con caras planas y una sola imagen pintada (atlas). Lo grande va fuera, al oeste.
import * as THREE from 'three';
import { canvasTexture, LIENZO } from './lienzo.js';
import { Piezas } from './obra.js';
import { TAU } from './suelos.js';

// ---------- Imagen con hielo, nieve, roca y maderas ----------
const CELDA = 256, COLS = 4, FILAS = 3;
const HIELO = [0, 0], TRONCOS = [1, 0], FRENTE = [2, 0], LADO = [3, 0];
const NIEVE_C = [0, 1], ROCA = [1, 1], TEJADO = [2, 1], PIEDRA = [3, 1];
const CHORRO = [0, 2], MADERA = [1, 2], ROJO = [2, 2], PINO = [3, 2];
const LUZ = [0.36, 0.36, 0.46, 0.62];   // trozo de ventana encendida (celda LADO): faroles
const NEGRO = [0.02, 0.9, 0.03, 0.91];  // trozo oscuro (celda MADERA): ojos, cables
const FINO = [0, 0, 0.16, 1];
const LISA = [0.47, 0.47, 0.5, 0.5];

let material = null;
function materialNieve() {
  if (material) return material;
  const lienzo = () => { const c = document.createElement('canvas'); c.width = CELDA * COLS; c.height = CELDA * FILAS; return c.getContext('2d', LIENZO); };
  const g = lienzo(), e = lienzo();   // color y luz propia (ventanas y faroles)
  e.fillStyle = '#000'; e.fillRect(0, 0, e.canvas.width, e.canvas.height);
  let s = 11;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const en = ([col, fila], fn) => {
    for (const c of [g, e]) { c.save(); c.beginPath(); c.rect(col * CELDA, fila * CELDA, CELDA, CELDA); c.clip(); c.translate(col * CELDA, fila * CELDA); }
    fn(); g.restore(); e.restore();
  };
  const caja = (x, y, w, h, color) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
  const motas = (n, colores, r) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = colores[Math.floor(rnd() * colores.length)];
      g.beginPath(); g.ellipse(rnd() * CELDA, rnd() * CELDA, r * (0.4 + rnd()), r * (0.2 + rnd() * 0.5), rnd() * 3, 0, 7); g.fill();
    }
  };
  const linea = (puntos, color, w) => {
    g.strokeStyle = color; g.lineWidth = w; g.lineCap = 'round'; g.beginPath();
    for (const [x, y] of puntos) g.lineTo(x, y);
    g.stroke();
  };
  en(HIELO, () => {
    caja(0, 0, CELDA, CELDA, '#5f86b8');
    g.fillStyle = '#8fbbe0'; g.beginPath(); g.roundRect(10, 10, 236, 236, 26); g.fill();
    motas(30, ['rgba(220,240,255,0.25)', 'rgba(60,100,160,0.18)'], 30);
    for (let i = 0; i < 5; i++) { const x = rnd() * 200; linea([[x, 20 + rnd() * 100], [x + 45, 80 + rnd() * 130]], 'rgba(240,252,255,0.5)', 3 + rnd() * 8); }
    linea([[22, 34], [234, 30]], 'rgba(255,255,255,0.7)', 8);
  });
  en(TRONCOS, () => {
    for (let y = 0; y < CELDA; y += 43) {
      caja(0, y, CELDA, 43, '#4a2c22'); caja(0, y + 4, CELDA, 33, '#8a5a3c'); caja(0, y + 7, CELDA, 8, 'rgba(255,214,170,0.25)');
      for (let i = 0; i < 7; i++) { const x = rnd() * 220; linea([[x, y + 18 + rnd() * 16], [x + 20 + rnd() * 30, y + 18 + rnd() * 16]], 'rgba(50,24,16,0.45)', 2); }
    }
  });
  const troncos = () => g.drawImage(g.canvas, TRONCOS[0] * CELDA, TRONCOS[1] * CELDA, CELDA, CELDA, 0, 0, CELDA, CELDA);
  const ventana = (x, y, w, h) => {
    caja(x - 8, y - 8, w + 16, h + 16, '#4a2c22'); caja(x, y, w, h, '#ffd27a');
    const d = e.createRadialGradient(x + w / 2, y + h * 0.6, 2, x + w / 2, y + h * 0.6, h * 0.8);
    d.addColorStop(0, '#ffca5c'); d.addColorStop(1, '#d9741e');
    e.fillStyle = d; e.fillRect(x, y, w, h);
    for (const c of [g, e]) { c.fillStyle = c === g ? '#4a2c22' : '#000'; c.fillRect(x + w / 2 - 3, y, 6, h); c.fillRect(x, y + h / 2 - 3, w, 6); }
    caja(x - 10, y + h + 6, w + 20, 11, '#e4eefc');   // nieve en el alféizar
  };
  en(FRENTE, () => {
    troncos();
    caja(30, 82, 82, 174, '#3c241c'); caja(38, 90, 66, 166, '#6e4430');
    for (let x = 52; x < 104; x += 14) caja(x, 90, 2, 166, 'rgba(0,0,0,0.3)');
    g.fillStyle = '#f0c45a'; g.beginPath(); g.arc(94, 176, 5, 0, 7); g.fill();
    g.strokeStyle = '#3f7a4c'; g.lineWidth = 9; g.beginPath(); g.arc(71, 130, 17, 0, 7); g.stroke();   // corona
    ventana(146, 108, 74, 70);
  });
  en(LADO, () => { troncos(); ventana(84, 92, 88, 84); });
  en(NIEVE_C, () => {
    caja(0, 0, CELDA, CELDA, '#cbdaf2');
    motas(40, ['rgba(255,255,255,0.22)', 'rgba(120,150,205,0.1)'], 40);
  });
  en(ROCA, () => {
    caja(0, 0, CELDA, CELDA, '#6a7392');
    for (let i = 0; i < 26; i++) {
      const x = rnd() * CELDA, y = rnd() * CELDA, w = 20 + rnd() * 50;
      g.fillStyle = rnd() < 0.5 ? 'rgba(170,184,220,0.3)' : 'rgba(30,32,60,0.28)';
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y + rnd() * 30); g.lineTo(x + w * 0.3, y + 30 + rnd() * 50); g.fill();
    }
    for (let i = 0; i < 8; i++) { const x = rnd() * CELDA, y = rnd() * CELDA; linea([[x, y], [x + 14 - rnd() * 28, y + 34], [x + 20 - rnd() * 40, y + 66]], 'rgba(30,28,55,0.55)', 3); }
  });
  en(TEJADO, () => {
    caja(0, 0, CELDA, CELDA, '#d3e0f6');
    motas(40, ['rgba(255,255,255,0.5)', 'rgba(130,158,210,0.2)'], 24);
    caja(0, 222, CELDA, 34, '#a9bfe4');   // borde en sombra, ondulado
    for (let x = 0; x <= CELDA; x += 36) { g.fillStyle = '#e8f0fd'; g.beginPath(); g.arc(x, 222, 20, 0, Math.PI); g.fill(); }
  });
  en(PIEDRA, () => {
    caja(0, 0, CELDA, CELDA, '#474459');
    for (let y = 0, n = 0; y < CELDA; y += 37, n++) {
      for (let x = n % 2 ? -30 : 0; x < CELDA;) {
        const w = 46 + rnd() * 34, v = 112 + rnd() * 34;
        g.fillStyle = `rgb(${v * 0.93},${v * 0.95},${v * 1.1})`; g.beginPath(); g.roundRect(x + 3, y + 3, w - 6, 31, 10); g.fill();
        caja(x + 10, y + 6, w - 22, 4, 'rgba(235,242,255,0.3)');
        x += w;
      }
    }
  });
  en(CHORRO, () => {
    caja(0, 0, CELDA, CELDA, '#7fb0da');
    for (let i = 0; i < 46; i++) { const x = rnd() * CELDA, y = rnd() * CELDA - 40; linea([[x, y], [x + rnd() * 10 - 5, y + 50 + rnd() * 120]], ['rgba(235,250,255,0.7)', 'rgba(80,130,190,0.55)', 'rgba(190,226,248,0.6)'][i % 3], 5 + rnd() * 13); }
  });
  en(MADERA, () => {
    for (let x = 0; x < CELDA; x += 42.7) { const v = rnd() * 20; caja(x, 0, 41, CELDA, `rgb(${116 + v},${78 + v},${60 + v * 0.7})`); caja(x + 40, 0, 3, CELDA, '#3a2420'); }
    caja(0, 0, 44, 44, '#221a22');
  });
  en(ROJO, () => {
    caja(0, 0, CELDA, CELDA, '#b4524c'); motas(24, ['rgba(255,220,200,0.18)', 'rgba(80,20,30,0.18)'], 24);
    caja(0, 100, CELDA, 40, '#e6e0d2');
  });
  en(PINO, () => {
    caja(0, 0, CELDA, CELDA, '#2f5a56');
    for (let i = 0; i < 110; i++) { const x = rnd() * CELDA, y = rnd() * CELDA; linea([[x - 14, y + 14], [x, y], [x + 14, y + 14]], rnd() < 0.5 ? 'rgba(120,180,150,0.4)' : 'rgba(12,30,44,0.4)', 5); }
  });
  const map = canvasTexture(g.canvas, true), emissiveMap = canvasTexture(e.canvas, true);
  map.anisotropy = 4;
  material = new THREE.MeshStandardMaterial({ map, emissiveMap, emissive: '#ffffff', emissiveIntensity: 1.15, roughness: 0.8 });
  return material;
}

// ---------- Piezas ----------
export class Obra extends Piezas {
  constructor() { super(materialNieve, COLS, FILAS, CELDA); }
  // Aro de `n` puntos a la altura y; `radios` permite bordes irregulares.
  aro(x, y, z, r, n, radios = null) {
    return Array.from({ length: n }, (_, i) => {
      const a = (i / n) * TAU, q = r * (radios?.[i] ?? 1);
      return [x + Math.cos(a) * q, y, z + Math.sin(a) * q];
    });
  }
  // Caras planas entre dos aros (vistas desde fuera).
  banda(abajo, arriba, celda) {
    const n = abajo.length;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.cara(abajo[j], abajo[i], arriba[i], arriba[j], celda); }
  }
  cono(x, y, z, r, h, celda, n = 7, r1 = 0, radios = null) {
    const top = this.aro(x, y + h, z, r1, n, radios);
    this.banda(this.aro(x, y, z, r, n, radios), top, celda);
    if (r1 > 0) for (let i = 0; i < n; i++) this.pico([x, y + h, z], top[(i + 1) % n], top[i], celda);
  }
  // Carámbano colgando del punto (x, y, z), mirando a +z o (lado = true) a +x.
  carambano(x, y, z, largo, ancho = 0.07, lado = false) {
    const a = lado ? [x, y, z - ancho] : [x + ancho, y, z], b = lado ? [x, y, z + ancho] : [x - ancho, y, z];
    this.pico(a, b, [x, y - largo, z], CHORRO);
  }
}

function pino(o, x, z, h, rand) {
  o.caja(x, -0.1, z, 0.28, 0.7, 0.28, MADERA);
  for (let i = 0; i < 3; i++) {
    const y = 0.4 + i * h * 0.24, r = h * (0.3 - i * 0.065), alto = h * 0.36, rad = Array.from({ length: 7 }, () => 0.85 + rand() * 0.3);
    o.cono(x, y, z, r, alto * 0.6, PINO, 7, r * 0.45, rad);
    o.cono(x, y + alto * 0.55, z, r * 0.58, alto * 0.55, TEJADO, 7, 0, rad);
  }
}

// Montaña de dibujo: falda de roca con el borde de nieve dentado y la cumbre blanca.
export function montana(o, x, z, r, h, rand) {
  const n = 8, rad = Array.from({ length: n }, () => 0.75 + rand() * 0.5);
  const base = o.aro(x, -0.3, z, r, n, rad);
  const medio = o.aro(x, h * 0.55, z, r * 0.48, n, rad).map(([px, py, pz]) => [px, py + (rand() - 0.5) * h * 0.22, pz]);
  const cima = [x + (rand() - 0.5) * r * 0.3, h, z + (rand() - 0.5) * r * 0.3];
  o.banda(base, medio, ROCA);
  o.banda(medio, Array(n).fill(cima), TEJADO);
}

// Montón de nieve redondeado, de un solo color (un trozo liso de la celda) para que no parezca una roca.
function monton(o, x, z, r, h, rand) {
  const n = 11, rad = Array.from({ length: n }, () => 0.85 + rand() * 0.3), aro = (y, k) => o.aro(x, y - 0.05, z, r * k, n, rad);
  const aros = [aro(0, 1.15), aro(h * 0.35, 0.86), aro(h * 0.75, 0.52), aro(h * 0.96, 0.2)];
  for (let j = 0; j < 4; j++) for (let i = 0; i < n; i++) {
    const q = (i + 1) % n, [A, B] = [aros[j], aros[j + 1] ?? Array(n).fill([x, h - 0.05, z])];
    o.cara(A[q], A[i], B[i], B[q], NIEVE_C, LISA);
  }
}

// Borde de la sala: bloques de hielo con nieve encima. Con `caras` ('z' o 'x') cuelgan carámbanos.
function muroHielo(o, x0, z0, x1, z1, rand, { alto = 0.62, grueso = 0.42, caras = null } = {}) {
  const enX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
  const largo = enX ? Math.abs(x1 - x0) : Math.abs(z1 - z0), n = Math.max(1, Math.round(largo / 1.1)), l = largo / n;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
    const h = alto * (caras ? 0.85 + rand() * 0.3 : 1), tapa = caras ? 0.16 : 0.06;
    o.caja(x, -0.1, z, enX ? l - 0.05 : grueso, h + 0.1 - tapa, enX ? grueso : l - 0.05, HIELO);
    o.caja(x, h - tapa, z, enX ? l : grueso + 0.14, tapa, enX ? grueso + 0.14 : l, NIEVE_C);
    if (!caras) continue;
    for (let j = 0; j < 3; j++) {
      const q = (j - 1) * l * 0.28 + (rand() - 0.5) * 0.12, borde = grueso / 2 + 0.075;
      if (caras === 'z') o.carambano(x + q, h - tapa, z + borde, 0.14 + rand() * 0.26);
      else o.carambano(x + borde, h - tapa, z + q, 0.14 + rand() * 0.26, 0.07, true);
    }
  }
}

// Farolillo de poste con los cristales encendidos.
function farol(o, x, z) {
  o.caja(x, 0, z, 0.12, 1.3, 0.12, MADERA, MADERA, MADERA, FINO);
  o.caja(x, 1.3, z, 0.34, 0.36, 0.34, LADO, LADO, MADERA, LUZ);
  o.cono(x, 1.66, z, 0.32, 0.22, TEJADO, 4);
}

// Cabaña de troncos con tejado nevado a dos aguas. La fachada mira a +z.
export function cabana(w, d, alto) {
  const o = new Obra(), x = w / 2, z = d / 2, p = w * 0.36, v = 0.35, pend = p / x;
  o.caja(0, 0, 0, w, alto, d, FRENTE, LADO, TRONCOS);
  o.pico([-x, alto, z], [x, alto, z], [0, alto + p, z], TRONCOS);
  o.pico([x, alto, -z], [-x, alto, -z], [0, alto + p, -z], TRONCOS);
  const yb = alto - v * pend + 0.1, ya = alto + p + 0.1, X = x + v, Z = z + v;
  o.cara([X, yb, Z], [X, yb, -Z], [0, ya, -Z], [0, ya, Z], TEJADO);
  o.cara([-X, yb, -Z], [-X, yb, Z], [0, ya, Z], [0, ya, -Z], TEJADO);
  for (const s of [-1, 1]) {   // canto grueso de la nieve
    const a = [s * X, yb - 0.2, Z], b = [0, ya - 0.2, Z], c = [0, ya, Z], q = [s * X, yb, Z];
    if (s < 0) o.cara(a, b, c, q, NIEVE_C); else o.cara(b, a, q, c, NIEVE_C);
    o.cara([s * X, yb - 0.2, s * Z], [s * X, yb - 0.2, -s * Z], [s * X, yb, -s * Z], [s * X, yb, s * Z], NIEVE_C);
    for (let k = -Z + 0.2; k < Z; k += 0.42) o.carambano(s * X, yb - 0.2, k, 0.16 + ((k * 7) % 3 + 3) % 3 * 0.07, s * 0.06, true);
  }
  o.caja(w * 0.26, alto + 0.1, -d * 0.2, 0.55, p + 0.45, 0.55, PIEDRA);   // chimenea
  o.caja(w * 0.26, alto + p + 0.55, -d * 0.2, 0.68, 0.14, 0.68, NIEVE_C);
  return o;
}

// Bola de nieve (torneada) para el muñeco gigante.
function bola(x, y, z, r) {
  const geo = new THREE.SphereGeometry(r, 14, 10), uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (NIEVE_C[0] + 0.02 + uv.getX(i) * 0.96) / COLS, (FILAS - 1 - NIEVE_C[1] + 0.02 + uv.getY(i) * 0.96) / FILAS);
  const m = new THREE.Mesh(geo, materialNieve());
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true;
  return m;
}
function munecoGigante(add, x, z) {
  for (const [y, r] of [[0.95, 1.15], [2.45, 0.8], [3.55, 0.58]]) add(bola(x, y, z, r));
  const o = new Obra(), cx = x + 0.55;
  for (const s of [-1, 1]) o.caja(cx, 3.66, z + s * 0.2, 0.1, 0.13, 0.12, MADERA, MADERA, MADERA, NEGRO);
  for (const y of [2.15, 2.55]) o.caja(x + 0.79, y, z, 0.1, 0.13, 0.13, MADERA, MADERA, MADERA, NEGRO);
  const c = [x + 1.15, 3.48, z], b = [[cx, 3.6, z + 0.11], [cx, 3.38, z], [cx, 3.6, z - 0.11]];   // zanahoria
  for (let i = 0; i < 3; i++) o.pico(b[i], b[(i + 1) % 3], c, ROJO);
  o.cono(x, 2.98, z, 0.68, 0.24, ROJO, 10, 0.56);   // bufanda
  o.caja(x + 0.55, 2.35, z + 0.42, 0.16, 0.75, 0.3, ROJO);
  o.cono(x, 4, z, 0.64, 0.1, PINO, 10, 0.62);       // sombrero
  o.cono(x, 4.1, z, 0.42, 0.6, PINO, 10, 0.4);
  o.cono(x, 4.14, z, 0.45, 0.14, ROJO, 10, 0.44);
  for (const s of [-1, 1]) {   // brazos de rama
    o.caja(x, 2.55, z + s * 1.05, 0.1, 0.1, 0.8, MADERA);
    o.caja(x, 2.55, z + s * 1.45, 0.09, 0.55, 0.09, MADERA);
  }
  add(o.malla(0, 0));
}

// ---------- Lo propio de cada sala (fuera, al oeste) ----------
const PIEZAS = {
  // Paso Helado: pared de roca con la cascada congelada, una poza y el arroyo que corre por debajo.
  snowfield(t) {
    const { P, add, light, rand, halfW: W, halfD: D } = t;
    const o = new Obra(), x = -W - 5.2;
    for (const [z, w, h] of [[-3.3, 2.4, 3.6], [-1.2, 2, 4.7], [0.8, 2.2, 5.3], [3, 2.2, 4.1], [5, 1.8, 2.7]]) {
      o.caja(x - rand() * 0.5, -0.2, z, 2.2, h, w, ROCA);
      o.caja(x - 0.25, h - 0.2, z, 2.7, 0.3, w + 0.1, TEJADO);
      for (let q = -w / 2 + 0.2; q < w / 2; q += 0.32) o.carambano(x + 1.12, h - 0.2, z + q, 0.25 + rand() * 0.8, 0.1, true);
    }
    for (let i = 0; i < 9; i++) {   // columnas de hielo de la cascada
      const z = -1.5 + i * 0.4 + rand() * 0.1, h = 4.6 - Math.abs(i - 4) * 0.25 - rand() * 0.4;
      o.caja(x + 1.15 + rand() * 0.3, 0, z, 0.4, h, 0.42, CHORRO);
      o.carambano(x + 1.66, h, z, 0.6 + rand(), 0.16, true);
    }
    // Orillas de la poza y del arroyo.
    const cx = -W - 2.6;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      if (Math.abs(Math.sin(a)) > 0.93) continue;   // por aquí sigue el arroyo
      monton(o, cx + Math.cos(a) * 1.75, 0.3 + Math.sin(a) * 2, 0.42, 0.4, rand);
    }
    for (let z = -D - 1.5; z < D + 0.8; z += 1.15) {
      if (z > -2.2 && z < 2.6) continue;
      for (const s of [-1, 1]) monton(o, cx + s * 0.95 + rand() * 0.2, z, 0.38, 0.32, rand);
    }
    add(o.malla(0, 0));
    const plano = (w, h, r, px, py, pz, tumbado = true) => {
      const m = new THREE.Mesh(tumbado ? new THREE.CircleGeometry(1, 24).scale(w, h, 1) : new THREE.PlaneGeometry(w, h), t.agua(r));
      if (tumbado) m.rotation.x = -Math.PI / 2; else m.rotation.y = Math.PI / 2;
      m.position.set(px, py, pz); m.userData.noMerge = true;
      add(m);
    };
    plano(1.6, 2, 2.2, cx, 0.05, 0.3);
    plano(0.75, D + 1.2, D + 1, cx, 0.035, -0.3);
    plano(0.5, 4, 3, x + 1.72, 2, 0.1, false);   // el hilo de agua que aún cae
    light(cx, 2, 0.3, '#7fd0ff', 8);
    P('holiday/christmas_tree.gltf', -W + 0.7, -2.6, { scale: 1.1 });
    P('holiday/snowball_pile.gltf', -W + 0.8, 1.6);
    P('holiday/hot_chocolate_decorated.gltf', W - 3.4, -D + 0.6);
  },
  // Aldea de los Muñecos: cabañas encendidas, muñeco de nieve gigante y muñecos pequeños.
  snowmen(t) {
    const { P, add, light, halfW: W, halfD: D } = t;
    for (const [z, w, alto] of [[5.6, 4.2, 2], [-0.6, 4.6, 2.4], [-6.9, 4, 1.9]]) add(cabana(w, 3.4, alto).malla(-W - 6.3, z, 90));
    munecoGigante(add, -W - 2.3, 2.4);
    for (const z of [5.6, -4.5]) light(-W - 3.4, 1.6, z, '#ffaa48', 8);
    const men = ['holiday/snowman_A.gltf', 'holiday/snowman_B.gltf'];
    [[-W + 0.8, 1.4, 90]]
      .forEach(([x, z, rot], i) => P(men[i % 2], x, z, { rot }));
    P('holiday/snowball_cannon.gltf', W - 0.9, -D + 1.1, { rot: -120, scale: 0.8 });
    P('holiday/present_B_green.gltf', -W + 0.7, 5.8, { rot: 20 });
    P('holiday/present_A_red.gltf', -W + 0.8, 6.8, { rot: -15, scale: 0.8 });
  },
  // Pista de Esquí: telesilla con las sillas en marcha y la caseta.
  slopes(t) {
    const { P, add, light, rand, halfW: W, halfD: D, time } = t;
    const x = -W - 2.9, z0 = -10.2, z1 = D + 0.6, H = 4.3, o = new Obra();
    for (const z of [z0 + 1, z1 - 1]) {
      o.caja(x, -0.2, z, 0.34, H + 0.3, 0.34, PIEDRA);
      o.caja(x, H, z, 2.1, 0.2, 0.3, ROJO);
      monton(o, x, z, 0.8, 0.5, rand);
    }
    for (const s of [-0.9, 0.9]) o.caja(x + s, H - 0.06, (z0 + z1) / 2, 0.05, 0.05, z1 - z0, MADERA, MADERA, MADERA, NEGRO);
    add(o.malla(0, 0));
    add(cabana(3.4, 3, 1.9).malla(-W - 6.2, 1.5, 90));
    // Sillas: suben por un cable y bajan por el otro.
    const silla = new Obra();
    silla.caja(0, -1.3, 0, 0.07, 1.3, 0.07, MADERA, MADERA, MADERA, NEGRO);
    silla.caja(0, -1.75, 0, 0.55, 0.12, 0.85, ROJO);
    silla.caja(-0.27, -1.65, 0, 0.1, 0.55, 0.85, ROJO);
    silla.caja(0, -1.15, 0, 0.1, 0.07, 0.9, MADERA);
    for (const s of [-0.4, 0.4]) silla.caja(0, -1.65, s, 0.05, 0.55, 0.05, MADERA, MADERA, MADERA, NEGRO);
    const molde = silla.malla(0, 0), largo = z1 - z0;
    for (let i = 0; i < 8; i++) {
      const lado = i % 2 ? 1 : -1, fase = (Math.floor(i / 2) + (i % 2) * 0.5) / 4;
      const m = new THREE.Mesh(molde.geometry, molde.material);
      const mover = () => {
        const u = (fase + (time.value * 0.45) / largo) % 1;
        m.position.set(x + lado * 0.9, H, lado > 0 ? z0 + u * largo : z1 - u * largo);
      };
      mover();
      m.onBeforeRender = () => { mover(); m.updateMatrixWorld(); };
      m.rotation.y = lado > 0 ? 0 : Math.PI;
      m.castShadow = false; m.frustumCulled = false; m.userData.noMerge = true;
      add(m);
    }
    light(-W - 4, 1.7, 1.5, '#ffaa48', 8);
    light(x, 2.5, -6, '#ffd08a', 6);
    P('holiday/christmas_tree.gltf', -W + 1.4, -D + 0.8, { scale: 0.9 });
    P('holiday/lantern_decorated.gltf', -W + 0.7, 0);
    P('holiday/present_E_blue.gltf', -W + 0.7, 2, { rot: 25 });
    P('holiday/snowball_pile.gltf', -W + 0.8, D - 2);
  },
};

// ---------- Montaje alrededor de una sala ----------
function montar(t) {
  const { add, light, rand, halfW: W, halfD: D, tema } = t, puerta = 2;
  // Borde: hielo alto con carámbanos al norte y oeste, bordillo de nieve bajo al sur y este.
  const borde = new Obra();
  muroHielo(borde, -W - 0.3, -D - 0.3, -W - 0.3, D + 0.3, rand, { caras: 'x' });
  for (const s of [-1, 1]) {
    muroHielo(borde, s * (puerta + 0.45), -D - 0.3, s * (W + 0.3), -D - 0.3, rand, { caras: 'z' });
    muroHielo(borde, s * (puerta + 0.3), D + 0.25, s * (W + 0.3), D + 0.25, rand, { alto: 0.16, grueso: 0.26 });
  }
  muroHielo(borde, W + 0.25, -D - 0.3, W + 0.25, D + 0.3, rand, { alto: 0.16, grueso: 0.26 });
  // Nieve acumulada contra el muro, por dentro.
  for (let x = -W + 0.5; x < W - 0.4; x += 1.9) if (Math.abs(x) > puerta + 1) monton(borde, x + rand(), -D + 0.02, 0.45 + rand() * 0.25, 0.3 + rand() * 0.2, rand);
  for (let z = -D + 0.6; z < D - 0.5; z += 2.1) monton(borde, -W + 0.02, z + rand(), 0.45 + rand() * 0.25, 0.3 + rand() * 0.2, rand);
  for (const x of [-W + 3.4, W - 4.6]) { farol(borde, x, -D + 0.45); light(x, 1.7, -D + 0.9, '#ffb758', 8); }
  for (const z of [-D / 2, D / 2]) { farol(borde, -W + 0.45, z); light(-W + 0.9, 1.7, z, '#ffb758', 7); }
  add(borde.malla(0, 0));

  // Fondo al oeste: pinos y, detrás, las montañas.
  const fondo = new Obra();
  for (let z = -9.6; z < D + 1; z += 1.75) {
    pino(fondo, -W - 8.6 - rand() * 1.6, z + rand() * 0.6, 2.8 + rand() * 1.4, rand);
    if (rand() < 0.45) pino(fondo, -W - 11 - rand(), z + 0.8, 3.6 + rand(), rand);
  }
  for (const [x, z, r, h] of [[-14.5, -6.5, 4.6, 6.4], [-16.5, 0.5, 5.4, 8.6], [-13.5, 6, 3.8, 5.2]]) montana(fondo, -W + x, z, r, h, rand);
  add(fondo.malla(0, 0));

  // Banderines entre postes, sobre el muro del norte y del oeste.
  const g = t.guirnalda, H = 2.6, o = new Obra();
  const poste = (x, z) => o.caja(x, 0, z, 0.12, H, 0.12, MADERA, MADERA, MADERA, FINO);
  for (const xs of [[-W - 0.3, -W + 5, -puerta - 0.5], [puerta + 0.5, W - 5, W + 0.3]]) xs.forEach((x, i) => {
    poste(x, -D - 0.3);
    if (i) g.cuerda([xs[i - 1], H, -D - 0.3], [x, H, -D - 0.3], 0.5);
  });
  [-D - 0.3, -D / 3, D / 3, D + 0.3].forEach((z, i, zs) => {
    if (!i) return;
    poste(-W - 0.3, z);
    g.cuerda([-W - 0.3, H, zs[i - 1]], [-W - 0.3, H, z], 0.55);
  });
  add(o.malla(0, 0));

  PIEZAS[tema](t);
}

// ---------- Suelos ----------
const NIEVE_BASE = '#a6b8d6';
const ADOQUIN = ['#7d86a0', '#8b93ac', '#737c98', '#969db4'];

// Mancha de relieve (loma o hoyo) en el lienzo de alturas.
function loma(p, x, z, r, v, a) {
  const d = p.h.createRadialGradient(x, z, 0, x, z, r);
  d.addColorStop(0, `rgba(${v},${v},${v},${a})`); d.addColorStop(1, `rgba(${v},${v},${v},0)`);
  p.h.fillStyle = d; p.h.fillRect(x - r, z - r, 2 * r, 2 * r);
}
function ovalo(c, x, z, rx, rz, a, color) {
  c.fillStyle = color; c.beginPath(); c.ellipse(x, z, rx, rz, a, 0, TAU); c.fill();
}
// Nieve con relieve suave: lomas claras y sombras azules.
function nevar(p, x, z, w, d, base) {
  p.fondo(x, z, w, d, base);
  p.g.save(); p.g.beginPath(); p.g.rect(x, z, w, d); p.g.clip();
  p.h.save(); p.h.beginPath(); p.h.rect(x, z, w, d); p.h.clip();
  for (let i = 0; i < w * d * 0.28; i++) {
    const px = x + p.rand() * w, pz = z + p.rand() * d, r = 0.6 + p.rand() * 1.6, alta = p.rand() < 0.55;
    p.mancha(px, pz, r, alta ? '222,234,255' : '92,116,172', alta ? 0.3 : 0.26);
    loma(p, px, pz, r, alta ? 210 : 0, 0.45);
  }
  p.g.restore(); p.h.restore();
}
// Recorre una línea quebrada suavizada y llama a fn(x, z, ángulo, avance de 0 a 1) cada `paso`.
function recorrer(puntos, paso, fn) {
  const c = new THREE.CatmullRomCurve3(puntos.map(([x, z]) => new THREE.Vector3(x, 0, z))), n = Math.max(2, Math.round(c.getLength() / paso));
  for (let i = 0; i <= n; i++) { const q = c.getPointAt(i / n), d = c.getTangentAt(i / n); fn(q.x, q.z, Math.atan2(d.z, d.x), i / n, i); }
}
function pisada(p, x, z, ang, k = 1) {
  ovalo(p.g, x + 0.035, z + 0.035, 0.18 * k, 0.11 * k, ang, 'rgba(232,241,255,0.6)');
  ovalo(p.g, x, z, 0.16 * k, 0.095 * k, ang, 'rgba(62,82,140,0.5)');
  ovalo(p.g, x - Math.cos(ang) * 0.13 * k, z - Math.sin(ang) * 0.13 * k, 0.08 * k, 0.075 * k, ang, 'rgba(62,82,140,0.42)');
  ovalo(p.h, x, z, 0.17 * k, 0.1 * k, ang, 'rgba(0,0,0,0.65)');
}
// Rastro de pisadas por una serie de puntos. `k`: tamaño del pie.
function huellas(p, puntos, k = 1) {
  recorrer(puntos, 0.44 * k, (x, z, a, t, i) => {
    const q = (i % 2 ? 0.17 : -0.17) * k + (p.rand() - 0.5) * 0.05;
    pisada(p, x - Math.sin(a) * q, z + Math.cos(a) * q, a + (i % 2 ? 0.15 : -0.15), k);
  });
}
// Rastro de un animalillo: dos patas atrás y dos delante, a saltos.
function patitas(p, puntos) {
  recorrer(puntos, 0.62, (x, z, a) => {
    for (const [d, q, r] of [[0.16, 0.08, 0.06], [0.16, -0.08, 0.06], [-0.06, 0.035, 0.042], [-0.14, -0.035, 0.042]]) ovalo(p.g, x + Math.cos(a) * d - Math.sin(a) * q, z + Math.sin(a) * d + Math.cos(a) * q, r * 1.3, r, a, 'rgba(62,82,140,0.5)');
  });
}
// Paso de nieve apretada: más oscura y hundida, con el borde levantado y desigual y muchas pisadas.
function compacta(p, puntos, ancho, pies = 5) {
  recorrer(puntos, 0.3, (x, z) => { p.mancha(x, z, ancho * 0.95, '104,126,180', 0.11); loma(p, x, z, ancho * 0.8, 0, 0.12); });
  recorrer(puntos, 0.4, (x, z, a) => { for (let i = 0; i < pies / 2.5; i++) { const q = (p.rand() - 0.5) * ancho * 0.85; pisada(p, x - Math.sin(a) * q + p.rand() * 0.3, z + Math.cos(a) * q, a + (p.rand() < 0.35 ? Math.PI : 0) + (p.rand() - 0.5) * 0.7, 0.8 + p.rand() * 0.25); } });
}
// Dos surcos paralelos (trineo o esquís). `pierde`: a partir de qué punto se los va tragando la nieve.
function surcos(p, puntos, sep, grueso, pierde = 2) {
  for (const s of [-sep / 2, sep / 2]) for (const [c, rgb, a0, o, w] of [[p.g, '232,242,255', 0.65, grueso * 0.45, 1.15], [p.g, '58,80,140', 0.55, 0, 1], [p.h, '0,0,0', 0.7, 0, 1.15]]) {
    let antes = null;
    recorrer(puntos, 0.16, (x, z, a, t) => {
      const q = [x - Math.sin(a) * s + o, z + Math.cos(a) * s + o], k = t < pierde ? 1 : Math.max(0, 1 - (t - pierde) / 0.16);
      if (antes && k > 0) { c.strokeStyle = `rgba(${rgb},${a0 * k})`; c.lineWidth = grueso * w; c.lineCap = 'butt'; c.beginPath(); c.moveTo(...antes); c.lineTo(...q); c.stroke(); }
      antes = q;
    });
  }
}
// Nieve recién acumulada: loma clara que se funde con el suelo y su sombra azul al lado contrario de la luz.
function acumulada(p, x, z, rx, rz, ang = 0) {
  const loma = (c, u, v, k, rgb, a) => {
    c.save(); c.translate(u, v); c.rotate(ang); c.scale(rx * k, rz * k);
    const d = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    d.addColorStop(0, `rgba(${rgb},${a})`); d.addColorStop(0.55, `rgba(${rgb},${a * 0.75})`); d.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = d; c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.fill(); c.restore();
  };
  loma(p.g, x + 0.16, z + 0.16, 1.35, '64,86,150', 0.3);
  for (const [u, v, k] of [[0, 0, 1.15], [rx * 0.5 * Math.cos(ang), rx * 0.5 * Math.sin(ang), 0.7], [-rx * 0.45 * Math.cos(ang), -rx * 0.45 * Math.sin(ang) - rz * 0.15, 0.75]]) { loma(p.g, x + u, z + v, k, '214,227,250', 0.55); loma(p.h, x + u, z + v, k, '205,205,205', 0.6); }
}
// Destello de cuatro puntas.
function destello(p, x, z, r) {
  p.g.fillStyle = 'rgba(244,250,255,0.9)'; p.g.beginPath();
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, q = i % 2 ? r * 0.22 : r; p.g.lineTo(x + Math.cos(a) * q, z + Math.sin(a) * q); }
  p.g.fill();
}
// Placa de hielo suelta: contorno a esquinas, vetas claras, una grieta y algún destello.
function placa(p, x, z, r) {
  const { g, h } = p, n = 9, pts = Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, q = r * (0.72 + p.rand() * 0.42); return [x + Math.cos(a) * q * 1.25, z + Math.sin(a) * q * 0.85]; });
  const forma = (c) => { c.beginPath(); c.moveTo((pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2); pts.forEach((q, i) => { const s = pts[(i + 1) % n]; c.quadraticCurveTo(...q, (q[0] + s[0]) / 2, (q[1] + s[1]) / 2); }); c.closePath(); };
  p.mancha(x, z, r * 1.9, '96,150,214', 0.32);
  forma(g); g.fillStyle = 'rgba(112,162,212,0.85)'; g.fill(); g.strokeStyle = 'rgba(222,240,255,0.75)'; g.lineWidth = 0.07; g.stroke();
  forma(h); h.fillStyle = '#404040'; h.fill();
  g.save(); forma(g); g.clip(); g.lineCap = 'round';
  for (let i = 0; i < 4; i++) { const q = x - r + p.rand() * 2 * r, v = z - r * 0.6 + p.rand() * r; g.strokeStyle = i % 2 ? 'rgba(226,244,255,0.5)' : 'rgba(58,104,172,0.3)'; g.lineWidth = 0.08 + p.rand() * 0.12; g.beginPath(); g.moveTo(q, v + 0.35); g.lineTo(q + 0.55, v - 0.2); g.stroke(); }
  g.restore(); destello(p, x + r * 0.5, z - r * 0.3, 0.13);
}
// Piedra que asoma, con su corona de nieve.
function asoma(p, x, z, r) {
  p.mancha(x, z, r * 2.2, '80,100,150', 0.3);
  p.piedra((c, m) => c.ellipse(x, z, r - m, r * 0.72 - m * 0.7, 0.4, 0, TAU), p.pick(ADOQUIN));
  ovalo(p.g, x - r * 0.2, z - r * 0.28, r * 0.62, r * 0.34, 0.4, '#cfdcf2');
}

const SUELOS = {
  // Paso Helado: lago en el centro con grietas y vetas, y orilla de nieve con piedras.
  snowfield(p, W, D) {
    const RX = 7, RZ = 4.7, { g, h } = p;
    const forma = (c, k) => {
      c.beginPath();
      for (let i = 0; i <= 60; i++) {
        const a = (i / 60) * TAU, q = k * (1 + 0.06 * Math.sin(a * 3 + 1) + 0.035 * Math.sin(a * 7));
        c.lineTo(Math.cos(a) * RX * q, Math.sin(a) * RZ * q);
      }
    };
    forma(g, 1.1); g.fillStyle = 'rgba(218,232,255,0.75)'; g.fill();
    forma(h, 1.1); h.fillStyle = '#b0b0b0'; h.fill();
    const d = g.createRadialGradient(0, 0, 0.5, 0, 0, RX);
    d.addColorStop(0, '#5f88b8'); d.addColorStop(0.6, '#729dc8'); d.addColorStop(1, '#93b9da');
    forma(g, 1); g.fillStyle = d; g.fill();
    g.strokeStyle = 'rgba(52,78,128,0.5)'; g.lineWidth = 0.09; g.stroke();
    forma(h, 1); h.fillStyle = '#505050'; h.fill();
    g.save(); forma(g, 0.98); g.clip();
    g.lineCap = 'round';
    for (let i = 0; i < 26; i++) {   // vetas azules y brillos del hielo
      const x = (p.rand() * 2 - 1) * RX, z = (p.rand() * 2 - 1) * RZ, brillo = i % 3 === 0;
      g.strokeStyle = brillo ? 'rgba(215,240,255,0.22)' : 'rgba(46,86,150,0.24)';
      g.lineWidth = brillo ? 0.18 : 0.3 + p.rand() * 0.35;
      g.beginPath(); g.moveTo(x, z); g.quadraticCurveTo(x + 0.9, z - 0.5 - p.rand(), x + 1.8 + p.rand(), z - 1.2); g.stroke();
    }
    for (const [x0, z0] of [[-4, -1.5], [3.5, 2], [1, -2.8], [-2, 2.6], [5, -1]]) {   // grietas
      for (let r = 0; r < 3; r++) {
        let x = x0, z = z0, a = r * 2.1 + p.rand();
        g.beginPath(); g.moveTo(x, z);
        for (let i = 0; i < 5; i++) { a += (p.rand() - 0.5) * 1.3; x += Math.cos(a) * 0.42; z += Math.sin(a) * 0.42; g.lineTo(x, z); }
        g.strokeStyle = 'rgba(208,234,255,0.6)'; g.lineWidth = 0.035; g.stroke();
      }
    }
    g.restore();
    // Placas: trozos más claros y más oscuros, como si se hubiera partido y vuelto a helar.
    g.save(); forma(g, 0.98); g.clip();
    for (const [x, z, q, c] of [[-3.4, 0.6, 1.5, '178,214,240'], [2.2, -2, 1.7, '178,214,240'], [4.6, 1.2, 1.3, '40,78,146'], [-0.6, 3, 1.4, '40,78,146'], [-5.2, -1.6, 1.2, '40,78,146'], [0.6, 0.4, 1.2, '178,214,240']]) {
      g.fillStyle = `rgba(${c},0.17)`; g.strokeStyle = 'rgba(214,238,255,0.4)'; g.lineWidth = 0.04; g.beginPath();
      for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + p.rand() * 0.6, v = q * (0.75 + p.rand() * 0.5); g.lineTo(x + Math.cos(a) * v * 1.3, z + Math.sin(a) * v * 0.8); }
      g.closePath(); g.fill(); g.stroke();
    }
    g.restore();
    for (const [x, z, k] of [[-4.6, -2.2, 0.22], [2.8, 1.4, 0.26], [-1.2, -3, 0.18], [5.4, -0.6, 0.2], [0.4, 3.4, 0.2]]) destello(p, x, z, k);
    // La nieve se mete en el lago y rompe la orilla.
    for (let i = 0; i < 17; i++) {
      const a = (i / 17) * TAU + p.rand() * 0.25, q = 1.03 + p.rand() * 0.1;
      acumulada(p, Math.cos(a) * RX * q, Math.sin(a) * RZ * q, 0.7 + p.rand() * 0.8, 0.35 + p.rand() * 0.4, Math.atan2(Math.cos(a) * RZ, -Math.sin(a) * RX));
    }
    for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU + p.rand() * 0.25, q = 1.15 + p.rand() * 0.08; if (i % 4 !== 1 && Math.abs(Math.cos(a)) > 0.24) asoma(p, Math.cos(a) * RX * q, Math.sin(a) * RZ * q, 0.18 + p.rand() * 0.2); }
    // Se rodea el lago por el oeste; un trineo pasó por el este.
    compacta(p, [[0, D + 0.4], [-2.4, 6.3], [-6.6, 4.9], [-8.9, 1], [-7.6, -4], [-3.2, -6.2], [0, -D - 0.4]], 1.5, 4);
    surcos(p, [[1, D + 0.3], [5.2, 6.2], [8.8, 3.6], [9.4, 0.4], [12.4, -0.6]], 0.68, 0.12);
    huellas(p, [[1.6, D], [5.6, 5.6], [8.4, 2.6], [8.7, -1.6], [6.2, -5], [1.2, -7]]);
    patitas(p, [[-11.4, -2], [-9.6, -4.6], [-10.2, -6.8]]); patitas(p, [[11.6, 5.8], [8, 6.6], [6.8, 7.8]]);
    placa(p, 10.2, 5.7, 0.8); placa(p, -10.3, 6.4, 0.75); placa(p, 9.6, -5, 0.7);
  },
  // Aldea: camino redondo de adoquines nevados y un gran copo pintado.
  snowmen(p, W, D) {
    const { g } = p;
    for (const z of [-D, 4.7]) p.hiladas(-1.4, z, 2.8, D - 4.7, ADOQUIN, { alto: 0.46, largo: 0.62 });
    for (let r = 3.4; r < 4.8; r += 0.46) {
      const n = Math.round((TAU * r) / 0.66), o = p.rand();
      for (let j = 0; j < n; j++) p.arco(0, 0, r, r + 0.42, ((j + o) / n) * TAU + 0.012, ((j + o + 1) / n) * TAU - 0.012, p.pick(ADOQUIN));
    }
    for (let i = 0; i < 70; i++) {   // nieve posada en el camino
      const a = p.rand() * TAU, r = 3.3 + p.rand() * 1.7;
      p.mancha(Math.cos(a) * r, Math.sin(a) * r, 0.25 + p.rand() * 0.4, '226,236,255', 0.55);
    }
    ovalo(g, 0, 0, 3.15, 3.15, 0, '#8098c4');
    g.strokeStyle = '#d3e2fa'; g.lineCap = 'round';
    g.lineWidth = 0.12; g.beginPath(); g.arc(0, 0, 2.95, 0, TAU); g.stroke();
    const trazo = (x0, z0, x1, z1, w) => { g.lineWidth = w; g.beginPath(); g.moveTo(x0, z0); g.lineTo(x1, z1); g.stroke(); };
    for (let i = 0; i < 6; i++) {
      g.save(); g.rotate((i / 6) * TAU);
      trazo(0, 0, 2.6, 0, 0.2);
      for (const [x, l] of [[1, 0.7], [1.75, 0.55]]) for (const s of [-1, 1]) trazo(x, 0, x + l * 0.6, s * l * 0.8, 0.13);
      ovalo(g, 2.6, 0, 0.16, 0.16, 0, '#d3e2fa');
      g.restore();
    }
    ovalo(g, 0, 0, 0.42, 0.42, 0, '#d3e2fa');
    // La plaza está medio tapada: la nieve entra a lenguas y borra trozos de adoquín.
    for (const [a, q] of [[0.5, 4.7], [1.15, 4.9], [2.3, 4.7], [3.05, 4.9], [3.9, 4.8], [5.3, 4.8], [5.9, 4.7]]) acumulada(p, Math.cos(a) * q, Math.sin(a) * q, 1 + p.rand() * 0.6, 0.45 + p.rand() * 0.25, a + Math.PI / 2);
    for (const [x, z] of [[-1.5, 6.4], [1.6, 5.4], [1.5, -6.9], [-1.6, -5.6]]) acumulada(p, x, z, 0.35, 0.8);
    // De la plaza a las casas, al puesto y al banco; y las vueltas de hacer rodar una bola de nieve.
    compacta(p, [[-4.6, 0.6], [-7.5, 0.2], [-10.8, -0.4]], 1.3, 4); compacta(p, [[3.4, -3.4], [5.2, -5.2], [6.2, -7.2]], 1.2, 4);
    huellas(p, [[-3.6, -3.4], [-6, -4.6], [-7.2, -6.9]]); huellas(p, [[4.8, 1.6], [8, 2.6], [11.6, 2.2]]);
    huellas(p, [[-11, 5.6], [-7.6, 6.6], [-4, 5.2]], 0.72); huellas(p, [[-10.6, 4.6], [-7, 5.6], [-4.4, 3.4]], 0.72);
    for (const pts of [[[9.8, 6.6], [6.6, 5.2], [7.4, 3.4], [10.2, 4.2]], [[-9.8, -2.6], [-7.6, -2.4], [-6.8, -3.6]]]) { recorrer(pts, 0.14, (x, z, a, t) => { ovalo(p.g, x, z, 0.16, 0.2 + t * 0.2, a, 'rgba(86,108,164,0.12)'); ovalo(p.h, x, z, 0.16, 0.2 + t * 0.2, a, 'rgba(0,0,0,0.2)'); }); }
    patitas(p, [[11.6, -5.4], [8.6, -3.6], [8.8, -1], [11.8, 0.4]]);
    for (const [x, z, a, b] of [[-8.4, 3, 1.3, 0.5], [9.2, -5.6, 1.1, 0.5], [4.4, 6.9, 1.4, 0.45], [-5, 7.2, 1.2, 0.4]]) acumulada(p, x, z, a, b * 1.4, p.rand());
    placa(p, 9.4, 0.5, 0.65); placa(p, -9.2, -5.6, 0.6);
    for (const [x, z] of [[8.8, -4.2], [-6.4, 3.4], [6.2, 6.8]]) asoma(p, x, z, 0.28);
  },
  // Pista de Esquí: franjas de nieve pisada, huellas de esquís en curvas y banderines pintados.
  slopes(p, W, D) {
    const { g, h } = p;
    for (let x = -W, n = 0; x < W; x += 1.6, n++) {
      if (n % 2) continue;
      g.fillStyle = 'rgba(96,122,178,0.16)'; g.fillRect(x, -D, 1.6, 2 * D);
      for (let q = x + 0.2; q < x + 1.6; q += 0.3) { g.fillStyle = 'rgba(225,236,255,0.2)'; g.fillRect(q, -D, 0.1, 2 * D); h.fillStyle = 'rgba(0,0,0,0.3)'; h.fillRect(q, -D, 0.1, 2 * D); }
    }
    // Bajadas: se cruzan en el centro, y dos se pierden bajo la nieve caída después.
    const S = 0.34, G = 0.1;
    surcos(p, [[-9.4, -D - 0.2], [-8.2, -4.6], [-4.2, -2], [-5.4, 1.4], [-9, 3.8], [-6.8, D + 0.2]], S, G);
    surcos(p, [[-3.4, -D - 0.2], [-5.6, -4.8], [-1.6, -1.4], [3.4, 0.6], [1.8, 4], [4.4, D + 0.2]], S, G);
    surcos(p, [[4.6, -D - 0.2], [6.8, -5], [2.6, -2.2], [-1.4, 1.2], [-0.6, 4.6], [-3.6, D + 0.2]], S, G);
    surcos(p, [[10, -D - 0.2], [8, -4.4], [9.8, -1], [6.2, 2.2], [7.8, 5]], S, G, 0.72);
    surcos(p, [[-11.6, -5.8], [-8.6, -6.4], [-3.2, -5.6], [1.2, -5.4]], S, G, 0.6);
    // Derrapes: nieve barrida por fuera de las curvas.
    for (const [x, z, a] of [[-5.3, 1.2, 0.2], [3.2, 1.4, 0], [6.3, -4.6, -0.5], [-8.4, 3.4, 2.2], [9.2, -1.6, 0.3]]) for (let i = 0; i < 4; i++) { g.strokeStyle = i % 2 ? 'rgba(232,242,255,0.3)' : 'rgba(66,88,148,0.16)'; g.lineWidth = 0.14; g.beginPath(); g.arc(x, z, 0.7 + i * 0.2, a + i * 0.12, a + 1.3 - i * 0.1); g.stroke(); }
    for (const [x, z, a, b, q] of [[7.9, 5.6, 1.9, 0.75, 0.2], [0.4, -5.3, 1.6, 0.6, 0.1], [-11, 0.6, 0.9, 0.5, 1.2], [4.8, 3.4, 1.1, 0.4, 0.5], [-2.6, 6.6, 1.2, 0.45, 0], [10.9, 2.6, 0.8, 0.5, 1.4]]) acumulada(p, x, z, a, b, q);
    huellas(p, [[-11.4, 2.4], [-9.8, 5], [-10.4, 7.6]]); huellas(p, [[1, D], [1.4, 6], [0.2, 2.8]]);
    placa(p, -10.2, -3, 0.7); placa(p, 3.2, 6.6, 0.75); placa(p, 0.6, -3.4, 0.55);
    for (const [x, z] of [[-10.6, 0], [7, -6.6], [-5.6, 6.6]]) asoma(p, x, z, 0.3);
  },
};

export const NIEVE = {
  // Terreno del este (y del sur, si detrás no hay otra sala nevada): nieve lisa con lomas y rastros, en vez del suelo de fuera.
  fuera(p) {
    const w = p.x1 - p.x0, d = p.z1 - p.z0;
    nevar(p, p.x0, p.z0, w, d, '#8fa3c6');
    for (let i = 0; i < (w * d) / 15; i++) acumulada(p, p.x0 + p.rand() * w, p.z0 + p.rand() * d, 0.9 + p.rand() * 1.1, 0.7 + p.rand() * 0.6, p.rand() * 3);
    if (d > w) { surcos(p, [[p.x0 + 0.1, p.z1 - 9.9], [p.x0 + 2, p.z1 - 9.6], [p.x0 + 3.4, p.z1 - 9.2]], 0.68, 0.12); huellas(p, [[p.x0 + 1, p.z1], [p.x0 + 2.4, p.z1 - 5], [p.x0 + 1.6, p.z1 - 12], [p.x0 + 3, p.z0]]); patitas(p, [[p.x1, p.z1 - 4], [p.x0 + 4.4, p.z1 - 6], [p.x0 + 5, p.z1 - 13]]); }
    // El borde se deshace por los cuatro lados menos el que toca la sala.
    p.deshilachar(p.x1, p.z0, p.z1, 1.6);
  },
  // Fuera de la sala y en el pasillo: nieve más en sombra, para que se lea dónde acaba la sala.
  calle(p, x, z, w, d) {
    nevar(p, x, z, w, d, '#8fa3c6');
    for (let i = 0; i < (w * d) / 22; i++) asoma(p, x + 0.4 + p.rand() * Math.max(0, w - 0.8), z + 0.4 + p.rand() * Math.max(0, d - 0.8), 0.14 + p.rand() * 0.18);
  },
  pintar(p, W, D, tema) {
    nevar(p, -W, -D, 2 * W, 2 * D, NIEVE_BASE);
    SUELOS[tema](p, W, D);
    // Sombra azul al pie de los muros y algún destello.
    for (let i = 0; i < 44; i++) {
      const norte = p.rand() < 0.5, t = p.rand() * 2 - 1;
      p.mancha(norte ? t * W : -W + p.rand() * 0.5, norte ? -D + p.rand() * 0.5 : t * D, 0.6 + p.rand() * 0.8, '58,72,130', 0.3);
    }
    // La nieve se amontona en los cuatro bordes, a trozos: así el recinto no acaba en línea recta.
    for (let i = 0; i < 30; i++) {
      const lado = i % 4, t = p.rand() * 2 - 1, u = 0.7 + p.rand() * 0.9, v = 0.25 + p.rand() * 0.3;
      if (lado < 2 && Math.abs(t * W) < 2.8) continue;
      if (lado < 2) acumulada(p, t * W, lado ? D - 0.05 : -D + 0.3, u, v); else acumulada(p, lado === 2 ? W - 0.05 : -W + 0.3, t * D, v, u);
    }
    for (let i = 0; i < 16; i++) destello(p, (p.rand() * 2 - 1) * W, (p.rand() * 2 - 1) * D, 0.08 + p.rand() * 0.07);
    p.sueltos(130, ['#dbe8ff', '#c4d6f8', '#ffe9c4'], 0.07, (x, z) => Math.abs(x) < W && Math.abs(z) < D);
  },
  montar,
};
