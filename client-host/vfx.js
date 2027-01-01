// Efectos visuales sencillos con partículas (sprites con mezcla aditiva) y formas que se desvanecen.
import * as THREE from 'three';
import { canvasTexture, LIENZO } from './lienzo.js';
import { discard, share } from './limpiar.js';
import { ELEMENTS } from '/shared/config.js';

let scene = null;
// Luces de destello: siempre las mismas 4 en la escena (apagadas cuando no se usan).
// Añadir o quitar luces obliga a three.js a recompilar todos los materiales: eso daba tirones.
const flashLights = [];
export function initVfx(s) {
  scene = s;
  for (let i = 0; i < 4; i++) {
    const l = new THREE.PointLight('#ffffff', 0, 8);
    l.userData.life = 0;
    scene.add(l);
    flashLights.push(l);
  }
  pools.add = makePool(true);
  pools.normal = makePool(false);
}

// Partículas: dos "nubes de puntos" fijas (aditiva y normal), cada una se dibuja de una vez.
// Antes era un sprite con su propio material por partícula: cientos de llamadas de dibujo.
const MAX_PER_POOL = 600;
const pools = {};
function makePool(additive) {
  const geo = new THREE.BufferGeometry();
  const P = { n: 0, items: [],
    pos: new Float32Array(MAX_PER_POOL * 3), col: new Float32Array(MAX_PER_POOL * 3),
    alpha: new Float32Array(MAX_PER_POOL), size: new Float32Array(MAX_PER_POOL) };
  geo.setAttribute('position', new THREE.BufferAttribute(P.pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('color', new THREE.BufferAttribute(P.col, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('alpha', new THREE.BufferAttribute(P.alpha, 1).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('size', new THREE.BufferAttribute(P.size, 1).setUsage(THREE.DynamicDrawUsage));
  geo.setDrawRange(0, 0);
  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: dot }, uScale: { value: 30 } },
    vertexShader: `
      attribute float alpha; attribute float size; attribute vec3 color;
      varying float vAlpha; varying vec3 vColor; uniform float uScale;
      void main() {
        vAlpha = alpha; vColor = color;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = size * uScale;
      }`,
    fragmentShader: `
      uniform sampler2D map; varying float vAlpha; varying vec3 vColor;
      void main() {
        float a = texture2D(map, gl_PointCoord).a * vAlpha;
        if (a < 0.01) discard;
        gl_FragColor = vec4(vColor, a);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  pts.renderOrder = 6;
  // Tamaño en unidades del mundo -> píxeles (cámara ortográfica).
  const v = new THREE.Vector2();
  pts.onBeforeRender = (renderer, _s, camera) => {
    mat.uniforms.uScale.value = renderer.getDrawingBufferSize(v).y / (camera.top - camera.bottom);
  };
  scene.add(pts);
  P.geo = geo;
  return P;
}

// Textura de punto suave para todas las partículas.
const dot = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d', LIENZO);
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.4, 'rgba(255,255,255,0.6)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return canvasTexture(c);
})();

const shapes = [];   // mallas temporales: { mesh, life, max, grow, fade }

const tmpCol = new THREE.Color();
// Lanza `count` partículas desde (x, y, z).
export function burst(x, y, z, { count = 12, color = '#ffffff', speed = 3, up = 2, life = 0.6, size = 0.5, gravity = -2, spread = 0.3, additive = true } = {}) {
  if (!scene) return;
  const P = additive ? pools.add : pools.normal;
  const c = tmpCol.set(color);
  for (let i = 0; i < count && P.items.length < MAX_PER_POOL; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.4 + Math.random() * 0.6);
    P.items.push({
      x: x + (Math.random() - 0.5) * spread, y: y + Math.random() * spread, z: z + (Math.random() - 0.5) * spread,
      vx: Math.cos(a) * v, vy: up * (0.5 + Math.random()), vz: Math.sin(a) * v,
      life, max: life, size: size * (0.6 + Math.random() * 0.6), gravity, r: c.r, g: c.g, b: c.b,
    });
  }
}

// Forma que crece y se desvanece (anillos, nubes, explosiones).
function shape(mesh, { life = 0.5, grow = 0, fade = true } = {}) {
  scene.add(mesh);
  shapes.push({ mesh, life, max: life, grow, fade, baseOpacity: mesh.material.opacity ?? 1 });
  return mesh;
}

function flatRing(x, z, r0, color, { life = 0.5, grow = 3, width = 0.25, opacity = 0.8 } = {}) {
  const m = new THREE.Mesh(
    new THREE.RingGeometry(r0, r0 + width, 48),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, 0.08, z);
  return shape(m, { life, grow });
}

function sphere(x, y, z, r, color, { life = 0.5, grow = 1.5, opacity = 0.6, additive = true } = {}) {
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(r, 20, 14),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending }),
  );
  m.position.set(x, y, z);
  return shape(m, { life, grow });
}

function flash(x, y, z, color, intensity = 20, life = 0.25) {
  // La que antes se apague (o una libre).
  const l = flashLights.reduce((a, b) => (b.userData.life < a.userData.life ? b : a), flashLights[0]);
  if (!l) return;
  for (let i = shapes.length - 1; i >= 0; i--) if (shapes[i].mesh === l) shapes.splice(i, 1);
  l.position.set(x, y, z);
  l.color.set(color);
  l.intensity = intensity;
  l.userData.life = life;
  shapes.push({ mesh: l, life, max: life, light: intensity });
}

// Color del golpe según la cola de elementos ('fire+ice' -> mezcla).
export function comboColor(combo) {
  if (!combo) return new THREE.Color('#ffffff');
  const els = combo.split('+');
  const c = new THREE.Color(ELEMENTS[els[0]].color);
  if (els[1]) c.lerp(new THREE.Color(ELEMENTS[els[1]].color), 0.5);
  return c;
}

// Arco del espadazo delante del jugador.
export function swingArc(x, z, r, combo, wide = false, tono = null) {   // tono: el rojo de los enemigos
  if (!scene) return;
  const color = tono ? new THREE.Color(tono) : comboColor(combo);
  // El bárbaro barre mucho más ancho (y más lejos) con el hacha a dos manos.
  const half = wide ? (Math.PI * 5) / 9 : Math.PI / 3;
  const m = new THREE.Mesh(
    new THREE.RingGeometry(0.7, wide ? 2.2 : 1.7, 24, 1, -half, half * 2),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: combo || tono ? 0.85 : 0.45, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  m.rotation.x = -Math.PI / 2;
  m.rotation.z = r - Math.PI / 2;   // el anillo empieza en +x; lo giramos hacia donde mira
  m.position.set(x, 1.0, z);
  if (tono && wide) m.scale.setScalar(1.45);   // los jefes, que son enormes
  shape(m, { life: 0.22, grow: 0.3 });
  if (combo) burst(x + Math.sin(r), 1, z + Math.cos(r), { count: 10, color: `#${color.getHexString()}`, speed: 2, up: 1 });
}

// Efecto de cada combo (llega en el evento 'combo' del servidor).
export function comboFx(ev, targetsNear) {
  if (!scene) return;
  const fx = Math.sin(ev.r), fz = Math.cos(ev.r);
  const front = { x: ev.x + fx * 1.4, z: ev.z + fz * 1.4 };
  switch (ev.effect) {
    case 'burn':
      burst(front.x, 1, front.z, { count: 25, color: '#ff7a1a', speed: 2.5, up: 3, life: 0.7, size: 0.7 });
      break;
    case 'slow':
      burst(front.x, 1, front.z, { count: 20, color: '#9be7ff', speed: 3, up: 1.5, life: 0.6 });
      flatRing(front.x, front.z, 0.4, '#7fdbff', { grow: 2 });
      break;
    case 'knockback':
      burst(front.x, 0.4, front.z, { count: 25, color: '#a0723f', speed: 4, up: 3, life: 0.6, size: 0.5, gravity: -9, additive: false });
      flatRing(front.x, front.z, 0.3, '#c8955a', { grow: 3 });
      break;
    case 'freeze':
      burst(front.x, 1, front.z, { count: 30, color: '#c8f3ff', speed: 2, up: 2, life: 0.8 });
      flash(front.x, 1.5, front.z, '#9be7ff');
      break;
    case 'chain':
      for (const [x1, z1, x2, z2] of ev.links ?? []) bolt(x1, z1, x2, z2);
      bolt(ev.x, ev.z, front.x, front.z);
      flash(front.x, 1.5, front.z, '#ffe600', 25);
      break;
    case 'blind': // nube de vapor
      sphere(ev.cx, 1, ev.cz, ev.radius * 0.6, '#d8d8e0', { life: ev.duration || 2, grow: 0.7, opacity: 0.45, additive: false });
      burst(ev.cx, 0.8, ev.cz, { count: 40, color: '#e8e8f0', speed: 2, up: 0.6, life: 1.5, size: 1.2, gravity: 0, spread: ev.radius, additive: false });
      break;
    case 'explosion':
      sphere(ev.cx, 0.8, ev.cz, 0.5, '#ffb347', { life: 0.45, grow: ev.radius * 2, opacity: 0.8 });
      burst(ev.cx, 0.8, ev.cz, { count: 50, color: '#ff8c1a', speed: 7, up: 4, life: 0.7, size: 0.8 });
      flash(ev.cx, 1.5, ev.cz, '#ff9933', 40, 0.35);
      break;
    case 'lava_wave':
    case 'ice_spikes': {
      const lava = ev.effect === 'lava_wave';
      for (let d = 1; d <= ev.length; d += 0.8) {
        const x = ev.x + fx * d, z = ev.z + fz * d;
        setTimeout(() => {
          if (lava) burst(x, 0.3, z, { count: 6, color: '#ff5a1a', speed: 1.5, up: 2.5, life: 0.6, size: 0.7 });
          else spike(x, z);
        }, d * 40);
      }
      break;
    }
    case 'shockwave':
      flatRing(ev.x, ev.z, 0.5, '#ffe066', { grow: ev.radius * 1.6, life: 0.45, width: 0.4 });
      flatRing(ev.x, ev.z, 0.3, '#c8955a', { grow: ev.radius * 1.2, life: 0.55, width: 0.3 });
      burst(ev.x, 0.4, ev.z, { count: 40, color: '#ffe066', speed: 6, up: 1, life: 0.5 });
      break;
  }
}

// ---------- Piezas de la Carga (caballero) y de la Sombra (pícaro) ----------
// Geometrías compartidas: salen muchas seguidas y así no se crean y destruyen a cada golpe.
const glowMat = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
const waveGeo = share(new THREE.RingGeometry(0.8, 1, 56).rotateX(-Math.PI / 2));
// Onda que acaba justo en el radio que golpea (shape crece en proporción: e^(grow·vida)).
function wave(x, z, r, color, life) {
  const m = new THREE.Mesh(waveGeo, glowMat(color, 1));
  const r0 = r * 0.15;
  m.scale.setScalar(r0);
  m.position.set(x, 0.1, z);
  shape(m, { life, grow: Math.log(r / r0) / life });
}
// Rombo alargado de 1 x 1, tumbado y apuntando a +z: la raya de un tajo.
const slashGeo = share(new THREE.ShapeGeometry(new THREE.Shape([[0, -0.5], [0.5, 0.1], [0, 0.5], [-0.5, 0.1]].map(([x, y]) => new THREE.Vector2(x, y)))).rotateX(Math.PI / 2));
function slash(x1, z1, x2, z2, color, width, life, y = 1.1) {
  const len = Math.hypot(x2 - x1, z2 - z1);
  if (len < 0.3) return;
  const m = new THREE.Mesh(slashGeo, glowMat(color, 0.95));
  m.scale.set(width, 1, len * 1.25);
  m.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
  m.rotation.y = Math.atan2(x2 - x1, z2 - z1);
  m.renderOrder = 7;
  shape(m, { life });
}
// Aspa sobre el enemigo cortado.
const marcas = new Map();   // tajos dados en la Sombra que está en marcha: id del pícaro -> eventos 'cut'
function crossCut(x, z, r, life = 0.25) {
  const a = Math.random() * Math.PI;
  for (const k of [a, a + 1.3]) slash(x - Math.sin(k) * r, z - Math.cos(k) * r, x + Math.sin(k) * r, z + Math.cos(k) * r, '#f0d9ff', 0.2 * r, life, 1.4);
}
// Grietas del suelo (radio 1): rayos en zigzag que se afinan hacia fuera.
const crackGeo = share((() => {
  const pos = [];
  for (let i = 0; i < 11; i++) {
    let a = (i / 11) * Math.PI * 2 + Math.sin(i * 7) * 0.2, x = 0, z = 0, w = 0.05;
    const n = 4, len = 0.75 + 0.25 * Math.abs(Math.sin(i * 3));
    for (let j = 0; j < n; j++) {
      a += Math.sin(i * 5 + j * 9) * 0.45;
      const x2 = x + Math.sin(a) * len / n, z2 = z + Math.cos(a) * len / n, w2 = 0.05 * (1 - (j + 1) / n);
      const px = Math.cos(a), pz = -Math.sin(a);
      const A = [x - px * w, 0, z - pz * w], B = [x + px * w, 0, z + pz * w], C = [x2 + px * w2, 0, z2 + pz * w2], D = [x2 - px * w2, 0, z2 - pz * w2];
      pos.push(...A, ...B, ...C, ...A, ...C, ...D);
      x = x2; z = z2; w = w2;
    }
  }
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
})());
function cracks(x, z, r) {
  const giro = Math.random() * 6;
  const put = (mat, y, k, life) => {
    const m = new THREE.Mesh(crackGeo, mat);
    m.position.set(x, y, z); m.scale.setScalar(r * k); m.rotation.y = giro;
    shape(m, { life });
  };
  put(new THREE.MeshBasicMaterial({ color: '#1a100a', transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }), 0.05, 1.05, 1.6);
  put(glowMat('#ffae3b', 1), 0.07, 1, 0.7);
}
// Estela del caballero mientras embiste (se llama cada fotograma): cuña de luz delante y polvo detrás.
const ramGeo = share(new THREE.RingGeometry(0.95, 1.35, 20, 1, -Math.PI / 3, (Math.PI * 2) / 3).rotateX(-Math.PI / 2).rotateY(-Math.PI / 2));
export function chargeTrail(x, z, r) {
  if (!scene) return;
  const m = new THREE.Mesh(ramGeo, glowMat('#ffe066', 0.6));
  m.position.set(x + Math.sin(r) * 0.3, 0.7, z + Math.cos(r) * 0.3);
  m.rotation.y = r;
  shape(m, { life: 0.16 });
  burst(x - Math.sin(r) * 0.5, 0.2, z - Math.cos(r) * 0.5, { count: 3, color: '#c8955a', speed: 1.5, up: 1.8, life: 0.5, size: 0.8, gravity: -4, additive: false });
}

// Habilidad especial de cada clase (evento 'special' del servidor).
export function specialFx(ev) {
  if (!scene) return;
  switch (ev.kind) {
    case 'charge':
      // Arranque: nube de polvo a la espalda y fogonazo. La estela la pone chargeTrail mientras corre.
      burst(ev.x, 0.3, ev.z, { count: 26, color: '#c8955a', speed: 4, up: 2, life: 0.6, size: 0.9, gravity: -4, additive: false });
      flatRing(ev.x, ev.z, 0.4, '#ffe066', { grow: 5, life: 0.3, width: 0.3 });
      flash(ev.x, 1.2, ev.z, '#ffd23f', 25, 0.25);
      break;
    case 'whirlwind':
      flatRing(ev.x, ev.z, 0.6, '#ffffff', { grow: ev.radius * 1.5, life: 0.35, width: 0.5 });
      flatRing(ev.x, ev.z, 0.4, '#ff6b6b', { grow: ev.radius * 1.2, life: 0.45, width: 0.3 });
      burst(ev.x, 1, ev.z, { count: 30, color: '#ffd0d0', speed: 6, up: 0.5, life: 0.4, gravity: 0 });
      break;
    case 'meteor': {
      // Cae del cielo y explota. Los pequeños (lluvia de meteoros del nivel 5) llevan menos partículas.
      const k = ev.small ? 0.4 : 1;
      burst(ev.cx, 6, ev.cz, { count: Math.round(20 * k), color: '#ff8c1a', speed: 0.5, up: -10, life: 0.5, size: ev.small ? 0.7 : 1, gravity: -10 });
      setTimeout(() => {
        sphere(ev.cx, 0.6, ev.cz, 0.6, '#ff6a00', { life: 0.5, grow: ev.radius * 2, opacity: 0.85 });
        burst(ev.cx, 0.6, ev.cz, { count: Math.round(60 * k), color: '#ff5a1a', speed: 6 * (ev.small ? 0.7 : 1), up: 5, life: 0.8, size: 0.9 });
        flatRing(ev.cx, ev.cz, 0.5, '#ffb347', { grow: ev.radius * 1.6, life: 0.5 });
        if (!ev.small) flash(ev.cx, 1.5, ev.cz, '#ff7a1a', 45, 0.4);
      }, 250);
      break;
    }
    case 'shockwave':
      // Frenazo de la Carga: el suelo se agrieta, saltan piedras y sale una onda del tamaño del golpe.
      cracks(ev.x, ev.z, ev.radius);
      wave(ev.x, ev.z, ev.radius, '#ffe066', 0.4);
      wave(ev.x, ev.z, ev.radius * 0.7, '#ffffff', 0.28);
      sphere(ev.x, 0.5, ev.z, 0.7, '#ffcf6a', { life: 0.25, grow: 6, opacity: 0.7 });
      burst(ev.x, 0.4, ev.z, { count: 45, color: '#c8955a', speed: ev.radius * 2, up: 2, life: 0.7, size: 0.9, gravity: -6, additive: false });
      burst(ev.x, 0.4, ev.z, { count: 30, color: '#6b5a48', speed: 5, up: 8, life: 0.9, size: 0.45, gravity: -18, additive: false });
      burst(ev.x, 0.8, ev.z, { count: 30, color: '#ffe066', speed: 9, up: 3, life: 0.4, size: 0.4 });
      flash(ev.x, 1.2, ev.z, '#ffd23f', 50, 0.35);
      break;
    case 'cut':
      // Tajo de la Sombra: raya de luz que atraviesa al enemigo y humo donde estaba el pícaro.
      // Las rayas duran más que los tajos: al final queda el dibujo entero en el aire.
      slash(ev.x1, ev.z1, ev.x, ev.z, '#a24dff', 1, 0.9);
      slash(ev.x1, ev.z1, ev.x, ev.z, '#ffffff', 0.3, 0.6);
      crossCut(ev.tx, ev.tz, ev.boss ? 2.6 : 1.5, 0.3);
      if (!marcas.has(ev.id)) marcas.set(ev.id, []);
      marcas.get(ev.id).push(ev);
      burst(ev.x1, 0.9, ev.z1, { count: 10, color: '#2a0f4a', speed: 1.5, up: 1, life: 0.9, size: 1.5, gravity: 0, additive: false });
      burst(ev.tx, 1.1, ev.tz, { count: 14, color: '#d9a8ff', speed: 8, up: 2, life: 0.35, size: 0.5 });
      flash(ev.tx, 1.4, ev.tz, '#b06bff', 35, 0.2);
      break;
    case 'cutEnd': {
      // Reaparece en su sitio y todos los que ha tocado revientan a la vez en violeta.
      const vistos = [];
      for (const m of marcas.get(ev.id) ?? []) {
        if (vistos.some((o) => Math.hypot(o.tx - m.tx, o.tz - m.tz) < 1)) continue;
        vistos.push(m);
        crossCut(m.tx, m.tz, m.boss ? 4 : 2.4, 0.6);
        wave(m.tx, m.tz, m.boss ? 3.5 : 1.8, '#b06bff', 0.4);
        burst(m.tx, 1.2, m.tz, { count: 18, color: '#c77dff', speed: 9, up: 4, life: 0.5, size: 0.6 });
      }
      marcas.delete(ev.id);
      wave(ev.x, ev.z, 3, '#8a3ffc', 0.45);
      burst(ev.x, 1, ev.z, { count: 40, color: '#2a0f4a', speed: 3.5, up: 1, life: 1, size: 1.6, gravity: 0, additive: false });
      flash(ev.x, 1.4, ev.z, '#8a3ffc', 50, 0.4);
      break;
    }
    case 'shadowBurst':
      // Danza de sombras (nivel 5): el golpe desde la sombra alcanza a todos alrededor.
      flatRing(ev.x, ev.z, 0.4, '#b06bff', { grow: ev.radius * 1.6, life: 0.4, width: 0.5 });
      burst(ev.x, 1, ev.z, { count: 50, color: '#5a2d82', speed: 6, up: 1, life: 0.6, size: 0.9, gravity: 0, additive: false });
      break;
    case 'rain':
      // Lluvia de flechas: caen del cielo sobre la zona.
      for (let i = 0; i < 6; i++) {
        const a = Math.random() * Math.PI * 2, d = Math.random() * ev.radius;
        burst(ev.cx + Math.cos(a) * d, 5, ev.cz + Math.sin(a) * d, { count: 3, color: '#d9c7a0', speed: 0.2, up: -14, life: 0.35, size: 0.35, gravity: -10, additive: false });
      }
      setTimeout(() => flatRing(ev.cx, ev.cz, 0.4, '#d9c7a0', { grow: ev.radius * 1.6, life: 0.45 }), 250);
      break;
    case 'shadow':
      burst(ev.x, 1, ev.z, { count: 40, color: '#3a1d5c', speed: 3, up: 1, life: 0.8, size: 1.1, gravity: 0, additive: false });
      break;
  }
}

// ---------- Zonas rojas de los ataques de jefes y élites ----------
// Cada zona se dibuja con un borde y un relleno que crece hasta que golpea.
const zoneMeshes = new Map();
const zoneEdgeMat = new THREE.MeshBasicMaterial({ color: '#ff3b3b', transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide });
const zoneFillMat = new THREE.MeshBasicMaterial({ color: '#ff3b3b', transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide });

// Marco rectangular con grosor (una línea de 1 píxel no se ve desde el sofá).
function frameGeo(w, h, b = 0.1) {
  const s = new THREE.Shape([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([x, y]) => new THREE.Vector2(x, y)));
  const x = w / 2 - b, y = h / 2 - b;
  s.holes.push(new THREE.Path([[-x, -y], [-x, y], [x, y], [x, -y]].map(([a, c]) => new THREE.Vector2(a, c))));
  return new THREE.ShapeGeometry(s);
}

function makeZone(z) {
  const g = new THREE.Group();
  g.position.set(z.x, 0.06, z.z);
  let edge, fill;
  const flat = (m) => { m.rotation.x = -Math.PI / 2; return m; };   // tumbado en el suelo
  if (z.shape === 'circle' && z.holes?.length) {
    // Refugio: toda la sala roja con huecos. El relleno se va oscureciendo (no crece).
    const shape = new THREE.Shape(); shape.absarc(0, 0, z.r, 0, Math.PI * 2);
    // Al tumbar el plano, la y del dibujo pasa a ser -z del suelo.
    for (const h of z.holes) { const p = new THREE.Path(); p.absarc(h.x - z.x, -(h.z - z.z), h.r, 0, Math.PI * 2, true); shape.holes.push(p); }
    fill = flat(new THREE.Mesh(new THREE.ShapeGeometry(shape, 48), zoneFillMat.clone()));
    edge = new THREE.Group();
    for (const h of z.holes) {
      // Borde dorado en los huecos: aquí se está a salvo.
      const ring = flat(new THREE.Mesh(new THREE.RingGeometry(h.r - 0.15, h.r + 0.05, 40), new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true, opacity: 0.95, depthWrite: false })));
      ring.position.set(h.x - z.x, 0.01, h.z - z.z);
      edge.add(ring);
    }
    g.userData.fade = true;
  } else if (z.shape === 'circle') {
    edge = flat(new THREE.Mesh(new THREE.RingGeometry(z.r - 0.12, z.r, 48), zoneEdgeMat));
    fill = flat(new THREE.Mesh(new THREE.CircleGeometry(z.r, 48), zoneFillMat));
  } else if (z.shape === 'ring') {
    // Donut u onda: dos bordes y relleno que se va oscureciendo.
    edge = new THREE.Group();
    edge.add(flat(new THREE.Mesh(new THREE.RingGeometry(z.r - 0.12, z.r, 56), zoneEdgeMat)));
    edge.add(flat(new THREE.Mesh(new THREE.RingGeometry(z.r0, z.r0 + 0.12, 56), zoneEdgeMat)));
    fill = flat(new THREE.Mesh(new THREE.RingGeometry(z.r0, z.r, 56), zoneFillMat.clone()));
    g.userData.fade = true;
  } else if (z.shape === 'rect') {
    // Casilla del tablero
    const plane = () => new THREE.PlaneGeometry(z.s, z.s);
    edge = flat(new THREE.Mesh(frameGeo(z.s, z.s), zoneEdgeMat));
    fill = flat(new THREE.Mesh(plane(), zoneFillMat));
  } else {
    // Línea: el plano va de y=0 a y=len y, girado 90°, apunta a +z; el grupo lo orienta a `ang`.
    const plane = () => new THREE.PlaneGeometry(z.w, z.len).translate(0, z.len / 2, 0);
    edge = new THREE.Mesh(frameGeo(z.w, z.len).translate(0, z.len / 2, 0), zoneEdgeMat);
    fill = new THREE.Mesh(plane(), zoneFillMat);
    edge.rotation.x = fill.rotation.x = Math.PI / 2;
    g.rotation.y = z.ang;
  }
  g.add(edge, fill);
  g.userData.fill = fill;
  return g;
}

// `zones` del último snapshot; `age` = segundos desde que llegó (para que el relleno no vaya a saltos).
export function updateZones(zones = [], age = 0) {
  if (!scene) return;
  const live = new Set();
  const t = performance.now() / 1000;
  for (const z of zones) {
    live.add(z.id);
    let m = zoneMeshes.get(z.id);
    if (!m) { m = makeZone(z); scene.add(m); zoneMeshes.set(z.id, m); }
    // Zonas en cadena (aguja, ondas, cruz): solo se ven en su último tramo, así se nota el orden.
    m.visible = !z.show || z.burn || z.left - age <= z.show;
    const k = Math.min(1, Math.max(0.02, 1 - (z.left - age) / (z.show ?? z.total)));
    const fill = m.userData.fill;
    if (z.burn) {
      // Charco ya activo: lleno y palpitando
      fill.scale.setScalar(1);
      if (!m.userData.burnMat) { m.userData.burnMat = zoneFillMat.clone(); fill.material = m.userData.burnMat; }
      m.userData.burnMat.opacity = 0.45 + Math.sin(t * 6) * 0.12;
    } else if (m.userData.fade) fill.material.opacity = 0.1 + 0.4 * k;
    else if (z.shape === 'circle' || z.shape === 'rect') fill.scale.setScalar(k);
    else fill.scale.set(1, k, 1);
  }
  for (const [id, m] of zoneMeshes) if (!live.has(id)) { discard(m); zoneMeshes.delete(id); }
}

// Golpe de una zona.
export function zoneHitFx(ev) {
  if (!scene) return;
  if (ev.holes) {
    // Refugio: la sala entera revienta
    for (let i = 0; i < 14; i++) {
      const ang = Math.random() * Math.PI * 2, d = Math.random() * ev.r;
      burst(ev.x + Math.sin(ang) * d, 0.4, ev.z + Math.cos(ang) * d, { count: 6, color: '#ffb38a', speed: 3, up: 3, life: 0.5 });
    }
    return;
  }
  if (ev.shape === 'ring') {
    flatRing(ev.x, ev.z, ev.r0, '#ff7b54', { grow: (ev.r - ev.r0) * 1.2, life: 0.4, width: 0.4 });
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2, d = (ev.r + ev.r0) / 2;
      burst(ev.x + Math.sin(ang) * d, 0.4, ev.z + Math.cos(ang) * d, { count: 3, color: '#ffb38a', speed: 2, up: 2, life: 0.4 });
    }
    return;
  }
  if (ev.shape === 'rect') {
    burst(ev.x, 0.4, ev.z, { count: 8, color: '#ff9ad6', speed: 2.5, up: 3, life: 0.45, spread: ev.s * 0.4 });
    return;
  }
  if (ev.shape === 'circle') {
    flatRing(ev.x, ev.z, ev.r * 0.3, '#ff7b54', { grow: ev.r * 1.4, life: 0.4, width: 0.35 });
    burst(ev.x, 0.4, ev.z, { count: Math.min(60, 10 + ev.r * 6), color: '#ffb38a', speed: ev.r * 1.6, up: 2, life: 0.5, spread: ev.r * 0.5 });
  } else {
    for (let d = 0; d <= ev.len; d += 1) {
      burst(ev.x + Math.sin(ev.ang) * d, 0.5, ev.z + Math.cos(ev.ang) * d, { count: 4, color: '#c77dff', speed: 1.5, up: 2, life: 0.45 });
    }
  }
}

