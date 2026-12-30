// Piezas para construir salas de la v2: materiales de piedra, fuego, niebla y muebles hechos por código.
// Las usan los decorados de client-v2/salas/. Aquí no hay nada de una sala concreta.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { share } from './limpiar.js';
import { ARENA, ROOM_SPACING, CAMERA_YAW_DEG, DOOR_HALF_WIDTH } from '/shared/config.js';

export const W = ARENA.width / 2 + 0.7, D = ARENA.depth / 2 + 0.7;   // cara interior de los muros
export const HALF = ROOM_SPACING / 2;                                // hasta donde llega el suelo de cada sala
export const WALL_H = 6.2;
export const time = { value: 0 };                                    // reloj de los shaders
export const faceCamera = new THREE.Quaternion();                    // orientación de la cámara (no gira nunca)

// Azar con semilla: cada sala sale siempre igual en todas las teles.
export function seeded(seed) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

// Junta una lista de geometrías en una sola malla (una llamada de dibujo).
export function solid(parent, geos, mat, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geos.length > 1 ? mergeGeometries(geos.map((x) => (x.index ? x.toNonIndexed() : x))) : geos[0], mat);
  m.castShadow = cast; m.receiveShadow = receive;
  parent.add(m);
  return m;
}

// ---------- Materiales ----------
// Posición dentro de su sala: todas miden lo mismo y están una detrás de otra (roomCenterZ).
const EN_SALA = `vec2 enSala(vec2 p) { return vec2(p.x, mod(p.y + ${(ROOM_SPACING / 2).toFixed(1)}, ${ROOM_SPACING.toFixed(1)}) - ${(ROOM_SPACING / 2).toFixed(1)}); }`;

const texLoader = new THREE.TextureLoader();
const stones = new Map();   // los materiales se comparten entre salas
export function stone(name, opts) {
  const key = name + JSON.stringify(opts);
  if (!stones.has(key)) stones.set(key, share(makeStone(name, opts)));
  return stones.get(key);
}
function makeStone(name, { size, color = '#ffffff', wet = 0, gray = 0, normal = 1, height = 0 }) {
  const tex = (suffix, srgb) => {
    const t = texLoader.load(`/assets/v2/texturas/${name}_${suffix}.jpg`);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.setScalar(1 / size);
    t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const arm = tex('arm');
  const m = new THREE.MeshStandardMaterial({ map: tex('diff', true), normalMap: tex('nor_gl'), roughnessMap: arm, aoMap: arm, color, metalness: 0,
    normalScale: new THREE.Vector2(normal, normal) });
  // Manchas grandes para que no se note la repetición, charcos que brillan y mugre junto al suelo.
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = `varying vec3 vMundo;\n${sh.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec4 w = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          w = instanceMatrix * w;
        #endif
        vMundo = (modelMatrix * w).xyz; }`);
    sh.fragmentShader = `varying vec3 vMundo;
      ${EN_SALA}
      float h2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + 1.0), f.x), f.y); }
      float charco() { vec2 p = vMundo.xz; float n = n2(p * 0.32 + 7.0) * 0.65 + n2(p * 1.1) * 0.25 + n2(p * 3.7) * 0.1; return smoothstep(0.56, 0.82, n) * ${wet.toFixed(2)}; }
      ${sh.fragmentShader}`
      .replace('#include <map_fragment>', `#include <map_fragment>
        { vec2 q = vMundo.xz + vMundo.y * vec2(0.7, 1.3);
          float n = n2(q * 0.45) * 0.6 + n2(q * 1.9) * 0.4;
          float l = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(l), ${gray.toFixed(2)}) * mix(0.55, 1.15, n);
          diffuseColor.rgb *= mix(1.0, 0.5, charco());
          ${height ? 'diffuseColor.rgb *= mix(0.4, 1.0, smoothstep(0.0, 1.5, vMundo.y));' : `
          vec2 borde = vec2(${W.toFixed(2)}, ${D.toFixed(2)}) - abs(enSala(vMundo.xz));
          diffuseColor.rgb *= mix(0.3, 1.0, smoothstep(-0.2, 1.5, min(borde.x, borde.y)));`} }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.07, charco());')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(mix(normal, nonPerturbedNormal, charco() * 0.6));');
  };
  m.customProgramCacheKey = () => `piedra${wet}${gray}${height}`;
  return m;
}
export const plain = (color, roughness, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

// Llama: un plano que mira a la cámara con fuego dibujado en el shader. Brilla por encima del
// blanco, así que post.js le pone el resplandor.
export const flameMat = share(new THREE.ShaderMaterial({
  uniforms: { time }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: `varying vec2 vUv; varying float vSeed;
    void main() { vUv = uv; vec4 o = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0); vSeed = o.x * 3.7 + o.z * 1.9;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `uniform float time; varying vec2 vUv; varying float vSeed;
    float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y); }
    void main() {
      vec2 p = vec2(vUv.x * 2.0 - 1.0, vUv.y);
      float t = time * 1.9 + vSeed;
      float ru = n(vec2(p.x * 2.2 + vSeed, p.y * 2.6 - t * 1.6)) * 0.62 + n(vec2(p.x * 5.0, p.y * 5.5 - t * 2.7)) * 0.38;
      p.x += (ru - 0.5) * p.y * 0.95;
      float ancho = 0.52 * pow(1.0 - p.y, 0.75) * smoothstep(-0.05, 0.2, p.y);
      float f = smoothstep(ancho, ancho * 0.15, abs(p.x) + (ru - 0.42) * 0.42 * p.y);
      f *= smoothstep(1.0, 0.45, p.y + (0.6 - ru) * 0.4);
      vec3 c = mix(vec3(1.0, 0.13, 0.01), vec3(1.0, 0.62, 0.16), smoothstep(0.15, 0.9, f * (1.25 - p.y)));
      gl_FragColor = vec4(c * f * 5.5, f);
      #include <colorspace_fragment>
    }`,
}));
export const flameGeo = share(new THREE.PlaneGeometry(1, 1.6).translate(0, 0.8, 0));
export function flame(parent, x, y, z, s = 1) {
  const m = new THREE.Mesh(flameGeo, flameMat);
  m.position.set(x, y, z);
  m.quaternion.copy(faceCamera);
  m.scale.setScalar(s);
  m.renderOrder = 4;
  parent.add(m);
}

