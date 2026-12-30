// Charcos de luz pintados en el suelo: dan ambiente sin gastar luces de verdad.
import * as THREE from 'three';
import { TAU } from './suelos.js';

let halo = null;
const materialHalo = () => (halo ??= new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));

// Charco de luz en el suelo: brilla en el centro y se apaga hacia fuera. No gasta una luz de verdad.
export class Halos {
  pos = []; col = []; c = new THREE.Color();
  en(x, z, r, color, fuerza = 0.3) {
    this.c.set(color).multiplyScalar(fuerza);
    const { r: a, g, b } = this.c, n = 20, m = 5;
    const punto = (q, k) => { const f = (1 - k) ** 2; this.pos.push(x + Math.cos(q * TAU) * r * k, 0.07, z + Math.sin(q * TAU) * r * k); this.col.push(a * f, g * f, b * f); };
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const q0 = i / n, q1 = (i + 1) / n, k0 = j / m, k1 = (j + 1) / m;
      punto(q1, k0); punto(q0, k1); punto(q0, k0); punto(q1, k0); punto(q1, k1); punto(q0, k1);
    }
  }
  malla() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    const m = new THREE.Mesh(geo, materialHalo()); m.userData.noMerge = true; m.renderOrder = -4;
    return m;
  }
}
