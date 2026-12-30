// Jefe 3, la Archimaga de las Campanadas: su torre del reloj, donde el tiempo y las campanas están fuera de control.
// Hay DOCE campanas contadas en toda la sala (una, rota). Se apunta en la lista de jefes de arenas.js.
import * as THREE from 'three';
import { JEFES, Taller, punto, campana, materialArena, materialLuz, FOSO, SILLAR, LISO, TABLA, METAL, RELOJ, TEJA } from './arenas.js';
import { TAU } from './suelos.js';
import * as R from './ruinas.js';

const S = '#8a7fb4', D = '#5a5088', C = '#b9aedb', ORO = '#f0be48', VIEJO = '#b98a3c', TECHO = '#4c5cb0', NOCHE = '#2a2450';
const VIOLETA = '#b070ff', AZUL = '#78b8ff', LUZ = '#ffe6a0', LIBROS = ['#c86a8a', '#6a9ac8', '#d8b860', '#7ab08a', '#9a78d0'];
const LLAMA_V = ['#a04aff', '#f0d0ff'], LLAMA_A = ['#3a90ff', '#dcf4ff'], tumbado = [Math.PI / 2, 0, 0];

// Pieza suelta que se mueve: `hace(o, l)` la construye alrededor de su eje y `anima(m, tiempo)` la mueve en cada fotograma.
export function suelto(t, [x, y, z], rot, s, hace, anima) {
  const o = new Taller(materialArena()), l = new Taller(materialLuz()), g = new THREE.Group(), eje = new THREE.Group();
  hace(o, l); g.add(eje); g.position.set(x, y, z); g.rotation.y = (rot * Math.PI) / 180; g.scale.setScalar(s); g.userData.noMerge = true;
  for (const q of [o, l]) if (q.pos.length) { const m = q.malla(); m.castShadow = m.receiveShadow = q === o; eje.add(m); }
  eje.children[0].onBeforeRender = () => { anima(eje, t.time.value); eje.updateMatrixWorld(); };
  t.add(g);
}
// Campana que se balancea, colgada de (x, y, z); con cuerda si se le pide.
function campanaViva(t, p, rot, s, r, cuerda = 0) {
  const fase = t.rand() * 6, ritmo = 2.1 / Math.sqrt(0.5 + r);
  suelto(t, p, rot, s, (o) => { campana(o, 0, 0, 0, r); o.aro(r * 0.97, r * 0.05, 0, -r * 1.42, 0, METAL, '#fff0b0', tumbado); if (cuerda) o.cil(0.025, 0.025, cuerda, 0, -r * 1.6 - cuerda, 0, LISO, '#d8c49a', 5).bola(0.08, 0, -r * 1.6 - cuerda, 0, LISO, '#c0506a', [1, 1.6, 1]); },
    (m, q) => { m.rotation.z = Math.sin(q * ritmo + fase) * 0.24; });
}
function engranaje(t, p, rot, s, r, vel, color = VIEJO) {
  const n = Math.round(r * 14);
  suelto(t, p, rot, s, (o) => {
    o.aro(r * 0.78, r * 0.17, 0, 0, 0, METAL, color).cil(r * 0.24, r * 0.24, 0.3, 0, -0.15, 0, METAL, ORO, 10, tumbado);
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU; o.caja(0.17, 0.2, 0.2, Math.cos(a) * r, Math.sin(a) * r - 0.1, 0, METAL, color, [0, 0, a - Math.PI / 2]); }
    for (let i = 0; i < 2; i++) o.caja(r * 1.5, 0.13, 0.13, 0, -0.065, 0, METAL, color, [0, 0, i * Math.PI / 2]);
  }, (m, q) => { m.rotation.z = q * vel; });
}
// Luna creciente y estrella, con grueso, mirando a +z.
function luna(o, r, x, y, z, color = ORO, giro = 0) {
  const f = new THREE.Shape(); f.absarc(0, 0, r, 0.6, TAU - 0.6, false); f.absarc(r * 0.5, 0, r * 0.652, TAU - 1.05, 1.05, true);
  o.forma(new THREE.ExtrudeGeometry(f, { depth: r * 0.22, bevelEnabled: false, curveSegments: 14 }), LISO, color, [x, y, z], [0, 0, giro]);
}
function estrella(o, r, x, y, z, color = LUZ, puntas = 5) {
  const f = new THREE.Shape(); for (let i = 0; i < puntas * 2; i++) { const a = (i / (puntas * 2)) * TAU + Math.PI / 2, q = i % 2 ? r * 0.42 : r; f[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
  o.forma(new THREE.ExtrudeGeometry(f, { depth: r * 0.25, bevelEnabled: false }), LISO, color, [x, y, z]);
}
function columna(o, x, z, y, h, r = 0.34) {
  o.caja(r * 2.7, 0.24, r * 2.7, x, y, z, LISO, C).cil(r * 1.15, r * 0.92, h - 0.6, x, y + 0.24, z, LISO, S, 12).cil(r, r * 1.35, 0.2, x, y + h - 0.36, z, LISO, C, 12).caja(r * 2.8, 0.18, r * 2.8, x, y + h - 0.18, z, LISO, C);
  for (const k of [0.3, 0.62]) o.cil(r * 1.16, r * 1.16, 0.1, x, y + h * k, z, METAL, ORO, 12);
}
function pilaLibros(o, x, y, z, n, s = 1) { for (let i = 0; i < n; i++) { const g = Math.sin(i * 2.7 + x) * 0.5; o.caja(0.55 * s, 0.13 * s, 0.4 * s, x, y + i * 0.135 * s, z, LISO, LIBROS[(i + n) % 5], [0, g, 0]).caja(0.5 * s, 0.09 * s, 0.42 * s, x + 0.02, y + i * 0.135 * s + 0.02 * s, z, LISO, '#f4ead0', [0, g, 0]); } }
function pergamino(o, x, y, z, rot, s = 1) { o.forma(new THREE.PlaneGeometry(0.55 * s, 0.75 * s), LISO, '#ecdcae', [x, y + 0.03, z], [-Math.PI / 2, 0, rot]); for (const k of [-0.38, 0.38]) o.cil(0.06 * s, 0.06 * s, 0.62 * s, x - Math.sin(rot) * k * s, y - 0.26 * s, z - Math.cos(rot) * k * s, LISO, '#d8c08a', 7, [0, rot, Math.PI / 2]); }
function racimoCristal(t, s = 1, color = VIOLETA) { for (const [dx, h, g] of [[0, 2.3, 0.05], [0.5, 1.5, -0.32], [-0.5, 1.3, 0.36], [0.12, 0.9, -0.75]]) t.l.cristal(0.28 * s, h * s, dx * s, h * 0.36 * s, dx * 0.4 * s, dx ? '#8a5ae0' : color, [0, dx * 3, g]); }
// Candelabro de pie con llama de color: es una de las seis luces de la sala.
function candelabro(t, x, z, h, colores, luz) {
  const { o } = t;
  o.marco(x, z).cil(0.42, 0.3, 0.16, 0, 0, 0, METAL, VIEJO, 10).cil(0.07, 0.06, h, 0, 0.1, 0, METAL, ORO, 7).bola(0.14, 0, h * 0.55, 0, METAL, ORO).torno([[0.12, 0], [0.36, 0.12], [0.42, 0.3], [0.34, 0.3], [0, 0.16]], 0, h, 0, METAL, ORO, 12);
  for (const s of [-1, 1]) o.tubo([[0, h * 0.55, 0], [s * 0.45, h * 0.5, 0], [s * 0.6, h * 0.8, 0]], 0.04, METAL, ORO, 8).cil(0.08, 0.08, 0.22, s * 0.6, h * 0.8, 0, LISO, '#f4ead0', 7);
  t.l.marco(x, z); for (const s of [-1, 1]) t.l.cristal(0.07, 0.24, s * 0.6, h * 0.8 + 0.34, 0, colores[1]);
  t.flame(x, h + 0.25, z, 0.7, colores); t.halos.en(x, z, 2.4, luz, 0.2); t.light(x * 0.95, h + 1.3, z * 0.95, luz, 11);
}

JEFES[2] = {
  piedra: '#8478a6', orilla: '#4a4468', dado: [8, 3], escala: 0.86, lejos: 2.3, fuegos: [],
  foso(t, x, z, i) {
    if (i % 3 === 0) t.flota(0.5 + t.rand() * 0.4, x, z, (l, y) => l.cristal(0.2, 0.7, 0, y, 0, i % 2 ? '#c890ff' : '#8ab8ff'));
    else if (i % 3 === 1) t.flota(0.25, x, z, (l, y, o) => { o.roca(0.3, 0, y, 0, '#6a5f94', 0.6); l.cristal(0.09, 0.25, 0, y + 0.26, 0, '#e8d0ff'); });
    else t.o.marco().roca(0.3 + t.rand() * 0.2, x, 0, z, '#3c3456', 0.6, t.rand() * 6);
  },

  grande(t) {
    const { o, l } = t, k = 0.86, giro = 45, F = (x, y, z) => { const [u, v] = t.sitio(x, z); return [u, y * k, v]; };
    // Terraza con escalinata en media luna.
    o.caja(18, 0.5, 4, 0, -0.05, 0.1, SILLAR, D).caja(18.2, 0.1, 4.2, 0, 0.42, 0.1, LISO, C);
    for (let i = 0; i < 3; i++) o.cil(3.1 - i * 0.4, 3.1 - i * 0.4, 0.17, 0, i * 0.16, 1.5, LISO, i % 2 ? '#a99dcc' : C, 26);
    // Cuerpo central: muros altos, columnas de arriba abajo y cornisa.
    o.caja(6.4, 7.2, 2, 0, 0.45, -0.9, SILLAR, S).caja(7.3, 0.3, 2.6, 0, 7.35, -0.8, LISO, C).caja(6.9, 0.35, 2.3, 0, 7.65, -0.8, SILLAR, D).cil(2.9, 0, 3.6, 0, 8, -2, TEJA, TECHO, 10);
    luna(o, 0.6, 0, 8.5, 0.2, ORO, 0.4);
    for (const s of [-1, 1]) columna(o, s * 3.05, 0.35, 0.5, 6.85, 0.36);
    // El gran reloj: la esfera, el cielo de dentro y las manecillas desbocadas.
    const [cy, r, z] = [4.8, 2.1, 0.32];
    o.cil(r + 0.55, r + 0.55, 0.3, 0, cy - 0.15, z - 0.12, LISO, D, 32, tumbado).disco(r, 0, cy, z + 0.06, RELOJ, '#fff4d8').aro(r + 0.06, 0.15, 0, cy, z + 0.08, METAL, ORO).aro(r + 0.46, 0.1, 0, cy, z + 0.04, METAL, ORO).disco(r * 0.6, 0, cy, z + 0.09, LISO, NOCHE).aro(r * 0.6, 0.05, 0, cy, z + 0.1, METAL, ORO);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; l.cristal(0.11, 0.26, Math.cos(a) * (r + 0.27), cy + Math.sin(a) * (r + 0.27), z + 0.14, i % 3 ? VIOLETA : LUZ, [0, 0, a - Math.PI / 2]); }
    luna(l, 0.34, -0.55, cy + 0.45, z + 0.11, '#fff0c0', -0.5); for (const [x, y, q] of [[0.55, 0.6, 0.13], [0.75, -0.3, 0.1], [-0.6, -0.55, 0.12], [0.1, -0.85, 0.08], [0.15, 0.95, 0.08]]) estrella(l, q, x, cy + y, z + 0.11, '#dcd0ff');
    for (const [largo, ancho, vel] of [[1.75, 0.16, -1.9], [1.2, 0.22, 0.55]]) suelto(t, F(0, cy, z + 0.24), giro, k, (q) => { q.caja(ancho, largo, 0.07, 0, -0.2, 0, METAL, ORO).cristal(ancho * 1.3, 0.55, 0, largo - 0.1, 0, ORO).disco(0.2, 0, 0, 0.06, METAL, '#fff0b0'); }, (m, q) => { m.rotation.z = q * vel + Math.sin(q * 1.7) * 0.9; });
    // El portal de debajo, con luz violeta.
    o.caja(2.3, 1.5, 0.3, 0, 0.5, 0.2, LISO, C); l.caja(1.5, 1.25, 0.05, 0, 0.55, 0.36, LISO, '#7a48d8').caja(0.9, 1.1, 0.05, 0, 0.55, 0.4, LISO, '#c8a0ff'); estrella(o, 0.3, 0, 1.95, 0.36, ORO, 8);
    for (const s of [-1, 1]) {
      // Las alas: un arco alto a cada lado, con el cielo pintado detrás.
      const x = s * 4.85;
      o.caja(3.3, 4.6, 0.3, x, 0.45, -1.1, LISO, NOCHE); for (let i = 0; i < 9; i++) l.bola(0.045 + (i % 3) * 0.015, x - 1.2 + ((i * 7) % 9) * 0.3, 1.5 + ((i * 5) % 8) * 0.4, -0.93, LISO, i % 2 ? '#dcd0ff' : '#a0c8ff');
      columna(o, s * 6.45, 0.35, 0.5, 4.3, 0.34); o.aro(1.36, 0.2, x, 3.3, 0.2, SILLAR, C, [0, 0, 0], Math.PI).caja(3.6, 0.55, 1.5, x, 4.65, -0.2, SILLAR, S).caja(3.8, 0.18, 1.7, x, 5.18, -0.2, LISO, C);
      for (const q of [-1, 1]) o.caja(0.4, 0.6, 1, x + q * 1.4, 4.1, 0, SILLAR, S);
      luna(o, 0.42, x + s * 0.9, 5.85, 0.1, ORO, s > 0 ? 0 : Math.PI);
      // Torres de los extremos, más bajas, con tejado y balcón lleno de cosas.
      o.cil(1.4, 1.25, 4.4, s * 8, 0, 0, SILLAR, S, 14).cil(1.25, 1.55, 0.3, s * 8, 4.4, 0, LISO, C, 14).cil(1.75, 0, 2.3, s * 8, 4.7, 0, TEJA, TECHO, 14); estrella(o, 0.3, s * 8, 7.15, 0, ORO);
      for (const [dx, y] of [[-0.5, 3.5], [0.5, 1.3]]) l.caja(0.26, 0.6, 0.06, s * 8 + dx, y, 1.26, LISO, dx > 0 ? '#a0c0ff' : '#ffd070');
      o.cil(1.05, 1.35, 0.25, s * 8, 2.1, 0.75, LISO, C, 16); for (let i = 0; i < 7; i++) { const a = (i / 6) * Math.PI; o.cil(0.05, 0.05, 0.4, s * 8 + Math.cos(a) * 1.25, 2.35, 0.75 + Math.sin(a) * 1.25, METAL, ORO, 5); } o.aro(1.25, 0.05, s * 8, 2.75, 0.75, METAL, ORO, tumbado, Math.PI);
      pilaLibros(o, s * 8 - 0.45, 2.35, 1.35, 4); l.cristal(0.16, 0.75, s * 8 + 0.5, 2.75, 1.4, s > 0 ? AZUL : VIOLETA);
    }
    // Campanas 1 a 6: la grande del ala izquierda, tres a distinta altura en la derecha y dos en ménsulas.
    campanaViva(t, F(-4.85, 4.45, 0.15), giro, k, 1.2, 0.8);
    for (const [x, y, r1, c] of [[4.1, 4.3, 0.4, 0.9], [4.9, 3.6, 0.55, 0.6], [5.65, 4.3, 0.36, 1.2]]) { if (y < 4) o.cil(0.03, 0.03, 4.5 - y, x, y, 0.15, METAL, VIEJO, 5); campanaViva(t, F(x, y, 0.15), giro, k, r1, c); }
    for (const s of [-1, 1]) { o.caja(0.14, 0.14, 1.1, s * 6.45, 3.95, 0.9, METAL, VIEJO); campanaViva(t, F(s * 6.45, 3.95, 1.35), giro, k, 0.36, 0.5); }
    // El mecanismo, a la vista a los lados del reloj.
    engranaje(t, F(-4, 6, 0.35), giro, k, 0.85, 0.7); engranaje(t, F(-5.15, 5.75, 0.2), giro, k, 0.5, -1.2, '#8c88a8'); engranaje(t, F(4, 6.05, 0.35), giro, k, 0.8, -0.75); engranaje(t, F(5.1, 5.8, 0.2), giro, k, 0.48, 1.25, '#8c88a8');
    // Al pie de las alas: libros, velas y cristales.
    pilaLibros(o, -5.6, 0.52, 1, 6, 1.2); pilaLibros(o, -4.6, 0.52, 1.3, 3, 1.2); pilaLibros(o, 5.4, 0.52, 1.1, 5, 1.2); pergamino(o, 4.4, 0.55, 1.4, 0.4, 1.2); pergamino(o, -3.9, 0.55, 1.5, -0.5, 1.2);
    for (const [x, z1] of [[-3.7, 1], [3.7, 1], [-6.5, 1.5], [6.5, 1.5], [-2.7, 1.6], [2.7, 1.6]]) for (const [d, h] of [[0, 0.42], [0.2, 0.28], [-0.16, 0.2]]) { o.cil(0.08, 0.075, h, x + d, 0.52, z1 + d * 0.6, LISO, '#f4ead0', 7); l.cristal(0.055, 0.2, x + d, 0.65 + h, z1 + d * 0.6, '#ffe08a'); }
    // Dos luces: la dorada del reloj y la violeta del portal.
    let [u, , v] = F(-1.6, 0, 3); t.light(u, 4.6, v, '#ffe2b0', 13); [u, , v] = F(2.8, 0, 2.6); t.light(u, 2.8, v, '#c8a0ff', 13);
    for (const [x, c] of [[0, VIOLETA], [-5, LUZ], [5, AZUL]]) { [u, , v] = F(x, 0, 2.4); t.halos.en(u, v, 2.6, c, 0.2); }
  },

  lados(t) {
    const { o, l, rand, R: RR } = t, fuera = RR + FOSO;
    const base = (gr, r, s = 1, gira = 0) => { const [x, z, rot] = punto(gr, fuera + r); for (const q of [o, l]) q.marco(x, z, rot + gira, s); return [x, z, rot + gira]; };
    // Arcos sueltos que alargan la torre alrededor de la arena. Campanas 7 y 8.
    for (const [gr, h, r1] of [[-176, 3.7, 0.75], [-40, 3.5, 0.7]]) {
      const [x, z, rot] = base(gr, 2.4, 1, gr < -90 ? 20 : -20);
      for (const s of [-1, 1]) columna(o, s * 1.5, 0, 0, h, 0.32);
      o.aro(1.45, 0.2, 0, h - 0.05, 0, SILLAR, C, [0, 0, 0], Math.PI).bola(0.22, 0, h + 1.65, 0, METAL, ORO); o.caja(3.4, 0.2, 0.4, 0, h - 0.1, 0, TABLA, '#6a4a78');
      campanaViva(t, [x, h - 0.12, z], rot, 1, r1, 0.7);
      for (const s of [-1, 1]) l.cristal(0.12, 0.3, s * 1.5, h + 0.2, 0, VIOLETA);
      t.halos.en(x, z, 2.4, VIOLETA, 0.16);
    }
    // Soporte bajo con dos campanitas (9 y 10).
    { const [x, z, rot] = base(-8, 2.2, 1, -25); for (const s of [-1, 1]) o.cil(0.1, 0.08, 1.9, s * 1, 0, 0, TABLA, '#7a5a80', 7, [0, 0, s * 0.08]); o.caja(2.3, 0.16, 0.2, 0, 1.8, 0, TABLA, '#7a5a80');
      const g = (rot * Math.PI) / 180; for (const s of [-1, 1]) campanaViva(t, [x + Math.cos(g) * s * 0.45, 1.8, z - Math.sin(g) * s * 0.45], rot, 1, s > 0 ? 0.36 : 0.28); }
    // La campana rota (11), tumbada junto a su soporte partido.
    { base(158, 2.6, 1.15, 25); const T = -1.25, eje = (r, a, y) => [Math.cos(a) * r, 1 + y * Math.cos(T) - Math.sin(a) * r * Math.sin(T), y * Math.sin(T) + Math.sin(a) * r * Math.cos(T)];   // punto de la campana tumbada
      const perfil = [[1.05, 0], [1, 0.14], [0.72, 0.52], [0.6, 1.15], [0.32, 1.46], [0, 1.5]].map(([a, b]) => new THREE.Vector2(a, b));
      o.forma(new THREE.LatheGeometry(perfil, 20, 0.55, TAU - 0.75), METAL, '#d8a040', [0, 1, 0], [T, 0, 0]).disco(0.86, 0, 0.94, -0.18, LISO, '#241a30', [0.32, 0, 0]).bola(0.2, 0.1, 0.55, 0.1, METAL, '#8a6420');   // le falta un gajo
      o.tubo([eje(1.02, -0.9, 0.06), eje(0.9, -0.75, 0.4), eje(0.7, -0.95, 0.7), eje(0.64, -0.7, 1.1)], 0.035, LISO, '#241a30', 8);
      for (const [x, z, s] of [[1.4, 0.7, 0.32], [1.75, 0.1, 0.22], [0.9, 1.35, 0.2]]) o.forma(new THREE.CircleGeometry(s, 4), METAL, '#d8a848', [x, 0.09, z], [-1.4, 0, x]);
      for (const [x, h, g] of [[-1.5, 1.7, 0.12], [1.3, 0.7, -0.2]]) o.cil(0.13, 0.11, h, x, 0, -0.5, TABLA, '#7a5a80', 7, [0, 0, g]); o.cil(0.1, 0.1, 2.4, -0.2, -0.95, 1.5, TABLA, '#7a5a80', 7, [0, 0.3, Math.PI / 2]); }
    // La doce: pequeñita, en un poste bajo por delante.
    { const [x, z, rot] = base(119, 2.2, 1.2); o.cil(0.08, 0.07, 1, 0, 0, 0, TABLA, '#7a5a80', 6).caja(0.6, 0.09, 0.1, 0.2, 0.95, 0, TABLA, '#7a5a80'); const g = (rot * Math.PI) / 180; campanaViva(t, [x + Math.cos(g) * 0.5, 1.14, z - Math.sin(g) * 0.5], rot, 1.2, 0.28); }

    // Esfera armilar: los aros giran solos.
    { const [x, z, rot] = base(-22, 3.6); o.cil(1.1, 0.8, 0.45, 0, 0, 0, LISO, C, 10).cil(0.18, 0.14, 0.9, 0, 0.45, 0, METAL, ORO, 8); const p = [x, 2.7, z];
      suelto(t, p, rot, 1, (q, w) => { q.aro(1.35, 0.06, 0, 0, 0, METAL, ORO).aro(1.12, 0.05, 0, 0, 0, METAL, VIEJO, [1.2, 0.3, 0]); w.bola(0.13, 1.35, 0, 0, LISO, '#8ac8ff').bola(0.1, -1.12, 0.1, 0, LISO, '#ff9ad0'); }, (m, q) => { m.rotation.set(0.4 + Math.sin(q * 0.3) * 0.3, q * 0.5, 0); });
      l.bola(0.42, 0, 2.7, 0, LISO, LUZ); t.halos.en(x, z, 2, LUZ, 0.2); }
    // Telescopio.
    { base(178, 5, 1, 30); for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; o.tubo([[0, 1.5, 0], [Math.cos(a) * 0.7, 0, Math.sin(a) * 0.7]], 0.06, TABLA, '#7a5a80', 3); } o.cil(0.22, 0.32, 2, 0, 0.75, 0.1, METAL, ORO, 12, [0.95, 0, 0]).cil(0.36, 0.36, 0.2, 0, 2.2, 0.92, METAL, VIEJO, 12, [0.95, 0, 0]); }
    // Relojes de péndulo: uno en pie y otro torcido.
    for (const [gr, r, g, s] of [[-164, 1.6, 0, 1], [-66, 1.8, 0.1, 1]]) {
      const [x, z, rot] = base(gr, r, s); o.caja(0.95, 2.5, 0.55, 0, 0, 0, TABLA, '#6a4a78', [0, 0, g]).caja(1.15, 0.2, 0.7, 0, 0, 0, LISO, D).caja(1.15, 0.2, 0.7, -g * 2.4, 2.45, 0, LISO, C).disco(0.38, -g * 1.9, 1.98, 0.3, RELOJ, '#fff4d8').caja(0.6, 1.1, 0.04, -g * 0.9, 0.35, 0.27, LISO, '#1c1430');
      suelto(t, [x + Math.sin((rot * Math.PI) / 180) * 0.33 * s, 1.45 * s, z + Math.cos((rot * Math.PI) / 180) * 0.33 * s], rot, s, (q) => q.caja(0.04, 0.8, 0.03, 0, -0.8, 0, METAL, ORO).disco(0.17, 0, -0.85, 0.03, METAL, ORO), (m, q) => { m.rotation.z = Math.sin(q * 3 + gr) * 0.28; });
    }
    // Relojes pequeños tirados.
    for (const [gr, r, s] of [[146, 1.6, 0.5], [26, 2, 0.45], [70, 2.6, 0.4], [4, 1.5, 0.4]]) { base(gr, r); o.disco(s, 0, s * 0.62, 0.12, RELOJ, '#fff4d8', [-0.9, 0, 0.5]).aro(s, 0.07, 0, s * 0.62, 0.11, METAL, ORO, [-0.9, 0, 0]).roca(0.3, 0, 0.05, -0.25, '#5a5080', 0.7, gr); }
    // Libros y pergaminos que flotan abiertos.
    for (const [gr, r, y, c] of [[-168, 3.4, 2.4, 0], [172, 1.6, 1.5, 1], [-30, 1.4, 2, 2], [12, 2.6, 1.6, 4], [140, 2.8, 1.4, 3], [40, 2.6, 1, 0]]) {
      const [x, z, rot] = base(gr, r), f = rand() * 6;
      suelto(t, [x, y, z], rot, 1.15, (q, w) => { for (const s of [-1, 1]) { q.caja(0.5, 0.05, 0.62, s * 0.24, 0, 0, LISO, LIBROS[c], [0.5, 0, s * 0.25]).caja(0.45, 0.07, 0.56, s * 0.23, 0.045, 0.02, LISO, '#fbf2d8', [0.5, 0, s * 0.25]); } w.cristal(0.06, 0.16, 0.2, 0.45, 0, '#e8d0ff').cristal(0.05, 0.13, -0.18, 0.6, 0.1, AZUL); }, (m, q) => { m.position.y = Math.sin(q * 1.2 + f) * 0.16; m.rotation.y = Math.sin(q * 0.5 + f) * 0.4; });
    }
    for (const [gr, r] of [[152, 1.3], [106, 2.4], [34, 1.5], [76, 1.6], [-2, 3.4]]) { base(gr, r, 1.1, rand() * 90); pergamino(o, 0, 0.04, 0, 0.3); if (gr % 4 === 0) pilaLibros(o, 0.8, 0, 0.2, 3); }
    // Cristales, en grupos.
    for (const [gr, r, s, c] of [[-158, 3.4, 1.2, VIOLETA], [-184, 1.5, 0.8, AZUL], [-28, 5.4, 1.2, AZUL], [-14, 1.5, 0.8, VIOLETA], [130, 3, 0.8, VIOLETA], [18, 3.6, 0.9, AZUL], [100, 3.4, 0.5, AZUL], [48, 3.6, 0.55, VIOLETA]]) { const [x, z] = base(gr, r); racimoCristal(t, s, c); o.roca(0.7 * s, 0, 0, 0, '#4e4668', 0.4); t.halos.en(x, z, 1.8 * s, c, 0.24); }
    // Orbes que suben y bajan.
    for (const [gr, r, y, c] of [[-150, 1.2, 2.2, AZUL], [165, 1.2, 1.4, VIOLETA], [-46, 4, 3, LUZ], [8, 1, 1.3, AZUL], [124, 1.1, 1, LUZ]]) { const [x, z] = punto(gr, fuera + r); t.flota(y, x, z, (q, h, w) => { q.bola(0.22, 0, h, 0, LISO, c); w.aro(0.36, 0.025, 0, h, 0, METAL, ORO, [1.2, 0.3, 0]); }); }
    // Candelabros: violeta y azul, alternados.
    for (const [gr, h, v] of [[-170, 1.9, 0], [-34, 1.9, 1], [132, 1.1, 1], [14, 1.2, 0]]) { const [x, z] = punto(gr, fuera + 1.3); candelabro(t, x, z, h, v ? LLAMA_V : LLAMA_A, v ? '#cfa8ff' : '#a8ccff'); }
    R.velas(t.con, ...punto(66, fuera + 1.7).slice(0, 2), 5, '#ffe08a'); R.velas(t.con, ...punto(110, fuera + 1.6).slice(0, 2), 4, '#ffe08a');
  },
};
