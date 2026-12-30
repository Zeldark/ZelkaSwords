// Decorado de «El Pueblo en Fiestas»: casas de entramado, puestos, fuente y banderines, hechos con cajas
// y una sola imagen pintada (atlas) para todo. Va fuera de la sala: el servidor no lo conoce y no estorba.
import * as THREE from 'three';
import { canvasTexture, LIENZO } from './lienzo.js';
import { Piezas } from './obra.js';
import { TAU } from './suelos.js';
import { ROOM_SPACING } from '/shared/config.js';

// ---------- Imagen con todas las fachadas, tejados y maderas ----------
const CELDA = 256, COLS = 5, FILAS = 4;
const CAL = ['#ead6ae', '#d99a78', '#b7c4a2', '#dcb869'];       // paredes
const POSTIGO = ['#3f7f7a', '#476a9a', '#8c3f3a', '#4d7a48'];   // contraventanas
const VIGA = '#5d3a28';
const C = { baja: 0, piso: 1, lado: 2, varios: 3 };   // filas del atlas

let material = null;
export function materialPueblo() {
  if (material) return material;
  const lienzo = () => { const c = document.createElement('canvas'); c.width = CELDA * COLS; c.height = CELDA * FILAS; return c.getContext('2d', LIENZO); };
  const g = lienzo(), e = lienzo();   // color y luz propia (ventanas encendidas)
  e.fillStyle = '#000'; e.fillRect(0, 0, e.canvas.width, e.canvas.height);
  let s = 5;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const en = (col, fila, fn) => {
    for (const c of [g, e]) { c.save(); c.beginPath(); c.rect(col * CELDA, fila * CELDA, CELDA, CELDA); c.clip(); c.translate(col * CELDA, fila * CELDA); }
    fn(); g.restore(); e.restore();
  };
  const caja = (x, y, w, h, color) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
  const viga = (x0, y0, x1, y1, w = 15) => {
    for (const [o, color] of [[3, 'rgba(30,16,14,0.35)'], [0, VIGA]]) {
      g.strokeStyle = color; g.lineWidth = w; g.beginPath(); g.moveTo(x0 + o, y0 + o); g.lineTo(x1 + o, y1 + o); g.stroke();
    }
    g.strokeStyle = 'rgba(255,214,170,0.18)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0 - 4, y0 - 4); g.lineTo(x1 - 4, y1 - 4); g.stroke();
  };
  const pared = (color) => {
    caja(0, 0, CELDA, CELDA, color);
    for (let i = 0; i < 70; i++) {
      g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(80,40,30,0.06)';
      g.beginPath(); g.ellipse(rnd() * CELDA, rnd() * CELDA, 6 + rnd() * 26, 3 + rnd() * 10, rnd() * 3, 0, 7); g.fill();
    }
  };
  const piedras = (y0, y1) => {
    caja(0, y0, CELDA, y1 - y0, '#4d4543');
    for (let y = y0, n = 0; y < y1; y += 21, n++) {
      for (let x = n % 2 ? -22 : 0; x < CELDA;) {
        const w = 30 + rnd() * 24, v = 118 + rnd() * 34;
        g.fillStyle = `rgb(${v},${v * 0.93},${v * 0.86})`; g.beginPath(); g.roundRect(x + 2, y + 2, w - 4, 17, 5); g.fill();
        g.fillStyle = 'rgba(255,245,225,0.2)'; g.fillRect(x + 6, y + 4, w - 13, 3);
        x += w;
      }
    }
  };
  const ventana = (x, y, w, h, postigo, luz = true) => {
    if (postigo) {
      for (const px of [x - w * 0.46 - 5, x + w + 5]) {
        caja(px, y - 2, w * 0.46, h + 4, postigo);
        for (let q = y + 5; q < y + h - 3; q += 9) caja(px + 3, q, w * 0.46 - 6, 3, 'rgba(0,0,0,0.22)');
      }
    }
    caja(x - 6, y - 6, w + 12, h + 12, VIGA);
    caja(x, y, w, h, luz ? '#ffd27a' : '#3b4a66');
    if (luz) {
      const d = e.createRadialGradient(x + w / 2, y + h * 0.6, 2, x + w / 2, y + h * 0.6, h * 0.8);
      d.addColorStop(0, '#ffc860'); d.addColorStop(1, '#d9721e');
      e.fillStyle = d; e.fillRect(x, y, w, h);
    }
    for (const c of [g, e]) { c.fillStyle = c === g ? VIGA : '#000'; c.fillRect(x + w / 2 - 2.5, y, 5, h); c.fillRect(x, y + h / 2 - 2.5, w, 5); }
  };
  const flores = (x, y, w) => {
    caja(x, y, w, 12, '#7a4c31');
    for (let i = 0; i < w / 4; i++) {
      g.fillStyle = i % 3 ? '#4f8440' : ['#e4574c', '#f4c04e', '#f3ecd9'][Math.floor(rnd() * 3)];
      g.beginPath(); g.arc(x + rnd() * w, y - 1 - rnd() * 9, 4.5, 0, 7); g.fill();
    }
  };
  const puerta = (x, y, w, h, color) => {
    caja(x - 9, y - 9, w + 18, h + 12, VIGA); caja(x, y, w, h, color);
    for (let q = x + 10; q < x + w; q += 13) caja(q, y, 2, h, 'rgba(0,0,0,0.25)');
    for (const q of [y + 14, y + h - 26]) caja(x, q, w, 6, '#3a3336');
    g.fillStyle = '#f0c45a'; g.beginPath(); g.arc(x + w - 11, y + h * 0.55, 5, 0, 7); g.fill();
  };
  for (let i = 0; i < 4; i++) {
    en(i, C.baja, () => {
      pared(CAL[i]); piedras(196, 256);
      viga(7, 0, 7, 256); viga(249, 0, 249, 256); viga(0, 8, 256, 8, 18);
      if (i === 3) { puerta(78, 74, 100, 182, '#7d4a30'); caja(126, 74, 5, 182, '#3a2620'); ventana(24, 92, 32, 46); ventana(200, 92, 32, 46); }
      else if (i === 2) { puerta(26, 92, 62, 164, POSTIGO[2]); ventana(118, 78, 112, 84); flores(112, 172, 124); }
      else { puerta(i ? 168 : 30, 92, 60, 164, POSTIGO[i]); ventana(i ? 56 : 152, 88, 48, 64, POSTIGO[i]); flores(i ? 46 : 142, 164, 68); }
    });
    en(i, C.piso, () => {
      pared(CAL[i]);
      viga(7, 0, 7, 256); viga(249, 0, 249, 256); viga(0, 8, 256, 8, 18); viga(0, 246, 256, 246, 20);
      viga(128, 0, 128, 256, 13); viga(14, 236, 60, 176, 11); viga(242, 236, 196, 176, 11);
      ventana(46, 66, 44, 66, POSTIGO[i], i !== 1); ventana(166, 66, 44, 66, POSTIGO[i], i !== 2);
      flores(36, 146, 64); flores(156, 146, 64);
    });
    en(i, C.lado, () => {
      pared(CAL[i]);
      viga(7, 0, 7, 256); viga(249, 0, 249, 256); viga(0, 8, 256, 8, 16); viga(0, 246, 256, 246, 18);
      viga(10, 240, 246, 14, 12); viga(246, 240, 10, 14, 12);
    });
  }
  const tejas = (a, b) => {
    caja(0, 0, CELDA, CELDA, b);
    for (let y = -10, n = 0; y < CELDA; y += 23, n++) {
      for (let x = n % 2 ? -16 : 0; x < CELDA; x += 32) {
        g.fillStyle = 'rgba(30,10,20,0.4)'; g.beginPath(); g.roundRect(x + 1, y + 3, 31, 34, 13); g.fill();
        g.fillStyle = rnd() < 0.22 ? b : a; g.beginPath(); g.roundRect(x + 1, y, 30, 33, 13); g.fill();
        g.fillStyle = 'rgba(255,230,200,0.16)'; g.fillRect(x + 7, y + 15, 5, 13);
      }
    }
  };
  en(0, C.varios, () => tejas('#b9503c', '#98402f'));
  en(1, C.varios, () => tejas('#56708f', '#465b78'));
  en(2, C.varios, () => piedras(0, 256));
  en(3, C.varios, () => {
    for (let x = 0; x < CELDA; x += 42.7) {
      const v = rnd() * 22; caja(x, 0, 41, CELDA, `rgb(${132 + v},${86 + v},${56 + v * 0.7})`); caja(x + 40, 0, 3, CELDA, '#4a2c1e');
      g.strokeStyle = 'rgba(60,30,18,0.35)'; g.lineWidth = 2;
      for (const q of [11, 24]) { g.beginPath(); for (let y = 0; y <= CELDA; y += 16) g.lineTo(x + q + Math.sin(y * 0.05 + x) * 3, y); g.stroke(); }
    }
  });
  // Toldos de rayas (columna 4).
  [['#d8493e', '#f4ead4'], ['#3f7fa0', '#f4ead4'], ['#e0a33a', '#f7eed8'], ['#4e8a55', '#f4ead4']].forEach(([a, b], f) => en(4, f, () => {
    for (let i = 0; i < 8; i++) caja(i * 32, 0, 32, CELDA, i % 2 ? b : a);
    const d = g.createLinearGradient(0, 0, 0, CELDA); d.addColorStop(0, 'rgba(255,255,255,0.12)'); d.addColorStop(1, 'rgba(60,20,30,0.25)');
    g.fillStyle = d; g.fillRect(0, 0, CELDA, CELDA);
  }));
  const map = canvasTexture(g.canvas, true), emissiveMap = canvasTexture(e.canvas, true);
  map.anisotropy = 4;
  material = new THREE.MeshStandardMaterial({ map, emissiveMap, emissive: '#ffffff', emissiveIntensity: 1.1, roughness: 0.9 });
  return material;
}

