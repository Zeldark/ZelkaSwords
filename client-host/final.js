// Jefe 7, El Último Hueso: la Plaza de la Última Campanada. La sala tiene tres actos, uno por cada forma del jefe:
//   0 · 23:59, la plaza entera.  1 · El Tiempo Roto, la plaza se parte.  2 · 00:00, solo queda el núcleo del reloj.
// Todo se monta al principio, y cada pieza sabe en qué actos sale; cambiar de acto solo las mueve (sin tirones).
// Se pelea siempre en el mismo círculo: lo que se rompe está fuera de él o es dibujo.
import * as THREE from 'three';
import { JEFES, Taller, materialArena, materialLuz, materialHaz, punto, campana, barrica, SILLAR, LISO, TABLA, METAL, TELA, TEJA, VENTANA } from './arenas.js';
import { TAU } from './suelos.js';

const ORO = '#f2b83a', BRONCE = '#a87838', CREMA = '#ead6b4', PIEDRA = '#b39c94', ROCA = ['#5a4a74', '#4c3e66', '#6a5886'], LUZ = '#ffe6a0', VIOLETA = '#b884ff';
const COLORES = ['#ff7ab0', '#ffd45a', '#78d0ff', '#9aea88', '#c89aff'];
const lim = (x) => Math.min(1, Math.max(0, x)), suave = (x) => x * x * (3 - 2 * x), rad = (g) => (g * Math.PI) / 180;

// ---------- El estado de la escena: acto al que se va, por dónde va (`v`, de 0 a 2), puertas y faroles ----------
const E = { acto: 0, v: 0, espera: 0, puerta: 0, cierra: false, entrada: 99, antes: 0 };
const uActo = { value: 0 }, uFaro = { value: 1 };
let piezas = [];
export const actoFinal = () => Math.round(E.v);
export function ponActo(n, ya = false) {
  if (n === E.acto && !ya) return;
  E.acto = n; E.espera = ya ? 0 : 1.9; if (ya) { E.v = n; if (n > 0) { E.cierra = true; E.puerta = 1; E.entrada = 99; } }
}
// Al entrar: las puertas se cierran de golpe y los faroles se apagan uno a uno.
export function entraFinal() { ponActo(0, true); E.puerta = 0; E.cierra = true; E.entrada = 0; }
export function reiniciaFinal() { ponActo(0, true); E.puerta = 0; E.cierra = false; E.entrada = 99; }
// Devuelve true cuando algo grande acaba de quedarse quieto: toca rehacer las sombras.
export function mueveFinal(time) {
  const dt = Math.min(0.1, Math.max(0, time - E.antes)); E.antes = time;
  piezas = piezas.filter((p) => p.g.parent && p.g.parent.parent);
  if (!piezas.length) return false;
  const quieto = E.v === E.acto && (!E.cierra || E.puerta === 1);
  if (E.espera > 0) E.espera -= dt; else E.v += Math.sign(E.acto - E.v) * Math.min(Math.abs(E.acto - E.v), dt / 3);
  if (E.cierra) E.puerta = Math.min(1, E.puerta + dt * 2.6);
  E.entrada += dt;
  uActo.value = E.v; uFaro.value = E.entrada > 90 ? 1 : E.entrada;
  for (const p of piezas) p.mueve(time);
  return !quieto && E.v === E.acto && (!E.cierra || E.puerta === 1);
}

// Una pieza de la escena. `de` y `a`: actos en los que está. `hace(o, l, h)` la construye alrededor de su sitio y
// `anima(g, tiempo, v, eje)` la mueve. Al llegar sube del vacío; al irse, se cae dando vueltas.
function pieza(t, [x, y, z], rot, s, { de = 0, a = 2, orden = t.rand(), sombra = false, anima } = {}, hace) {
  const o = new Taller(materialArena()), l = new Taller(materialLuz()), h = new Taller(materialHaz()), g = new THREE.Group(), eje = new THREE.Group();
  hace(o, l, h); g.add(eje); g.userData.noMerge = true;
  for (const q of [o, l, h]) if (q.pos.length) { const m = q.malla(); m.castShadow = sombra && q === o; m.receiveShadow = q === o; m.frustumCulled = false; if (q === h) m.renderOrder = 5; eje.add(m); }
  let vistas = 0; const giro = t.rand() * 2 - 1;
  const mueve = (q) => {
    const tramo = (k) => suave(lim(k * 1.7 - orden * 0.7)), llega = de ? tramo(E.v - de + 1) : 1, va = tramo(E.v - a);
    // Los primeros fotogramas se dibuja todo, diminuto, para que la gráfica lo tenga ya cargado.
    g.visible = vistas++ < 4 || (llega > 0.001 && va < 0.999);
    g.position.set(x, y - (1 - llega) * 9 - va * va * 16, z); g.rotation.set(va * giro * 1.6, rad(rot), va * giro);
    g.scale.setScalar(s * Math.max(0.0001, llega * (1 - va * 0.7)));
    anima?.(g, q, E.v, eje);
  };
  mueve(0); piezas.push({ g, mueve }); t.add(g); return g;
}
const flotar = (alto = 0.25, vel = 0.7, vueltas = 0) => { const f = Math.random() * 6; return (g, q, v, eje) => { eje.position.y = Math.sin(q * vel + f) * alto; eje.rotation.set(Math.sin(q * 0.5 + f) * 0.08, vueltas ? q * vueltas + f : Math.sin(q * 0.3 + f) * 0.15, Math.cos(q * 0.43 + f) * 0.08); }; };