// Niebla baja y haces de luna: planos con ruido que se mueve despacio.
export const mistMat = share(new THREE.ShaderMaterial({
  uniforms: { time }, transparent: true, depthWrite: false,
  vertexShader: 'varying vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `uniform float time; varying vec3 vP;
    ${EN_SALA}
    float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y); }
    void main() {
      vec2 p = vP.xz * 0.28 + vP.y * 3.0;
      float d = n(p + time * vec2(0.05, 0.03)) * 0.55 + n(p * 2.3 - time * vec2(0.04, 0.07)) * 0.3 + n(p * 5.1 + time * 0.06) * 0.15;
      vec2 b = vec2(${(W + 1).toFixed(1)}, ${(D + 1).toFixed(1)}) - abs(enSala(vP.xz));
      float borde = 1.0 - smoothstep(0.0, 7.0, min(b.x, b.y));      // más densa contra los muros
      float a = smoothstep(0.42, 0.85, d) * (0.10 + borde * 0.34) * smoothstep(-3.0, 0.5, min(b.x, b.y));
      gl_FragColor = vec4(vec3(0.085, 0.10, 0.14), a);
      #include <colorspace_fragment>
    }`,
}));
export const shaftMat = share(new THREE.ShaderMaterial({
  uniforms: { time }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform float time; varying vec2 vUv;
    void main() {
      float x = abs(vUv.x - 0.5) * 2.0;
      float rayas = 0.6 + 0.25 * sin(vUv.x * 23.0 + time * 0.15) + 0.15 * sin(vUv.x * 51.0 - time * 0.23);
      float a = pow(max(1.0 - x, 0.0), 1.6) * rayas * smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.7, vUv.y);
      gl_FragColor = vec4(vec3(0.42, 0.55, 0.95) * a * 0.13, 1.0);
      #include <colorspace_fragment>
    }`,
}));

// ---------- Piezas ----------
// Pone las UV según la posición en el mundo (metros), mirando cada cara de frente.
export function worldUV(geo) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    if (ay >= ax && ay >= az) uv.setXY(i, p.getX(i), p.getZ(i));
    else if (ax > az) uv.setXY(i, p.getZ(i), p.getY(i));
    else uv.setXY(i, p.getX(i), p.getY(i));
  }
  return geo;
}

