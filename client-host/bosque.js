// Decorado de «El Bosque de las Setas»: hierba y sendero pintados, empalizada de troncos, arroyo, árboles,
// un árbol centenario, setas gigantes y un campamento abandonado. Casi todo va fuera de la sala, al oeste.
import * as THREE from 'three';
import { canvasTexture, LIENZO } from './lienzo.js';
import { Piezas } from './obra.js';
import { TAU } from './suelos.js';
import { ROOM_SPACING } from '/shared/config.js';

// ---------- Imagen con cortezas, maderas, lonas, sombreros de seta y hojas ----------
const CELDA = 256, COLS = 4, FILAS = 3;
const CORTEZA = [0, 0], ANILLOS = [1, 0], ROCA = [2, 0], TABLAS = [3, 0];
const LONA = [0, 1], PUERTA = [1, 1], VENTANA = [2, 1], HOJAS = [3, 1];
const SOMBREROS = [[0, 2], [1, 2], [2, 2]], LAMINAS = [3, 2];

let material = null;
function materialBosque() {
  if (material) return material;
  const lienzo = () => { const c = document.createElement('canvas'); c.width = CELDA * COLS; c.height = CELDA * FILAS; return c.getContext('2d', LIENZO); };
  const g = lienzo(), e = lienzo();   // color y luz propia
  e.fillStyle = '#000'; e.fillRect(0, 0, e.canvas.width, e.canvas.height);
  let s = 11;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const en = ([col, fila], fn) => {
    for (const c of [g, e]) { c.save(); c.beginPath(); c.rect(col * CELDA, fila * CELDA, CELDA, CELDA); c.clip(); c.translate(col * CELDA, fila * CELDA); }
    fn(); g.restore(); e.restore();
  };
  const caja = (x, y, w, h, color) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
  const bola = (c, x, y, rx, ry, color, a = 0) => { c.fillStyle = color; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, TAU); c.fill(); };
  const linea = (pts, color, w) => { g.strokeStyle = color; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); pts.forEach(([x, y]) => g.lineTo(x, y)); g.stroke(); };
  en(CORTEZA, () => {
    caja(0, 0, CELDA, CELDA, '#76513a');
    for (let i = 0; i < 90; i++) {
      const x = rnd() * CELDA, y = rnd() * CELDA, o = rnd() * 9;
      linea([0, 1, 2, 3, 4].map((k) => [x + Math.sin(k + o) * 5, y + k * 16]), rnd() < 0.6 ? 'rgba(45,24,16,0.55)' : 'rgba(205,165,120,0.3)', 3 + rnd() * 5);
    }
    for (let i = 0; i < 26; i++) bola(g, rnd() * CELDA, 150 + rnd() * 106, 8 + rnd() * 18, 5 + rnd() * 9, 'rgba(105,140,58,0.45)');
  });
  en(ANILLOS, () => {
    caja(0, 0, CELDA, CELDA, '#5c3d2a');
    bola(g, 128, 128, 112, 112, '#c99a66');
    for (let r = 14; r < 108; r += 15) { g.strokeStyle = 'rgba(100,60,34,0.6)'; g.lineWidth = 4; g.beginPath(); g.ellipse(128 + r * 0.05, 128, r, r * 0.95, 0, 0, TAU); g.stroke(); }
    linea([[128, 128], [190, 78], [222, 62]], 'rgba(70,40,22,0.7)', 4);
  });
  en(ROCA, () => {
    caja(0, 0, CELDA, CELDA, '#8d8a80');
    for (let i = 0; i < 130; i++) bola(g, rnd() * CELDA, rnd() * CELDA, 4 + rnd() * 20, 3 + rnd() * 12, rnd() < 0.5 ? 'rgba(255,248,225,0.13)' : 'rgba(40,36,44,0.16)', rnd() * 3);
    for (let i = 0; i < 30; i++) bola(g, rnd() * CELDA, rnd() * 100, 6 + rnd() * 18, 4 + rnd() * 10, 'rgba(96,142,60,0.5)');
  });
  en(TABLAS, () => {
    for (let x = 0; x < CELDA; x += 42.7) {
      const v = rnd() * 24; caja(x, 0, 41, CELDA, `rgb(${140 + v},${96 + v},${60 + v * 0.7})`); caja(x + 40, 0, 3, CELDA, '#4a2c1e');
      for (const q of [12, 27]) linea([...Array(17).keys()].map((k) => [x + q + Math.sin(k * 0.8 + x) * 3, k * 16]), 'rgba(60,32,18,0.35)', 2);
      for (const y of [18, 236]) bola(g, x + 20, y, 4, 4, '#33282a');
    }
  });
  en(LONA, () => {
    caja(0, 0, CELDA, CELDA, '#b9a077');
    for (let x = 0; x < CELDA; x += 64) caja(x, 0, 30, CELDA, 'rgba(90,120,110,0.35)');
    for (let i = 0; i < 60; i++) bola(g, rnd() * CELDA, rnd() * CELDA, 8 + rnd() * 24, 5 + rnd() * 14, 'rgba(80,56,36,0.12)');
    for (const [x, y, w, h, c] of [[30, 60, 62, 50, '#8f6a4c'], [150, 150, 54, 62, '#6f7f6a']]) {
      caja(x, y, w, h, c); g.setLineDash([7, 6]); g.strokeStyle = '#ead9b4'; g.lineWidth = 3; g.strokeRect(x + 5, y + 5, w - 10, h - 10); g.setLineDash([]);
    }
    bola(g, 176, 60, 26, 17, '#3b2a24', 0.5);   // un roto
  });
  const luz = (x, y, r) => { const d = e.createRadialGradient(x, y, 2, x, y, r); d.addColorStop(0, '#ffcc66'); d.addColorStop(1, '#c4691a'); return d; };
  en(PUERTA, () => {
    caja(0, 0, CELDA, CELDA, '#4c3022');
    caja(30, 110, 196, 146, '#9a6b42'); bola(g, 128, 112, 98, 98, '#9a6b42');
    for (let x = 60; x < 220; x += 34) caja(x, 30, 3, 226, 'rgba(40,20,12,0.5)');
    for (const y of [132, 214]) caja(30, y, 196, 11, '#3a302e');
    bola(g, 190, 178, 9, 9, '#f0c45a');
    bola(g, 128, 82, 30, 30, '#3a2418'); bola(g, 128, 82, 22, 22, '#ffd27a'); bola(e, 128, 82, 22, 22, luz(128, 82, 24));
    linea([[128, 60], [128, 104]], '#3a2418', 5); linea([[106, 82], [150, 82]], '#3a2418', 5);
  });
  en(VENTANA, () => {
    caja(0, 0, CELDA, CELDA, '#4c3022');
    bola(g, 128, 128, 118, 118, '#8b5f3c'); bola(g, 128, 128, 90, 90, '#ffd27a'); bola(e, 128, 128, 90, 90, luz(128, 140, 96));
    for (const c of [g, e]) { c.fillStyle = c === g ? '#5a3a26' : '#000'; c.fillRect(120, 36, 16, 184); c.fillRect(36, 120, 184, 16); }
  });
  en(HOJAS, () => {
    caja(0, 0, CELDA, CELDA, '#4b8537');
    for (let i = 0; i < 420; i++) bola(g, rnd() * CELDA, rnd() * CELDA, 13, 6, ['#5c9a3e', '#3f7430', '#76ad45', '#94bd4c'][i % 4], rnd() * 3);
  });
  [['#c4604a', '#e8a078'], ['#8a62a8', '#b995c8'], ['#d79a3e', '#efc56c']].forEach(([a, b], i) => en(SOMBREROS[i], () => {
    const d = g.createLinearGradient(0, 0, 0, CELDA); d.addColorStop(0, a); d.addColorStop(1, b);
    g.fillStyle = d; g.fillRect(0, 0, CELDA, CELDA);
    e.fillStyle = a; e.globalAlpha = 0.16; e.fillRect(0, 0, CELDA, CELDA); e.globalAlpha = 1;
    for (let y = 34, n = 0; y < 240; y += 52, n++) for (let x = n % 2 ? 32 : 0; x <= CELDA; x += 64) {
      const r = 10 + rnd() * 11, px = x + rnd() * 10 - 5, py = y + rnd() * 14 - 7;
      bola(g, px, py, r, r * 0.8, '#f6ead0'); bola(e, px, py, r, r * 0.8, '#8d8468');
    }
  }));
  en(LAMINAS, () => {
    caja(0, 0, CELDA, CELDA, '#ecd9b6');
    for (let x = 0; x < CELDA; x += 14) caja(x, 0, 5, CELDA, 'rgba(130,86,60,0.45)');
    e.fillStyle = '#4a3c28'; e.fillRect(0, 0, CELDA, CELDA);
  });
  const map = canvasTexture(g.canvas, true), emissiveMap = canvasTexture(e.canvas, true);
  map.anisotropy = 4;
  material = new THREE.MeshStandardMaterial({ map, emissiveMap, emissive: '#ffffff', emissiveIntensity: 1, roughness: 0.92, side: THREE.DoubleSide });
  return material;
}