// Explosión de la bola de fuego de la maga.
export function fireballFx(ev) {
  if (!scene) return;
  flatRing(ev.x, ev.z, 0.2, '#ff8a3d', { grow: ev.r * 2.2, life: 0.35, width: 0.3 });
  sphere(ev.x, 0.8, ev.z, 0.5, '#ff6a00', { life: 0.3, grow: ev.r * 2.4, opacity: 0.7 });
  burst(ev.x, 0.8, ev.z, { count: 22, color: '#ffb347', speed: 4, up: 3, life: 0.45, size: 0.5 });
  flash(ev.x, 1.2, ev.z, '#ff8a3d', 14, 0.2);
}

// Ataques cargados (mantener Atacar). La bola gigante y las flechas van como disparos normales.
export function chargedFx(ev) {
  if (!scene) return;
  switch (ev.kind) {
    case 'spin':
      flatRing(ev.x, ev.z, 0.6, '#ffffff', { grow: ev.radius * 1.6, life: 0.35, width: 0.5 });
      flatRing(ev.x, ev.z, 0.4, '#ffd23f', { grow: ev.radius * 1.3, life: 0.45, width: 0.35 });
      burst(ev.x, 1, ev.z, { count: 36, color: '#fff1b0', speed: 7, up: 0.5, life: 0.4, gravity: 0 });
      break;
    case 'slam':
      sphere(ev.cx, 0.2, ev.cz, 0.4, '#c8955a', { life: 0.4, grow: ev.radius * 2, opacity: 0.6 });
      flatRing(ev.cx, ev.cz, 0.4, '#ffd23f', { grow: ev.radius * 1.7, life: 0.5, width: 0.45 });
      burst(ev.cx, 0.3, ev.cz, { count: 45, color: '#8a6a45', speed: 5, up: 6, life: 0.8, size: 0.7, gravity: -14, additive: false });
      break;
    case 'bigFireball':
    case 'volley':
    case 'knives':
      flatRing(ev.x, ev.z, 0.3, '#ffd23f', { grow: 2.5, life: 0.3, width: 0.3 });
      burst(ev.x, 1.2, ev.z, { count: 18, color: '#ffe680', speed: 3, up: 1, life: 0.35, gravity: 0 });
      break;
  }
}