// ---------- Piezas ----------
class Obra extends Piezas { constructor() { super(materialPueblo, COLS, FILAS, CELDA); } }
const PIEDRA = [2, C.varios], MADERA = [3, C.varios], FINO = [0, 0, 0.16, 1];

// Casa de dos plantas; la de arriba vuela un poco sobre la calle. La fachada mira a +z.
export function casa({ w = 4, d = 3.4, color = 0, tejado = 0, planta = 2, piso = 1.9, alero = false }) {
  const o = new Obra(), lado = [color, C.lado], teja = [tejado, C.varios];
  o.caja(0, 0, 0, w, planta, d, [color, C.baja], lado);
  const W = w + 0.3, z1 = d / 2 + 0.3, z0 = -d / 2, y0 = planta, y1 = planta + piso;
  o.caja(0, y0, 0.15, W, piso, d + 0.3, [color, C.piso], lado);
  const alto = alero ? 1.5 : W * 0.46, v = 0.3;
  if (alero) {   // tejado a dos aguas con la caída hacia la calle
    const zm = (z0 + z1) / 2, x = W / 2, pend = alto / (z1 - zm);
    o.cara([-x - v, y1 - v * pend, z1 + v], [x + v, y1 - v * pend, z1 + v], [x + v, y1 + alto, zm], [-x - v, y1 + alto, zm], teja);
    o.cara([x + v, y1 - v * pend, z0 - v], [-x - v, y1 - v * pend, z0 - v], [-x - v, y1 + alto, zm], [x + v, y1 + alto, zm], teja);
    o.pico([-x, y1, z0], [-x, y1, z1], [-x, y1 + alto, zm], lado);
    o.pico([x, y1, z1], [x, y1, z0], [x, y1 + alto, zm], lado);
  } else {       // pico hacia la calle
    const x = W / 2, pend = alto / x;
    o.pico([-x, y1, z1], [x, y1, z1], [0, y1 + alto, z1], lado);
    o.cara([x + v, y1 - v * pend, z1 + v], [x + v, y1 - v * pend, z0 - v], [0, y1 + alto, z0 - v], [0, y1 + alto, z1 + v], teja);
    o.cara([-x - v, y1 - v * pend, z0 - v], [-x - v, y1 - v * pend, z1 + v], [0, y1 + alto, z1 + v], [0, y1 + alto, z0 - v], teja);
    // Tabla del borde del tejado.
    for (const s of [-1, 1]) {
      const a = [s * (x + v), y1 - v * pend - 0.16, z1 + v], b = [0, y1 + alto - 0.18, z1 + v], c = [0, y1 + alto, z1 + v], q = [s * (x + v), y1 - v * pend, z1 + v];
      if (s < 0) o.cara(a, b, c, q, MADERA, FINO); else o.cara(b, a, q, c, MADERA, FINO);
    }
  }
  o.caja(W * 0.27, y1 + 0.2, -0.5, 0.55, alto + 0.35, 0.55, PIEDRA, PIEDRA, PIEDRA, [0, 0, 0.4, 0.8]);   // chimenea
  return o;
}