// ---------- Piezas del reloj ----------
function engranaje(q, r, dientes, x, y, z, color, rot = [0, 0, 0], radios = 5) {
  const f = new THREE.Shape(), n = dientes * 4; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, k = i % 4 < 2 ? r : r * 0.84; f[i ? 'lineTo' : 'moveTo'](Math.cos(a) * k, Math.sin(a) * k); }
  for (let i = 0; i < radios; i++) { const c = new THREE.Path(), a0 = (i / radios) * TAU + 0.16, a1 = ((i + 1) / radios) * TAU - 0.16; c.absarc(0, 0, r * 0.66, a0, a1, false); c.absarc(0, 0, r * 0.26, a1, a0, true); f.holes.push(c); }
  const geo = new THREE.ExtrudeGeometry(f, { depth: r * 0.14, bevelEnabled: false, curveSegments: 5 }); geo.translate(0, 0, -r * 0.07);
  const u = geo.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, 0.5, 0.5);
  q.forma(geo, METAL, color, [x, y, z], rot);
}
// Número romano de barras, de pie y mirando a +z; `h` es su altura.
const ROMANOS = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
function romano(q, txt, h, x, y, z, color, d = 0.22) {
  const w = { I: 0.3, V: 0.72, X: 0.72 }, total = [...txt].reduce((s, c) => s + w[c] * h, 0); let u = x - total / 2;
  for (const c of txt) { const m = u + (w[c] * h) / 2, b = h * 0.15; u += w[c] * h;
    if (c === 'I') q.caja(b, h, d, m, y, z, METAL, color);
    else for (const s of [-1, 1]) q.forma(new THREE.BoxGeometry(b, h * 1.06, d), METAL, color, [m + (c === 'V' ? s * 0.16 * h : 0), y + h / 2, z], [0, 0, c === 'V' ? -s * 0.32 : s * 0.55]); }
}
// Aguja de reloj calada, tumbada a lo largo de +y.
function aguja(q, largo, w, color, x = 0, y = 0, z = 0, giro = 0) {
  const f = new THREE.Shape(); for (const [a, b] of [[-w * 0.5, -largo * 0.14], [w * 0.5, -largo * 0.14], [w * 0.3, 0], [w * 0.45, largo * 0.55], [w * 1.5, largo * 0.68], [w * 0.5, largo * 0.78], [0, largo], [-w * 0.5, largo * 0.78], [-w * 1.5, largo * 0.68], [-w * 0.45, largo * 0.55], [-w * 0.3, 0]]) f[f.currentPoint.x || f.currentPoint.y ? 'lineTo' : 'moveTo'](a, b);
  const geo = new THREE.ExtrudeGeometry(f, { depth: w * 0.5, bevelEnabled: false }), u = geo.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, 0.5, 0.4);
  q.forma(geo, METAL, color, [x, y, z], [0, 0, giro]);
}

// ---------- Piezas del pueblo ----------
function casa(o, l, x, z, rot, w, h, color, tejado, torcida = 0, rand) {
  const s = Math.sin(rad(rot)), c = Math.cos(rad(rot)), P = (a, y, b) => [x + a * c + b * s - y * torcida * c, y, z - a * s + b * c + y * torcida * s], R = [0, rad(rot), torcida];
  const caja = (q, W, H, D, a, y, b, cel, col) => q.forma(new THREE.BoxGeometry(W, H, D), cel, col, P(a, y + H / 2, b), R);
  caja(o, w, h, 2, 0, 0, 0, LISO, color); caja(o, w + 0.15, 0.4, 2.15, 0, 0, 0, SILLAR, PIEDRA); caja(o, w + 0.3, 0.2, 2.3, 0, h, 0, LISO, CREMA);
  o.forma(new THREE.ConeGeometry(w * 0.82, 1.7, 4).rotateY(Math.PI / 4), TEJA, tejado, P(0, h + 1, 0), R, [1, 1, 1]);
  const n = Math.max(2, Math.round(w / 1.05));
  for (let f = 0; f < Math.floor(h / 1.45); f++) for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * (w / n), y = 0.65 + f * 1.4; caja(o, 0.74, 1, 0.08, a, y, 1.02, VENTANA, CREMA); if (rand() < 0.72) caja(l, 0.36, 0.66, 0.03, a, y + 0.17, 1.07, LISO, rand() < 0.5 ? '#ffd27a' : '#ffb860'); caja(o, 0.84, 0.1, 0.22, a, y - 0.05, 1.08, LISO, CREMA); }
  if (rand() < 0.7) caja(o, 0.4, 0.9, 0.4, w * 0.25, h + 0.7, 0, SILLAR, PIEDRA);
}
function farol(o, l, x, z, h = 3, torcido = 0) { o.cil(0.22, 0.16, 0.4, x, 0, z, METAL, '#5a5068', 8).tubo([[x, 0.3, z], [x + torcido * 0.4, h * 0.6, z], [x + torcido, h, z]], 0.07, METAL, '#5a5068', 6).cil(0.2, 0.13, 0.42, x + torcido, h - 0.02, z, LISO, '#fff0c8', 6).cil(0.27, 0.04, 0.24, x + torcido, h + 0.4, z, METAL, '#5a5068', 6); }
function guirnalda(l, o, a, b, cae = 0.7, n = 13) { const en = (u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - 4 * cae * u * (1 - u), a[2] + (b[2] - a[2]) * u]; o.tubo([0, 0.25, 0.5, 0.75, 1].map(en), 0.025, LISO, '#4a3a58', 12); for (let i = 1; i < n; i++) { const p = en(i / n); l.bola(0.1, p[0], p[1] - 0.1, p[2], LISO, COLORES[i % 5]); } }
function puestoCerrado(o, l, x, z, rot, color) { for (const q of [o, l]) q.marco(x, z, rot); o.caja(2.4, 1.9, 1.3, 0, 0, 0, TABLA, '#8a5f52').caja(2.1, 0.95, 0.1, 0, 0.75, 0.68, TABLA, '#a87a62').caja(2.8, 0.14, 2, 0, 2.05, 0.25, TELA, color, [0.24, 0, 0]).caja(2.5, 0.12, 0.35, 0, 0.66, 0.75, TABLA, CREMA).caja(0.9, 0.4, 0.05, 0.2, 1.05, 0.76, LISO, CREMA, [0, 0, 0.12]); for (let i = 0; i < 7; i++) l.bola(0.07, -1.2 + i * 0.4, 1.82, 1.22, LISO, COLORES[i % 5]); for (const q of [o, l]) q.marco(); }
function mesaSola(o, x, z) { o.cil(0.08, 0.08, 0.85, x, 0, z, TABLA, '#7a5648', 6).cil(0.62, 0.62, 0.08, x, 0.85, z, LISO, '#f4ead8', 14).cil(0.64, 0.5, 0.3, x, 0.6, z, TELA, '#9a5ac0', 14); for (const a of [0.4, 2.6, 4.4]) o.cil(0.04, 0.1, 0.26, x + Math.cos(a) * 0.34, 0.93, z + Math.sin(a) * 0.34, LISO, '#e8f0ff', 7); o.caja(0.5, 0.5, 0.5, x + 0.95, 0, z + 0.2, TABLA, '#8a5f52', [0, 0.5, 1.4]); }

