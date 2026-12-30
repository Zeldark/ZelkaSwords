// Jefe 1, Huesitos el Portero: su puerta es una fortaleza entera, y la arena está llena de gente que no estaba en la lista.
// Se apunta en la lista de jefes de arenas.js. Lo alto va al fondo y a los lados; por delante, todo bajito.
import * as THREE from 'three';
import { JEFES, punto, calavera, SILLAR, LISO, TABLA, METAL, TEJA } from './arenas.js';
import { TAU } from './suelos.js';
import * as R from './ruinas.js';

const S = '#7a6a72', D = '#5c4e56', C = '#988790', HIERRO = '#4e4854', ORO = '#e0b04a', HUESO = '#e2d7bb', FUEGO = ['#ff6a18', '#ffe070'];
const TONOS = ['#85727a', '#6c5a62', '#9c8a92'];
const plano = [Math.PI / 2, 0, 0];

// Eslabones gordos entre dos puntos, dentro del marco en el que se esté.
function cadena(o, a, b, cae = 0.5, r = 0.15) {
  const n = Math.max(4, Math.round(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / (r * 1.7))), g = Math.atan2(b[1] - a[1], b[0] - a[0]);
  for (let i = 0; i <= n; i++) { const u = i / n; o.aro(r, r * 0.3, a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * cae, a[2] + (b[2] - a[2]) * u, METAL, '#8c8692', [i % 2 ? Math.PI / 2 : 0, 0, g]); }
}
function almenas(o, x0, x1, y, z, d, falta = []) { const n = Math.round((x1 - x0) / 1.05); for (let i = 0; i <= n; i++) if (!falta.includes(i)) o.caja(0.58, 0.55, d, x0 + ((x1 - x0) * i) / n, y, z, SILLAR, S); }
// Jaula redonda con huésped. `y`: altura del suelo de la jaula.
function jaula(t, x, y, z, s = 1) {
  const { o } = t;
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; o.cil(0.035 * s, 0.035 * s, 1.25 * s, x + Math.cos(a) * 0.5 * s, y + 0.05, z + Math.sin(a) * 0.5 * s, METAL, '#6b6570', 5); }
  o.cil(0.58 * s, 0.58 * s, 0.1 * s, x, y, z, METAL, HIERRO, 12).aro(0.52 * s, 0.045 * s, x, y + 0.7 * s, z, METAL, HIERRO, plano).cil(0.58 * s, 0.12 * s, 0.35 * s, x, y + 1.28 * s, z, METAL, HIERRO, 10);
  calavera(t, x, y + 0.42 * s, z, 0.24 * s);
}

