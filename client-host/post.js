// Acabado de la imagen: resplandor en lo que brilla (fuego, magia, runas), la sala actual iluminada
// y lo de alrededor en penumbra, color por zona y viñeta. Se pinta encima del dibujo normal:
// si la calidad lo quita (quality.js), el juego se ve igual que siempre, sin estos adornos.
import * as THREE from 'three';

const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

// Solo resplandece lo que es brillante Y de color: ni la nieve ni los muros claros.
const BRIGHT = `
  uniform sampler2D map; uniform vec2 px; varying vec2 vUv;
  vec3 pick(vec2 o) {
    vec3 c = texture2D(map, vUv + o * px).rgb;
    float m = max(c.r, max(c.g, c.b)), n = min(c.r, min(c.g, c.b));
    return c * smoothstep(0.78, 1.0, m) * smoothstep(0.3, 0.75, (m - n) / max(m, 0.001));
  }
  void main() { gl_FragColor = vec4((pick(vec2(-1.0)) + pick(vec2(1.0, -1.0)) + pick(vec2(-1.0, 1.0)) + pick(vec2(1.0))) * 0.25, 1.0); }`;

const BLUR = `
  uniform sampler2D map; uniform vec2 dir; varying vec2 vUv;
  void main() {
    vec3 c = texture2D(map, vUv).rgb * 0.227;
    c += (texture2D(map, vUv + dir * 1.385).rgb + texture2D(map, vUv - dir * 1.385).rgb) * 0.316;
    c += (texture2D(map, vUv + dir * 3.231).rgb + texture2D(map, vUv - dir * 3.231).rgb) * 0.0705;
    gl_FragColor = vec4(c, 1.0);
  }`;

const FINAL = `
  uniform sampler2D map, glowA, glowB;
  uniform vec2 g0, gu, gv;          // punto del suelo que se ve en cada píxel
  uniform vec4 rooms[3];            // x, z, medio ancho, medio fondo de cada sala
  uniform vec2 roomInfo[3];         // x: cuánto está iluminada (0-1); y: 1 si es redonda
  uniform vec3 shade, light;        // tono de las sombras y de las luces
  uniform float time, clouds, glow;
  varying vec2 vUv;
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y);
  }
  void main() {
    vec3 c = texture2D(map, vUv).rgb;
    vec2 g = g0 + gu * vUv.x + gv * vUv.y;
    // Penumbra fuera de la sala (con margen para que los muros altos queden iluminados).
    float lit = 0.0;
    for (int i = 0; i < 3; i++) {
      vec2 d = g - rooms[i].xy, q = abs(d) - rooms[i].zw;
      float dist = roomInfo[i].y > 0.5 ? length(d) - rooms[i].z - rooms[i].w : length(max(q, 0.0));
      lit = max(lit, roomInfo[i].x * (1.0 - smoothstep(1.8, 6.5, dist)));
    }
    float l = dot(c, vec3(0.299, 0.587, 0.114));
    vec3 far = mix(vec3(l), c, 0.7) * 0.58 + shade * 0.05;
    c = mix(far, c, lit);
    // Sombras de nubes o de copas de árboles que pasan despacio.
    float n = noise(g * 0.16 + vec2(time * 0.05, time * 0.03)) * 0.65 + noise(g * 0.42 - time * 0.04) * 0.35;
    c *= 1.0 + clouds * (smoothstep(0.35, 0.65, n) - 0.65);
    // Color: más vivo, sombras frías y luces cálidas según la zona, y un poco más de contraste.
    l = dot(c, vec3(0.299, 0.587, 0.114));
    c = mix(vec3(l), c, 1.14);
    c *= mix(shade, light, smoothstep(0.05, 0.7, l));
    c = clamp(c, 0.0, 1.0);
    c = mix(c, c * c * (3.0 - 2.0 * c), 0.35);
    // Resplandor (sumado sin quemar) y viñeta.
    vec3 b = (texture2D(glowA, vUv).rgb * 0.55 + texture2D(glowB, vUv).rgb * 0.75) * glow;
    c = 1.0 - (1.0 - c) * (1.0 - clamp(b, 0.0, 1.0));
    vec2 v = vUv - 0.5;
    c *= 1.0 - smoothstep(0.22, 0.75, dot(v, v) * 1.5) * 0.5;
    gl_FragColor = vec4(c, 1.0);
  }`;