// Bomba del bombardero: vuela en parábola hasta el centro de su zona roja.
const bombs = [];
const bombGeo = new THREE.SphereGeometry(0.22, 10, 8);
const bombMat = new THREE.MeshStandardMaterial({ color: '#2b2b2b', roughness: 0.5 });
export function bombFx(ev) {
  if (!scene) return;
  const m = new THREE.Mesh(bombGeo, bombMat);
  scene.add(m);
  bombs.push({ m, ev, t: 0 });
}
export function updateBombs(dt) {
  for (const b of bombs) {
    b.t += dt;
    const k = Math.min(1, b.t / b.ev.s);
    b.m.position.set(b.ev.x + (b.ev.x2 - b.ev.x) * k, 1.2 + Math.sin(k * Math.PI) * 3.5 - k * 1, b.ev.z + (b.ev.z2 - b.ev.z) * k);
    b.m.rotation.x += dt * 8;
    if (k >= 1) {
      scene.remove(b.m);
      b.done = true;
      fireballFx({ x: b.ev.x2, z: b.ev.z2, r: 1.6 });
    }
  }
  for (let i = bombs.length - 1; i >= 0; i--) if (bombs[i].done) bombs.splice(i, 1);
}

// Teletransporte de la Archimaga: humo donde estaba y donde aparece.
export function blinkFx(ev) {
  burst(ev.x1, 1, ev.z1, { count: 30, color: '#9d4edd', speed: 3, up: 1.5, life: 0.6, size: 0.8 });
  burst(ev.x2, 1, ev.z2, { count: 30, color: '#c77dff', speed: 3, up: 1.5, life: 0.6, size: 0.8 });
  for (const [x, z] of [[ev.x1, ev.z1], [ev.x2, ev.z2]]) flatRing(x, z, 0.6, '#c77dff', { grow: 4 });
  flash(ev.x2, 1.5, ev.z2, '#c77dff', 25);
}