// ---------- Los suelos que se mueven ----------
const RUIDO = `float hh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float nn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hh(i), hh(i + vec2(1, 0)), f.x), mix(hh(i + vec2(0, 1)), hh(i + vec2(1, 1)), f.x), f.y); }
  vec3 tono(float v) { return v < 1.0 ? mix(vec3(1.0, 0.72, 0.28), vec3(0.68, 0.36, 1.0), v) : mix(vec3(0.68, 0.36, 1.0), vec3(1.0, 0.9, 0.62), v - 1.0); }`;
const VERT = 'varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
// Sobre la plaza: luces que recorren el borde, un barrido como de segundero y, desde el acto 2, grietas encendidas.
const materialPlaza = (time) => new THREE.ShaderMaterial({ uniforms: { time, acto: uActo }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: VERT,
  fragmentShader: `uniform float time, acto; varying vec2 vP; ${RUIDO}
    float grietas(vec2 p) { vec2 i = floor(p), f = fract(p); float a = 9.0, b = 9.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)), o = g + vec2(hh(i + g), hh(i + g + 7.3)) - f; float d = dot(o, o); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return sqrt(b) - sqrt(a); }
    void main() {
      float r = length(vP), a = atan(vP.y, vP.x), v = clamp(acto, 0.0, 2.0); vec3 c = tono(v);
      float punto = smoothstep(0.34, 0.1, abs(fract(a / 6.2832 * 60.0) - 0.5)) * smoothstep(0.17, 0.08, abs(r - 11.2));
      float corre = pow(fract(a / 6.2832 * 2.0 + time * 0.12), 5.0);
      float luz = punto * (0.35 + corre * 1.3);
      luz += smoothstep(0.07, 0.0, abs(r - 7.45)) * 0.4 + smoothstep(0.07, 0.0, abs(r - 9.75)) * 0.4;
      vec2 q = vP * 0.36 + nn(vP * 0.8) * 0.5; float g = grietas(q), lejos = smoothstep(2.0, 11.0, r);
      float roto = smoothstep(0.25, 1.0, acto) * (0.55 + 0.45 * smoothstep(1.2, 2.0, acto));
      luz += roto * (smoothstep(0.045, 0.0, g) * 0.6 + smoothstep(0.26, 0.0, g) * 0.1) * (0.2 + 0.8 * lejos) * (0.8 + 0.2 * sin(time * 2.0 + r));
      gl_FragColor = vec4(c * luz * 0.8, 1.0);
      #include <colorspace_fragment>
    }` });
// El vacío de debajo: nebulosa, estrellas y, al dar las doce, un resplandor.
const materialVacio = (time) => new THREE.ShaderMaterial({ uniforms: { time, acto: uActo }, vertexShader: VERT,
  fragmentShader: `uniform float time, acto; varying vec2 vP; ${RUIDO}
    void main() {
      vec2 p = vP * 0.075; float n = nn(p + nn(p * 1.7 + time * 0.03) * 1.5), m = nn(p * 2.6 - time * 0.02 + n);
      float v = clamp(acto, 0.0, 2.0), r = length(vP);
      vec3 c = mix(vec3(0.012, 0.006, 0.035), vec3(0.075, 0.03, 0.17), smoothstep(0.3, 0.8, n));
      c += tono(v) * smoothstep(0.55, 0.95, m * 0.6 + n * 0.5) * (0.07 + 0.03 * v);
      c += tono(v) * max(0.0, v - 1.0) * 0.22 * exp(-r * r * 0.0035);
      vec2 s = vP * 1.1, i = floor(s); float k = hh(i), e = length(fract(s) - 0.5 - (vec2(hh(i + 3.0), hh(i + 5.0)) - 0.5) * 0.6);
      c += step(0.86, k) * smoothstep(0.1, 0.0, e) * (0.45 + 0.55 * sin(time * (1.0 + k * 2.0) + k * 40.0)) * mix(vec3(0.7, 0.75, 1.0), vec3(1.0, 0.9, 0.7), hh(i + 9.0));
      gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
    }` });
export const muestrasFinal = () => [materialPlaza({ value: 0 }), materialVacio({ value: 0 })].map((m) => new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.1), m));