// Puesto de mercado con toldo de rayas y mostrador. Mira a +z.
export function puesto(toldo = 0, w = 2.4) {
  const o = new Obra(), T = [4, toldo], x = w / 2;
  o.caja(0, 0, 0.35, w, 0.72, 0.6, MADERA);
  o.caja(0, 0.72, 0.35, w + 0.15, 0.08, 0.75, MADERA, MADERA, MADERA, [0, 0, 1, 0.3]);
  for (const px of [-x, x]) { o.caja(px, 0, 0.75, 0.11, 1.55, 0.11, MADERA, MADERA, MADERA, FINO); o.caja(px, 0, -0.6, 0.11, 2, 0.11, MADERA, MADERA, MADERA, FINO); }
  const X = x + 0.2;
  o.cara([-X, 1.5, 1.05], [X, 1.5, 1.05], [X, 2.1, -0.75], [-X, 2.1, -0.75], T);
  o.cara([-X, 1.25, 1.06], [X, 1.25, 1.06], [X, 1.5, 1.05], [-X, 1.5, 1.05], T, [0, 0, 1, 0.2]);   // el faldón
  o.cara([-X, 1.25, -0.75], [-X, 1.25, 1.05], [-X, 1.5, 1.05], [-X, 2.1, -0.75], T, [0, 0, 0.12, 0.3]);
  return o;
}

