// Jefe 5, Belcebú del Cotillón: una verbena poseída. Escenario enorme, pista de baile que late y una bola de
// discoteca con cuernos y gorro. Se apunta en la lista de jefes de arenas.js.
import * as THREE from 'three';
import { JEFES, Taller, punto, campana, barrica, materialHaz, FOSO, LISO, TABLA, METAL, TELA, LUNARES, ALTAVOZ } from './arenas.js';
import { orlaFeria } from './jefes.js';
import { suelto } from './archimaga.js';
import { burbuja } from './champinon.js';
import { TAU } from './suelos.js';
import { banco } from './cementerio.js';
import { puesto } from './pueblo.js';
import * as A from './aldea.js';

const ROSA = '#ff4aa8', AZUL = '#4ac0ff', VERDE = '#7aea6a', ORO = '#ffd24a', MORADO = '#b070ff', COLORES = [ROSA, ORO, AZUL, VERDE, MORADO];
const OSCURO = '#4a3a5c', NEGRO = '#2c2038', ACERO = '#b0a8c4', HUESO = '#f0dcae';
const RITMO = 2.05;   // golpes por segundo: lo siguen la pista, los altavoces y el público
const golpe = (q) => Math.max(0, 1 - ((q * RITMO) % 1) * 2.2);