// Muro de `len` metros a lo largo de X, con la cara en z = 0 y nichos en arco de medio punto.
export function wallWithArches(len, arches) {
  const shape = new THREE.Shape([[-len / 2, 0], [len / 2, 0], [len / 2, WALL_H], [-len / 2, WALL_H]].map(([x, y]) => new THREE.Vector2(x, y)));
  const wall = [], trim = [];
  for (const { x, w, h, door } of arches) {
    const r = w / 2, hole = new THREE.Path();
    hole.moveTo(x - r, 0.001); hole.lineTo(x + r, 0.001); hole.lineTo(x + r, h - r * 0.4);
    hole.absarc(x, h - r * 0.4, r, 0, Math.PI, false);
    hole.lineTo(x - r, 0.001);
    shape.holes.push(hole);
    // Dovelas: el anillo de piedras del arco.
    for (let i = 0; i < 11; i++) {
      const a = ((i + 0.5) / 11) * Math.PI;
      trim.push(worldUV(new THREE.BoxGeometry(0.42, (Math.PI * (r + 0.2)) / 11 - 0.03, 0.22).translate(r + 0.2, 0, 0).rotateZ(a).translate(x, h - r * 0.4, 0.06)));
    }
    if (!door) wall.push(worldUV(new THREE.PlaneGeometry(w + 0.4, h + r + 0.5).translate(x, (h + r) / 2, -1.25)));
  }
  wall.push(worldUV(new THREE.ExtrudeGeometry(shape, { depth: 1.3, bevelEnabled: false, curveSegments: 14 }).translate(0, 0, -1.3)));
  // Pilastras entre nichos, zócalo y cornisa.
  const xs = arches.map((a) => a.x).sort((a, b) => a - b);
  for (let i = 0; i <= xs.length; i++) {
    const x = i === 0 ? -len / 2 + 0.5 : i === xs.length ? len / 2 - 0.5 : (xs[i - 1] + xs[i]) / 2;
    trim.push(worldUV(new THREE.BoxGeometry(0.85, WALL_H - 0.4, 0.5).translate(x, WALL_H / 2, 0.2)), worldUV(new THREE.BoxGeometry(1.1, 0.45, 0.72).translate(x, 0.22, 0.24)),
      worldUV(new THREE.BoxGeometry(1.1, 0.32, 0.72).translate(x, WALL_H - 0.75, 0.24)));
  }
  trim.push(worldUV(new THREE.BoxGeometry(len, 0.4, 0.75).translate(0, WALL_H - 0.2, 0.1)));
  return { wall, trim };
}

export function block(w, h, d, x, z, rnd) {
  return worldUV(new THREE.BoxGeometry(w, h, d).rotateY((rnd() - 0.5) * 0.12).translate(x, h / 2, z));
}

// Sarcófago de piedra. `open`: cuánto está corrida la tapa.
export function sarcophagus(x, z, ry, len, open) {
  const lid = new THREE.Shape([[-0.5, 0], [0.5, 0], [0.42, 0.13], [0, 0.26], [-0.42, 0.13]].map(([a, b]) => new THREE.Vector2(a, b)));
  const parts = [
    new THREE.BoxGeometry(len + 0.16, 0.14, 1.06).translate(0, 0.07, 0),
    new THREE.BoxGeometry(len, 0.68, 0.88).translate(0, 0.46, 0),
    new THREE.BoxGeometry(len + 0.12, 0.08, 1.0).translate(0, 0.8, 0),
    new THREE.ExtrudeGeometry(lid, { depth: len + 0.1, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }).translate(0, 0, -len / 2 - 0.05).rotateY(Math.PI / 2 + open).translate(open, 0.86, open * 1.3),
  ];
  return parts.map((p) => worldUV(p.rotateY(ry).translate(x, 0, z)));
}

export function barrel(r, h) {
  const prof = (k) => r * (0.8 + 0.2 * Math.sin((0.08 + 0.84 * k) * Math.PI));
  const pts = [new THREE.Vector2(0, -h / 2 + 0.05), new THREE.Vector2(prof(0) - 0.05, -h / 2 + 0.05)];
  for (let i = 0; i <= 12; i++) pts.push(new THREE.Vector2(prof(i / 12), -h / 2 + (h * i) / 12));
  pts.push(new THREE.Vector2(prof(1) - 0.05, h / 2 - 0.05), new THREE.Vector2(0, h / 2 - 0.05));
  const hoops = [0.08, 0.28, 0.72, 0.92].map((k) => new THREE.CylinderGeometry(prof(k) + 0.015, prof(k) + 0.015, 0.07, 28, 1, true).translate(0, -h / 2 + h * k, 0));
  return { wood: [new THREE.LatheGeometry(pts, 28)], hoops };
}

// Muchas copias de una pieza en una sola llamada de dibujo.
export function scatter(parent, geo, mat, n, where) {
  const m = new THREE.InstancedMesh(geo, mat, n), o = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    const { x, y, z, s, r } = where(i);
    o.position.set(x, y * s, z); o.rotation.set(0, r, 0); o.scale.setScalar(s); o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
  }
  m.castShadow = m.receiveShadow = true;
  m.frustumCulled = false;
  parent.add(m);
}

// ---------- Partes que tienen todas las salas ----------
// `sala` es lo que recibe build() (lo crea client-v2/scene.js):
//  g: grupo de la sala, con (0, 0) en su centro · norte: grupo del muro del fondo, que baja al abrirse
//  rnd: azar con semilla · add(geos, material, { norte, cast, receive }) · luces: antorchas de la sala
//  primera / ultima: si no hay sala antes / después