// Murete de piedra con remate: el borde de la sala. De (x0, z0) a (x1, z1), siempre recto.
export function murete(x0, z0, x1, z1, alto = 0.55, grueso = 0.4) {
  const o = new Obra(), enX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
  const largo = enX ? Math.abs(x1 - x0) : Math.abs(z1 - z0), n = Math.max(1, Math.round(largo / 2));
  for (let i = 0; i < n; i++) {
    const t = ((i + 0.5) / n), x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, l = largo / n;
    o.caja(x, -0.3, z, enX ? l : grueso, alto + 0.2, enX ? grueso : l, PIEDRA, PIEDRA, PIEDRA, [0, 0, 1, 0.4]);
    o.caja(x, alto - 0.1, z, enX ? l - 0.04 : grueso + 0.14, 0.13, enX ? grueso + 0.14 : l - 0.04, PIEDRA, PIEDRA, PIEDRA, [0.03, 0.02, 0.15, 0.07]);
  }
  return o;
}

// Fuente redonda de dos platos. Devuelve la obra (piedra) y las mallas del agua.
export function fuente(x, z, agua) {
  const grupo = [];
  const mat = materialPueblo();
  // Piedra torneada: el perfil gira alrededor del eje y coge la celda de piedra.
  const perfil = [[1.75, 0], [1.8, 0.5], [1.9, 0.55], [1.9, 0.66], [1.55, 0.66], [1.5, 0.3], [0.32, 0.3], [0.24, 1.2], [0.75, 1.42], [0.8, 1.55], [0.68, 1.55], [0.6, 1.45], [0.16, 1.45], [0.12, 1.9], [0, 2]];
  const geo = new THREE.LatheGeometry(perfil.map(([r, y]) => new THREE.Vector2(r, y)), 24);
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (PIEDRA[0] + 0.02 + ((uv.getX(i) * 4) % 1) * 0.96) / COLS, (FILAS - 1 - PIEDRA[1] + 0.02 + uv.getY(i) * 0.96) / FILAS);
  const piedra = new THREE.Mesh(geo, mat);
  piedra.position.set(x, 0, z); piedra.castShadow = piedra.receiveShadow = true;
  grupo.push(piedra);
  for (const [r0, r1, y] of [[0.02, 1.55, 0.52], [0.02, 0.7, 1.5]]) {
    const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 32), agua(r1));
    m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.userData.noMerge = true;
    grupo.push(m);
  }
  return grupo;
}

