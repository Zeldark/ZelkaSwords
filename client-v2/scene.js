// La cripta de la v2: piedra con relieve, antorchas que iluminan de verdad, sombras en movimiento,
// luz de luna por el techo roto y niebla baja. Todo lo que no es piedra se construye por código.
// Exporta lo mismo que client-host/scene.js, así que main.js no nota la diferencia.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTexture, LIENZO } from './lienzo.js';
import { createPost } from './post.js';
import { initialQuality, nextQuality } from './quality.js';
import { ARENA, CAMERA_YAW_DEG, DOOR_HALF_WIDTH } from '/shared/config.js';

export const DUNGEON_SCALE = 1;
const VIEW_HEIGHT = 17.5;           // metros que se ven de alto a la distancia del grupo
const FOV = 26;                     // teleobjetivo: casi isométrica, pero con perspectiva
const PITCH = 41 * Math.PI / 180;   // inclinación de la cámara
const W = ARENA.width / 2 + 0.7, D = ARENA.depth / 2 + 0.7;   // cara interior de los muros
const WALL_H = 6.2;

const time = { value: 0 };
const torches = [];                 // { light, base, seed }
const faceCamera = new THREE.Quaternion();
let flareUntil = 0, built = null, moon = null, hero = null, env = null;

export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  const maxRatio = Math.min(window.devicePixelRatio, 1.5);
  let quality = initialQuality('auto', maxRatio);
  renderer.setPixelRatio(quality.ratio);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;   // lo hace post.js
  const post = createPost(renderer);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#020203');
  scene.environment = env = darkEnvironment(renderer);
  scene.environmentIntensity = 0.5;

  const camera = new THREE.PerspectiveCamera(FOV, 1, 5, 120);
  const dist = VIEW_HEIGHT / 2 / Math.tan((FOV * Math.PI) / 360);
  const yaw = (CAMERA_YAW_DEG * Math.PI) / 180;
  const offset = new THREE.Vector3(Math.sin(yaw) * Math.cos(PITCH), Math.sin(PITCH), Math.cos(yaw) * Math.cos(PITCH)).multiplyScalar(dist);
  camera.position.copy(offset);
  camera.lookAt(0, 0.8, 0);
  faceCamera.copy(camera.quaternion);

  // Luna por el techo roto: la única luz con sombras de los personajes (caben todos en su caja).
  moon = new THREE.DirectionalLight('#9db8ff', 2.3);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  Object.assign(moon.shadow.camera, { left: -19, right: 19, top: 17, bottom: -17, near: 2, far: 50 });
  moon.shadow.bias = -0.0006;
  moon.shadow.normalBias = 0.03;
  moon.position.set(-9, 20, -5);
  scene.add(moon, moon.target);
  scene.add(new THREE.HemisphereLight('#3b4a70', '#2a160c', 0.9));
  // Halo cálido que acompaña al grupo, como el radio de luz de Diablo.
  hero = new THREE.PointLight('#ffb46b', 95, 19, 1.7);
  hero.position.set(2, 5.5, 2);
  scene.add(hero);
  // Número fijo de luces de antorcha: cambiarlo obligaría a recompilar los materiales.
  for (const [x, z, y = 3.4, base = 34] of [[-7, -D + 0.9], [7, -D + 0.9], [-W + 0.9, -4], [-W + 0.9, 4], [W - 0.2, -D + 1.4, 2, 30], [-W + 1.2, D - 0.6, 2, 30]]) {
    const light = new THREE.PointLight('#ff8a3c', base, 13, 1.7);
    light.position.set(x, y, z);
    scene.add(light);
    torches.push({ light, base, seed: x * 3.1 + z, x, z, y });
  }

  function resize() {
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  const focus = new THREE.Vector3();
  function follow(x, z, dt, zoom = 1) {
    const k = 1 - Math.exp(-dt * 3);
    focus.x += (THREE.MathUtils.clamp(x, -W + 4, W - 4) - focus.x) * k;
    focus.z += (THREE.MathUtils.clamp(z, -D + 3, D - 3) - focus.z) * k;
    camera.zoom += (zoom - camera.zoom) * (1 - Math.exp(-dt * 2));
    camera.updateProjectionMatrix();
    camera.position.copy(offset).add(focus);
    // vfx.js calcula el tamaño de las partículas con top y bottom (la cámara de la v1 es ortográfica).
    camera.top = VIEW_HEIGHT / 2 / camera.zoom; camera.bottom = -camera.top;
    hero.position.set(focus.x + 1.5, 5.5, focus.z + 1.5);
  }
  follow(0, 0, 0);

  let acc = 0, frames = 0;
  function adaptQuality(dt) {
    acc += dt; frames++;
    if (acc < 2) return;
    const avg = acc / frames;
    acc = 0; frames = 0;
    setQuality(nextQuality(quality, avg, maxRatio));
  }
  function setQuality(next) {
    if (Math.abs(next.ratio - quality.ratio) > 0.01) renderer.setPixelRatio(next.ratio);
    quality = next;
  }
  function setQualityMode(mode) { acc = 0; frames = 0; setQuality(initialQuality(mode, maxRatio)); }
  const draw = (t) => post(scene, camera, t, quality.post);
  return { renderer, scene, camera, follow, adaptQuality, setQualityMode, draw, getQuality: () => quality };
}