// ---------- La pista: baldosas que se encienden al compás y tres focos de color que se pasean ----------
// Flojito a propósito: los avisos rojos de los ataques tienen que verse por encima.
export const materialPista = (time) => new THREE.ShaderMaterial({
  uniforms: { time }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform float time; varying vec2 vP;
    float h(vec2 p) { return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); }
    vec3 tono(float k) { return k < 0.25 ? vec3(1.0, 0.25, 0.75) : k < 0.5 ? vec3(0.2, 0.6, 1.0) : k < 0.75 ? vec3(0.3, 0.95, 0.4) : vec3(0.7, 0.4, 1.0); }
    void main() {
      float g = time * ${(RITMO / 2).toFixed(3)}, n = floor(g), r = length(vP);
      vec2 q = vP / 1.5, c = floor(q), f = abs(fract(q) - 0.5);
      float borde = 1.0 - smoothstep(0.40, 0.47, max(f.x, f.y));
      float viva = step(0.7, h(c + n * 7.0)) * (1.0 - fract(g)) + step(0.7, h(c + (n - 1.0) * 7.0)) * max(0.0, 0.25 - fract(g));
      vec3 color = tono(h(c * 3.1 + n)) * viva * borde * 0.17 * (1.0 - smoothstep(8.7, 9.6, r));
      for (int i = 0; i < 3; i++) {
        float a = float(i) * 2.094;
        vec2 p = vec2(sin(time * 0.6 + a * 2.0) * 5.8, cos(time * 0.47 + a) * 5.8);
        color += (i == 0 ? vec3(1.0, 0.3, 0.7) : i == 1 ? vec3(0.25, 0.65, 1.0) : vec3(0.35, 1.0, 0.4)) * (1.0 - smoothstep(1.5, 2.3, length(vP - p))) * 0.13;
      }
      gl_FragColor = vec4(color, 1.0);
      #include <colorspace_fragment>
    }`,
});
export const muestraPista = () => new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.1), materialPista({ value: 0 }));

function estrella(o, r, x, y, z, color, rot) { const f = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + TAU / 4, q = i % 2 ? r * 0.45 : r; f.lineTo(Math.cos(a) * q, Math.sin(a) * q); } o.forma(new THREE.ShapeGeometry(f), LISO, color, [x, y, z], rot); }
// Foco que barre: el haz es una malla translúcida que gira desde el soporte.
function foco(t, [x, y, z], rot, s, color, fase) {
  const q = new Taller(materialHaz()).cil(1.25, 0.16, 5.4, 0, -5.4, 0, LISO, color, 16), g = new THREE.Group(), m = q.malla();
  g.position.set(x, y, z); g.rotation.y = (rot * Math.PI) / 180; g.scale.setScalar(s); g.userData.noMerge = true;
  m.castShadow = m.receiveShadow = false; m.renderOrder = 5; g.add(m);
  m.onBeforeRender = () => { const k = t.time.value; m.rotation.set(-0.62 + Math.sin(k * 0.9 + fase) * 0.28, 0, Math.sin(k * 0.7 + fase * 1.7) * 0.42); m.updateMatrixWorld(); };
  t.add(g);
}
// Torre de altavoces; los conos laten con la música.
function altavoces(t, o, en, x, z, cajas, rot, s) {
  let y = en.y;
  for (const [k, i] of cajas.map((c, i) => [c, i])) {
    o.caja(k, k, 1.1, x, y, z, LISO, i % 2 ? '#5a4a70' : OSCURO).caja(k * 0.94, k * 0.94, 0.03, x, y + k * 0.03, z + 0.56, LISO, NEGRO);
    const p = en(x, y + k * 0.46, z + 0.6);
    suelto(t, p, rot, s, (q) => q.disco(k * 0.4, 0, 0, 0, LISO, '#6e5e88').disco(k * 0.33, 0, 0, 0.02, LISO, '#352848').bola(k * 0.15, 0, 0, 0.02, METAL, '#e6dcf4', [1, 1, 0.5]), (m, q) => { m.scale.setScalar(1 + golpe(q) * 0.13); });
    y += k;
  }
}
// Siluetas de cartón del público, con cuernos y brazos en alto, saltando al compás.
function publico(t, x, z, rot, n, s = 1, color = '#3a2350') {
  for (const par of [0, 1]) suelto(t, [x, 0, z], rot, s, (o) => { for (let i = par; i < n; i += 2) {
    const u = (i - (n - 1) / 2) * 0.62, h = 0.85 + ((i * 7) % 4) * 0.1, d = par * -0.35;
    o.cil(0.25, 0.2, h, u, -0.2, d, LISO, color, 8).bola(0.2, u, h + 0.02, d, LISO, color);
    for (const q of [-1, 1]) { o.forma(new THREE.ConeGeometry(0.05, 0.2, 5), LISO, color, [u + q * 0.13, h + 0.22, d], [0, 0, -q * 0.4]); o.cil(0.06, 0.05, 0.6, u + q * 0.33, h - 0.25, d, LISO, color, 6, [0, 0, -q * (0.35 + (i % 3) * 0.15)]); }
  } }, (m, q) => { m.position.y = golpe(q + par * 0.24) * 0.2; });
}
function mesaAlta(o, x, z, giro = 0) {
  o.cil(0.32, 0.32, 0.06, x, 0, z, METAL, ACERO, 12).cil(0.05, 0.05, 1, x, 0, z, METAL, ACERO, 6).cil(0.48, 0.48, 0.07, x, 1, z, LISO, '#f4e4f0', 14).cil(0.5, 0.42, 0.32, x, 0.72, z, TELA, giro ? '#7a4ac0' : '#d8488a', 14);
  for (const [a, c] of [[0.3, '#ff8ac0'], [2.2, '#8ae0ff'], [4.2, '#ffe08a']]) o.cil(0.05, 0.08, 0.2, x + Math.cos(a + giro) * 0.26, 1.07, z + Math.sin(a + giro) * 0.26, LISO, c, 8);
}
function racimoGlobos(o, x, y, z, n, s = 1) { for (let i = 0; i < n; i++) { const a = i * 2.4, q = Math.sqrt(i / n) * 0.75 * s; o.bola(0.33 * s, x + Math.cos(a) * q, y + ((i * 5) % 7) * 0.13 * s, z + Math.sin(a) * q, LISO, COLORES[i % 5], [1, 1.15, 1]); } }

JEFES[4] = {
  piedra: '#a87ab4', orilla: '#5a4068', dado: [5, 2], escala: 0.88, lejos: 2.6, fuegos: [], cuerdas: '#7a5a80', sinCuerda: 1,   // sin banderines por delante del escenario
  hueco: (gr) => Math.abs(((gr + 135 + 540) % 360) - 180) < 11,   // por ahí sale la pasarela
  // Borde de plaza: bordillo de colores que sigue la forma alargada, con una bombilla en cada tramo.
  borde(t, enPuerta) {
    const { o, l, R } = t, n = 72;
    for (let i = 0; i < n; i++) {
      const gr = (i + 0.5) * (360 / n), r = R + 0.2 + orlaFeria((gr * Math.PI) / 180), [x, z, rot] = punto(gr, r); if (enPuerta(x, z, 2.4) || this.hueco(gr)) continue;
      o.marco(x, z, rot).caja(1.13, x + z < -4 ? 0.6 : 0.48, 0.42, 0, -0.3, 0, LISO, i % 2 ? '#f0dfe8' : '#c04a90');
      if (i % 2) l.marco(x, z, rot).bola(0.1, 0, x + z < -4 ? 0.37 : 0.26, 0, LISO, COLORES[(i >> 1) % 5]);
    }
  },
  // El foso: energía festiva. Burbujas de champán rosa, estrellas y chispas que flotan.
  foso(t, x, z, i) {
    if (i % 3 === 0) t.flota(0.45 + t.rand() * 0.3, x, z, (l, y) => { estrella(l, 0.26, 0, y, 0, i % 2 ? '#ffe89a' : '#ffb0e8'); estrella(l, 0.26, 0, y, -0.01, i % 2 ? '#ffe89a' : '#ffb0e8', [0, Math.PI / 2, 0]); });
    else if (i % 3 === 1) { burbuja(t, x, z, 0.24 + t.rand() * 0.2, '#ff8ad8', '#ffe8fa'); burbuja(t, x + 0.5, z - 0.3, 0.16, '#ffb0e8', '#ffffff'); }
    else t.o.marco().roca(0.26 + t.rand() * 0.2, x, 0, z, '#6e3a68', 0.7, t.rand() * 6);
  },

  grande(t) {
    const { o, l } = t, k = 0.88, giro = 45, F = (x, y, z) => { const [u, v] = t.sitio(x, z); return [u, y * k, v]; };
    // Tarima en dos alturas y pasarela que cruza el foso hasta la pista.
    o.caja(17, 0.7, 4.2, 0, 0, -0.5, TABLA, '#6a3f58').caja(17.2, 0.12, 4.4, 0, 0.7, -0.5, TABLA, '#b0708a').caja(9.6, 0.45, 2.8, 0, 0.8, -1, TABLA, '#7a4a66').caja(9.8, 0.1, 3, 0, 1.25, -1, TABLA, '#c8849c');
    o.caja(3.8, 0.42, 4.2, 0, -0.05, 3.5, TABLA, '#6a3f58').caja(4, 0.1, 4.2, 0, 0.36, 3.5, TABLA, '#c07a98').caja(3.4, 0.2, 0.5, 0, 0, 5.75, TABLA, '#c07a98');
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) l.bola(0.1, s * 1.9, 0.52, 1.8 + i * 0.62, LISO, COLORES[i % 5]);
    for (let i = 0; i < 32; i++) if (Math.abs(i - 15.5) > 4) l.bola(0.1, -8.2 + i * 0.529, 0.45, 1.65, LISO, COLORES[i % 5]);
    // Telón: fondo morado con estrellas y cortinas recogidas a los lados.
    o.caja(13, 5.6, 0.2, 0, 0.8, -2.5, TELA, '#8a48c0'); for (let i = 0; i < 26; i++) estrella(l, 0.09 + (i % 3) * 0.05, -4.6 + ((i * 37) % 93) / 10, 2 + ((i * 23) % 40) / 10, -2.36, i % 3 ? '#ffe89a' : '#ffb0e8');
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) { const x = s * (6.2 - i * 0.52); o.tubo([[x, 6, -1.9 + (i % 2) * 0.12], [x + s * 0.05, 4.2, -1.8], [s * (5.9 - i * 0.18), 2.8, -1.75], [s * (6 - i * 0.3), 1, -1.8]], 0.34, TELA, i % 2 ? '#ff6ab4' : '#e04a9c', 10); }
      o.aro(0.62, 0.1, s * 5.65, 2.75, -1.65, METAL, ORO, [Math.PI / 2 + 0.2, 0, 0]);
      // Pórtico: torres de celosía.
      for (const [dx, dz] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) o.cil(0.07, 0.07, 6.2, s * 8 + dx, 0.75, 0.6 + dz, METAL, ACERO, 6);
      for (let i = 0; i < 8; i++) o.caja(0.86, 0.06, 0.06, s * 8, 1.1 + i * 0.72, 0.92, METAL, ACERO, [0, 0, i % 2 ? 0.7 : -0.7]);
      altavoces(t, o, Object.assign((a, b, c) => F(a, b, c), { y: 0.82 }), s * 6.1, 0.45, [1.9, 1.7, 1.4], giro, k);
      racimoGlobos(o, s * 8, 6.9, 0.7, 11, 1.1);
      // Cañones de chispas en las esquinas.
      o.cil(0.32, 0.24, 0.5, s * 3.3, 0.82, 1.25, METAL, '#6a5a80', 10); const [u, , v] = F(s * 3.3, 0, 1.25); t.flame(u, 1.35, v, 0.62, ['#ffb020', '#fffbd8']);
    }
    for (const y of [6.55, 7.05]) o.caja(16.6, 0.12, 0.12, 0, y, 0.6, METAL, ACERO); for (let i = 0; i < 20; i++) o.caja(0.95, 0.06, 0.06, -7.8 + i * 0.82, 6.82, 0.6, METAL, ACERO, [0, 0, i % 2 ? 0.6 : -0.6]);
    // El rótulo, con sus cuernos.
    { const [x, y, z] = F(0, 7, 0.95); A.letrero(t, x, y, z, giro, 5.6, '★ ¡COTILLÓN! ★', '#8a1a68'); } for (let i = 0; i < 15; i++) for (const y of [6.32, 7.72]) l.bola(0.09, -3.3 + i * 0.472, y, 1, LISO, i % 2 ? '#ffe89a' : ROSA);
    for (const s of [-1, 1]) o.tubo([[s * 3.2, 7, 0.9], [s * 4.1, 7.1, 0.9], [s * 4.5, 7.7, 0.9], [s * 4.3, 8.3, 0.9]], 0.25, LISO, HUESO, 10);
    // La bombilla que falla: parpadea a su aire, como en toda verbena que se precie.
    for (const [x, y, f] of [[2.36, 7.73, 0], [-8, 6.2, 2], [5, 6.4, 4]]) suelto(t, F(x, y, 1.05), giro, k, (_, q) => q.bola(0.15, 0, 0, 0, LISO, '#fff6c0'), (m, q) => { m.scale.setScalar(Math.sin(q * 23 + f) * Math.sin(q * 3.1 + f) > 0.1 ? 1 : 0.35); });
    // ---- La gran bola de discoteca, con cuernos, gorro de fiesta y mirada de pocos amigos.
    const [by, r] = [3.75, 1.45];
    o.cil(0.05, 0.05, 1, 0, 5.6, 0.7, METAL, ACERO, 6);
    suelto(t, F(0, by, 0.7), giro, k, (q, w) => { q.forma(new THREE.IcosahedronGeometry(r, 3), METAL, '#c8c0ec', [0, 0, 0]);
      for (let j = 1; j < 9; j++) { const b = (j / 9) * Math.PI, n = Math.round(Math.sin(b) * 17); for (let i = 0; i < n; i++) { const a = (i / n) * TAU, c = (i * 5 + j * 3) % 7, p = [Math.sin(b) * Math.sin(a) * r * 1.005, Math.cos(b) * r * 1.005, Math.sin(b) * Math.cos(a) * r * 1.005]; (c < 2 ? w : q).forma(new THREE.PlaneGeometry(0.4, 0.4).rotateX(b - Math.PI / 2), LISO, c < 2 ? ['#ff9ad8', '#a0e4ff'][c] : ['#f4f0ff', '#b8a8e0', '#8a7cc0', '#d8d0f8', '#a090d0'][c - 2], p, [0, a, 0]); } } }, (m, q) => { m.rotation.y = q * 0.5; });
    for (const s of [-1, 1]) { o.tubo([[s * 0.95, by + 0.95, 0.75], [s * 1.6, by + 1.25, 0.8], [s * 1.95, by + 1.85, 0.8], [s * 1.75, by + 2.45, 0.8]], 0.24, LISO, HUESO, 12);
      o.disco(0.46, s * 0.56, by + 0.18, 0.7 + r + 0.03, LISO, NEGRO, [0, s * 0.2, 0]); l.disco(0.33, s * 0.54, by + 0.16, 0.7 + r + 0.09, LISO, '#ffe23a', [0, s * 0.2, 0]); o.disco(0.14, s * 0.47, by + 0.12, 0.7 + r + 0.13, LISO, NEGRO).caja(0.95, 0.2, 0.12, s * 0.58, by + 0.44, 0.7 + r + 0.08, LISO, NEGRO, [0, s * 0.2, s * 0.42]); }
    o.tubo([[-0.7, by - 0.42, 0.7 + r * 0.93], [-0.35, by - 0.66, 0.7 + r * 0.98], [0.35, by - 0.66, 0.7 + r * 0.98], [0.75, by - 0.36, 0.7 + r * 0.92]], 0.07, LISO, NEGRO, 12); for (const x of [-0.36, 0.36]) o.forma(new THREE.ConeGeometry(0.1, 0.26, 4), LISO, '#fff6e0', [x, by - 0.78, 0.7 + r * 0.99], [Math.PI, 0, 0]);
    o.cil(0.66, 0.02, 1.5, 0.12, by + 1.28, 0.7, LUNARES, '#ffcf3a', 16, [0, 0, -0.12]).bola(0.19, 0.23, by + 2.8, 0.7, LISO, ROSA); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; o.bola(0.13, 0.05 + Math.cos(a) * 0.64, by + 1.32, 0.7 + Math.sin(a) * 0.64, LISO, i % 2 ? '#ffffff' : ROSA); }
    // Focos móviles.
    for (const [x, c, f] of [[-4.6, ROSA, 0], [-2.7, AZUL, 2], [2.7, VERDE, 4], [4.6, ORO, 1]]) { o.cil(0.3, 0.2, 0.55, x, 6.1, 0.85, METAL, OSCURO, 10); l.bola(0.2, x, 6.08, 0.95, LISO, c); foco(t, F(x, 6.1, 0.9), giro, k, c, f); }
    // Micrófono y tambores en la tarima.
    o.cil(0.28, 0.28, 0.06, 2.2, 1.35, -0.1, METAL, OSCURO).cil(0.04, 0.04, 1.3, 2.2, 1.35, -0.1, METAL, '#ddd', 6).bola(0.13, 2.2, 2.72, -0.1, METAL, OSCURO);
    o.cil(0.6, 0.6, 0.5, -2.8, 1.35, -0.8, TELA, '#d8488a', 16, [Math.PI / 2, 0, 0]).disco(0.56, -2.8, 1.6, -0.53, LISO, '#fff6e4').cil(0.32, 0.32, 0.32, -3.6, 1.6, -0.5, TELA, '#4a9ad8', 12).cil(0.32, 0.32, 0.32, -2, 1.6, -0.5, TELA, '#e0a83a', 12).cil(0.42, 0.42, 0.04, -3.9, 2.6, -0.9, METAL, ORO, 14, [0.3, 0, 0.2]);
    let [u, , v] = F(-3.4, 0, 3); t.light(u, 4.6, v, '#ffa8dc', 20); [u, , v] = F(3.4, 0, 3); t.light(u, 4.6, v, '#a8d8ff', 20);
    for (const [x, c] of [[-5, ROSA], [5, AZUL], [0, ORO]]) { [u, , v] = F(x, 0, 3.4); t.halos.en(u, v, 2.8, c, 0.24); }
  },

  lados(t) {
    const { o, l, rand, R, add, con } = t, fuera = R + FOSO, en = (gr, r) => punto(gr, fuera + r);
    const base = (gr, r, s = 1, gira = 0) => { const [x, z, rot] = en(gr, r); for (const q of [o, l]) q.marco(x, z, rot + gira, s); return [x, z, rot + gira]; };
    // La luz de la pista: tapa todo el círculo, a ras de suelo.
    { const m = new THREE.Mesh(new THREE.CircleGeometry(R, 48), materialPista(t.time)); m.rotation.x = -Math.PI / 2; m.position.y = 0.045; m.renderOrder = -3; m.userData.noMerge = true; add(m); }
    // Público a los lados del escenario.
    { let [x, z, r] = en(-171, 2.6); publico(t, x, z, r + 160, 7); [x, z, r] = en(-52, 2); publico(t, x, z, r + 160, 5); [x, z, r] = en(140, 4); publico(t, x, z, r + 180, 6, 0.95, '#432a5c'); }

    // Tómbola, con la rueda girando.
    { const [x, z, rot] = base(-22, 3, 1.1, -12), g = (rot * Math.PI) / 180; o.caja(3, 0.8, 0.7, 0, 0, 0.5, TABLA, '#8a4a78').caja(3.2, 0.1, 0.9, 0, 0.8, 0.5, TABLA, '#d88ab0'); for (const s of [-1, 1]) o.caja(0.14, 3, 0.14, s * 1.55, 0, -0.4, TABLA, '#8a4a78');
      o.caja(3.5, 0.12, 1.4, 0, 3, -0.1, TELA, '#e0509a', [0.2, 0, 0]); for (let i = 0; i < 12; i++) l.bola(0.08, -1.65 + i * 0.3, 2.82, 0.62, LISO, i % 2 ? '#ffe89a' : AZUL);
      suelto(t, [x - Math.sin(g) * 0.33, 1.98, z - Math.cos(g) * 0.33], rot, 1.1, (q) => { for (let i = 0; i < 10; i++) q.forma(new THREE.CircleGeometry(0.92, 4, (i / 10) * TAU, TAU / 10), LISO, i % 2 ? '#fff0dc' : COLORES[(i >> 1) % 5], [0, 0, 0]); q.aro(0.94, 0.07, 0, 0, 0, METAL, ORO).bola(0.15, 0, 0, 0.05, METAL, ORO); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; q.bola(0.05, Math.cos(a) * 0.94, Math.sin(a) * 0.94, 0.08, LISO, '#fff'); } }, (m, q) => { m.rotation.z = -q * 1.1 - Math.sin(q * 0.5) * 2; });
      o.forma(new THREE.ConeGeometry(0.13, 0.32, 4), LISO, '#fff', [0, 2.84, -0.2], [Math.PI, 0, 0]);
      const [a, , c] = [x + Math.sin(g) * 1.6, 0, z + Math.cos(g) * 1.6]; A.regalos(con, a + 0.9, c - 0.6, 5, 0.9); t.halos.en(a, c, 2.4, ROSA, 0.24); A.letrero(t, x + Math.sin(g) * 0.75, 3.72, z + Math.cos(g) * 0.75, rot, 2.6, 'TÓMBOLA', '#7a2a90'); }
    // Máquina de fuerza: la pesa sube, y casi nunca llega a la campana.
    { const [x, z, rot] = base(174, 2.7, 1.1, 14), g = (rot * Math.PI) / 180; o.caja(1.7, 0.35, 1.3, 0, 0, 0.2, TABLA, '#c23a84').caja(0.75, 4.3, 0.2, 0, 0.3, -0.25, LISO, '#5a3a90').caja(0.14, 3.7, 0.06, 0, 0.6, -0.12, LISO, NEGRO).cil(0.36, 0.36, 0.14, 0, 0.35, 0.55, LISO, ORO, 14);
      for (let i = 0; i < 9; i++) for (const s of [-1, 1]) l.bola(0.075, s * 0.3, 0.75 + i * 0.44, -0.12, LISO, [AZUL, VERDE, ORO, ROSA][Math.min(3, i >> 1)]); campana(o, 0, 5.05, -0.2, 0.36); estrella(l, 0.36, 0, 5.4, -0.2, '#ffe89a');
      suelto(t, [x - Math.sin(g) * 0.05, 0, z - Math.cos(g) * 0.05], rot, 1.1, (q) => q.caja(0.34, 0.2, 0.12, 0, 0, 0, METAL, '#ff6a6a'), (m, q) => { const u = (q * 0.45) % 1, tope = 1.6 + (Math.sin(Math.floor(q * 0.45) * 7.3) * 0.5 + 0.5) * 2.4; m.position.y = 0.6 + (u < 0.25 ? Math.sin((u / 0.25) * Math.PI / 2) : Math.max(0, 1 - ((u - 0.25) / 0.45) ** 2)) * tope; });
      o.cil(0.07, 0.06, 1.3, 1.1, 0.05, 0.7, TABLA, '#c49a68', 7, [0, 0, -0.45]).cil(0.24, 0.24, 0.6, 1.4, 1.1, 0.7, TABLA, '#a06a40', 11, [0, 0, -2.02]); t.halos.en(x + Math.sin(g) * 1.4, z + Math.cos(g) * 1.4, 2.2, ORO, 0.24); }
    // Puestos de comida y bebida.
    for (const [gr, r, toldo, gira, texto] of [[-3, 3, 1, -14, 'CHURROS'], [154, 3, 0, 14, 'PONCHE']]) { const [x, z, rot] = en(gr, r), g = ((rot + gira) * Math.PI) / 180, p = (a, b) => [x + Math.cos(g) * a + Math.sin(g) * b, z - Math.sin(g) * a + Math.cos(g) * b]; const m = puesto(toldo).malla(x, z, rot + gira); m.scale.setScalar(1.15); add(m);
      { const [a, b] = p(0, 0.35); A.letrero(t, a, 2.55, b, rot + gira, 2.1, texto, '#8a1a68'); } o.marco(x, z, rot + gira, 1.15);
      if (toldo) for (let i = 0; i < 9; i++) o.tubo([[-0.8 + i * 0.2, 0.84, 0.2], [-0.75 + i * 0.2, 0.9, 0.45], [-0.82 + i * 0.2, 0.84, 0.68]], 0.045, LISO, '#d89a50', 6); else { o.torno([[0.2, 0], [0.42, 0.12], [0.5, 0.36], [0.42, 0.36], [0, 0.26]], 0, 0.8, 0.4, METAL, '#e8d8f4', 14).disco(0.44, 0, 1.09, 0.4, LISO, '#ff5aa0', [-Math.PI / 2, 0, 0]); for (const s of [-0.9, -0.65, 0.65, 0.9]) o.cil(0.07, 0.09, 0.2, s, 0.8, 0.45, LISO, '#a0e4ff', 8); }
      const [a, b] = p(0, 1.6); t.halos.en(a, b, 2.2, toldo ? ORO : ROSA, 0.24); }
    // Mesas altas, barriles, cajas y altavoces sueltos.
    for (const [gr, r, g] of [[-12, 1.5, 0], [8, 1.6, 1], [164, 1.4, 1], [145, 1.4, 0], [30, 2, 0]]) { base(gr, r); mesaAlta(o, 0, 0, g); }
    for (const [gr, r, gira] of [[-176, 1.4, 40], [14, 3.4, 10], [128, 2.4, 60]]) { base(gr, r, 0.8, gira); barrica(o, 0, 0, 0, 0.45, 1.05, '#a8603f', false); barrica(o, 0.95, 0, 0.2, 0.45, 1.05, '#b8704a', false); barrica(o, 0.3, 0, 1.1, 0.4, 0.95, '#a8603f'); }
    for (const [gr, r, c] of [[-34, 1.6, '#c23a84'], [20, 1.6, '#4a7ac0'], [118, 1.8, '#c89a3a'], [48, 2.6, '#7a4ac0']]) { base(gr, r, 1, rand() * 50); o.caja(0.8, 0.6, 0.6, 0, 0, 0, TABLA, c).caja(0.6, 0.45, 0.5, 0.15, 0.6, 0.02, TABLA, '#c89a64', [0, 0.4, 0]); for (let i = 0; i < 4; i++) o.cil(0.06, 0.06, 0.26, -0.05 + i * 0.13, 1, 0, LISO, '#3f8a5c', 7); }
    A.cajaAdornos(con, ...en(38, 1.7).slice(0, 2), 20); A.tambor(con, ...en(70, 2).slice(0, 2)); A.tambor(con, ...en(108, 2.2).slice(0, 2), 0, '#4a7ac0');
    // Arco de globos infernal en la entrada, a un lado del puente, y racimos sueltos.
    { const [x, z, rot] = base(122, 1.6, 1, 40); void x; void z; void rot; for (let i = 0; i <= 13; i++) { const a = Math.PI * (i / 13); for (const d of [0, 1]) o.bola(0.27 + ((i + d) % 3) * 0.05, Math.cos(a) * (1.25 + d * 0.22), 0.25 + Math.sin(a) * (1.75 + d * 0.2), d * 0.24, LISO, COLORES[(i + d * 2) % 5]); } for (const s of [-1, 1]) o.forma(new THREE.ConeGeometry(0.17, 0.62, 7), LISO, HUESO, [s * 0.42, 2.5, 0.1], [0, 0, -s * 0.4]); }
    for (const [gr, r, h] of [[-162, 1.3, 2.1], [-40, 3.4, 2.4], [2, 5, 2.2], [60, 2.6, 0.9], [170, 5, 2.4]]) { const [x, z] = en(gr, r); A.globos(con, x, z, h, 7); }
    for (const [gr, r, k] of [[56, 1.6, 0], [80, 1.7, 1], [98, 1.6, 2], [26, 1.3, 2], [136, 1.3, 0], [44, 3.4, 1]]) { const [x, z] = en(gr, r); A.restos(con, x, z, rand() * 360, k); }
    // Luces de los lados y de delante: verde, violeta, ámbar y rosa.
    for (const [gr, r, c, h] of [[178, 1, '#a8ffa0', 3.4], [-30, 1.2, '#d0a0ff', 3.4], [128, 1.4, '#ffd890', 3], [24, 1.4, '#ffa0d8', 3]]) { const [x, z] = en(gr, r); t.light(x * 0.95, h, z * 0.95, c, 10); t.halos.en(x, z, 2.6, c, 0.16); }
    // Humo de escenario, rosa y azul.
    for (const [gr, r, w, d, c] of [[-135, 1.2, 15, 6, [0.85, 0.5, 0.8]], [-168, 2.4, 10, 8, [0.5, 0.6, 0.9]], [-32, 2.4, 10, 8, [0.85, 0.5, 0.8]], [135, 2.6, 11, 7, [0.7, 0.5, 0.9]], [45, 2.6, 13, 7, [0.5, 0.6, 0.9]]]) { const [x, z] = en(gr, r); add(banco(t.time, x, 0.4, z, w, d, 0.3, c)); }
  },
};