// Suelo entero de la sala. Por debajo asoma un poco hacia la cámara, para que no se vea el vacío.
export function suelo(sala, mat) {
  const floor = worldUV(new THREE.PlaneGeometry(W * 2 + 9, HALF * 2).rotateX(-Math.PI / 2));
  const apron = worldUV(new THREE.PlaneGeometry(W * 2 + 9, 6).rotateX(-Math.PI / 2).translate(0, -0.03, HALF + 3));
  sala.add([floor], mat, { cast: false });
  sala.add([apron], mat, { cast: false });
}

// Murete roto en los lados que dan a la cámara, con paso en la entrada si se viene de otra sala.
export function pretil(sala, mat) {
  const { rnd } = sala, low = [];
  for (let x = -W; x < W + 1; x += 1.15) if (sala.primera || Math.abs(x) > DOOR_HALF_WIDTH + 0.6) low.push(block(1.12, 0.35 + rnd() * 0.55, 0.8, x, D + 0.75, rnd));
  for (let z = -D; z < D + 1; z += 1.15) low.push(block(0.8, 0.35 + rnd() * 0.55, 1.12, W + 0.75, z, rnd));
  sala.add(low, mat);
}

// Reja del fondo (la sube scene.js al limpiar la sala). En la última, un pasillo a oscuras detrás.
export function reja(sala, mat) {
  const bars = [];
  for (let i = -5; i <= 5; i++) bars.push(new THREE.CylinderGeometry(0.045, 0.045, 5.4, 8).translate(i * 0.33, 2.7, -D - 0.45));
  for (const y of [0.7, 2.1, 3.5, 4.6]) bars.push(new THREE.BoxGeometry(3.7, 0.1, 0.07).translate(0, y, -D - 0.45));
  solid(sala.gate, bars, mat);
  if (!sala.ultima) return;
  const beyond = new THREE.Mesh(new THREE.PlaneGeometry(4, 5.6), new THREE.MeshBasicMaterial({ color: '#0b1220' }));
  beyond.position.set(0, 2.8, -D - 1.6);
  sala.g.add(beyond);
}

// Antorcha en el muro del fondo ('norte', `p` es la x) o en el izquierdo ('oeste', `p` es la z).
export function antorcha(sala, p, muro, { iron, wood }) {
  const west = muro === 'oeste', x = west ? -W + 0.62 : p, z = west ? p : -D + 0.62, opts = { norte: !west };
  sala.add([new THREE.CylinderGeometry(0.075, 0.045, 0.9, 10).translate(x, 2.55, z)], wood, opts);
  sala.add([new THREE.CylinderGeometry(0.15, 0.09, 0.22, 12, 1, true).translate(x, 2.98, z), new THREE.TorusGeometry(0.13, 0.025, 6, 16).rotateX(Math.PI / 2).translate(x, 2.45, z),
    new THREE.BoxGeometry(west ? 0.5 : 0.07, 0.07, west ? 0.07 : 0.5).translate(west ? x - 0.25 : x, 2.45, west ? z : z - 0.25)], iron, opts);
  flame(west ? sala.g : sala.norte, x, 2.95, z, 0.72);
  sala.luces.push({ x: west ? -W + 0.9 : p, y: 3.4, z: west ? p : -D + 0.9, base: 34 });
}

export function brasero(sala, x, z, { iron, bronze }) {
  const legs = [];
  for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2; legs.push(new THREE.CylinderGeometry(0.035, 0.035, 1.1, 6).rotateZ(0.28).translate(0.28, 0.52, 0).rotateY(a).translate(x, 0, z)); }
  sala.add(legs, iron);
  sala.add([new THREE.LatheGeometry([[0.1, 0], [0.42, 0.1], [0.58, 0.32], [0.62, 0.36], [0.55, 0.34], [0.3, 0.2], [0, 0.18]].map(([a, b]) => new THREE.Vector2(a, b)), 28).translate(x, 0.95, z)], bronze);
  flame(sala.g, x, 1.15, z, 1.15); flame(sala.g, x + 0.2, 1.12, z - 0.15, 0.8); flame(sala.g, x - 0.2, 1.12, z + 0.12, 0.7);
  sala.luces.push({ x, y: 2, z, base: 30 });
}

export function niebla(sala) {
  for (const y of [0.25, 0.6, 1.05]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(W * 2 + 8, HALF * 2).rotateX(-Math.PI / 2), mistMat);
    m.position.y = y; m.renderOrder = 3;
    sala.g.add(m);
  }
}

// Haces de luna que entran por el techo: lista de [x, z, ancho].
export function hazDeLuna(sala, list) {
  for (const [x, z, w] of list) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 17).translate(0, 8.5, 0), shaftMat);
    m.position.set(x, 0, z);
    m.rotation.set(0, (CAMERA_YAW_DEG * Math.PI) / 180, 0.34, 'YXZ');
    m.renderOrder = 5;
    sala.g.add(m);
  }
}
