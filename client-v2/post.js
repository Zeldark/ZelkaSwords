// Acabado de la imagen de la v2. La escena se dibuja en HDR (el fuego puede brillar más que el
// blanco) y aquí se le da el resplandor, el revelado de cine (ACES), el tono y la viñeta.
import * as THREE from 'three';

const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
// Reduce a la mitad con 4 muestras. La primera vez se queda solo con lo que brilla.
const DOWN = `
  uniform sampler2D map; uniform vec2 px; uniform float umbral; varying vec2 vUv;
  vec3 s(vec2 o) { return min(texture2D(map, vUv + o * px).rgb, vec3(24.0)); }
  void main() {
    vec3 c = s(vec2(0.0)) * 0.5 + (s(vec2(-1.0)) + s(vec2(1.0)) + s(vec2(-1.0, 1.0)) + s(vec2(1.0, -1.0))) * 0.125;
    float l = max(c.r, max(c.g, c.b));
    c *= umbral > 0.0 ? max(0.0, l - umbral) / max(l, 0.001) : 1.0;
    gl_FragColor = vec4(c, 1.0);
  }`;
const UP = `
  uniform sampler2D map; uniform vec2 px; varying vec2 vUv;
  void main() {
    vec3 c = vec3(0.0);
    for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++)
      c += texture2D(map, vUv + vec2(x, y) * px).rgb * float((2 - abs(x)) * (2 - abs(y))) / 16.0;
    gl_FragColor = vec4(c, 1.0);
  }`;
const FINAL = `
  uniform sampler2D map, glow; uniform float bloom, time, exposure; varying vec2 vUv;
  vec3 aces(vec3 v) {
    v = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * v;
    v = (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.4329510) + 0.238081);
    return clamp(mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * v, 0.0, 1.0);
  }
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  void main() {
    vec3 c = texture2D(map, vUv).rgb + texture2D(glow, vUv).rgb * bloom;
    vec2 v = vUv - 0.5;
    c *= 1.0 - smoothstep(0.12, 0.62, dot(v, v) * 1.35) * 0.8;      // viñeta
    c = aces(c * exposure);
    float l = dot(c, vec3(0.299, 0.587, 0.114));
    c = mix(vec3(l), c, 0.94);
    c += mix(vec3(0.0, 0.004, 0.012), vec3(0.012, 0.004, -0.008), smoothstep(0.0, 0.5, l));   // sombras frías, luces cálidas
    c = mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
    c += (hash(vUv * 917.0 + fract(time)) - 0.5) * 0.022;             // grano fino: evita bandas en lo oscuro
    gl_FragColor = vec4(c, 1.0);
  }`;

const LEVELS = 5;
export function createPost(renderer) {
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  const mat = (fragmentShader, uniforms, extra) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...extra });
  const down = mat(DOWN, { map: { value: null }, px: { value: new THREE.Vector2() }, umbral: { value: 0 } });
  const up = mat(UP, { map: { value: null }, px: { value: new THREE.Vector2() } }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true });
  const final = mat(FINAL, { map: { value: null }, glow: { value: null }, bloom: { value: 0 }, time: { value: 0 }, exposure: { value: 1.35 } });
  const hdr = { type: THREE.HalfFloatType, depthBuffer: false };
  const main = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  const mips = Array.from({ length: LEVELS }, () => new THREE.WebGLRenderTarget(1, 1, hdr));
  const size = new THREE.Vector2();

  function pass(material, target) {
    quad.material = material;
    renderer.setRenderTarget(target);
    renderer.render(quad, cam);
  }
  // full: con resplandor. Sin él (gráficos en «Rápida») solo queda el revelado.
  return function render(scene, camera, time, full, light = 1) {
    renderer.getDrawingBufferSize(size);
    if (main.width !== size.x || main.height !== size.y) {
      main.setSize(size.x, size.y);
      mips.forEach((m, i) => m.setSize(Math.max(1, size.x >> (i + 1)), Math.max(1, size.y >> (i + 1))));
    }
    renderer.setRenderTarget(main);
    renderer.render(scene, camera);
    renderer.autoClear = false;
    if (full) {
      let src = main;
      mips.forEach((m, i) => {
        down.uniforms.map.value = src.texture; down.uniforms.px.value.set(1 / src.width, 1 / src.height);
        down.uniforms.umbral.value = i ? 0 : 1.0;
        pass(down, m); src = m;
      });
      for (let i = LEVELS - 1; i > 0; i--) {
        up.uniforms.map.value = mips[i].texture; up.uniforms.px.value.set(1 / mips[i].width, 1 / mips[i].height);
        pass(up, mips[i - 1]);
      }
    }
    const u = final.uniforms;
    u.map.value = main.texture; u.glow.value = mips[0].texture; u.bloom.value = full ? 0.22 : 0; u.time.value = time; u.exposure.value = 1.35 * light;
    pass(final, null);
    renderer.autoClear = true;
  };
}