JEFES[6] = {
  piedra: '#c2a878', orilla: '#4c4264', dado: null, fuegos: [], sinPuente: true, hueco: () => true, lejos: 4.6, escala: 1,
  borde(t) {   // anillo de bronce que sujeta el núcleo, con sus sesenta minutos
    const { o, l, R } = t;
    for (let i = 0; i < 60; i++) { const [x, z, r] = punto((i + 0.5) * 6, R + 0.2); o.marco(x, z, r).caja(1.27, 0.42, 0.5, 0, -0.3, 0, METAL, i % 5 ? '#b58a4a' : ORO); if (i % 5 === 0) l.marco(x, z, r).bola(0.12, 0, 0.14, 0, LISO, LUZ); }
    o.marco(); l.marco();
    // La roca del núcleo, que cuelga hacia el vacío.
    for (let i = 0; i < 84; i++) { const a = i * 2.4, k = Math.sqrt((i + 0.5) / 84), h = 1 + (1 - k) * 7; o.roca(1.7 + (i % 4) * 0.25, Math.cos(a) * (R - 1.1) * k, -h - 3.4, Math.sin(a) * (R - 1.1) * k, ROCA[i % 3], 1.3, i); }
    for (let i = 0; i < 30; i++) { const [x, z] = punto(i * 12, R - 0.9); o.roca(1.05, x, -1.75, z, ROCA[i % 3], 0.95, i * 2); }
  },
  foso() {},

  grande(t) {
    const { rand, R, add } = t;
    piezas = piezas.filter((p) => p.g.parent && p.g.parent.parent);
    { const m = new THREE.Mesh(new THREE.PlaneGeometry(150, 150), materialVacio(t.time)); m.rotation.x = -Math.PI / 2; m.position.y = -11.9; m.userData.noMerge = true; add(m); }
    { const m = new THREE.Mesh(new THREE.CircleGeometry(R, 64), materialPlaza(t.time)); m.rotation.x = -Math.PI / 2; m.position.y = 0.045; m.renderOrder = -3; m.userData.noMerge = true; add(m); }
    // ---- Engranajes bajo los cristales del suelo.
    for (const [gr, r, k, n, v] of [[-105, 4.9, 1.75, 16, 0.5], [15, 4.9, 1.75, 16, -0.5], [135, 4.9, 1.75, 16, 0.5]]) { const [x, z] = punto(gr, r);
      pieza(t, [x, 0.016, z], 0, 1, { anima: (g, q, a, eje) => { eje.rotation.y = q * v * (1 + a * 1.6); } }, (o, l) => { engranaje(l, k * 0.72, n, 0, 0, 0, '#7a5c38', [-Math.PI / 2, 0, 0]); }).scale.y = 0.02; piezas.at(-1).mueve = ((m, g) => (q) => { m(q); g.scale.y *= 0.05; })(piezas.at(-1).mueve, piezas.at(-1).g); }

    // ---- La plaza de alrededor: siete trozos con su pedazo de pueblo encima. Se separan, y luego casi todos caen.
    const trozo = (gr, fondo, a, contenido) => {
      const [cx, cz, rot] = punto(gr, R + 0.5), ang = rad(gr), f = rand() * 6;
      pieza(t, [cx, 0, cz], rot, 1, { a, orden: rand() * 0.8, sombra: true, anima: (g, q, v, eje) => {
        const s = suave(lim(v)), d = s * (1.5 + (f % 1) * 1.2) + Math.max(0, v - 1) * 2.5;
        g.position.x += Math.cos(ang) * d; g.position.z += Math.sin(ang) * d; eje.position.y = s * (Math.sin(q * 0.55 + f) * 0.3 - 0.5);
        eje.rotation.set(Math.sin(q * 0.4 + f) * 0.025 * s - 0.05 * s, s * Math.sin(f) * 0.13, Math.cos(q * 0.35 + f) * 0.03 * s + Math.sin(f * 3) * 0.07 * s);
      } }, (o, l, h) => {   // aquí +z mira al centro de la plaza y -z hacia fuera
        for (let j = 0; j < fondo; j++) { const r = R + 0.95 + j, w = 2 * r * Math.tan(rad(21.4)), n = Math.max(3, Math.round(w / 1.35)); for (let i = 0; i < n; i++) { if (j === fondo - 1 && rand() < 0.3) continue; o.caja(w / n - 0.06, 0.5, 0.94, (i - (n - 1) / 2) * (w / n), -0.52 + rand() * 0.05, -0.45 - j, LISO, j === 0 ? (i % 2 ? '#c8ac7c' : '#8f7da2') : [PIEDRA, '#a48f8c', '#bca79c', '#9a8898'][Math.floor(rand() * 4)]); } }
        for (let i = 0; i < 16; i++) { const u = (i % 4) / 3 - 0.5, b = Math.floor(i / 4); o.roca(1.25 + rand() * 0.5, u * (9.5 + b), -1.4 - rand() * 1.6 - (2 - Math.abs(u) * 3), -0.8 - b * (fondo / 4), ROCA[i % 3], 1.2, i); }
        contenido(o, l, h);
      });
    };
    const C = ['#d8a08a', '#c8b080', '#a8a0c8', '#d4b89a', '#b890a8', '#9ab0b8'], T = ['#6a4a7a', '#7a5068', '#54587e'];
    // El trozo de la torre: palacio a los lados, un poco vencido.
    trozo(-135, 9, 1, (o, l) => {
      for (const s of [-1, 1]) { casa(o, l, s * 5.3, -5.6, s * -4, 3.6, 4.6, C[s > 0 ? 0 : 3], T[0], s * 0.05, rand); farol(o, l, s * 3.2, -2, 3, s * 0.3); puestoCerrado(o, l, s * 5.1, -2.5, s * -12, s > 0 ? '#c05a9a' : '#5a8ac8'); }
      guirnalda(l, o, [-7, 4.6, -4.4], [-2.6, 4.9, -4.2], 0.6); guirnalda(l, o, [2.6, 4.9, -4.2], [7, 4.6, -4.4], 0.6);
      o.caja(6.2, 0.35, 3.6, 0, 0, -5.6, SILLAR, CREMA).caja(5.4, 0.35, 3, 0, 0.35, -5.8, SILLAR, CREMA);
    });
    trozo(-90, 6, 1, (o, l) => { casa(o, l, -3.4, -4.1, 6, 3.4, 4.2, C[1], T[1], -0.06, rand); casa(o, l, 0.5, -4.4, -3, 3.4, 5, C[2], T[2], 0.05, rand); casa(o, l, 4.2, -4.1, -8, 3.2, 3.8, C[4], T[0], 0.09, rand); farol(o, l, -1.5, -1.6, 3, -0.25); farol(o, l, 2.8, -1.5, 3, 0.35); guirnalda(l, o, [-5, 4, -3], [5.2, 3.7, -3], 1); mesaSola(o, 0.6, -1.9); });
    trozo(180, 6, 1, (o, l) => { casa(o, l, -4.2, -4.1, 8, 3.2, 3.9, C[5], T[2], -0.08, rand); casa(o, l, -0.4, -4.4, 3, 3.5, 4.9, C[0], T[0], -0.05, rand); casa(o, l, 3.5, -4.1, -6, 3.4, 4.3, C[3], T[1], 0.06, rand); farol(o, l, -2.4, -1.5, 3, -0.35); farol(o, l, 1.9, -1.6, 3, 0.25); guirnalda(l, o, [-5.2, 3.8, -3], [5, 4, -3], 1); puestoCerrado(o, l, -0.3, -2, 0, '#d8a040'); });
    trozo(-45, 6, 1, (o, l) => {   // el escenario de la fiesta, abandonado
      o.caja(5.4, 0.7, 2.6, 0.3, 0, -3.4, TABLA, '#7a4a64').caja(5.6, 0.12, 2.8, 0.3, 0.7, -3.4, TABLA, '#a8708a').caja(5, 2.8, 0.12, 0.3, 0.8, -4.6, TELA, '#7a3a90'); for (const s of [-1, 1]) o.caja(0.8, 2.8, 0.25, 0.3 + s * 2.2, 0.8, -4.4, TELA, '#c04a88').cil(0.09, 0.09, 3.6, 0.3 + s * 2.7, 0, -2.2, METAL, '#8a7a9a', 6);
      for (let i = 0; i < 12; i++) l.bola(0.08, -2.4 + i * 0.49, 0.5, -2.05, LISO, COLORES[i % 5]); o.cil(0.04, 0.04, 1.2, 1.2, 0.82, -3, METAL, '#ddd', 6, [0, 0, 0.35]); farol(o, l, -4, -2, 2.8, -0.4); mesaSola(o, 4, -1.6); });
    trozo(135, 6, 1, (o, l) => { puestoCerrado(o, l, -2.8, -3.3, 16, '#c05a9a'); puestoCerrado(o, l, 0.6, -3.7, 0, '#5a9a7a'); puestoCerrado(o, l, 3.8, -3.3, -16, '#5a8ac8'); farol(o, l, -4.6, -1.7, 2.8, -0.35); farol(o, l, 2.3, -1.6, 2.8, 0.3); mesaSola(o, -0.8, -1.5); });
    trozo(0, 4, 1, (o, l) => { farol(o, l, -3.4, -1.8, 2.6, -0.3); farol(o, l, 2.8, -1.8, 2.6, 0.3); mesaSola(o, -0.6, -2.2); mesaSola(o, 4.4, -1.8); o.cil(0.34, 0.34, 0.45, 1.2, 0, -1.6, TELA, '#c8508a', 12).cil(0.3, 0.02, 0.75, -2, 0, -2.6, TELA, '#ffd24a', 10); });
    trozo(45, 3, 1, (o, l) => { farol(o, l, -3.8, -1.5, 2, -0.3); farol(o, l, 3.6, -1.5, 2, 0.3); for (let i = 0; i < 9; i++) o.caja(0.3, 0.03, 0.2, -3 + i * 0.75, 0, -1 - (i % 3) * 0.6, LISO, COLORES[i % 5], [0, i, 0]); });

    // ---- El paseo de entrada: alfombra, farolas y las dos puertas, que se cierran a la espalda.
    pieza(t, [0, 0, R + 0.4], 0, 1, { a: 0, orden: 0, sombra: true }, (o, l) => {
      for (let j = 0; j < 7; j++) for (let i = -3; i <= 3; i++) o.caja(0.96, 0.5, 0.95, i, -0.46, 0.5 + j, LISO, Math.abs(i) < 2 ? ((i + j) % 2 ? '#7a4a9a' : '#8a58aa') : ['#c8ac7c', PIEDRA][j % 2]);
      for (let i = 0; i < 12; i++) o.roca(1.3, ((i % 3) - 1) * 2.4, -1.8 - (i % 2), 0.9 + Math.floor(i / 3) * 1.7, ROCA[i % 3], 1.2, i);
      for (const s of [-1, 1]) { for (const z of [3.4, 5.8]) { farol(o, l, s * 3, z, 2.2); } o.caja(0.9, 3.5, 0.9, s * 2.95, 0, 1.2, SILLAR, CREMA).caja(1.15, 0.25, 1.15, s * 2.95, 3.5, 1.2, LISO, ORO); l.bola(0.3, s * 2.95, 4, 1.2, LISO, LUZ); }
    });
    for (const s of [-1, 1]) pieza(t, [s * 2.5, 0, R + 1.6], 0, 1, { a: 0, orden: 0, sombra: true, anima: (g, q, v, eje) => { const k = E.puerta; eje.rotation.y = s * (1 - k * k) * 1.75; } }, (o, l) => {
      o.caja(2.45, 3, 0.22, -s * 1.24, 0.05, 0, TABLA, '#7a4a5c'); for (const y of [0.4, 1.5, 2.6]) o.caja(2.4, 0.16, 0.3, -s * 1.24, y, 0, METAL, ORO); for (let i = 0; i < 6; i++) o.bola(0.08, -s * (0.3 + i * 0.38), 1.58, 0.17, METAL, '#ffe08a'); l.bola(0.11, -s * 2.2, 1.3, 0.18, LISO, LUZ); });

    // ---- Las luces de los faroles, que al entrar se apagan una a una (en la escena 23:59).
    [[-150, 3.2], [-120, 3.2], [-100, 2.6], [-78, 2.6], [-52, 2.6], [-22, 2.4], [14, 2.4], [36, 2], [60, 2], [118, 2.6], [150, 2.6], [172, 2.6], [193, 2.6]].forEach(([gr, y], i) => { const [x, z] = punto(gr, R + 2.3);
      pieza(t, [x, y, z], 0, 1, { a: 0, orden: 0, anima: (g, q, v, eje) => { const e = uFaro.value, k = E.entrada > 90 ? 1 : e < 0.7 + i * 0.16 ? 1 : e > 4.2 + i * 0.05 ? 0.62 + Math.sin(q * 9 + i) * 0.06 : 0.0001; eje.scale.setScalar(k); } }, (o, l, h) => { h.bola(0.55, 0, 0, 0, LISO, '#ffd890').bola(0.95, 0, 0, 0, LISO, '#ffb850'); l.bola(0.17, 0, 0, 0, LISO, '#fff4d0'); }); });

    // ---- La torre del reloj, por piezas.
    const [tx, tz, tr] = punto(-135, R + 6.6), F = (x, y, z) => { const a = rad(tr); return [tx + x * Math.cos(a) + z * Math.sin(a), y, tz - x * Math.sin(a) + z * Math.cos(a)]; };
    const roto = (d) => (g, q, v, eje) => { const s = suave(lim(v)); eje.position.set(d[0] * s, d[1] * s + Math.sin(q * 0.6 + d[0]) * 0.2 * s, 0); eje.rotation.set(0, d[2] * s, d[3] * s); };
    pieza(t, F(0, 0.3, 0), tr, 1, { a: 1, sombra: true, orden: 0.6, anima: roto([-0.7, -0.5, 0.1, 0.09]) }, (o, l) => {
      o.caja(4.4, 2.9, 3, 0, 0, 0, SILLAR, '#c9ab8c').caja(4.8, 0.3, 3.4, 0, 2.8, 0, LISO, CREMA); for (const x of [-2.1, 2.1]) for (const z of [-1.4, 1.4]) o.cil(0.32, 0.28, 2.9, x, 0, z, LISO, CREMA, 10);
      o.caja(1.5, 2, 0.14, 0, 0, 1.55, TABLA, '#6a4454').aro(0.78, 0.13, 0, 1.95, 1.58, METAL, ORO, [0, 0, 0], Math.PI); for (const x of [-1.35, 1.35]) { o.caja(0.6, 1.3, 0.1, x, 0.8, 1.5, VENTANA, CREMA); l.caja(0.28, 0.8, 0.04, x, 1, 1.56, LISO, '#ffd27a'); } });
    pieza(t, F(0, 3.2, 0), tr, 1, { a: 1, sombra: true, orden: 0.3, anima: roto([0.9, 0.5, -0.15, -0.1]) }, (o) => { o.caja(4.2, 4.6, 2.8, 0, 0, 0, SILLAR, '#d4b896').caja(4.6, 0.3, 3.2, 0, 4.5, 0, LISO, CREMA); for (const x of [-2, 2]) o.caja(0.5, 4.6, 3, x, 0, 0, LISO, CREMA); });
    pieza(t, F(0, 7.9, 0), tr, 1, { a: 1, orden: 0, anima: roto([-1.6, 1.1, 0.5, 0.26]) }, (o, l) => { for (const x of [-1.6, 1.6]) for (const z of [-1, 1]) o.caja(0.42, 1.7, 0.42, x, 0, z, LISO, CREMA); campana(o, 0, 1.75, 0, 0.85); o.caja(4.2, 0.3, 3, 0, 1.65, 0, LISO, CREMA).cil(2.7, 0.1, 2.4, 0, 1.95, 0, TEJA, '#6a4a7a', 4, [0, Math.PI / 4, 0]); l.bola(0.3, 0, 4.5, 0, LISO, LUZ); });
    // La esfera sigue hasta el final: en el último acto flota sola, enorme, y da las doce.
    const mover = (g, q, v, eje) => { const s = suave(lim(v)), u = suave(lim(v - 1)); eje.position.set(0, s * 0.35 - u * 0.75 + Math.sin(q * 0.7) * 0.12 * s, s * 0.6 + u * 1.6); eje.rotation.z = Math.sin(q * 0.5) * 0.05 * s * (1 - u); eje.scale.setScalar(1 + s * 0.08 + u * 0.32); };
    const en = F(0, 5.3, 1.85);
    pieza(t, en, tr, 1, { orden: 0, anima: mover }, (o, l, h) => {
      o.cil(2.25, 2.25, 0.25, 0, 0, -0.25, METAL, BRONCE, 32, [Math.PI / 2, 0, 0]).aro(2.25, 0.2, 0, 0, 0.05, METAL, ORO).aro(1.35, 0.05, 0, 0, 0.08, METAL, BRONCE); l.disco(2.15, 0, 0, 0.03, LISO, '#ffefc4').disco(1.32, 0, 0, 0.045, LISO, '#ffdf9a');
      ROMANOS.forEach((n, i) => { const a = Math.PI / 2 - (i / 12) * TAU; romano(o, n, 0.44, Math.cos(a) * 1.76, Math.sin(a) * 1.76 - 0.22, 0.08, '#4a2e5a', 0.06); }); for (let i = 0; i < 60; i++) { const a = (i / 60) * TAU; o.caja(0.04, i % 5 ? 0.07 : 0.13, 0.05, Math.cos(a) * 2.08, Math.sin(a) * 2.08 - 0.04, 0.08, LISO, '#4a2e5a', [0, 0, a + Math.PI / 2]); }
      h.bola(2.9, 0, 0, -0.2, LISO, '#ffc860', [1, 1, 0.25]); });
    for (const [largo, w, z, min] of [[1.05, 0.2, 0.14, 0], [1.75, 0.15, 0.2, 1]]) pieza(t, en, tr, 1, { orden: 0, anima: (g, q, v, eje) => { mover(g, q, v, eje); const u = lim(v - 1), loco = lim(v) * (1 - suave(u)), falta = min ? 0.105 : 0.03, e = E.entrada; eje.rotation.z += v < 0.001 ? falta * (min && e < 4 ? 1 + Math.max(0, 4 - e) * 1.2 : 1) : loco * (q * (min ? 5 : -2.3)) % TAU; } }, (o) => { aguja(o, largo, w, min ? '#5a2a7a' : '#7a3a5a', 0, 0, z); o.cil(0.16, 0.16, 0.1, 0, 0, z, METAL, ORO, 12, [Math.PI / 2, 0, 0]); });

    // ---- Los doce números, de pie alrededor. Se sueltan en el segundo acto y caen en el último.
    ROMANOS.forEach((n, i) => { const gr = -135 + i * 30, [x, z] = punto(gr, R + 1.35), delante = Math.sin(rad(gr + 45)) > 0.2, ang = rad(gr);
      pieza(t, [x, 0, z], 45, 1, { a: 1, orden: i / 12, sombra: true, anima: (g, q, v, eje) => { const s = suave(lim(v * 1.5 - (i % 4) * 0.12)); g.position.x += Math.cos(ang) * s * 1.1; g.position.z += Math.sin(ang) * s * 1.1; eje.position.y = s * ((delante ? 0.1 : 1.7) + Math.sin(q * 0.8 + i) * 0.3); eje.rotation.set(s * Math.sin(q * 0.5 + i) * 0.35, s * Math.sin(q * 0.37 + i * 2) * 0.7, s * Math.cos(q * 0.43 + i) * 0.35); } }, (o, l) => {
        const h = delante ? 0.8 : 1.25; romano(o, n, h, 0, 0.32, 0, ORO, 0.3); romano(l, n, h * 0.9, 0, 0.32 + h * 0.05, 0.05, '#ffe9a8', 0.24); }); });
  },

  lados(t) {
    const { rand, R } = t;
    // ---- Acto 2: engranajes gigantes, campanas, agujas y trozos de arquitectura en el aire.
    for (const [gr, r, y, k, n, v] of [[-160, 9.5, 4.2, 2.3, 18, 0.35], [-108, 8.6, 5, 1.9, 14, -0.5], [-62, 7.2, 3, 1.7, 14, 0.5], [165, 8, 2.4, 1.8, 14, -0.45], [-18, 7.6, 1.4, 1.5, 12, 0.6], [112, 7, 0.4, 1.4, 12, -0.6], [48, 6.2, -2.4, 2.2, 18, 0.3], [-135, 13, 3, 3.6, 24, -0.2]]) { const [x, z] = punto(gr, R + r);
      pieza(t, [x, y, z], 45, 1, { de: 1, anima: (g, q, a, eje) => { eje.position.y = Math.sin(q * 0.6 + gr) * 0.3; eje.rotation.set(-0.25 + Math.sin(gr) * 0.3, Math.cos(gr) * 0.5, q * v); } }, (o) => { engranaje(o, k, n, 0, 0, 0, n > 15 ? BRONCE : ORO); engranaje(o, k * 0.42, 10, 0, 0, k * 0.12, '#d8c8e8', [0, 0, 0.2], 3); }); }
    for (const [gr, r, y, k] of [[-146, 5.6, 6.4, 0.95], [-116, 5.4, 6.8, 0.7], [-34, 5.6, 4.2, 0.8], [176, 5.4, 4.4, 0.85]]) { const [x, z] = punto(gr, R + r); pieza(t, [x, y, z], 45, 1, { de: 1, anima: (g, q, a, eje) => { eje.rotation.z = Math.sin(q * 1.7 + gr) * 0.4; eje.position.y = Math.sin(q * 0.7 + gr) * 0.25; } }, (o, l) => { campana(o, 0, 0, 0, k); l.bola(k * 0.17, 0, -k * 1.4, 0, LISO, LUZ); }); }
    for (const [gr, r, y, g0, k] of [[-172, 5, 2.8, 0.9, 3.6], [-55, 5, 3.6, -0.7, 3]]) { const [x, z] = punto(gr, R + r); pieza(t, [x, y, z], 45, 1, { de: 1, anima: flotar(0.35, 0.6) }, (o) => aguja(o, k, 0.3, ORO, 0, -k / 2, 0, g0)); }
    for (let i = 0; i < 9; i++) { const [x, z] = punto(-205 + i * 28, R + 4.2 + (i % 3) * 2.1); pieza(t, [x, (i % 3) * 1.4 - 0.6, z], i * 50, 1, { de: 1, anima: flotar(0.3, 0.6, 0.12) }, (o) => {
      if (i % 3 === 0) { o.cil(0.42, 0.38, 1.7, 0, 0, 0, LISO, CREMA, 10, [0.3, 0, 0.5]).caja(1.2, 0.3, 1.2, -0.6, 1.5, 0.4, LISO, ORO, [0.3, 0, 0.5]); } else if (i % 3 === 1) { o.caja(1.5, 1.4, 0.35, 0, 0, 0, SILLAR, C1[i % 3], [0.2, 0, 0.3]).caja(0.6, 0.8, 0.1, 0, 0.3, 0.2, VENTANA, CREMA, [0.2, 0, 0.3]); } else for (let j = 0; j < 4; j++) o.caja(0.8, 0.35, 0.8, j * 0.6 - 0.9, (j % 2) * 0.5, (j % 3) * 0.4, LISO, j % 2 ? '#c8ac7c' : PIEDRA, [j, j * 2, 0.3]); }); }

    // ---- Acto 3. La gran aguja, clavada al borde del núcleo.
    { const [x, z] = punto(-172, R + 0.55); pieza(t, [x, 0, z], 45, 1, { de: 2, orden: 0.2 }, (o, l) => { aguja(o, 8.6, 0.55, ORO, 0.35, 0.9, 0, 0.32); aguja(l, 7.4, 0.2, '#fff0b8', 0.25, 1.2, 0.2, 0.32); for (let i = 0; i < 6; i++) o.roca(0.55, Math.cos(i) * 0.9, 0, Math.sin(i) * 0.6, ROCA[i % 3], 0.8, i); }); }
    // Doce luces, una por campanada, que se encienden en orden.
    for (let i = 0; i < 12; i++) { const [x, z] = punto(-135 + i * 30, R + 1.3); pieza(t, [x, 0.2, z], 45, 1, { de: 2, orden: i / 11, anima: flotar(0.12, 1.1) }, (o, l, h) => { o.cil(0.38, 0.5, 0.35, 0, -0.45, 0, METAL, ORO, 8); l.cristal(0.32, 0.95, 0, -0.05, 0, i ? '#fff0b8' : '#ffffff'); h.cil(0.42, 0.16, 5.5, 0, 0, 0, LISO, '#ffe9a0', 10); }); }
    // Lo que queda de todo el viaje, arrancado de cada zona.
    const isla = (o, r, color) => { o.cil(r, r * 0.85, 0.35, 0, -0.35, 0, LISO, color, 9); for (let i = 0; i < 5; i++) o.roca(r * 0.55, Math.cos(i * 1.3) * r * 0.45, -0.75 - (i % 2) * 0.4, Math.sin(i * 1.3) * r * 0.45, ROCA[i % 3], 1.1, i); };
    const recuerdos = [
      [-160, 5.2, 3, (o) => { isla(o, 1.3, '#5a7a5e'); o.caja(1, 1.3, 0.3, 0, 0, 0, SILLAR, '#a8a8b4').cil(0.5, 0.5, 0.3, 0, 1.3, -0.15, LISO, '#a8a8b4', 14, [Math.PI / 2, 0, 0]).caja(0.12, 0.6, 0.06, 0, 0.7, 0.18, LISO, '#5a5a6c').caja(0.4, 0.12, 0.06, 0, 1, 0.18, LISO, '#5a5a6c'); }],
      [-110, 5.4, 3.4, (o, l) => { isla(o, 1.3, '#4f8a3c'); o.cil(0.3, 0.22, 1.3, 0, 0, 0, LISO, '#f0e0c0', 9).bola(1.05, 0, 1.3, 0, LISO, '#e8783a', [1, 0.6, 1]); for (const [a, b] of [[0.3, 0.75], [-0.45, 0.6], [0.05, 0.85]]) l.disco(0.17, a, 1.5, b, LISO, '#fff2d8'); }],
      [-72, 5.6, 2.6, (o, l) => { isla(o, 1.3, '#dcebf5'); for (const [a, h, b] of [[0, 2.1, 0], [-0.6, 1.3, 0.3], [0.6, 1.5, 0.1]]) { o.cristal(0.42, h, a, 0, b, '#8accec'); l.cristal(0.14, h * 0.6, a, 0.2, b + 0.3, '#e8fbff'); } }],
      [-30, 5.2, 1.6, (o, l) => { isla(o, 1.4, '#6a6478'); o.caja(1.7, 1.7, 0.3, 0, 0, -0.3, SILLAR, '#8a8098'); for (let i = -2; i <= 2; i++) o.cil(0.06, 0.06, 1.3, i * 0.24, 0.1, 0, METAL, '#4a4654', 6); l.bola(0.18, 0.95, 1.1, 0.1, LISO, '#ffb040'); }],
      [8, 5.4, 0.4, (o, l) => { isla(o, 1.4, '#7a7a4a'); casa(o, l, 0, 0, 0, 1.6, 1.6, '#d8a08a', '#6a4a7a', 0.08, rand); guirnalda(l, o, [-1.3, 1.8, 1.2], [1.3, 1.6, 1.2], 0.4, 7); }],
      [148, 5.4, 1, (o) => { isla(o, 1.4, '#8a5a40'); barrica(o, 0, 0, 0, 0.75, 1.6); for (let i = 0; i < 12; i++) o.bola(0.2, Math.cos(i * 2.4) * 0.95, 0.12, 0.5 + Math.sin(i * 2.4) * 0.6, LISO, i % 2 ? '#7b4a92' : '#9a62b4'); }],
      [-186, 5.6, 2, (o, l) => { campana(o, 0, 1.6, 0, 1.1); l.bola(0.18, 0, 0.1, 0, LISO, LUZ); }],
    ];
    for (const [gr, r, y, hace] of recuerdos) { const [x, z] = punto(gr, R + r); pieza(t, [x, y, z], 45, 1.15, { de: 2, anima: flotar(0.3, 0.6) }, hace); }
    // Fuegos artificiales congelados y el año nuevo.
    for (const [gr, r, y, k, c] of [[-150, 11, 5, 2.5, 0], [-122, 10.6, 5.6, 2.1, 1], [-86, 9.6, 5, 2.3, 2], [-58, 10, 3.2, 2, 3], [-184, 10, 4, 2.2, 4], [150, 9.6, 1.6, 1.9, 1], [-14, 10, 0.6, 1.9, 0]]) { const [x, z] = punto(gr, R + r); pieza(t, [x, y, z], 45, 1, { de: 2, anima: (g, q, v, eje) => { eje.scale.setScalar(1 + Math.sin(q * 1.3 + gr) * 0.05); eje.rotation.z = Math.sin(q * 0.2 + gr) * 0.1; } }, (o, l) => {
      for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU, u = k * (i % 2 ? 1 : 0.72), p = [Math.cos(a) * u, Math.sin(a) * u, 0]; l.tubo([[p[0] * 0.35, p[1] * 0.35, 0], [p[0] * 0.7, p[1] * 0.7 + 0.05, 0], [p[0], p[1] - 0.12, 0]], 0.045, LISO, COLORES[(c + (i % 2)) % 5], 3); l.bola(0.12, p[0], p[1] - 0.12, 0, LISO, '#fff6dc'); } l.bola(0.2, 0, 0, 0, LISO, '#ffffff'); }); }
    const DIG = { 2: [[0, 2, 1], [1, 1.5, 0], [0, 1, 1], [0, 0.5, 0], [0, 0, 1]], 0: [[0, 2, 1], [0, 1.5, 0], [1, 1.5, 0], [0, 0.5, 0], [1, 0.5, 0], [0, 0, 1]], 7: [[0, 2, 1], [1, 1.5, 0], [1, 0.5, 0]] };
    [...'2027'].forEach((d, i) => { const [x, z] = punto(45, R + 2.3), u = (i - 1.5) * 1.75; pieza(t, [x + u * Math.SQRT1_2, -0.9, z - u * Math.SQRT1_2], 45, 0.72, { de: 2, orden: 0.6 + i * 0.13, anima: flotar(0.15, 0.9) }, (o, l) => { for (const [a, y, tumba] of DIG[d]) { const w = tumba ? 1.3 : 0.26, hh = tumba ? 0.26 : 1.1; o.caja(w, hh, 0.4, tumba ? 0 : a ? 0.52 : -0.52, y - (tumba ? 0 : 0.42), 0, METAL, ORO); l.caja(w * 0.86, hh * 0.86, 0.1, tumba ? 0 : a ? 0.52 : -0.52, y + (tumba ? 0.02 : -0.35), 0.2, LISO, '#fff0b0'); } }); });

    for (const [gr, r, y, c, b] of [[-135, 1.5, 5, '#ffe0a8', 22], [-160, 2, 4, '#e0c0ff', 15], [-100, 2, 4, '#ffd0a0', 15], [-30, 1.5, 3.6, '#d8b8ff', 13], [135, 1.5, 3.4, '#ffd8a0', 13], [45, 1, 3, '#e8c8ff', 11]]) { const [x, z] = punto(gr, R + r); t.light(x, y, z, c, b); }
  },
};
const C1 = ['#d8a08a', '#c8b080', '#a8a0c8'];