JEFES[0] = {
  piedra: '#85747a', orilla: '#4a3c42', dado: null, escala: 0.86, lejos: 2.2, grueso: 1,
  foso(t, x, z) { t.o.marco().roca(0.3 + t.rand() * 0.4, x, 0, z, '#2e2226', 0.6, t.rand() * 6); },
  fuegos: [[-46, 1], [128, 0.8], [16, 0.6], [70, 0.35]],   // a los lados y delante (el cuarto punto lo hacen los de la puerta); los de la puerta, en `grande`

  grande(t) {
    const { o, l } = t, en = (x, z) => t.sitio(x, z), giro = 45;   // la fachada mira a la cámara
    // Terraza de la fortaleza, con su escalinata: el primer nivel.
    o.caja(17.4, 0.5, 4, 0, -0.05, 0.15, SILLAR, D).caja(17.6, 0.1, 4.2, 0, 0.42, 0.15, LISO, C);
    o.caja(9.4, 0.42, 2.6, 0, 0.5, 0, SILLAR, S).caja(9.6, 0.08, 2.75, 0, 0.88, 0, LISO, C);
    for (let i = 0; i < 3; i++) o.caja(6 - i * 0.5, 0.17, 0.42, 0, i * 0.16, 3.05 - i * 0.34, LISO, C);
    for (let i = 0; i < 2; i++) o.caja(5 - i * 0.4, 0.19, 0.36, 0, 0.5 + i * 0.18, 1.8 - i * 0.32, LISO, C);
    // Muralla y cuerpo de la puerta.
    o.caja(14.6, 3.3, 1.2, 0, 0.45, -0.9, SILLAR, S).caja(14.7, 0.22, 1.45, 0, 3.7, -0.9, LISO, C); almenas(o, -6.2, -4.2, 3.92, -0.45, 0.42); almenas(o, 4.2, 6.2, 3.92, -0.45, 0.42, [1]);
    o.caja(6.8, 4.5, 2, 0, 0.9, -0.7, SILLAR, S).caja(7.2, 0.3, 2.35, 0, 5.3, -0.7, LISO, C).caja(7.1, 0.16, 2.2, 0, 4.55, -0.7, LISO, D); almenas(o, -3.1, 3.1, 5.6, 0.25, 0.42, [2, 3, 4]);
    // El portón: arco de dovelas, hojas de madera con herrajes, rastrillo a medio subir y la cerradura.
    const y0 = 0.95, arco = y0 + 2.15, r = 1.85;
    o.disco(r + 0.05, 0, arco, 0.33, LISO, '#150d10').caja(2 * r, 2.2, 0.06, 0, y0, 0.3, LISO, '#150d10');
    for (const s of [-1, 1]) {
      o.caja(r - 0.1, 2.15, 0.16, s * (r / 2), y0, 0.42, TABLA, '#80502f').forma(new THREE.CircleGeometry(r - 0.08, 14, s > 0 ? 0 : Math.PI / 2, Math.PI / 2), TABLA, '#80502f', [s * 0.03, arco, 0.5]);
      for (const y of [0.3, 1.15, 2]) o.caja(r - 0.15, 0.2, 0.08, s * (r / 2), y0 + y, 0.5, METAL, HIERRO); for (let i = 0; i < 9; i++) o.bola(0.065, s * (0.35 + (i % 3) * 0.55), y0 + 0.4 + Math.floor(i / 3) * 0.85, 0.6, METAL, '#a09aa8');
      o.caja(0.62, 2.3, 0.75, s * (r + 0.3), y0, 0.42, SILLAR, C).caja(0.8, 0.22, 0.9, s * (r + 0.3), y0, 0.44, LISO, C);
      o.aro(0.24, 0.05, s * 0.62, y0 + 1.7, 0.66, METAL, ORO);
    }
    for (let i = 0; i < 9; i++) { const a = ((i + 0.5) / 9) * Math.PI; o.caja(0.6, 0.62, 0.8, Math.cos(a) * (r + 0.28), arco + Math.sin(a) * (r + 0.28) - 0.31, 0.42, LISO, i % 2 ? C : '#86757e', [0, 0, a - Math.PI / 2]); }
    for (let i = -3; i <= 3; i++) { const alto = Math.sqrt(r * r - (i * 0.48) ** 2) - 0.75; o.caja(0.1, Math.max(0.2, alto), 0.1, i * 0.48, arco + 0.72, 0.62, METAL, HIERRO).forma(new THREE.ConeGeometry(0.1, 0.32, 5), METAL, '#8c8692', [i * 0.48, arco + 0.58, 0.62], [Math.PI, 0, 0]); }
    o.disco(0.4, 0, y0 + 1.35, 0.62, METAL, ORO).disco(0.14, 0, y0 + 1.42, 0.64, LISO, '#1c1216').caja(0.12, 0.3, 0.02, 0, y0 + 1.1, 0.64, LISO, '#1c1216');
    // La gran calavera con cuernos: se tiene que ver de lejos.
    calavera(t, 0, 6, 0.4, 1.12, '#ffb030');
    for (const s of [-1, 1]) { o.tubo([[s * 1, 6.4, 0.2], [s * 1.9, 6.5, 0.35], [s * 2.5, 7, 0.45], [s * 2.45, 7.7, 0.5]], 0.2, LISO, '#b8a888', 12); l.bola(0.2, s * 0.45, 5.89, 1.51, LISO, '#ffd060', [1, 1, 0.5]); }
    // Torrecillas del cuerpo central y las dos torres grandes: la de la derecha ha perdido el tejado.
    for (const s of [-1, 1]) {
      o.cil(0.85, 0.75, 5.6, s * 3.65, 0.5, -0.1, SILLAR, S, 12).cil(0.78, 1, 0.3, s * 3.65, 5.9, -0.1, LISO, C, 12).cil(1.05, 0, 1.35, s * 3.65, 6.2, -0.1, TEJA, '#6a3038', 12);
      l.caja(0.24, 0.6, 0.08, s * 3.65, 3.4, 0.7, LISO, '#ffb450');
      o.cil(1.7, 1.5, 4.5, s * 7.5, 0, 0, SILLAR, S, 16).cil(1.5, 1.85, 0.4, s * 7.5, 4.5, 0, LISO, C, 16).cil(1.72, 1.72, 0.14, s * 7.5, 1.5, 0, LISO, D, 16);
      for (const [a, y] of [[-0.35, 3.3], [0.45, 2.3]]) l.caja(0.28, 0.66, 0.1, s * 7.5 + a, y, 1.52, LISO, '#ffb450');
      for (let i = 0; i < 9; i++) if (s < 0 || i % 4) { const a = (i / 9) * TAU; o.caja(0.55, 0.5, 0.4, s * 7.5 + Math.cos(a) * 1.55, 4.9, Math.sin(a) * 1.55, SILLAR, S, [0, -a + Math.PI / 2, 0]); }
      if (s < 0) o.cil(1.45, 0, 2, s * 7.5, 5.1, 0, TEJA, '#6a3038', 14); else for (const [a, y, b, q] of [[0.5, 5.1, 0.4, 0.5], [-0.6, 5, 0.3, 0.42], [0, 5.2, -0.5, 0.6], [1, 0.6, 1.9, 0.45], [-0.6, 0.65, 2, 0.32]]) o.roca(q, s * 7.5 + a, y, b, q > 0.4 ? S : C, 0.9, q * 20);
      cadena(o, [s * 1.15, 5.5, 1], [s * 6.1, 4.3, 1.1], 1.15, 0.17);
      // Jaula colgada de una viga de la muralla.
      o.caja(0.18, 0.18, 1.7, s * 5.35, 3.35, 0.4, TABLA, '#5a3c2c'); cadena(o, [s * 5.35, 3.3, 1.1], [s * 5.35, 2.65, 1.1], 0, 0.08); jaula(t, s * 5.35, 1.15, 1.1, 0.85);
      const [bx, bz] = en(s * 2.88, 0.62); R.estandarteViejo(t, bx, bz, giro, 4.45, 0.85, 2.6, '#a83c34', '#e0b04a');   // desgarrados, a los lados del arco
      for (const q of [o, l]) q.marco(...en(0, 0), giro);
    }
    // Los fuegos de la puerta, los más vivos de la sala.
    for (const s of [-1, 1]) { const [x, z] = en(s * 4, 1.35); R.granBrasero(t.con, x, z, 1.75, 1.35, FUEGO, '#ff8a30'); t.light(x + 0.6, 3.4, z + 0.6, '#ffb060', 15); }
    const [cx, cz] = en(0, 3.2); t.light(cx, 3.6, cz, '#ff9a50', 10); t.halos.en(cx, cz, 3.2, '#ff7a28', 0.35);
    R.columnaRota(t, ...en(-9.9, 1.2), 2.6, null, 0.42, TONOS); R.columnaRota(t, ...en(9.9, 1.2), 1.7, null, 0.42, TONOS);
  },

  lados(t) {
    const { o, l, R: radio, rand } = t, orilla = radio + 4;
    const en = (gr, r = orilla) => punto(gr, r);
    // Costillas de gigante a los dos lados, abrazando el fuego.
    for (const [gr, s] of [[-60, 1.1], [-33, 1], [-22, 0.8], [115, 0.75], [142, 0.95], [153, 1.1]]) { const [x, z, r] = en(gr, radio + 3.5); o.marco(x, z, r, s).tubo([[0, -0.3, 0], [0, 2, -0.7], [0, 3.6, -0.1], [0, 4.2, 1.3]], 0.24, LISO, HUESO).bola(0.42, 0, 0.1, 0, LISO, '#d2c6a8'); }
    // Columnas a distintas alturas, sobre peñascos: el segundo nivel.
    for (const [gr, h, cae] of [[-73, 2.9, null], [-52, 1.5, 200], [-8, 2.2, null], [168, 2.7, null], [180, 1.6, 20], [104, 1, 60]]) {
      const [x, z] = en(gr, orilla + 0.7); o.marco(x, z, gr).roca(1.15, 0.2, -0.25, 0.1, '#54454c', 0.55, gr).roca(0.7, 0.9, 0, -0.5, '#46383e', 0.8, gr * 2);
      R.columnaRota(t, x, z, h + 0.35, cae, 0.42, TONOS);
    }
    for (let i = 0; i < 11; i++) { const [x, z] = en([-66, -40, -26, -14, 2, 124, 136, 160, 174, 186, 192][i], radio + 6.5 + rand() * 2.5); o.marco(x, z).roca(1 + rand() * 0.9, 0, 0, 0, i % 2 ? '#46383e' : '#54454c', 0.9 + rand() * 0.6, rand() * 6); }
    // El llavero gigante del Portero, apoyado en su jaula.
    { const [x, z, r] = en(-15, radio + 6); for (const q of [o, l]) q.marco(x, z, r); jaula(t, 0, 0, 0, 2);
      for (const [a, c] of [[1.7, ORO], [2.4, '#b8b2bc']]) o.aro(0.4, 0.12, a, 2.2, 0.2, METAL, c).cil(0.11, 0.11, 1.8, a, 0, 0.2, METAL, c, 8).caja(0.5, 0.18, 0.14, a + 0.28, 0.15, 0.2, METAL, c).caja(0.4, 0.18, 0.14, a + 0.22, 0.5, 0.2, METAL, c); }
    { const [x, z, r] = en(162, radio + 5.6); for (const q of [o, l]) q.marco(x, z, r); jaula(t, 0, 0, 0, 1.3); cadena(o, [0.6, 0.12, 0.5], [2.4, 0.12, 1.2], 0, 0.13); }
    // Los que lo intentaron antes: huesos, escudos y armas clavadas, en grupitos.
    for (const [gr, r, n] of [[-28, 3.6, 2], [6, 3.7, 3], [120, 3.6, 2], [150, 5.2, 3], [66, 4.2, 1], [20, 5.4, 2]]) R.huesos(t, ...en(gr, radio + r), 0.9, 12, n);
    const clava = (gr, r, s = 1.15) => { const [x, z] = en(gr, r), a = gr * 7; o.marco(x, z, a, s); R.espada(o, 0, 0.82, 0, [Math.PI + 0.22, 0, 0.2]); };
    for (const [gr, r] of [[-38, 3.7], [-3, 3.6], [-1, 4.3], [110, 3.8], [146, 3.6], [58, 3.6], [28, 4]]) clava(gr, radio + r);
    for (const gr of [-116, -153, -58, 176]) clava(gr, radio - 0.55, 1.05);   // las de dentro, pegadas al borde
    for (const [gr, r, c] of [[-150, -0.75, '#8a4a50'], [-119, -0.8, '#4a6a9c'], [-36, 4.3, '#8a4a50'], [112, 4.6, '#4a6a9c'], [30, 4.7, '#7a8a4c']]) { const [x, z] = en(gr, radio + r); o.marco(x, z, gr * 3, 1.15); R.escudo(o, 0, 0.09, 0, [-Math.PI / 2 + 0.12, 0, 0.5], 0.4, c); }
    R.armasCaidas(t, ...en(14, radio + 4.2), 60); R.armasCaidas(t, ...en(172, radio + 3.7), 200);
    for (const [gr, r] of [[-44, 5.2], [0, 5.4], [75, 4], [48, 4.4], [100, 4.6], [156, 4], [-160, 4.2], [-106, 4.4]]) R.cascotes(t, ...en(gr, radio + r), 1, 10, ['#6a5a62', '#54454c', '#7d6c74']);
    // Cada fuego es un grupo: el grande y dos cuencos pequeños en el suelo.
    for (const [gr] of JEFES[0].fuegos) for (const s of [-1, 1]) { const [x, z] = en(gr + s * 5.5, radio + 3.9 + (s > 0 ? 0.5 : 0)); R.granBrasero(t.con, x, z, 0.4, 0.55, FUEGO, '#ff8a30'); }
    // El resplandor de la lava en la orilla y en el borde de la arena.
    for (let i = 0; i < 20; i++) { const gr = i * 18 + 9, [x, z] = en(gr, radio + 3.6), [u, v] = en(gr, radio + 0.3); t.halos.en(x, z, 1.9, '#ff6a20', 0.2); t.halos.en(u, v, 1.5, '#ffa040', 0.08); }
  },
};