// ---------- Piezas ----------
class Obra extends Piezas { constructor() { super(materialBosque, COLS, FILAS, CELDA); } }

// Mete una geometría de three en una celda del atlas. `tapas`: celda para las caras de arriba y abajo.
function vestir(geo, celda, tapas) {
  const uv = geo.attributes.uv, n = geo.attributes.normal;
  for (let i = 0; i < uv.count; i++) {
    const [col, fila] = tapas && Math.abs(n.getY(i)) > 0.95 ? tapas : celda;
    const u = THREE.MathUtils.clamp(uv.getX(i), 0, 1), v = THREE.MathUtils.clamp(uv.getY(i), 0, 1);
    uv.setXY(i, (col + 0.015 + u * 0.97) / COLS, (FILAS - 1 - fila + 0.015 + v * 0.97) / FILAS);
  }
  const m = new THREE.Mesh(geo, materialBosque());
  m.castShadow = m.receiveShadow = true;
  return m;
}
const pon = (m, x, y, z) => { m.position.set(x, y, z); return m; };
// Tronco de pie (base en y) o tumbado a lo largo de x o de z (centro en y).
function tronco(x, y, z, r, largo, tumbado) {
  const geo = new THREE.CylinderGeometry(r * 0.9, r, largo, 8);
  const m = vestir(geo, CORTEZA, ANILLOS);   // antes de girar: las tapas se reconocen por mirar arriba o abajo
  if (!tumbado) geo.translate(0, largo / 2, 0);
  else if (tumbado === 'x') geo.rotateZ(Math.PI / 2);
  else geo.rotateX(Math.PI / 2);
  return pon(m, x, y, z);
}
// Raíz o rama: un tubo que sigue los puntos.
const rama = (pts, r) => vestir(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 10, r, 6), CORTEZA);
const torno = (perfil, celda, lados = 20) => vestir(new THREE.LatheGeometry(perfil.map(([r, y]) => new THREE.Vector2(r, y)), lados), celda);
const piedra = (x, y, z, r, giro = 0) => { const m = pon(vestir(new THREE.DodecahedronGeometry(r, 0), ROCA), x, y, z); m.scale.y = 0.6; m.rotation.y = giro; return m; };

// Seta gigante: pie torneado, láminas debajo y sombrero con lunares.
function seta(t, x, z, alto, radio, color) {
  const pie = radio * 0.24;
  const partes = [
    torno([[pie * 1.6, 0], [pie, alto * 0.25], [pie * 0.8, alto * 0.75], [pie, alto]], LAMINAS, 12),
    torno([[pie, alto - 0.05], [radio * 0.94, alto - 0.02]], LAMINAS),
    torno([[radio * 0.94, alto - 0.02], [radio, alto + radio * 0.1], [radio * 0.86, alto + radio * 0.36], [radio * 0.55, alto + radio * 0.6], [0.001, alto + radio * 0.72]], SOMBREROS[color]),
  ];
  for (const m of partes) t.add(pon(m, x, 0, z));
}