export function createPost(renderer) {
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  const mat = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false });
  const bright = mat(BRIGHT, { map: { value: null }, px: { value: new THREE.Vector2() } });
  const blur = mat(BLUR, { map: { value: null }, dir: { value: new THREE.Vector2() } });
  const U = {
    map: { value: null }, glowA: { value: null }, glowB: { value: null },
    g0: { value: new THREE.Vector2() }, gu: { value: new THREE.Vector2() }, gv: { value: new THREE.Vector2() },
    rooms: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] },
    roomInfo: { value: [new THREE.Vector2(), new THREE.Vector2(), new THREE.Vector2()] },
    shade: { value: new THREE.Vector3(1, 1, 1) }, light: { value: new THREE.Vector3(1, 1, 1) },
    time: { value: 0 }, clouds: { value: 0 }, glow: { value: 1 },
  };
  const final = mat(FINAL, U);
  const rt = () => new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
  const a1 = rt(), a2 = rt(), b1 = rt(), b2 = rt();
  let shot = null;   // copia de lo que se acaba de dibujar
  const size = new THREE.Vector2();

  function resize() {
    renderer.getDrawingBufferSize(size);
    if (shot && shot.image.width === size.x && shot.image.height === size.y) return;
    shot?.dispose();
    shot = new THREE.FramebufferTexture(size.x, size.y);
    shot.minFilter = shot.magFilter = THREE.LinearFilter;
    for (const [t, k] of [[a1, 4], [a2, 4], [b1, 12], [b2, 12]]) t.setSize(Math.max(1, size.x / k | 0), Math.max(1, size.y / k | 0));
  }
  function pass(material, target) {
    quad.material = material;
    renderer.setRenderTarget(target);
    renderer.render(quad, cam);
  }
  function blurTo(src, tmp, dst) {
    blur.uniforms.map.value = src.texture; blur.uniforms.dir.value.set(1 / dst.width, 0); pass(blur, tmp);
    blur.uniforms.map.value = tmp.texture; blur.uniforms.dir.value.set(0, 1 / dst.height); pass(blur, dst);
  }

  // Punto del suelo (y = 0) que se ve en una esquina de la pantalla (-1..1).
  const p = new THREE.Vector3(), dir = new THREE.Vector3();
  function groundAt(camera, x, y) {
    p.set(x, y, 0).unproject(camera);
    camera.getWorldDirection(dir);
    p.addScaledVector(dir, -p.y / dir.y);
    return [p.x, p.z];
  }

  // Se llama justo después de renderer.render(scene, camera).
  function render(camera, time) {
    resize();
    renderer.copyFramebufferToTexture(shot);
    bright.uniforms.map.value = shot;
    bright.uniforms.px.value.set(1 / size.x, 1 / size.y);
    pass(bright, a1);
    blurTo(a1, a2, a1);
    blurTo(a1, b2, b1);
    blurTo(b1, b2, b1);
    const [x0, z0] = groundAt(camera, -1, -1), [x1, z1] = groundAt(camera, 1, -1), [x2, z2] = groundAt(camera, -1, 1);
    U.g0.value.set(x0, z0); U.gu.value.set(x1 - x0, z1 - z0); U.gv.value.set(x2 - x0, z2 - z0);
    U.map.value = shot; U.glowA.value = a1.texture; U.glowB.value = b1.texture;
    U.time.value = time;
    pass(final, null);
  }
  return { render, uniforms: U };
}
