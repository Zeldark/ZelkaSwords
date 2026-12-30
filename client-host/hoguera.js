// La Hoguera: un claro de noche con el fuego en medio, la tienda y el puesto del mercader.
import { TAU } from './suelos.js';
import { puesto } from './pueblo.js';

const TIERRA = ['#8a6a4c', '#7d5f44', '#957455'];

function calle(p, x, z, w, d) {
  p.fondo(x, z, w, d, '#4a4a30');
  for (let i = 0; i < w * d * 2.2; i++) p.mancha(x + p.rand() * w, z + p.rand() * d, 0.5 + p.rand() * 0.8, p.pick(['84,104,52', '56,74,40', '104,120,62', '110,84,56']), 0.4);
  hierba(p, x, z, w, d, w * d * 5);
}
function hierba(p, x, z, w, d, n, vale = () => true) {
  const { g } = p;
  for (let i = 0; i < n; i++) {
    const a = x + p.rand() * w, b = z + p.rand() * d, q = (p.rand() - 0.5) * 0.14;
    if (!vale(a, b)) continue;
    g.strokeStyle = p.pick(['#7f9a48', '#64803c', '#97ad58']); g.lineWidth = 0.035;
    g.beginPath(); g.moveTo(a, b); g.lineTo(a + q, b - 0.2 - p.rand() * 0.12); g.stroke();
  }
}

function pintar(p, W, D) {
  calle(p, -W, -D, 2 * W, 2 * D);
  // Tierra pisada alrededor del fuego y en el camino de puerta a puerta.
  for (let i = 0; i < 240; i++) { const a = p.rand() * TAU, r = Math.sqrt(p.rand()); p.mancha(Math.cos(a) * r * W * 0.72, Math.sin(a) * r * D * 0.74, 0.8 + p.rand() * 0.7, '142,108,76', 0.34); }
  for (let z = -D; z <= D; z += 0.4) p.mancha(Math.sin(z) * 0.3, z, 1.7, '142,108,76', 0.36);
  for (let i = 0; i < 60; i++) {
    const x = (p.rand() * 2 - 1) * (W - 0.4), z = (p.rand() * 2 - 1) * (D - 0.4), r = 0.07 + p.rand() * 0.13;
    p.piedra((c, m) => c.ellipse(x, z, Math.max(0.02, r - m * 0.5), Math.max(0.02, r * 0.75 - m * 0.5), 0, 0, TAU), p.pick(TIERRA));
  }
  // Losas de paso hasta el fuego y ceniza debajo.
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const x = (i % 2 ? 0.35 : -0.3), z = s * (1.75 + i * 0.68);
    p.piedra((c, m) => c.ellipse(x, z, 0.42 - m, 0.27 - m, i, 0, TAU), p.pick(['#a39684', '#968a7a']));
  }
  p.mancha(0, 0, 1.5, '30,22,22', 0.75);
  for (let i = 0; i < 14; i++) p.arco(0, 0, 0.92, 1.24, (i / 14) * TAU + 0.05, ((i + 1) / 14) * TAU - 0.05, p.pick(['#8c8580', '#7a746f', '#9a928b']));
  hierba(p, -W, -D, 2 * W, 2 * D, 420, (x, z) => (x / W) ** 2 + (z / D) ** 2 > 0.75 && Math.abs(x) > 1.4);
}

function montar({ P, add, light, flame, rand, halfW: W, halfD: D, guirnalda }) {
  for (const r of [0, 60, 120]) P('resource/Wood_Log_A.gltf', 0, 0, { rot: r, scale: 0.8 });
  flame(0, 0.1, 0, 1.5);
  light(0, 1.8, 0, '#ff9a40', 15);
  for (const [x, z, r] of [[-2.3, 0.3, 90], [2.3, -0.2, 90], [0.3, -2.1, 0]]) P('resource/Wood_Log_A.gltf', x, z, { rot: r, scale: 1.15 });
  // Tienda, leña y el puesto del mercader con su cofre.
  P('medieval/tent.gltf', -W - 0.6, -D + 0.6, { scale: 7, rot: 50 });
  P('resource/Wood_Log_Stack.gltf', -W + 0.6, 1.4, { rot: 90 });
  add(puesto(0).malla(W - 1.5, -D - 0.1, 0));
  P('restaurant/crate_cheese.gltf', W - 2.1, -D + 0.25, { y: 0.8, scale: 0.7 });
  P('restaurant/crate_ham.gltf', W - 0.9, -D + 0.25, { y: 0.8, scale: 0.7 });
  P('dungeon/chest_gold.gltf', W - 0.7, 0.2, { rot: -90 });
  P('dungeon/barrel_small_stack.gltf', W - 0.5, 1.6, { rot: -90 });
  light(W - 1.5, 1.7, -D + 0.9, '#ffb25c', 7);
  light(-W + 1, 1.5, -D + 1.2, '#ffa24a', 6);
  // Farolillos entre dos postes, del puesto a la tienda.
  for (const x of [-2.6, 2.6]) P('halloween/post_lantern.gltf', x, -D - 0.2, { y: 0 });
  guirnalda.cuerda([-W + 0.4, 2.4, -D - 0.2], [-2.6, 2.1, -D - 0.2], 0.35);
  guirnalda.cuerda([2.6, 2.1, -D - 0.2], [W - 2.8, 2, -D - 0.2], 0.2);
  // Borde: troncos tumbados y piedras. Bajos delante, para no tapar a nadie.
  for (let x = -W + 0.8; x < W; x += 1.5) if (Math.abs(x) > 2.4) {
    P('resource/Wood_Log_A.gltf', x, -D - 0.35, { rot: rand() * 14 - 7, scale: 0.95 });
    P('forest/Rock_1_A_Color1.gltf', x, D + 0.35, { rot: rand() * 360, scale: 0.45 + rand() * 0.25 });
  }
  for (let z = -D + 0.6; z < D; z += 1.5) {
    P('resource/Wood_Log_A.gltf', -W - 0.35, z, { rot: 90 + rand() * 14 - 7, scale: 0.95 });
    P('forest/Rock_3_E_Color1.gltf', W + 0.35, z, { rot: rand() * 360, scale: 0.45 + rand() * 0.25 });
  }
  // El bosque abraza el claro por detrás, en tres filas.
  const arboles = ['forest/Tree_1_A_Color1.gltf', 'forest/Tree_2_B_Color1.gltf', 'forest/Tree_3_A_Color1.gltf', 'forest/Tree_4_A_Color1.gltf'];
  for (let f = 0; f < 3; f++) for (let z = -D - 3; z < D + 5; z += 1.7) {
    P(arboles[Math.floor(rand() * 4)], -W - 2.6 - f * 2.1 - rand(), z + rand(), { scale: 1.3 + f * 0.25 + rand() * 0.5, rot: rand() * 360, tint: ['#b8c8b0', '#8fa596', '#6d8480'][f] });
  }
  for (let i = 0; i < 10; i++) P(i % 2 ? 'forest/Bush_1_A_Color1.gltf' : 'forest/Grass_2_B_Color1.gltf', -W - 0.9 - rand() * 1.2, -D + rand() * 2 * D, { scale: 0.8 + rand() * 0.8, rot: rand() * 360, tint: '#a8bca0' });
}

export const HOGUERA = { calle, pintar, montar };
