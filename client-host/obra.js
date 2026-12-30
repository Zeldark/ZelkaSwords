// Constructor de piezas con caras de un atlas (una sola imagen con todas las paredes, maderas y piedras de la
// zona). Todo lo que comparte atlas se junta en una única malla al montar la sala: sale casi gratis.
import * as THREE from 'three';

export class Piezas {
  // material: función que devuelve el material del atlas; cols x filas celdas de `celda` píxeles.
  constructor(material, cols, filas, celda = 256) { Object.assign(this, { material, cols, filas, celda }); }
  pos = []; uv = [];
  // Cara a-b-c-d (abajo izq., abajo der., arriba der., arriba izq.) con la celda [col, fila] o un trozo de ella.
  cara(a, b, c, d, [col, fila], [u0, v0, u1, v1] = [0, 0, 1, 1]) {
    const m = 3 / this.celda;
    const U = (u) => (col + m + u * (1 - 2 * m)) / this.cols, V = (v) => (this.filas - 1 - fila + m + v * (1 - 2 * m)) / this.filas;
    const q = [[a, u0, v0], [b, u1, v0], [c, u1, v1], [a, u0, v0], [c, u1, v1], [d, u0, v1]];
    for (const [p, u, v] of q) { this.pos.push(...p); this.uv.push(U(u), V(v)); }
  }
  // Pico de la fachada (triángulo bajo el tejado).
  pico(a, b, c, [col, fila]) { this.cara(a, b, c, c, [col, fila], [0, 0, 1, 1]); }
  // Caja con centro (x, z), base en y. `celdas`: frente, lados y tapa (la misma si solo se da una).
  caja(x, y, z, w, h, d, frente, lado = frente, tapa = lado, trozo) {
    const [x0, x1, y1, z0, z1] = [x - w / 2, x + w / 2, y + h, z - d / 2, z + d / 2];
    this.cara([x0, y, z1], [x1, y, z1], [x1, y1, z1], [x0, y1, z1], frente, trozo);
    this.cara([x1, y, z0], [x0, y, z0], [x0, y1, z0], [x1, y1, z0], lado, trozo);
    this.cara([x1, y, z1], [x1, y, z0], [x1, y1, z0], [x1, y1, z1], lado, trozo);
    this.cara([x0, y, z0], [x0, y, z1], [x0, y1, z1], [x0, y1, z0], lado, trozo);
    this.cara([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], tapa, trozo);
  }
  malla(x, z, rot = 0) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, this.material());
    m.position.set(x, 0, z); m.rotation.y = (rot * Math.PI) / 180;
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}