// Lo que reflejan las armaduras y el suelo mojado: oscuridad, un hueco de luna y varias llamas.
function darkEnvironment(renderer) {
  const s = new THREE.Scene();
  const box = (color, k, x, y, z, w, h, d) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(x, y, z); s.add(m);
  };
  box('#141a28', 1, 0, 0, 0, 20, 12, 20);
  box('#2a1a10', 0.8, 0, -5.8, 0, 19, 0.2, 19);
  box('#a9c0ff', 9, -3, 5.6, -2, 5, 0.2, 4);
  for (const [x, z] of [[-9, -5], [9, -5], [-5, 9], [6, 9], [-9, 5]]) box('#ff8a3a', 14, x, 0.5, z, 0.8, 2, 0.8);
  const gen = new THREE.PMREMGenerator(renderer);
  const tex = gen.fromScene(s, 0.03).texture;
  gen.dispose();
  return tex;
}

// ---------- Materiales ----------
const texLoader = new THREE.TextureLoader();
function stone(name, { size, color = '#ffffff', wet = 0, gray = 0, normal = 1, height = 0 }) {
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
          vec2 borde = vec2(${W.toFixed(2)}, ${D.toFixed(2)}) - abs(vMundo.xz);
          diffuseColor.rgb *= mix(0.3, 1.0, smoothstep(-0.2, 1.5, min(borde.x, borde.y)));`} }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.07, charco());')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(mix(normal, nonPerturbedNormal, charco() * 0.6));');
  };
  m.customProgramCacheKey = () => `piedra${wet}${gray}${height}`;
  return m;
}
const plain = (color, roughness, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

// Llama: un plano que mira a la cámara con fuego dibujado en el shader. Brilla por encima del
// blanco, así que post.js le pone el resplandor.
const flameMat = new THREE.ShaderMaterial({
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
});
const flameGeo = new THREE.PlaneGeometry(1, 1.6).translate(0, 0.8, 0);
function flame(parent, x, y, z, s = 1) {
  const m = new THREE.Mesh(flameGeo, flameMat);
  m.position.set(x, y, z);
  m.quaternion.copy(faceCamera);
  m.scale.setScalar(s);
  m.renderOrder = 4;
  parent.add(m);
}

// Niebla baja y haces de luna: planos con ruido que se mueve despacio.
const mistMat = new THREE.ShaderMaterial({
  uniforms: { time }, transparent: true, depthWrite: false,
  vertexShader: 'varying vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `uniform float time; varying vec3 vP;
    float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y); }
    void main() {
      vec2 p = vP.xz * 0.28 + vP.y * 3.0;
      float d = n(p + time * vec2(0.05, 0.03)) * 0.55 + n(p * 2.3 - time * vec2(0.04, 0.07)) * 0.3 + n(p * 5.1 + time * 0.06) * 0.15;
      vec2 b = vec2(${(W + 1).toFixed(1)}, ${(D + 1).toFixed(1)}) - abs(vP.xz);
      float borde = 1.0 - smoothstep(0.0, 7.0, min(b.x, b.y));      // más densa contra los muros
      float a = smoothstep(0.42, 0.85, d) * (0.10 + borde * 0.34) * smoothstep(-3.0, 0.5, min(b.x, b.y));
      gl_FragColor = vec4(vec3(0.085, 0.10, 0.14), a);
      #include <colorspace_fragment>
    }`,
});
const shaftMat = new THREE.ShaderMaterial({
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
});

// ---------- La sala ----------
// Azar con semilla: la cripta sale siempre igual en todas las teles.
function seeded(seed) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

function build(scene) {
  const g = new THREE.Group();
  const rnd = seeded(20261231);
  const wallMat = stone('stone_wall_05', { size: 3.2, color: '#c9c2bd', gray: 0.35, normal: 1.3, height: 1 });
  const trimMat = stone('stone_wall_05', { size: 5.5, color: '#e2dad2', gray: 0.5, normal: 0.9, height: 1 });
  const floorMat = stone('stone_tiles_03', { size: 5.6, color: '#7d7773', gray: 0.6, wet: 1, normal: 1.25 });
  const iron = plain('#2b2724', 0.5, 0.9);
  const wood = plain('#4a2f1b', 0.72);
  const bronze = plain('#8a5a2a', 0.38, 1);

  // Suma una lista de geometrías en una sola malla.
  const add = (geos, mat, { cast = true, receive = true } = {}) => {
    const m = new THREE.Mesh(geos.length > 1 ? mergeGeometries(geos.map((x) => (x.index ? x.toNonIndexed() : x))) : geos[0], mat);
    m.castShadow = cast; m.receiveShadow = receive;
    g.add(m);
    return m;
  };

  // Suelo (con las UV en metros, como los muros).
  const floor = new THREE.PlaneGeometry(W * 2 + 9, D * 2 + 9).rotateX(-Math.PI / 2);
  worldUV(floor);
  add([floor], floorMat, { cast: false });

  // Muros con nichos en arco: el del fondo y el de la izquierda (los que ve la cámara).
  const back = wallWithArches(W * 2 + 1.6, [-9.6, -4.4, 4.4, 9.6].map((x) => ({ x, w: 2.7, h: 3.1 })).concat({ x: 0, w: DOOR_HALF_WIDTH * 2 - 0.4, h: 3.6, door: true }));
  const left = wallWithArches(D * 2 + 1.6, [-6.6, 0, 6.6].map((x) => ({ x, w: 2.9, h: 3.1 })));
  const place = (geos, isLeft) => geos.map((x) => (isLeft ? x.rotateY(Math.PI / 2).translate(-W, 0, 0) : x.translate(0, 0, -D)));
  add([...place(back.wall, false), ...place(left.wall, true)], wallMat);
  add([...place(back.trim, false), ...place(left.trim, true)], trimMat);

  // Muros rotos de los lados que dan a la cámara: bajos, para no tapar.
  const low = [];
  for (let x = -W; x < W + 1; x += 1.15) low.push(block(1.12, 0.35 + rnd() * 0.55, 0.8, x, D + 0.75, rnd));
  for (let z = -D; z < D + 1; z += 1.15) low.push(block(0.8, 0.35 + rnd() * 0.55, 1.12, W + 0.75, z, rnd));
  add(low, trimMat);

  // Reja del fondo y el resplandor frío del pasillo.
  const bars = [];
  for (let i = -5; i <= 5; i++) bars.push(new THREE.CylinderGeometry(0.045, 0.045, 5.4, 8).translate(i * 0.33, 2.7, -D - 0.45));
  for (const y of [0.7, 2.1, 3.5, 4.6]) bars.push(new THREE.BoxGeometry(3.7, 0.1, 0.07).translate(0, y, -D - 0.45));
  add(bars, iron);
  const beyond = new THREE.Mesh(new THREE.PlaneGeometry(4, 5.6), new THREE.MeshBasicMaterial({ color: '#0b1220' }));
  beyond.position.set(0, 2.8, -D - 1.6);
  g.add(beyond);

  // Sarcófagos en los nichos y uno abierto en la esquina.
  const tombs = [];
  for (const x of [-9.6, 9.6]) tombs.push(...sarcophagus(x, -D - 0.35, 0, 2.1, 0));
  for (const z of [-6.6, 6.6]) tombs.push(...sarcophagus(-W - 0.35, z, Math.PI / 2, 2.2, 0));
  tombs.push(...sarcophagus(-W - 0.3, 0, Math.PI / 2, 2.2, 0.28));
  add(tombs, trimMat);

  // Cubas de cava en los nichos centrales del fondo, alguna reventada, y las uvas por el suelo.
  const staves = [], hoops = [];
  for (const [x, y, z, r] of [[-5, 0.62, -D - 0.3, 0.62], [-3.75, 0.62, -D - 0.3, 0.62], [-4.38, 1.68, -D - 0.35, 0.6], [3.8, 0.62, -D - 0.3, 0.62], [5.05, 0.62, -D - 0.3, 0.62]]) {
    const b = barrel(r, 1.3);
    for (const [src, dst] of [[b.wood, staves], [b.hoops, hoops]]) for (const q of src) dst.push(q.rotateX(Math.PI / 2).translate(x, y, z));
  }
  add(staves, wood); add(hoops, iron);
  scatter(g, mergeVertices(new THREE.SphereGeometry(0.075, 12, 8)), plain('#3a0c3c', 0.18, 0, { emissive: '#1c0420', emissiveIntensity: 0.6 }), 150, () => {
    const a = rnd() * Math.PI, d = Math.sqrt(rnd()) * 2.2, side = rnd() < 0.5 ? -4.4 : 4.4;
    return { x: side + Math.cos(a) * d, y: 0.07, z: -D + 0.35 + Math.sin(a) * d * 0.6, s: 0.8 + rnd() * 0.5, r: 0 };
  });

  // Cascotes y huesos contra los muros.
  const rock = new THREE.IcosahedronGeometry(0.22, 1);
  { const p = rock.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 0.75 + 0.45 * Math.abs(Math.sin(v.x * 31 + v.y * 17 + v.z * 23)); p.setXYZ(i, v.x * k * 1.3, v.y * k * 0.8, v.z * k); }
    rock.computeVertexNormals(); }
  const edge = () => (rnd() < 0.6 ? { x: (rnd() * 2 - 1) * W, z: (rnd() < 0.6 ? -1 : 1) * (D - rnd() * rnd() * 1.6) } : { x: (rnd() < 0.7 ? -1 : 1) * (W - rnd() * rnd() * 1.6), z: (rnd() * 2 - 1) * D });
  scatter(g, rock, trimMat, 130, () => ({ ...edge(), y: 0.04, s: 0.25 + rnd() * rnd() * 1.6, r: rnd() * 6 }));
  const bone = mergeGeometries([new THREE.CapsuleGeometry(0.03, 0.34, 3, 6), new THREE.SphereGeometry(0.05, 8, 6).translate(0.025, 0.19, 0), new THREE.SphereGeometry(0.05, 8, 6).translate(-0.025, 0.19, 0),
    new THREE.SphereGeometry(0.05, 8, 6).translate(0.025, -0.19, 0), new THREE.SphereGeometry(0.05, 8, 6).translate(-0.025, -0.19, 0)]).rotateZ(Math.PI / 2);
  scatter(g, bone, plain('#a8987c', 0.7), 60, () => ({ ...edge(), y: 0.05, s: 0.7 + rnd() * 0.5, r: rnd() * 6 }));

  // Estandartes con el racimo de Tragauvas.
  for (const [x, z, ry] of [[-2.95, -D + 0.42, 0], [2.95, -D + 0.42, 0]]) {
    const cloth = new THREE.PlaneGeometry(1.15, 3.1, 14, 24);
    const p = cloth.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 7 + p.getY(i)) * 0.06 * (1.6 - p.getY(i)) / 1.6);
    cloth.computeVertexNormals();
    const m = new THREE.Mesh(cloth, new THREE.MeshStandardMaterial({ map: bannerTexture(), roughness: 0.9, side: THREE.DoubleSide, transparent: true, alphaTest: 0.5 }));
    m.position.set(x, 3.3, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true;
    g.add(m);
    add([new THREE.CylinderGeometry(0.04, 0.04, 1.5, 8).rotateZ(Math.PI / 2).translate(x, 4.85, z)], iron);
  }

  // Antorchas en los muros y braseros en las esquinas, donde están las luces.
  const metal = [], sticks = [], bowls = [];
  torches.forEach((t, i) => {
    if (i < 4) {
      const wallX = t.x < -W + 1.5;
      const x = wallX ? -W + 0.62 : t.x, z = wallX ? t.z : -D + 0.62;
      sticks.push(new THREE.CylinderGeometry(0.075, 0.045, 0.9, 10).translate(x, 2.55, z));
      metal.push(new THREE.CylinderGeometry(0.15, 0.09, 0.22, 12, 1, true).translate(x, 2.98, z), new THREE.TorusGeometry(0.13, 0.025, 6, 16).rotateX(Math.PI / 2).translate(x, 2.45, z),
        new THREE.BoxGeometry(wallX ? 0.5 : 0.07, 0.07, wallX ? 0.07 : 0.5).translate(wallX ? x - 0.25 : x, 2.45, wallX ? z : z - 0.25));
      flame(g, x, 2.95, z, 0.72);
    } else {
      bowls.push(new THREE.LatheGeometry([[0.1, 0], [0.42, 0.1], [0.58, 0.32], [0.62, 0.36], [0.55, 0.34], [0.3, 0.2], [0, 0.18]].map(([a, b]) => new THREE.Vector2(a, b)), 28).translate(t.x, 0.95, t.z));
      for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2; metal.push(new THREE.CylinderGeometry(0.035, 0.035, 1.1, 6).rotateZ(0.28).translate(0.28, 0.52, 0).rotateY(a).translate(t.x, 0, t.z)); }
      flame(g, t.x, 1.15, t.z, 1.15); flame(g, t.x + 0.2, 1.12, t.z - 0.15, 0.8); flame(g, t.x - 0.2, 1.12, t.z + 0.12, 0.7);
    }
  });
  add(metal, iron); add(sticks, wood); add(bowls, bronze);

  // Velas sobre los sarcófagos y por el suelo.
  const wax = [];
  for (const [cx, cy, cz, n] of [[-9.6, 1.12, -D + 0.1, 5], [9.6, 1.12, -D + 0.1, 4], [-W + 0.15, 1.12, -6.4, 4], [-W + 0.15, 1.12, 6.6, 5], [-2.3, 0, -D + 0.6, 4], [2.35, 0, -D + 0.6, 5]]) {
    for (let i = 0; i < n; i++) {
      const h = 0.12 + rnd() * 0.24, x = cx + (rnd() - 0.5) * 0.8, z = cz + (rnd() - 0.5) * 0.35;
      wax.push(new THREE.CylinderGeometry(0.045, 0.055, h, 10).translate(x, cy + h / 2, z));
      flame(g, x, cy + h - 0.02, z, 0.15);
    }
  }
  add(wax, plain('#d8c39a', 0.55, 0, { emissive: '#7a3a10', emissiveIntensity: 0.5 }), { cast: false });

  // Niebla a ras de suelo y luna entrando por el techo.
  for (const y of [0.25, 0.6, 1.05]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(W * 2 + 8, D * 2 + 8).rotateX(-Math.PI / 2), mistMat);
    m.position.y = y; m.renderOrder = 3;
    g.add(m);
  }
  for (const [x, z, w] of [[-1.5, -1, 4.2], [1.8, 0.8, 2.6], [-4, 1.5, 1.8]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 17).translate(0, 8.5, 0), shaftMat);
    m.position.set(x, 0, z);
    m.rotation.set(0, (CAMERA_YAW_DEG * Math.PI) / 180, 0.34, 'YXZ');
    m.renderOrder = 5;
    g.add(m);
  }
  scene.add(g);
  return g;
}

// Pone las UV según la posición en el mundo (metros), mirando cada cara de frente.
function worldUV(geo) {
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
function wallWithArches(len, arches) {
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

function block(w, h, d, x, z, rnd) {
  return worldUV(new THREE.BoxGeometry(w, h, d).rotateY((rnd() - 0.5) * 0.12).translate(x, h / 2, z));
}

// Sarcófago de piedra. `open`: cuánto está corrida la tapa.
function sarcophagus(x, z, ry, len, open) {
  const lid = new THREE.Shape([[-0.5, 0], [0.5, 0], [0.42, 0.13], [0, 0.26], [-0.42, 0.13]].map(([a, b]) => new THREE.Vector2(a, b)));
  const parts = [
    new THREE.BoxGeometry(len + 0.16, 0.14, 1.06).translate(0, 0.07, 0),
    new THREE.BoxGeometry(len, 0.68, 0.88).translate(0, 0.46, 0),
    new THREE.BoxGeometry(len + 0.12, 0.08, 1.0).translate(0, 0.8, 0),
    new THREE.ExtrudeGeometry(lid, { depth: len + 0.1, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }).translate(0, 0, -len / 2 - 0.05).rotateY(Math.PI / 2 + open).translate(open, 0.86, open * 1.3),
  ];
  return parts.map((p) => worldUV(p.rotateY(ry).translate(x, 0, z)));
}

function barrel(r, h) {
  const prof = (k) => r * (0.8 + 0.2 * Math.sin((0.08 + 0.84 * k) * Math.PI));
  const pts = [new THREE.Vector2(0, -h / 2 + 0.05), new THREE.Vector2(prof(0) - 0.05, -h / 2 + 0.05)];
  for (let i = 0; i <= 12; i++) pts.push(new THREE.Vector2(prof(i / 12), -h / 2 + (h * i) / 12));
  pts.push(new THREE.Vector2(prof(1) - 0.05, h / 2 - 0.05), new THREE.Vector2(0, h / 2 - 0.05));
  const hoops = [0.08, 0.28, 0.72, 0.92].map((k) => new THREE.CylinderGeometry(prof(k) + 0.015, prof(k) + 0.015, 0.07, 28, 1, true).translate(0, -h / 2 + h * k, 0));
  return { wood: [new THREE.LatheGeometry(pts, 28)], hoops };
}

// Muchas copias de una pieza en una sola llamada de dibujo.
function scatter(parent, geo, mat, n, where) {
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

let bannerTex = null;
function bannerTexture() {
  if (bannerTex) return bannerTex;
  const c = document.createElement('canvas');
  c.width = 256; c.height = 690;
  const g = c.getContext('2d', LIENZO), rnd = seeded(77);
  g.beginPath(); g.moveTo(0, 0); g.lineTo(256, 0); g.lineTo(256, 610); g.lineTo(200, 640); g.lineTo(128, 690); g.lineTo(60, 630); g.lineTo(0, 600); g.closePath(); g.clip();
  g.fillStyle = '#5a0d10'; g.fillRect(0, 0, 256, 690);
  g.strokeStyle = '#a37a35'; g.lineWidth = 7; g.strokeRect(16, -10, 224, 580);
  g.fillStyle = '#b98b3e';
  for (const [row, n] of [4, 3, 2, 1].entries()) for (let i = 0; i < n; i++) { g.beginPath(); g.arc(128 + (i - (n - 1) / 2) * 42, 250 + row * 36, 19, 0, 7); g.fill(); }
  g.beginPath(); g.moveTo(128, 232); g.quadraticCurveTo(120, 190, 150, 170); g.lineWidth = 9; g.strokeStyle = '#b98b3e'; g.stroke();
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '120,60,40'},${rnd() * 0.16})`; g.fillRect(rnd() * 256, rnd() * 690, 1 + rnd() * 3, 4 + rnd() * 26); }
  bannerTex = canvasTexture(c, true);
  return bannerTex;
}

// ---------- Lo que llama main.js ----------
export const ambientOf = () => 'embers';
export function ensureRooms(scene) { built ??= build(scene); }
export function flareRunes(s) { flareUntil = performance.now() + s * 1000; }   // al llegar Tragauvas, las antorchas se avivan
export const fxSamples = () => [new THREE.Mesh(flameGeo, flameMat)];

export function updateTorches(t) {
  time.value = t;
  const flare = 1 + Math.min(1, Math.max(0, (flareUntil - performance.now()) / 1000)) * 1.1;
  for (const { light, base, seed } of torches) {
    light.intensity = base * flare * (1 + Math.sin(t * 9 + seed) * 0.1 + Math.sin(t * 23 + seed * 2.3) * 0.07 + Math.sin(t * 4.1 + seed) * 0.06);
  }
}