// ---------- Cosas que se mueven ----------
const materiales = new Map();
function materialVivo(tipo, time) {
  if (!materiales.has(tipo)) {
    const comun = { uniforms: { time } };
    const fin = '\n#include <colorspace_fragment>\n}';
    materiales.set(tipo, new THREE.ShaderMaterial({
      // Arroyo: azul con vetas claras que bajan y espuma en las orillas.
      agua: {
        ...comun,
        vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform float time; varying vec2 vU;
          void main() {
            float borde = abs(vU.x - 0.5) * 2.0, y = vU.y - time * 0.7;
            float a = sin(y * 5.0 + sin(vU.x * 9.0 + y * 1.3) * 1.8), b = sin(y * 8.3 - vU.x * 13.0 + 2.0);
            vec3 c = mix(vec3(0.20, 0.55, 0.62), vec3(0.09, 0.30, 0.46), 1.0 - borde);
            c = mix(c, vec3(0.78, 0.95, 0.92), smoothstep(0.72, 1.0, a * 0.6 + b * 0.4) * 0.75);
            c = mix(c, vec3(0.86, 0.95, 0.88), smoothstep(0.78, 0.95, borde + sin(y * 7.0) * 0.07) * 0.6);
            gl_FragColor = vec4(c, 1.0);${fin}`,
      },
      // Mariposas y hojas: cada punto da vueltas alrededor de su sitio y aletea.
      bichos: {
        ...comun, side: THREE.DoubleSide,
        vertexShader: `uniform float time; attribute vec3 tono; attribute vec3 ala; varying vec3 vC;
          void main() {
            float f = ala.z, a = time * 0.5 + f;
            vec3 p = position;
            p += vec3(sin(a) * 0.8 + sin(a * 2.3) * 0.2, sin(time * 1.4 + f) * 0.25, cos(a * 0.8) * 0.9);
            p.y += abs(ala.x) * sin(time * 11.0 + f) * ala.y;
            p.x += ala.x * cos(a); p.z -= ala.x * sin(a);
            vC = tono;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
          }`,
        fragmentShader: `varying vec3 vC; void main() { gl_FragColor = vec4(vC, 1.0);${fin}`,
      },
      // Humo del fuego apagado: bolas que suben, engordan y se deshacen.
      humo: {
        ...comun, transparent: true, depthWrite: false,
        vertexShader: `uniform float time; attribute float fase; varying vec2 vU; varying float vA;
          void main() {
            float k = fract(time * 0.16 + fase);
            vec4 p = modelViewMatrix * vec4(sin(k * 5.0 + fase * 9.0) * 0.25 - k * 0.5, k * 3.0, 0.0, 1.0);
            p.xy += position.xy * (0.25 + k * 0.8);
            vU = position.xy; vA = sin(k * 3.14159) * 0.4;
            gl_Position = projectionMatrix * p;
          }`,
        fragmentShader: `varying vec2 vU; varying float vA;
          void main() { gl_FragColor = vec4(vec3(0.72, 0.70, 0.68), vA * (1.0 - smoothstep(0.2, 0.5, length(vU))));${fin}`,
      },
      // Rayos de sol entre los árboles.
      rayo: {
        ...comun, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        vertexShader: 'varying vec2 vU; varying float vS; void main() { vU = uv; vec4 w = modelMatrix * vec4(position, 1.0); vS = w.z; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: `uniform float time; varying vec2 vU; varying float vS;
          void main() {
            float a = smoothstep(0.0, 0.5, vU.x) * smoothstep(1.0, 0.5, vU.x) * smoothstep(0.0, 0.35, vU.y) * smoothstep(1.0, 0.6, vU.y);
            gl_FragColor = vec4(vec3(1.0, 0.82, 0.45), a * (0.16 + 0.05 * sin(time * 0.6 + vS)));${fin}`,
      },
    }[tipo]));
  }
  return materiales.get(tipo);
}
const viva = (geo, tipo, time) => { const m = new THREE.Mesh(geo, materialVivo(tipo, time)); m.userData.noMerge = true; return m; };
const atributos = (lista) => {
  const geo = new THREE.BufferGeometry();
  for (const [nombre, datos, n] of lista) geo.setAttribute(nombre, new THREE.Float32BufferAttribute(datos, n));
  return geo;
};

// Mariposas (dos alas) y hojas (una), repartidas por los puntos que se den.
function bichos(puntos, rand, time) {
  const pos = [], tono = [], ala = [], c = new THREE.Color();
  puntos.forEach(([x, y, z], i) => {
    const mariposa = i % 2 === 0, f = rand() * TAU;
    c.set(mariposa ? ['#f6c945', '#f2efe2', '#8fc7e8', '#e89a5c'][(i / 2) % 4] : ['#8fbf3f', '#c9a23c', '#5f9a3a'][i % 3]);
    for (const s of mariposa ? [-1, 1] : [1]) {
      for (const [ax, az] of [[0, -0.04], [0.15 * s, -0.11], [0.12 * s, 0.09]]) {
        pos.push(x, y, z + az); tono.push(c.r, c.g, c.b); ala.push(ax, mariposa ? 0.9 : 0.25, f);
      }
    }
  });
  return viva(atributos([['position', pos, 3], ['tono', tono, 3], ['ala', ala, 3]]), 'bichos', time);
}
function humo(x, z, time) {
  const pos = [], fase = [];
  for (let i = 0; i < 7; i++) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { pos.push(a / 2, b / 2, 0); fase.push(i / 7); }
  const m = viva(atributos([['position', pos, 3], ['fase', fase, 1]]), 'humo', time);
  m.position.set(x, 0.3, z); m.frustumCulled = false; m.renderOrder = 5;
  return m;
}
// El arroyo sigue una curva que repite cada 20 (lo que hay entre salas): así enlaza con la siguiente.
export const rio = (W, z) => -W - 2.5 + Math.sin((z / ROOM_SPACING) * TAU * 2) * 0.45;
function arroyo(W, z0, z1, time) {
  const pos = [], uv = [], n = 48, ancho = 0.75;
  for (let i = 0; i < n; i++) {
    const a = z0 + ((z1 - z0) * i) / n, b = z0 + ((z1 - z0) * (i + 1)) / n;
    for (const [z, s] of [[a, -1], [b, 1], [a, 1], [a, -1], [b, -1], [b, 1]]) { pos.push(rio(W, z) + s * ancho, 0.035, z); uv.push((s + 1) / 2, z); }
  }
  return viva(atributos([['position', pos, 3], ['uv', uv, 2]]), 'agua', time);
}
function rayo(x, z, ancho, time) {
  const m = viva(new THREE.PlaneGeometry(ancho, 7), 'rayo', time);
  m.position.set(x, 2.8, z); m.rotation.set(0, 0.75, -0.5, 'YXZ'); m.renderOrder = 6;
  return m;
}

// ---------- Montaje alrededor de una sala ----------
const ARBOLES = ['forest/Tree_1_A_Color1.gltf', 'forest/Tree_3_A_Color1.gltf', 'forest/Tree_4_A_Color1.gltf'];
const TONOS = [null, '#c8e88a', '#8fc4a0'];   // verdes: normal, soleado y en sombra
function montar(t) {
  const { P, add, light, rand, halfW: W, halfD: D, tema, time } = t, puerta = 2;
  const pick = (l) => l[Math.floor(rand() * l.length)];
  // Empalizada de troncos al fondo y al oeste.
  const estaca = (x, z) => add(tronco(x + (rand() - 0.5) * 0.05, -0.05, z + (rand() - 0.5) * 0.05, 0.14 + rand() * 0.04, 0.45 + rand() * 0.3));
  for (let z = -D - 0.3; z <= D + 0.3; z += 0.34) estaca(-W - 0.3, z);
  for (const s of [-1, 1]) {
    for (let x = puerta + 0.5; x <= W + 0.2; x += 0.34) estaca(s * x, -D - 0.3);
    // Delante, troncos tumbados muy bajos (no tapan a nadie).
    const n = 4, l = (W - puerta) / n;
    for (let i = 0; i < n; i++) add(tronco(s * (puerta + 0.35 + l * (i + 0.5)), 0.05, D + 0.28, 0.11, l - 0.12, 'x'));
  }
  for (let i = 0; i < 8; i++) add(tronco(W + 0.28, 0.05, -D + (i + 0.5) * (D / 4), 0.11, D / 4 - 0.12, 'z'));
  // Raíces que se enroscan por la empalizada.
  for (const z of [-D + 2.4, 0.6, D - 2.2]) add(rama([[-W - 1.1, 0, z - 0.9], [-W - 0.42, 0.55, z], [-W - 0.12, 0.2, z + 0.6], [-W + 0.35, -0.04, z + 1.3]], 0.11));

  // Arroyo al oeste, con piedras en las orillas.
  const zS = D + 1.2, zN = zS - ROOM_SPACING;
  add(arroyo(W, zN, zS, time));
  for (let z = zN + 0.3; z < zS; z += 0.85) {
    add(piedra(rio(W, z) + (rand() < 0.5 ? -0.85 : 0.85), 0.05, z + rand() * 0.4, 0.13 + rand() * 0.15, rand() * 6));
  }
  // En las puntas del bosque el arroyo sale y se mete entre rocas y matas, para que no se vea cortado.
  for (const z of [tema === 'glade' && zS, tema === 'camp_ruins' && zN]) {
    if (z === false) continue;
    for (const [dx, dz, r] of [[-0.7, 0, 0.6], [0.05, 0.1, 0.75], [0.8, -0.05, 0.55], [-0.3, -0.5, 0.35], [0.5, 0.55, 0.4]]) add(piedra(rio(W, z) + dx, 0.1, z + dz, r, rand() * 6));
  }
  // Bosque denso en tres filas, al otro lado del arroyo.
  for (const [fila, x] of [[0, -W - 6.4], [1, -W - 8.4], [2, -W - 10.4]]) {
    for (let z = zN + 0.8 + fila * 0.5; z < zS; z += 1.9) {
      if (fila === 0 && Math.abs(z + 1) < 3.2) continue;   // hueco para la pieza grande
      P(pick(ARBOLES), x + rand() * 0.9 - 0.4, z + rand() * 0.5, { scale: 1 + fila * 0.3 + rand() * 0.5, rot: rand() * 360, tint: pick(TONOS) });
    }
  }
  for (let z = zN + 1; z < zS; z += 1.4) P(pick(['forest/Bush_1_A_Color1.gltf', 'forest/Grass_1_A_Color1.gltf', 'forest/Grass_2_B_Color1.gltf']), -W - 4 - rand() * 0.9, z, { scale: 0.8 + rand() * 0.6, rot: rand() * 360 });
  // Matas pegadas a la empalizada, por dentro.
  for (let i = 0; i < 16; i++) {
    const norte = i % 2 === 0, x = norte ? (rand() < 0.5 ? -1 : 1) * (puerta + 0.8 + rand() * (W - puerta - 1.2)) : -W + 0.3 + rand() * 0.3;
    P(pick(['forest/Grass_1_A_Color1.gltf', 'forest/Grass_2_B_Color1.gltf']), x, norte ? -D + 0.3 + rand() * 0.3 : -D + 0.8 + rand() * (2 * D - 1.6), { scale: 0.7 + rand() * 0.4, rot: rand() * 360 });
  }
  for (const z of [-5, 1.5, 6]) add(rayo(-W - 2.8, z, 1.1 + rand(), time));

  const vuelan = [];
  for (let i = 0; i < 18; i++) vuelan.push([-W - 0.5 - rand() * 4.5, 0.8 + rand() * 1.6, -D + rand() * 2 * D]);
  for (let i = 0; i < 4; i++) vuelan.push([(rand() * 2 - 1) * (W - 2), 1.7 + rand(), -D + 0.4]);
  add(bichos(vuelan, rand, time));

  PIEZAS[tema]?.(t);
}

// Lo propio de cada sala: su pieza grande, fuera al oeste, y su género.
const PIEZAS = {
  glade(t) {   // árbol centenario con puerta y ventanas encendidas
    const { P, add, light, halfW: W, halfD: D } = t, x = -W - 5.7, z = -1;
    add(pon(torno([[1.9, 0], [1.5, 0.35], [1.42, 1.8], [1.15, 3.1], [1.35, 4.2], [1.9, 5]], CORTEZA, 14), x, 0, z));
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU + 0.45, c = Math.cos(a), s = Math.sin(a);
      add(rama([[x + c * 0.9, 1.1, z + s * 0.9], [x + c * 1.8, 0.3, z + s * 1.8], [x + c * 2.5, -0.1, z + s * 2.7]], 0.25));
    }
    // Puerta y ventanas en planos, mirando a la sala (+x).
    const hueco = (celda, w, h, y, dz, dx) => {
      const o = new Obra(); o.cara([0, y, w / 2], [0, y, -w / 2], [0, y + h, -w / 2], [0, y + h, w / 2], celda);
      add(o.malla(x + dx, z + dz));
    };
    hueco(PUERTA, 1.15, 1.7, 0.05, 0.15, 1.53);
    hueco(VENTANA, 0.65, 0.65, 2.3, -0.5, 1.38);
    hueco(VENTANA, 0.5, 0.5, 2.9, 0.45, 1.25);
    for (const [dx, y, dz, r] of [[0, 6, 0, 2.3], [0.5, 5.1, 1.9, 1.5], [0.2, 5.2, -2, 1.6], [-1.2, 5.5, 0.6, 1.8], [0.9, 6.3, -0.7, 1.3]]) {
      const copa = pon(vestir(new THREE.IcosahedronGeometry(r, 1), HOJAS), x + dx, y, z + dz); copa.scale.y = 0.7; add(copa);
    }
    light(x + 2.3, 1.3, z, '#ffb44e', 9);
    P('resource/Wood_Log_Stack.gltf', -W + 0.7, -D + 1.1, { rot: 90 });
    P('resource/Wood_Log_A.gltf', -W + 0.7, 2.6, { rot: 10 });
    P('forest/Rock_2_C_Color1.gltf', -W + 0.7, D - 2.5, { scale: 0.8 });
    for (const q of [-4.6, 3.4]) { P('halloween/post_lantern.gltf', -W - 1.2, q, { rot: 90 }); light(-W - 0.7, 1.5, q, '#ffc46a', 6); }
    light(W - 3, 1.5, -D + 0.9, '#ffd48a', 5);
  },
  mushrooms(t) {   // setas gigantes
    const { P, add, light, rand, halfW: W, halfD: D } = t;
    seta(t, -W - 5.6, -1, 3.6, 2.4, 0);
    seta(t, -W - 4.5, 2.4, 2, 1.35, 1);
    seta(t, -W - 4.7, -5, 2.5, 1.6, 2);
    seta(t, -W - 4.3, 6, 1.4, 1, 0);
    seta(t, -W - 6, -8, 2.2, 1.4, 1);
    for (let i = 0; i < 8; i++) seta(t, -W - 3.9 - rand() * 1.1, -D - 2 + rand() * (2 * D + 3), 0.25 + rand() * 0.4, 0.2 + rand() * 0.22, i % 3);
    // Setitas dentro, pegadas a los muros.
    for (const [x, z] of [[-W + 0.5, -D + 0.6], [-W + 1, -D + 0.45], [-W + 0.45, 0.5], [-W + 0.55, 4.8], [W - 1.2, -D + 0.5], [W - 1.7, -D + 0.45], [-6, -D + 0.45]]) {
      seta(t, x, z, 0.22 + rand() * 0.3, 0.2 + rand() * 0.18, Math.floor(rand() * 3));
    }
    P('forest/Rock_1_A_Color1.gltf', -W + 0.6, -3, { scale: 0.8 });
    light(-W - 3.4, 2, -1, '#ff9a7a', 8);
    light(-W - 2.8, 1.5, 3.2, '#c08aff', 7);
    light(-W - 2.8, 1.5, -5.2, '#ffce6a', 7);
    light(-W + 0.8, 1.2, 4.8, '#8ff0c8', 4);
    light(W - 1.6, 1.2, -D + 0.9, '#c79bff', 5);
  },
  camp_ruins(t) {   // tiendas rotas, carreta volcada y fuego apagado con humo
    const { P, add, light, rand, halfW: W, halfD: D, time } = t;
    const tienda = (x, z, rot, caida) => {
      const o = new Obra(), a = caida ? 0.8 : 2.3, dz = caida ? 0.6 : 0;
      o.cara([-1.4, 0, 1.5], [0, a, 1.3 - dz], [0, 2.3, -1.3], [-1.4, 0, -1.5], LONA);
      o.cara([1.4, 0, -1.5], [0, 2.3, -1.3], [0, a, 1.3 - dz], [1.4, 0, 1.5], LONA);
      o.pico([1.4, 0, -1.5], [-1.4, 0, -1.5], [0, 2.3, -1.3], LONA);
      o.pico([-1.4, 0, 1.5], [-0.35, 0, 1.55], [0, a, 1.3 - dz], LONA);   // la puerta, abierta y rasgada
      o.caja(0, 0, 1.3 - dz, 0.1, a + 0.2, 0.1, CORTEZA);
      o.caja(0, 0, -1.3, 0.1, 2.5, 0.1, CORTEZA);
      add(o.malla(x, z, rot));
    };
    tienda(-W - 5.7, -4.8, 60, false);
    tienda(-W - 5.5, 4.6, 115, true);
    // Carreta volcada: la caja ladeada y las ruedas, una al aire.
    const c = new Obra();
    c.caja(0, 0, 0, 2.4, 0.18, 1.3, TABLAS);
    for (const z of [-0.65, 0.65]) c.caja(0, 0.18, z, 2.4, 0.55, 0.12, TABLAS);
    c.caja(-1.15, 0.18, 0, 0.12, 0.55, 1.3, TABLAS);
    for (const z of [-0.3, 0.3]) c.caja(1.9, 0.05, z, 1.5, 0.1, 0.1, CORTEZA);
    const carro = c.malla(-W - 4.9, 0.9, 70); carro.rotation.z = 0.5; carro.position.y = 0.35; add(carro);
    for (const [x, y, z, plana] of [[-W - 4.3, 1.45, 0.3, false], [-W - 3.9, 0.1, 2.5, true]]) {
      const rueda = tronco(x, y, z, 0.6, 0.14, plana ? 'x' : 'z');
      if (plana) rueda.rotation.z = Math.PI / 2;
      add(rueda);
    }
    // Fuego apagado: corro de piedras, troncos quemados, brasas y humo.
    const fx = -W - 4.3, fz = -1.8;
    for (let i = 0; i < 9; i++) add(piedra(fx + Math.cos(i * 0.7) * 0.7, 0.08, fz + Math.sin(i * 0.7) * 0.7, 0.2, i));
    for (const [giro, y] of [[0.5, 0.1], [2.1, 0.18]]) { const m = tronco(fx, y, fz, 0.1, 0.95, 'x'); m.rotation.y = giro; add(m); }
    add(humo(fx, fz, time));
    light(fx, 0.6, fz, '#ff7a30', 5);
    P('medieval/weaponrack.gltf', -W + 0.6, 3.4, { scale: 2.2, rot: 90 });
    P('dungeon/barrel_large.gltf', -W + 0.7, -D + 0.7);
    P('dungeon/crates_stacked.gltf', -W + 2.1, -D + 0.6, { scale: 0.8 });
    P('halloween/bone_A.gltf', -W + 0.7, D - 2 + rand() * 0.4, { rot: 30 });
    P('medieval/wheelbarrow.gltf', W - 2, -D + 0.8, { scale: 2, rot: 20 });
    for (const q of [-4.8, 4.6]) light(-W - 2.6, 1.6, q, '#ffb060', 6);
    light(-W + 0.8, 1.5, -D + 1, '#ffc070', 5);
    light(W - 3, 1.5, -D + 0.9, '#ffc070', 5);
  },
};

// ---------- Suelos ----------
const HIERBA = ['#6ea545', '#5c9440', '#7db24b', '#4f8a3a'];
const TIERRA = ['#b39366', '#a2835a', '#bd9f70'];
const GUIJARRO = ['#b4aa96', '#a39a89', '#c2b8a2'];

// Fuera de la sala y en el pasillo: hierba más oscura con un paso de tierra en el pasillo.
function calle(p, x, z, w, d) {
  p.fondo(x, z, w, d, '#4d8038');
  for (let i = 0; i < w * d * 0.5; i++) p.mancha(x + p.rand() * w, z + p.rand() * d, 0.5 + p.rand(), p.pick(['40,82,40', '128,170,64', '96,76,40']), 0.22);
  matas(p, w * d * 2, () => [x + p.rand() * w, z + p.rand() * d], ['#5d9440', '#3f7232', '#6fa446']);
  if (w <= 4.1) for (let q = z; q < z + d; q += 0.45) p.mancha(x + w / 2, q, 1.4, '163,128,82', 0.55);
}
// Matas de hierba: tres briznas en abanico.
function matas(p, n, sitio, colores) {
  const g = p.g;
  g.lineWidth = 0.035; g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const [x, z] = sitio();
    g.strokeStyle = p.pick(colores);
    g.beginPath();
    for (const k of [-1, 0, 1]) { g.moveTo(x, z); g.lineTo(x + k * 0.09, z - 0.13 - (k ? 0 : 0.05) - p.rand() * 0.04); }
    g.stroke();
  }
}
function punto(g, x, z, r, color) { g.fillStyle = color; g.beginPath(); g.arc(x, z, r, 0, TAU); g.fill(); }
// Tréboles y florecillas, sobre todo lejos del centro.
function floresYTreboles(p, W, D) {
  const g = p.g;
  const borde = () => {
    for (;;) { const x = (p.rand() * 2 - 1) * W, z = (p.rand() * 2 - 1) * D; if (Math.hypot(x / W, z / D) > 0.55 || p.rand() < 0.12) return [x, z]; }
  };
  for (let i = 0; i < 90; i++) {
    const [x, z] = borde(), a = p.rand() * TAU, color = p.pick(['#79b552', '#5ea044']);
    for (let k = 0; k < 3; k++) punto(g, x + Math.cos(a + k * 2.09) * 0.07, z + Math.sin(a + k * 2.09) * 0.07, 0.065, color);
    punto(g, x, z, 0.022, '#c4e096');
  }
  for (let i = 0; i < 75; i++) {
    const [x, z] = borde(), color = p.pick(['#f4eede', '#f2d25c', '#c9a8e0', '#f4eede']);
    for (let k = 0; k < 5; k++) punto(g, x + Math.cos(k * 1.257) * 0.06, z + Math.sin(k * 1.257) * 0.06, 0.04, color);
    punto(g, x, z, 0.035, '#d99a2c');
  }
}
// ---------- Detalles del suelo ----------
const OTONO = ['#c5a23e', '#a9b04a', '#b88a42', '#8f9a3c', '#a88046'];
function hojita(p, x, z, k = 1) {
  const { g } = p;
  g.save(); g.translate(x, z); g.rotate(p.rand() * TAU); g.scale(k, k);
  g.fillStyle = p.pick(OTONO); g.beginPath(); g.ellipse(0, 0, 0.13, 0.065, 0, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(70,44,20,0.5)'; g.lineWidth = 0.014; g.beginPath(); g.moveTo(-0.15, 0); g.lineTo(0.1, 0); g.stroke(); g.restore();
}
// Punto al azar dentro de un corro, más junto en el centro.
const cerca = (p, x, z, r) => { const a = p.rand() * TAU, q = r * p.rand(); return [x + Math.cos(a) * q, z + Math.sin(a) * q * 0.8]; };
function hojarasca(p, x, z, r) {   // montón de hojas secas
  p.mancha(x, z, r * 1.15, '92,66,34', 0.45);
  for (let i = 0; i < r * r * 60; i++) hojita(p, ...cerca(p, x, z, r), 0.9 + p.rand() * 0.4);
}
function calva(p, x, z, r) {   // parche de tierra con hierba comiéndole el borde
  for (let i = 0; i < 7; i++) p.mancha(...cerca(p, x, z, r * 0.7), r * (0.5 + p.rand() * 0.4), p.pick(['148,132,80', '128,112,66', '162,144,92']), 0.45);
  for (let i = 0; i < r * 5; i++) { const [a, b] = cerca(p, x, z, r), w = 0.07 + p.rand() * 0.13; p.losa(a, b, w * 1.3, w, p.pick(GUIJARRO), w * 0.45); }
  matas(p, r * 26, () => { const a = p.rand() * TAU, q = r * (0.75 + p.rand() * 0.4); return [x + Math.cos(a) * q, z + Math.sin(a) * q * 0.85]; }, HIERBA);
}
function musgo(p, x, z, r) {
  for (let i = 0; i < 6; i++) p.mancha(...cerca(p, x, z, r), r * 0.55, p.pick(['58,110,58', '84,132,52']), 0.42);
  for (let i = 0; i < r * r * 70; i++) punto(p.g, ...cerca(p, x, z, r), 0.025 + p.rand() * 0.035, p.pick(['#8fbf58', '#5c9444', '#a8cc6c']));
}
function humedal(p, x, z, r) {   // tierra mojada, charco y juncos
  p.mancha(x, z, r * 2, '44,52,34', 0.55); p.charco(x, z, r);
  matas(p, r * 40, () => { const a = p.rand() * TAU, q = r * (1.05 + p.rand() * 0.35); return [x + Math.cos(a) * q, z + Math.sin(a) * q]; }, ['#4f8a4a', '#7aa84c', '#3f7440']);
}
// Raíz pintada: se afina y se abre en ramas.
function raiz(p, x, z, a, largo, w = 0.3) {
  const ramas = [], traza = (x0, z0, a0, l, w0) => {
    const pts = [[x0, z0, w0]]; let q = a0;
    const n = Math.max(4, Math.round(l / 0.22));
    for (let i = 1; i <= n; i++) {
      q += (p.rand() - 0.5) * 0.42; const [u, v] = pts[i - 1], k = 1 - i / n;
      pts.push([u + Math.cos(q) * 0.22, v + Math.sin(q) * 0.22, w0 * (0.18 + 0.82 * k)]);
      if (w0 > 0.12 && i > 1 && i < n - 2 && p.rand() < 0.3) traza(pts[i][0], pts[i][1], q + (p.rand() < 0.5 ? -1 : 1) * (0.5 + p.rand() * 0.4), l * k * 0.6, pts[i][2] * 0.65);
    }
    ramas.push(pts);
  };
  traza(x, z, a, largo, w);
  const { g } = p; g.lineCap = 'round';
  for (const [k, color, o] of [[1.35, 'rgba(30,24,14,0.3)', 0.07], [1, '#74543a', 0], [0.35, '#9c7a54', -0.045]]) {
    g.strokeStyle = color;
    for (const pts of ramas) for (let i = 1; i < pts.length; i++) { g.lineWidth = pts[i][2] * k; g.beginPath(); g.moveTo(pts[i - 1][0], pts[i - 1][1] + o); g.lineTo(pts[i][0], pts[i][1] + o); g.stroke(); }
  }
}
// Sombra de la copa de un árbol, con la luz colándose entre las hojas.
function sombraCopa(p, x, z, r) {
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + p.rand(), k = i ? r * 0.55 : 0; p.mancha(x + Math.cos(a) * k, z + Math.sin(a) * k * 0.85, r * (0.5 + p.rand() * 0.2), '14,42,30', 0.27); }
  for (let i = 0; i < r * 16; i++) { const a = p.rand() * TAU, k = r * (0.5 + p.rand() * 0.55); p.g.fillStyle = 'rgba(14,42,30,0.16)'; p.g.beginPath(); p.g.ellipse(x + Math.cos(a) * k, z + Math.sin(a) * k * 0.85, 0.16 + p.rand() * 0.2, 0.1 + p.rand() * 0.1, a, 0, TAU); p.g.fill(); }
  for (let i = 0; i < r * 4; i++) p.mancha(...cerca(p, x, z, r * 0.9), 0.16 + p.rand() * 0.22, '232,240,140', 0.34);
}
// Sendero de puerta a puerta: `x(z)` marca por dónde pasa. El ancho cambia y la hierba se mete en los bordes.
function sendero(p, D, x, ancho) {
  const { g } = p, f = [p.rand() * 9, p.rand() * 9];
  const borde = (z, s) => ancho / 2 + Math.sin(z * 1.7 + f[0] + s) * 0.15 + Math.sin(z * 4.3 + f[1] * s) * 0.09 + Math.sin(z * 9.1 + s * 2) * 0.04;
  // El borde se mide en perpendicular al camino, para que no se estreche en las curvas.
  const lado = (z, s, m = 0) => { const d = (x(z + 0.05) - x(z - 0.05)) / 0.1, l = Math.hypot(1, d), q = s * (borde(z, s) + m); return [x(z) + q / l, z - (q * d) / l]; };
  const traza = (m, color) => {
    g.fillStyle = color; g.beginPath();
    for (let z = -D - 0.6; z <= D + 0.6; z += 0.12) g.lineTo(...lado(z, 1, m));
    for (let z = D + 0.6; z >= -D - 0.6; z -= 0.12) g.lineTo(...lado(z, -1, m));
    g.fill();
  };
  traza(0.24, 'rgba(98,104,50,0.4)'); traza(0.08, '#8a6d47'); traza(-0.09, '#a88a5e');
  for (let z = -D; z < D; z += 0.24) p.mancha(x(z) + (p.rand() - 0.5) * ancho * 0.7, z, 0.3 + p.rand() * 0.45, p.pick(['206,176,126', '118,92,60', '96,108,52']), 0.3);
  // Rodadas hundidas, piedras sueltas de varios tamaños y alguna losa.
  g.strokeStyle = 'rgba(92,68,42,0.28)'; g.lineWidth = 0.14; g.lineCap = 'round';
  for (const s of [-1, 1]) for (let z = -D; z < D; z += 1.5 + p.rand()) { g.beginPath(); for (let q = z; q < z + 1; q += 0.15) g.lineTo(...lado(q, s, -ancho * 0.29)); g.stroke(); }
  for (let z = -D + 0.1; z < D; z += 0.2 + p.rand() * 0.45) {
    const w = 0.1 + p.rand() ** 2 * 0.34, [a, b] = lado(z, p.rand() < 0.5 ? -1 : 1, -p.rand() * 0.25);
    p.losa(a - w / 2, b - w / 3, w, w * 0.75, p.pick(GUIJARRO), w * 0.35);
  }
  for (let z = -D + 0.9; z < D - 0.5; z += 1.7 + p.rand() * 1.6) p.losa(x(z) - 0.35 + (p.rand() - 0.5) * 0.9, z, 0.4 + p.rand() * 0.4, 0.3 + p.rand() * 0.2, p.pick(TIERRA), 0.16);
  // Lenguas de hierba que invaden el camino y matas en el borde.
  for (let i = 0; i < 9; i++) {
    const s = i % 2 ? 1 : -1, z = -D + 1 + ((i + p.rand() * 0.7) / 9) * (2 * D - 2), [a, b] = lado(z, s, 0.1), r = 0.3 + p.rand() * 0.35;
    for (let j = 0; j < 4; j++) p.mancha(...cerca(p, a, b, r), r * 0.8, '96,150,62', 0.6);
    matas(p, 16, () => cerca(p, a, b, r * 1.2), HIERBA);
  }
  matas(p, 190, () => lado((p.rand() * 2 - 1) * D, p.rand() < 0.5 ? -1 : 1, p.rand() * 0.3 - 0.06), HIERBA);
}
const SUELOS = {
  // Sendero: camino serpenteante con raíces que asoman.
  glade(p, W, D) {
    const x = (z) => Math.sin((z / D) * Math.PI) * 3.4;
    sendero(p, D, x, 2.3);
    for (const q of [[-9.4, -5.2, 1.3], [-5.4, 1.2, 1.1], [8.6, 0.6, 1.4], [4.6, -5.8, 1]]) calva(p, ...q);
    musgo(p, -10.4, 1.6, 1.3); musgo(p, 6.6, -3.4, 1.1); musgo(p, -7.4, 6.6, 1.2); humedal(p, -9.3, 5.4, 0.7);
    for (const q of [[-W, -3.6, 0.35, 4.2], [-W, 3.4, 0.1, 3.4, 0.24], [W, -2.4, 2.8, 4], [-6.4, -D, 1.2, 3.2], [7.4, D, -1.9, 3.4], [W, 5.2, 3.4, 2.6, 0.22]]) raiz(p, ...q);
    // Hojas amontonadas en las curvas.
    hojarasca(p, 5.7, 3.4, 1.5); hojarasca(p, -5.9, -4.4, 1.3); hojarasca(p, 10.4, -6.3, 1);
    for (const q of [[-9.6, -1.4, 2.8], [7.6, -5.4, 2.7], [-6.6, 5.9, 2.3], [9.8, 4.4, 2.6], [1.8, 6.7, 1.7]]) sombraCopa(p, ...q);
  },
  // Claro de las Setas: corro de setas pintado y tierra húmeda.
  mushrooms(p, W, D) {
    p.mancha(0, 0, 5.6, '92,76,48', 0.62);
    p.mancha(-1, 0.6, 3.4, '70,58,42', 0.4);
    sendero(p, D, (z) => -Math.sin((z / D) * Math.PI) * 2, 1.8);
    for (const q of [[-9.6, -4.6, 1.2], [6.4, 5.8, 1.1], [10, -1, 1]]) calva(p, ...q);
    for (const q of [[-8.6, 0.4, 1.6], [3.4, -6.2, 1.3], [8.6, 4.6, 1.9], [-4, 6.4, 1.2], [0.6, -1.8, 1.4]]) musgo(p, ...q);
    for (const q of [[-W, -2, 0.2, 3], [W, 1.6, 3, 3], [4.6, -D, 1.8, 2.4, 0.22]]) raiz(p, ...q);
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * TAU + p.rand() * 0.08, x = Math.cos(a) * (6 + p.rand() * 0.35), z = Math.sin(a) * (4.7 + p.rand() * 0.3), r = 0.17 + p.rand() * 0.12;
      if (Math.abs(x) < 1.2) continue;   // el sendero corta el corro
      p.mancha(x, z, r * 2.6, '40,30,30', 0.35);
      p.losa(x - r * 0.35, z, r * 0.7, r * 1.1, '#e3d6b8', r * 0.3);
      p.piedra((c, m) => c.ellipse(x, z, Math.max(0.01, r - m), Math.max(0.01, r * 0.75 - m), 0, 0, TAU), p.pick(['#b9775c', '#c79a62', '#9a7aa4']));
      for (const [dx, dz] of [[-0.45, -0.1], [0.2, -0.35], [0.4, 0.2]]) punto(p.g, x + dx * r, z + dz * r, r * 0.14, '#efe5cc');
    }
    humedal(p, -8.4, 3.8, 0.85); humedal(p, 8, -4.2, 0.7); hojarasca(p, -10.2, 6.6, 1);
    for (const q of [[-9.4, -5.6, 2.7], [9.6, -6, 2.3], [-7, 6.8, 2], [9.8, 1.4, 2.4], [4.8, 7, 1.8]]) sombraCopa(p, ...q);
  },
  // Campamento: tierra pisada, ceniza, huellas y alfombras viejas.
  camp_ruins(p, W, D) {
    for (let i = 0; i < 70; i++) {
      const a = p.rand() * TAU, r = Math.sqrt(p.rand());
      p.mancha(Math.cos(a) * r * 8.5, Math.sin(a) * r * 5.4, 1.2 + p.rand() * 1.5, p.pick(['158,124,82', '142,112,76', '170,138,94']), 0.55);
    }
    const x = (z) => Math.sin((z / D) * Math.PI) * 1.7 + Math.sin((z / D) * Math.PI * 3) * 0.6;
    sendero(p, D, x, 1.9);
    const g = p.g;
    const alfombra = (cx, cz, w, h, giro, a, b) => {
      g.save(); g.translate(cx, cz); g.rotate(giro);
      g.fillStyle = 'rgba(30,20,16,0.3)'; g.fillRect(-w / 2 + 0.07, -h / 2 + 0.07, w, h);
      g.fillStyle = a; g.fillRect(-w / 2, -h / 2, w, h);
      g.strokeStyle = b; g.lineWidth = 0.09; g.strokeRect(-w / 2 + 0.18, -h / 2 + 0.18, w - 0.36, h - 0.36);
      g.fillStyle = b;
      for (let q = -w / 2 + 0.7; q < w / 2 - 0.5; q += 0.62) { g.beginPath(); g.moveTo(q, -0.26); g.lineTo(q + 0.22, 0); g.lineTo(q, 0.26); g.lineTo(q - 0.22, 0); g.fill(); }
      g.strokeStyle = '#cbb892'; g.lineWidth = 0.035;
      for (let q = -h / 2 + 0.06; q < h / 2; q += 0.13) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * w / 2, q); g.lineTo(s * (w / 2 + 0.2), q + 0.03); g.stroke(); }
      for (let i = 0; i < 16; i++) p.mancha((p.rand() - 0.5) * w, (p.rand() - 0.5) * h, 0.3 + p.rand() * 0.4, '130,104,72', 0.4);
      g.restore();
    };
    for (const q of [[W, 6, 3.3, 3], [-W, -6.2, 0.4, 2.8], [3.8, -D, 1.3, 2.6, 0.24]]) raiz(p, ...q);
    musgo(p, -10.4, 6.8, 1.2); musgo(p, 10.2, -1, 1.2); hojarasca(p, 10.2, 6.6, 1.2); hojarasca(p, -4.4, -6.8, 1);
    alfombra(-7.6, 3.6, 3.4, 2, 0.22, '#5f7686', '#c4ac78');
    alfombra(6.8, -4.8, 3, 1.8, -0.14, '#9a7a4c', '#54695a');
    alfombra(7.8, 3.8, 2.2, 1.4, 0.5, '#70627c', '#bda982');
    for (const [cx, cz, r] of [[-9, -3, 1.4], [5.4, 4.8, 0.8]]) {
      p.mancha(cx, cz, r * 1.5, '50,44,42', 0.6);
      for (let i = 0; i < 90; i++) { const a = p.rand() * TAU, q = Math.sqrt(p.rand()) * r; punto(g, cx + Math.cos(a) * q, cz + Math.sin(a) * q * 0.75, 0.02 + p.rand() * 0.05, p.pick(['#77716c', '#948e86', '#4a4240'])); }
    }
    for (const q of [[-10, 0.6, 2.4], [9.4, -6.4, 2.4], [-5, 7, 2], [9.6, 2.6, 2.6], [-4.6, -4.4, 1.8]]) sombraCopa(p, ...q);
    // Huellas: dos rastros de pisadas.
    for (const [x0, z0, x1, z1] of [[-7.6, -2.2, -0.8, 3.4], [0.8, -5.8, 7, -0.4]]) {
      const n = 14, a = Math.atan2(z1 - z0, x1 - x0);
      for (let i = 0; i < n; i++) {
        const k = i / n, s = i % 2 ? 0.17 : -0.17;
        g.save(); g.translate(x0 + (x1 - x0) * k - Math.sin(a) * s, z0 + (z1 - z0) * k + Math.cos(a) * s); g.rotate(a);
        g.fillStyle = 'rgba(70,48,30,0.45)'; g.beginPath(); g.ellipse(0.05, 0, 0.15, 0.09, 0, 0, TAU); g.ellipse(-0.17, 0, 0.07, 0.065, 0, 0, TAU); g.fill();
        g.restore();
      }
    }
  },
};

function pintar(p, W, D, tema) {
  const g = p.g;
  p.fondo(-W, -D, 2 * W, 2 * D, '#649a42');
  for (let i = 0; i < 130; i++) p.mancha((p.rand() * 2 - 1) * W, (p.rand() * 2 - 1) * D, 0.8 + p.rand() * 1.8, p.pick(['62,112,46', '146,184,70', '92,146,58', '120,128,56']), 0.3);
  matas(p, 900, () => [(p.rand() * 2 - 1) * W, (p.rand() * 2 - 1) * D], HIERBA);
  // Orillas y lecho del arroyo (fuera, al oeste): el agua va encima (montar).
  for (let z = p.z0; z < D; z += 0.25) p.mancha(rio(W, z), z, 1.5, '96,78,48', 0.7);
  SUELOS[tema]?.(p, W, D);
  floresYTreboles(p, W, D);
  // Hojas caídas, sombra de la empalizada y claros de sol.
  for (let i = 0; i < 170; i++) {
    const x = (p.rand() * 2 - 1) * W, z = (p.rand() * 2 - 1) * D;
    if (Math.hypot(x / W, z / D) < 0.5 && p.rand() < 0.85) continue;
    hojita(p, x, z, 0.92);
  }
  for (let i = 0; i < 50; i++) {
    const norte = p.rand() < 0.5, k = p.rand() * 2 - 1;
    p.mancha(norte ? k * W : -W + p.rand() * 0.6, norte ? -D + p.rand() * 0.6 : k * D, 0.6 + p.rand() * 0.9, '30,58,34', 0.34);
  }
  for (const [x, z, r] of [[-7, -3, 2.2], [6, 2, 2.6], [-2, 5, 1.8], [8.5, -5, 1.6]]) p.mancha(x, z, r, '255,232,150', 0.14);
}

// Lo que usa buildZona (scene.js).
export const BOSQUE = {
  calle,
  pintar,
  montar,
  muestras(time) {
    const uno = () => new THREE.PlaneGeometry(0.2, 0.2);
    return [new THREE.Mesh(uno(), materialBosque()), viva(uno(), 'agua', time), viva(uno(), 'rayo', time),
      bichos([[0, 0, 0]], () => 0.5, time), humo(0, 0, time)];
  },
};