// Rayo zigzag entre dos puntos.
function bolt(x1, z1, x2, z2) {
  const pts = [];
  const steps = 8;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const j = i === 0 || i === steps ? 0 : 0.35;
    pts.push(new THREE.Vector3(x1 + (x2 - x1) * t + (Math.random() - 0.5) * j, 1.2 + (Math.random() - 0.5) * j, z1 + (z2 - z1) * t + (Math.random() - 0.5) * j));
  }
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineBasicMaterial({ color: '#fff27a', transparent: true, opacity: 1, blending: THREE.AdditiveBlending }));
  shape(line, { life: 0.25 });
  burst(x2, 1.2, z2, { count: 8, color: '#ffe600', speed: 3, up: 1, life: 0.3 });
}

const spikeGeo = share(new THREE.ConeGeometry(0.25, 1.1, 6));
function spike(x, z) {
  const m = new THREE.Mesh(spikeGeo, new THREE.MeshStandardMaterial({ color: '#bdefff', emissive: '#3aa6d0', transparent: true, opacity: 0.9 }));
  m.position.set(x + (Math.random() - 0.5) * 0.4, 0.4, z + (Math.random() - 0.5) * 0.4);
  m.rotation.z = (Math.random() - 0.5) * 0.5;
  shape(m, { life: 0.8, grow: 0 });
}