// ---------- Banderines y bombillas ----------
// Una sola malla por sala. `vaiven` dice cuánto se mueve cada punto; `brillo`, si es una bombilla.
export function materialFiesta(time) {
  return new THREE.ShaderMaterial({
    uniforms: { time }, side: THREE.DoubleSide,
    vertexShader: `uniform float time; attribute vec3 tono; attribute vec2 mov; varying vec3 vC;
      void main() {
        vec3 p = position;
        float f = p.x * 1.3 + p.z * 1.7;
        p.xz += vec2(sin(time * 2.1 + f), cos(time * 1.7 + f)) * mov.x;
        p.y += sin(time * 2.6 + f) * mov.x * 0.35;
        vC = tono * mix(1.0, 0.86 + 0.14 * sin(time * 3.0 + f * 5.0), mov.y);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: 'varying vec3 vC; void main() { gl_FragColor = vec4(vC, 1.0);\n#include <colorspace_fragment>\n}',
  });
}
const FIESTA = ['#d9463c', '#e8ac34', '#3f8f96', '#e9dcc0', '#7d559c', '#5b944e'];
export class Guirnalda {
  pos = []; tono = []; mov = [];
  c = new THREE.Color();
  tri(a, b, d, color, va, vb, vd, brillo = 0) {
    this.c.set(color);
    [[a, va], [b, vb], [d, vd]].forEach(([p, v]) => { this.pos.push(...p); this.tono.push(this.c.r, this.c.g, this.c.b); this.mov.push(v, brillo); });
  }
  // Cuerda de `a` a `b` (puntos [x, y, z]) que cuelga `panza`, con banderines y una bombilla cada tres.
  cuerda(a, b, panza = 0.5) {
    const L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(3, Math.round(L / 0.42));
    const en = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 4 * panza * t * (1 - t), a[2] + (b[2] - a[2]) * t];
    const s = (t) => 0.05 * 4 * t * (1 - t);
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n, p = en(t0), q = en(t1), bajo = ([x, y, z]) => [x, y - 0.035, z];
      this.tri(p, q, bajo(q), '#3a2a2c', s(t0), s(t1), s(t1)); this.tri(p, bajo(q), bajo(p), '#3a2a2c', s(t0), s(t1), s(t0));
      const m = en((t0 + t1) / 2);
      if (i % 3 === 1) {   // bombilla: dos rombos cruzados
        const r = 0.085, y = m[1] - 0.13, v = s(t0);
        for (const [dx, dz] of [[r, 0], [0, r]]) {
          this.tri([m[0] - dx, y, m[2] - dz], [m[0] + dx, y, m[2] + dz], [m[0], y + r * 1.2, m[2]], '#ffc65a', v, v, v, 1);
          this.tri([m[0] - dx, y, m[2] - dz], [m[0] + dx, y, m[2] + dz], [m[0], y - r * 1.2, m[2]], '#ffc65a', v, v, v, 1);
        }
      } else {
        const k = 0.12, lerp = (u) => p.map((w, j) => w + (q[j] - w) * u);
        this.tri(lerp(k), lerp(1 - k), [m[0], m[1] - 0.4, m[2]], FIESTA[(i + Math.round(L)) % FIESTA.length], s(t0), s(t1), s(t0) + 0.09);
      }
    }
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
const poste = (x, z, h) => { const o = new Obra(); o.caja(x, 0, z, 0.13, h, 0.13, MADERA, MADERA, MADERA, FINO); return o.malla(0, 0); };

// ---------- Montaje alrededor de una sala ----------
// t: { P, add, light, agua, fiesta, rand, halfW, halfD, norte, tema, guirnalda }
function montar(t) {
  const { P, add, light, halfW: W, halfD: D, tema } = t, puerta = 2;
  // Borde: murete al fondo y bordillo bajo delante (no tapa a nadie), con hueco en las puertas.
  add(murete(-W - 0.3, -D - 0.3, -W - 0.3, D + 0.3).malla(0, 0));
  for (const s of [-1, 1]) {
    add(murete(s * (puerta + 0.45), -D - 0.3, s * (W + 0.3), -D - 0.3).malla(0, 0));
    add(murete(s * (puerta + 0.3), D + 0.25, s * (W + 0.3), D + 0.25, 0.14, 0.34).malla(0, 0));
  }
  add(murete(W + 0.25, -D - 0.3, W + 0.25, D + 0.3, 0.14, 0.34).malla(0, 0));

  // Hilera de casas al oeste, cruzando la calle (detrás de todo, visto desde la cámara).
  const casas = {
    square: [[4, 0, 0], [3.6, 2, 1], [4.4, 1, 0], [3.8, 3, 1], [4, 2, 0]],
    market: [[3.8, 3, 1], [4.2, 1, 0], [3.6, 0, 0], [4, 2, 1], [4.2, 0, 0]],
    tavern: [[3.8, 1, 0], [3.6, 0, 1], [6.4, 3, 0], [3.8, 2, 0], [3.4, 1, 1]],
  }[tema];
  let z = D + 1.2;
  // La hilera mide justo lo que hay entre dos salas (20): así no se monta con la de la siguiente.
  const k = (ROOM_SPACING - casas.length * 0.35) / casas.reduce((n, [w]) => n + w, 0);
  casas.forEach(([ancho, color, tejado], i) => {
    const w = ancho * k;
    const grande = ancho > 6;
    add(casa({ w, color, tejado, alero: i % 2 === 1, planta: grande ? 2.3 : 1.9 + (i % 3) * 0.12, piso: grande ? 2 : 1.6 + ((i * 2) % 3) * 0.22 })
      .malla(-W - 6.1 - (i % 2) * 0.35, z - w / 2, 90));
    z -= w + 0.35;
  });
  for (const zz of [-4.5, 4]) light(-W - 3, 1.7, zz, '#ffa24a', tema === 'tavern' && zz < 0 ? 11 : 7);

  // Banderines: de poste a poste por el murete, y cruzando la calle hasta las casas.
  const g = t.guirnalda, H = 2.9, xs = [-W - 0.3, -W + 4.7, -puerta - 0.5], xe = [puerta + 0.5, W - 5, W + 0.3];
  for (const lista of [xs, xe]) lista.forEach((x, i) => {
    add(poste(x, -D - 0.3, H));
    if (i) g.cuerda([lista[i - 1], H, -D - 0.3], [x, H, -D - 0.3], 0.55);
  });
  g.cuerda([-puerta - 0.5, H, -D - 0.3], [puerta + 0.5, H, -D - 0.3], 0.3);
  const zs = [-D - 0.3, -D / 3, D / 3, D + 0.3];
  zs.forEach((q, i) => {
    if (i) { add(poste(-W - 0.3, q, H)); g.cuerda([-W - 0.3, H, zs[i - 1]], [-W - 0.3, H, q], 0.55); }
    g.cuerda([-W - 0.3, H, q], [-W - 4.2, 3.7, q + (i % 2 ? 1.2 : -0.6)], 0.45);
  });
  for (const x of [-W + 2.5, W - 2.5]) light(x, 1.7, -D + 0.6, '#ffb25c', 8);
  for (const q of [-D / 2, D / 2]) light(-W + 0.7, 1.7, q, '#ffb25c', 7);

  PIEZAS[tema](t);
}

// Lo propio de cada sala: su pieza grande y su género.
const GENERO = ['restaurant/crate_tomatoes.gltf', 'restaurant/crate_cheese.gltf', 'restaurant/crate_ham.gltf'];
function ponPuesto(t, x, z, rot, toldo, { w = 2.4, cerrado = false } = {}) {
  const o = puesto(toldo, w);
  if (cerrado) for (const y of [0.8, 1.06]) o.caja(0, y, 0.72, w - 0.1, 0.24, 0.06, MADERA);   // echado el cierre
  t.add(o.malla(x, z, rot));
  if (cerrado) return;
  const a = (rot * Math.PI) / 180;
  for (const [i, s] of (w < 2 ? [0] : [-0.62, 0.62]).entries()) {   // cajas sobre el mostrador
    const lx = s, lz = 0.35;
    t.P(GENERO[(toldo + i) % 3], x + lx * Math.cos(a) + lz * Math.sin(a), z - lx * Math.sin(a) + lz * Math.cos(a), { y: 0.8, scale: 0.72, rot });
  }
}
const PIEZAS = {
  square(t) {
    const { P, add, halfW: W, halfD: D } = t;
    fuente(-W - 2.55, 0.2, t.agua).forEach(add);
    ponPuesto(t, -W - 2.6, -4.6, 90, 2);
    ponPuesto(t, -W - 2.9, 5.9, 78, 1, { w: 1.7 });
    P('holiday/christmas_tree_decorated.gltf', -W - 1.7, -D - 1.4, { scale: 1.6 });   // fuera: dentro taparía a los jugadores
    if (t.norte) { ponPuesto(t, -8.6, -D - 1.2, 0, 0); ponPuesto(t, 4.9, -D - 1.35, 0, 3, { cerrado: true }); ponPuesto(t, 9.6, -D - 1.15, -6, 1, { w: 1.7 }); }
    ponPuesto(t, W + 3.6, -4.4, 60, 0); ponPuesto(t, W + 4.4, 3.6, 105, 3, { w: 1.8 });
  },
  market(t) {
    const { P, halfW: W, halfD: D } = t;
    [[-5.6, 0], [-1.9, 1], [1.8, 2], [5.5, 3]].forEach(([z, c]) => ponPuesto(t, -W - 2.5, z, 90, c));
    if (t.norte) [[-10, 3], [-6.4, 0], [5.4, 1], [9, 2]].forEach(([x, c]) => ponPuesto(t, x, -D - 1.2, 0, c));
    ponPuesto(t, W + 3, -5.4, 90, 2); ponPuesto(t, W + 3.2, 0.4, 90, 0); ponPuesto(t, W + 3.4, 5.6, 82, 1, { w: 1.8 });
    P('restaurant/crate_tomatoes.gltf', -W + 0.7, 2.2, { rot: 12 });
    P('restaurant/crate_cheese.gltf', -W + 0.7, 3.4, { rot: -8 });
    P('restaurant/crate_ham.gltf', -W + 0.7, -2.6, { rot: 90 });
    P('medieval/wheelbarrow.gltf', -W + 1, D - 1.8, { scale: 5, rot: 60 });
  },
  tavern(t) {
    const { P, halfW: W, halfD: D } = t;
    P('dungeon/keg_decorated.gltf', -W + 0.7, -D + 0.7, { rot: 45 });
    P('dungeon/keg.gltf', -W + 2, -D + 0.6);
    P('dungeon/barrel_small_stack.gltf', -W + 3.3, -D + 0.6);
    P('dungeon/barrel_large.gltf', W - 0.7, -D + 0.7);
    ponPuesto(t, W + 3.4, 5.2, 80, 0);
  },
};

// ---------- Suelos ----------
const ADOQUIN = ['#a8927a', '#9b8770', '#b39c82', '#917f6c', '#a58c78'];
const CALLE = ['#857668', '#7a6c62', '#8c7b6a', '#74685f'];
const CREMA = ['#cdb892', '#c2ac86'], TEJA = ['#a5674f', '#98604c'];
const TABLA = ['#a8754c', '#9c6b45', '#b27e54', '#946442'];
const JUNTA = '#54463f';

const SUELOS = {
  // Plaza Mayor: adoquines en círculos alrededor de una rosa de los vientos.
  square(p, W, D) {
    p.fondo(-W, -D, 2 * W, 2 * D, JUNTA);
    p.g.save(); p.h.save();
    for (const c of [p.g, p.h]) { c.beginPath(); c.rect(-W, -D, 2 * W, 2 * D); c.clip(); }
    for (let r = 2.9, i = 0; r < Math.hypot(W, D); i++) {
      const franja = i % 7 === 6, alto = franja ? 0.42 : 0.52;
      const n = Math.round((TAU * r) / (franja ? 0.62 : 0.78));
      const o = p.rand();
      for (let j = 0; j < n; j++) {
        const a0 = ((j + o) / n) * TAU, a1 = ((j + 1 + o) / n) * TAU, am = (a0 + a1) / 2;
        if (Math.abs(Math.cos(am) * r) > W + 0.8 || Math.abs(Math.sin(am) * r) > D + 0.8) continue;
        p.arco(0, 0, r + 0.02, r + alto - 0.03, a0 + 0.025 / r, a1 - 0.025 / r, p.pick(franja ? CREMA : ADOQUIN));
      }
      r += alto;
    }
    p.g.restore(); p.h.restore();
    // La rosa: un disco de teja con ocho puntas claras y oscuras.
    for (let j = 0; j < 24; j++) p.arco(0, 0, 2.45, 2.86, (j / 24) * TAU + 0.01, ((j + 1) / 24) * TAU - 0.01, p.pick(j % 2 ? CREMA : TEJA));
    p.piedra((c, m) => c.arc(0, 0, 2.4 - m, 0, TAU), '#8d6f60');
    for (const [n, largo, off] of [[4, 1.5, Math.PI / 4], [4, 2.25, 0]]) {
      for (let j = 0; j < n; j++) {
        const a = (j / n) * TAU + off;
        for (const s of [-1, 1]) {
          p.piedra((c, m) => {
            c.moveTo(0, 0); c.lineTo(Math.cos(a) * (largo - m), Math.sin(a) * (largo - m));
            c.lineTo(Math.cos(a + s * 0.42) * (largo * 0.36 - m), Math.sin(a + s * 0.42) * (largo * 0.36 - m)); c.closePath();
          }, s > 0 ? '#d2bd97' : '#a88f70');
        }
      }
    }
    p.piedra((c, m) => c.arc(0, 0, 0.3 - m, 0, TAU), '#a5674f');
  },
  // Mercado: calle central de losas grandes y adoquín pequeño a los lados, con paja.
  market(p, W, D) {
    p.fondo(-W, -D, 2 * W, 2 * D, JUNTA);
    p.hiladas(-W, -D, W - 2.6, 2 * D, ADOQUIN, { alto: 0.46, largo: 0.66 });
    p.hiladas(2.6, -D, W - 2.6, 2 * D, ADOQUIN, { alto: 0.46, largo: 0.66 });
    for (const x of [-2.6, 2.2]) for (let z = -D; z < D - 0.1; z += 0.8) p.losa(x + 0.03, z + 0.03, 0.34, 0.74, p.pick(CREMA));
    p.hiladas(-2.2, -D, 4.4, 2 * D, ['#b7a386', '#ab977c', '#bfab8e'], { alto: 1, largo: 1.45, junta: 0.06 });
    for (const [x, z] of [[-9, -5.5], [8, -5.6], [-10, 3], [9.5, 4.5], [5.5, 6.5]]) {
      p.mancha(x, z, 2.2, '205,170,90', 0.28);
      for (let i = 0; i < 70; i++) {
        const a = p.rand() * TAU, r = p.rand() * 2, g = p.g;
        g.save(); g.translate(x + Math.cos(a) * r, z + Math.sin(a) * r * 0.8); g.rotate(p.rand() * TAU);
        g.fillStyle = p.pick(['#d9b765', '#c9a552', '#e3c67c']); g.fillRect(-0.16, -0.016, 0.32, 0.032); g.restore();
      }
    }
  },
  // Taberna: la terraza es una tarima con marco de piedra y manchas de vino.
  tavern(p, W, D) {
    p.fondo(-W, -D, 2 * W, 2 * D, '#3c2820');
    p.tarima(-W + 1, -D + 1, 2 * W - 2, 2 * D - 2, TABLA);
    p.hiladas(-W, -D, 2 * W, 1, ADOQUIN, { alto: 0.5 });
    p.hiladas(-W, D - 1, 2 * W, 1, ADOQUIN, { alto: 0.5 });
    p.hiladas(-W, -D + 1, 1, 2 * D - 2, ADOQUIN, { alto: 0.5, largo: 0.5 });
    p.hiladas(W - 1, -D + 1, 1, 2 * D - 2, ADOQUIN, { alto: 0.5, largo: 0.5 });
    // Cenefa pintada para la fiesta: rombos de colores gastados y una guirnalda en la tarima.
    for (let i = 0; i < 44; i++) { const n = i < 28, u = n ? (i % 14) : (i - 28) % 8, x = n ? -W + 2.2 + u * 1.5 : (i < 36 ? -1 : 1) * (W - 1.6), z = n ? (i < 14 ? -1 : 1) * (D - 1.6) : -D + 2.7 + u * 1.5; p.g.fillStyle = ['rgba(200,70,62,0.5)', 'rgba(236,178,62,0.5)', 'rgba(70,146,150,0.5)', 'rgba(130,88,160,0.5)'][i % 4]; p.g.fillRect(x - 0.24, z - 0.24, 0.48, 0.48); }
    for (let i = 0; i < 16; i++) { const a = p.rand() * TAU, x = Math.cos(a) * W * (0.6 + p.rand() * 0.25), z = Math.sin(a) * D * (0.6 + p.rand() * 0.25), g0 = p.rand() * 3; p.g.strokeStyle = p.pick(['#e4574c', '#f2c14e', '#4fa3a5', '#c868a0']); p.g.lineWidth = 0.07; p.g.beginPath(); for (let u = 0; u < 1.4; u += 0.1) p.g.lineTo(x + Math.cos(g0) * u + Math.sin(u * 9) * 0.12, z + Math.sin(g0) * u + Math.cos(u * 9) * 0.12); p.g.stroke(); }
    for (let i = 0; i < 9; i++) {
      const x = (p.rand() * 2 - 1) * (W - 2), z = (p.rand() * 2 - 1) * (D - 2);
      p.mancha(x, z, 0.5 + p.rand() * 0.6, '96,24,52', 0.42);
      p.g.strokeStyle = 'rgba(96,24,52,0.35)'; p.g.lineWidth = 0.05;
      p.g.beginPath(); p.g.arc(x + 0.8, z + 0.3, 0.2, 0, TAU); p.g.stroke();   // el cerco de una jarra
    }
  },
};

// Calle de fuera (alrededor de la sala y en el pasillo), más oscura para que se lea dónde acaba la sala.
function calle(p, x, z, w, d) {
  p.fondo(x, z, w, d, '#463b3a');
  p.hiladas(x, z, w, d, CALLE, { alto: 0.4, largo: 0.56 });
}

// Lo común a las salas del pueblo: camino gastado de puerta a puerta, charcos, confeti de la verbena y grano.
function gastar(p, W, D, tema) {
  for (let z = -D; z <= D; z += 1.5) p.mancha(Math.sin(z * 0.6) * 0.5, z, 2.2, '255,236,200', 0.07);
  for (let i = 0; i < 26; i++) p.mancha((p.rand() * 2 - 1) * W, (p.rand() * 2 - 1) * D, 1.2 + p.rand() * 2, p.pick(['36,24,40', '255,230,190', '70,84,44']), 0.13);
  // Musgo y suciedad en los bordes: junta el suelo con los muros.
  for (let i = 0; i < 46; i++) {
    const norte = p.rand() < 0.5, t = p.rand() * 2 - 1;
    p.mancha(norte ? t * W : -W + p.rand() * 0.6, norte ? -D + p.rand() * 0.6 : t * D, 0.6 + p.rand() * 0.9, p.pick(['62,78,40', '30,20,30']), 0.34);
  }
  if (tema !== 'tavern') for (const [x, z, r] of [[-7.4, 4.6, 0.9], [7.6, -3.6, 0.75], [4.4, 6.2, 0.6]]) p.charco(x, z, r);
  p.sueltos({ square: 230, market: 110, tavern: 520 }[tema], ['#e4574c', '#f2c14e', '#4fa3a5', '#f4ead2', '#8d5fa8'], 0.12, (x, z) => Math.hypot(x / W, z / D) > 0.45);
}

// Lo que usa buildZona (scene.js). Otra zona con decorado propio exporta un objeto igual.
export const PUEBLO = {
  calle,                                      // suelo de fuera de la sala y del pasillo de entrada
  pintar(p, W, D, tema) { SUELOS[tema](p, W, D); gastar(p, W, D, tema); },   // suelo de la sala
  montar,                                     // todo lo que va de pie
  // Al este (y al sur de la plaza) sigue la calle, que se va perdiendo en el prado.
  fuera(p) {
    const w = p.x1 - p.x0, d = p.z1 - p.z0, este = d > w;
    calle(p, p.x0, p.z0, w, d);
    for (let i = 0; i < (w * d) / 1.3; i++) {
      const x = p.x0 + p.rand() * w, z = p.z0 + p.rand() * d, lejos = este ? (x - p.x0) / w : (z - p.z0) / d;
      if (p.rand() < (lejos - 0.4) * 2) p.mancha(x, z, 0.6 + p.rand() * 1.1, p.pick(['78,104,58', '92,118,66', '64,88,50']), 0.7);
    }
    p.sueltos(60, ['#e4574c', '#f2c14e', '#4fa3a5', '#f4ead2'], 0.12, () => true);
    p.deshilachar(p.x1, p.z0, p.z1, 2);
  },
};