// Estados que se ven sobre los esqueletos mientras duran.
const iceGeo = share(new THREE.BoxGeometry(1.1, 1.9, 1.1));
const iceMat = new THREE.MeshStandardMaterial({ color: '#bfefff', emissive: '#2a7fa0', transparent: true, opacity: 0.45, depthWrite: false });
export function statusFx(actor, fx, dt) {
  if (!fx) return;
  const p = actor.root.position;
  actor.fxTimer = (actor.fxTimer ?? 0) - dt;
  if (actor.fxTimer <= 0) {
    actor.fxTimer = 0.12;
    if (fx.includes('burn')) burst(p.x, 1, p.z, { count: 3, color: '#ff7a1a', speed: 0.5, up: 2.5, life: 0.5, size: 0.5, gravity: 1 });
    if (fx.includes('slow')) burst(p.x, 0.2, p.z, { count: 1, color: '#7fdbff', speed: 0.8, up: 0.3, life: 0.5, size: 0.4, gravity: 0 });
    if (fx.includes('stun')) burst(p.x, 2.3, p.z, { count: 1, color: '#ffe066', speed: 0.8, up: 0.2, life: 0.4, size: 0.35, gravity: 0 });
    if (fx.includes('shadow')) burst(p.x, 1, p.z, { count: 2, color: '#5a2d82', speed: 0.6, up: 0.8, life: 0.6, size: 0.9, gravity: 0, spread: 0.4, additive: false });
    if (fx.includes('spin')) for (let i = 0; i < 4; i++) {
      const a = Math.random() * Math.PI * 2;
      burst(p.x + Math.cos(a) * 2, 1, p.z + Math.sin(a) * 2, { count: 1, color: ['#ff4d6d', '#ffd166', '#06d6a0', '#4cc9f0'][i], speed: 2, up: 2, life: 0.5, size: 0.4 });
    }
    if (fx.includes('cast')) burst(p.x, 2.2, p.z, { count: 2, color: '#ff4d4d', speed: 1, up: 1, life: 0.4, size: 0.5, gravity: 0 });
    // Potenciadores recogidos
    if (fx.includes('rage')) burst(p.x, 1.2, p.z, { count: 2, color: '#ff3b3b', speed: 1, up: 2, life: 0.4, size: 0.45, gravity: 0, spread: 0.6 });
    if (fx.includes('haste')) burst(p.x, 0.15, p.z, { count: 2, color: '#7fffd4', speed: 0.3, up: 0.1, life: 0.35, size: 0.4, gravity: 0, spread: 0.5 });
    if (fx.includes('shield')) burst(p.x, 1, p.z, { count: 2, color: '#6fb7ff', speed: 1.6, up: 0.6, life: 0.35, size: 0.35, gravity: 0, spread: 0.2 });
    // Cargando el ataque fuerte: chispas doradas; listo: más y más grandes.
    if (fx.includes('charging')) burst(p.x, 1, p.z, { count: 2, color: '#ffd23f', speed: 1.2, up: 1.2, life: 0.35, size: 0.3, gravity: 0, spread: 0.7 });
    if (fx.includes('charged')) burst(p.x, 1, p.z, { count: 5, color: '#ffe680', speed: 2.2, up: 2, life: 0.4, size: 0.5, gravity: 0, spread: 0.5 });
    if (fx.includes('blind')) burst(p.x, 1.8, p.z, { count: 1, color: '#cccccc', speed: 0.5, up: 0.3, life: 0.6, size: 0.6, gravity: 0, additive: false });
  }
  // Fantasma etéreo: casi invisible mientras no se le puede dañar.
  const ghostMats = actor.model?.userData.ghostMats;
  if (ghostMats?.length) {
    const want = fx.includes('ethereal') ? 0.15 : 0.55;
    for (const m of ghostMats) m.opacity += (want - m.opacity) * 0.2;
  }
  const frozen = fx.includes('frozen');
  if (frozen && !actor.ice) {
    actor.ice = new THREE.Mesh(iceGeo, iceMat);
    actor.ice.position.y = 0.95;
    actor.root.add(actor.ice);
  }
  if (actor.ice) actor.ice.visible = frozen;
  // Congelado o aturdido: la animación se para.
  if (actor.model?.userData.mixer) actor.model.userData.mixer.timeScale = frozen ? 0 : fx.includes('slow') ? 0.5 : 1;
}

// Entrada del jefe: columna de luz desde el cielo, anillos que se cierran sobre el centro,
// y al final una onda expansiva con chispas. `s`: segundos de la presentación.
export function bossEntranceFx(ev) {
  const { x, z, s } = ev;
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(1.3, 2.2, 16, 24, 1, true),
    new THREE.MeshBasicMaterial({ color: '#ffcf6a', transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  beam.position.set(x, 8, z);
  shape(beam, { life: s * 0.75, grow: -0.3 });
  flash(x, 3, z, '#ffcf6a', 40, s * 0.6);
  // Anillos que se cierran hacia el centro mientras sube.
  for (let i = 0; i < 5; i++) {
    setTimeout(() => {
      flatRing(x, z, 6 - i * 0.6, i % 2 ? '#ff6a30' : '#ffcf6a', { life: 0.7, grow: -2.2, width: 0.35, opacity: 0.9 });
      burst(x, 0.3, z, { count: 10, color: '#ffb040', speed: 2.5, up: 4, life: 0.9, size: 0.35, gravity: 1 });
    }, i * s * 1000 * 0.12);
  }
  // Onda expansiva al terminar de salir.
  setTimeout(() => {
    flatRing(x, z, 1, '#ffe08a', { life: 0.9, grow: 9, width: 0.6, opacity: 1 });
    flatRing(x, z, 0.5, '#ff5030', { life: 1.1, grow: 7, width: 0.4, opacity: 0.9 });
    sphere(x, 1.2, z, 1.2, '#ffcf6a', { life: 0.5, grow: 4, opacity: 0.5 });
    burst(x, 1, z, { count: 40, color: '#ffcf6a', speed: 9, up: 5, life: 1.1, size: 0.45, gravity: -6, spread: 1 });
    burst(x, 0.3, z, { count: 24, color: '#7a6a60', speed: 6, up: 3, life: 1.2, size: 0.6, gravity: -8, spread: 1.5, additive: false });
    flash(x, 2, z, '#ffffff', 60, 0.35);
  }, s * 1000 * 0.6);
}

export function updateVfx(dt) {
  for (const P of Object.values(pools)) {
    let n = 0;
    for (const p of P.items) {
      p.life -= dt;
      if (p.life <= 0) continue;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y = Math.max(0.05, p.y + p.vy * dt);
      p.z += p.vz * dt;
      const k = p.life / p.max;
      P.items[n] = p;
      P.pos[n * 3] = p.x; P.pos[n * 3 + 1] = p.y; P.pos[n * 3 + 2] = p.z;
      P.col[n * 3] = p.r; P.col[n * 3 + 1] = p.g; P.col[n * 3 + 2] = p.b;
      P.alpha[n] = k;
      P.size[n] = p.size * (0.5 + k * 0.5);
      n++;
    }
    P.items.length = n;
    P.geo.setDrawRange(0, n);
    for (const name of ['position', 'color', 'alpha', 'size']) P.geo.attributes[name].needsUpdate = true;
  }
  for (let i = shapes.length - 1; i >= 0; i--) {
    const s = shapes[i];
    s.life -= dt;
    const k = Math.max(0, s.life / s.max);
    if (s.light) { s.mesh.intensity = s.light * k; s.mesh.userData.life = s.life; }
    else {
      if (s.grow) s.mesh.scale.multiplyScalar(1 + s.grow * dt);
      if (s.fade && s.mesh.material) s.mesh.material.opacity = s.baseOpacity * k;
    }
    if (s.life <= 0) {
      if (s.light) s.mesh.intensity = 0;   // las luces se quedan en la escena, apagadas
      else discard(s.mesh);
      shapes.splice(i, 1);
    }
  }
}
