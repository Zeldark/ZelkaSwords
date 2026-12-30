// Suelos pintados: en vez de repetir una baldosa, cada sala lleva su dibujo (adoquines, caminos, tarima…)
// en una sola imagen, con relieve para que las luces marquen las piedras. Todo se pinta aquí, sin archivos.
// El servidor no sabe nada de esto: es solo aspecto.
import * as THREE from 'three';
import { canvasTexture, LIENZO } from './lienzo.js';

const PX = 56;            // píxeles por unidad del mundo (en una tele 1080p se ven unos 54)
export const TAU = Math.PI * 2;

// Dos lienzos a la vez: `g` el color y `h` el relieve (blanco = alto). Se dibuja en unidades del mundo.
class Pincel {
  constructor({ x0, z0, x1, z1 }, rand) {
    Object.assign(this, { x0, z0, x1, z1, rand });
    for (const n of ['g', 'h']) {
      const c = document.createElement('canvas');
      c.width = Math.round((x1 - x0) * PX); c.height = Math.round((z1 - z0) * PX);
      this[n] = c.getContext('2d', LIENZO);
      this[n].setTransform(PX, 0, 0, PX, -x0 * PX, -z0 * PX);
    }
  }
  pick(list) { return list[Math.floor(this.rand() * list.length)]; }
  fondo(x, z, w, d, color) {
    this.g.fillStyle = color; this.g.fillRect(x, z, w, d);
    this.h.fillStyle = '#303030'; this.h.fillRect(x, z, w, d);
  }
  // Una piedra: sombra abajo, color, y un brillo suave arriba. `traza(ctx, m)` dibuja su forma encogida `m`.
  piedra(traza, color) {
    const { g, h } = this;
    const pinta = (c, m, dx, estilo) => { c.save(); c.translate(dx, dx); c.beginPath(); traza(c, m); c.fillStyle = estilo; c.fill(); c.restore(); };
    pinta(g, 0, 0.025, 'rgba(20,12,20,0.45)');
    pinta(g, 0, 0, color);
    pinta(g, 0.05, -0.02, 'rgba(255,244,220,0.13)');
    const v = 150 + Math.floor(this.rand() * 50);
    pinta(h, 0, 0, `rgb(${v - 45},${v - 45},${v - 45})`);
    pinta(h, 0.045, 0, `rgb(${v},${v},${v})`);
  }
  losa(x, z, w, d, color, r = 0.09) {
    this.piedra((c, m) => c.roundRect(x + m, z + m, Math.max(0.02, w - 2 * m), Math.max(0.02, d - 2 * m), r), color);
  }
  // Trozo de anillo, para los adoquines en abanico.
  arco(cx, cz, r0, r1, a0, a1, color) {
    this.piedra((c, m) => {
      const k0 = m / Math.max(r0, 0.3), k1 = m / r1;
      c.arc(cx, cz, r1 - m, a0 + k1, a1 - k1);
      c.arc(cx, cz, Math.max(0.01, r0 + m), a1 - k0, a0 + k0, true);
      c.closePath();
    }, color);
  }
  // Hiladas de adoquines a matajunta.
  hiladas(x, z, w, d, colores, { alto = 0.5, largo = 0.8, junta = 0.05 } = {}) {
    for (let zz = z, n = 0; zz < z + d - 0.01; zz += alto, n++) {
      const dd = Math.min(alto, z + d - zz);
      for (let xx = x - (n % 2 ? largo / 2 : 0); xx < x + w - 0.01;) {
        const l = largo * (0.8 + this.rand() * 0.45);
        const a = Math.max(x, xx), b = Math.min(x + w, xx + l);
        if (b - a > 0.12) this.losa(a + junta / 2, zz + junta / 2, b - a - junta, dd - junta, this.pick(colores));
        xx += l;
      }
    }
  }
  // Tarima de madera: tablas a lo largo de x, con vetas y clavos.
  tarima(x, z, w, d, colores, ancho = 0.62) {
    const { g } = this;
    for (let zz = z, n = 0; zz < z + d - 0.01; zz += ancho, n++) {
      for (let xx = x - this.rand() * 3; xx < x + w;) {
        const l = 3 + this.rand() * 2.5, a = Math.max(x, xx), b = Math.min(x + w, xx + l), dd = Math.min(ancho, z + d - zz);
        xx += l;
        if (b - a < 0.1) continue;
        this.losa(a + 0.02, zz + 0.02, b - a - 0.04, dd - 0.04, this.pick(colores), 0.04);
        g.strokeStyle = 'rgba(50,24,14,0.28)'; g.lineWidth = 0.022;
        for (let v = 0; v < 3; v++) {
          const y = zz + dd * (0.22 + v * 0.27), o = this.rand() * 9;
          g.beginPath();
          for (let q = a + 0.08; q <= b - 0.08; q += 0.35) g.lineTo(q, y + Math.sin(q * 1.7 + o) * 0.035);
          g.stroke();
        }
        g.fillStyle = 'rgba(40,24,22,0.6)';
        for (const q of [a + 0.13, b - 0.13]) for (const y of [0.16, dd - 0.16]) { g.beginPath(); g.arc(q, zz + y, 0.03, 0, TAU); g.fill(); }
      }
    }
  }
  // Mancha suave (musgo, desgaste, humedad): solo color.
  mancha(x, z, r, rgb, a) {
    const { g } = this, d = g.createRadialGradient(x, z, 0, x, z, r);
    d.addColorStop(0, `rgba(${rgb},${a})`); d.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = d; g.fillRect(x - r, z - r, 2 * r, 2 * r);
  }
  // Charco: liso en el relieve, con el cielo reflejado.
  charco(x, z, r, agua = '92,106,142', reflejo = '214,226,255') {
    const o = this.rand() * 9;
    const forma = (c, k) => {
      c.beginPath();
      for (let i = 0; i <= 28; i++) {
        const a = (i / 28) * TAU, q = r * k * (0.9 + 0.08 * Math.sin(a * 2 + o) + 0.05 * Math.sin(a * 3 + o * 2));
        c.lineTo(x + Math.cos(a) * q, z + Math.sin(a) * q);
      }
    };
    const { g, h } = this;
    forma(g, 1.12); g.fillStyle = 'rgba(40,28,34,0.3)'; g.fill();
    forma(g, 1); g.fillStyle = `rgba(${agua},0.62)`; g.fill();
    forma(h, 1); h.fillStyle = '#606060'; h.fill();
    g.save(); forma(g, 0.93); g.clip();
    g.strokeStyle = `rgba(${reflejo},0.55)`; g.lineWidth = 0.06; g.lineCap = 'round';
    for (const k of [0.72, 0.5]) { g.beginPath(); g.arc(x, z, r * k, 3.5, 3.5 + 1.5 * k); g.stroke(); }
    g.restore();
  }
  // Hojas, confeti o paja sueltos.
  sueltos(n, colores, largo, filtro = () => true) {
    const { g } = this;
    for (let i = 0; i < n; i++) {
      const x = this.x0 + this.rand() * (this.x1 - this.x0), z = this.z0 + this.rand() * (this.z1 - this.z0);
      const a = this.rand() * TAU;
      if (!filtro(x, z)) continue;
      g.save(); g.translate(x, z); g.rotate(a);
      g.fillStyle = this.pick(colores); g.fillRect(-largo / 2, -0.035, largo, 0.07);
      g.restore();
    }
  }
  // Grano fino por todo el suelo, para que ningún color quede plano.
  grano(fuerza = 0.06) {
    const n = 128, c = document.createElement('canvas');
    c.width = c.height = n;
    const t = c.getContext('2d', LIENZO), im = t.createImageData(n, n);
    for (let i = 0; i < n * n; i++) {
      const v = this.rand() < 0.5 ? 0 : 255;
      im.data.set([v, v, v, this.rand() * 255 * fuerza], i * 4);
    }
    t.putImageData(im, 0, 0);
    for (const q of [this.g, this.h]) {
      q.save(); q.resetTransform(); q.fillStyle = q.createPattern(c, 'repeat'); q.fillRect(0, 0, q.canvas.width, q.canvas.height); q.restore();
    }
  }
  // El borde de fuera se deshace en el terreno en vez de cortarse en línea recta.
  deshilachar(x, z0, z1, ancho) { this.#borrar(z0, z1, ancho, (v) => [x, v]); }
  deshilacharSur(ancho) { this.#borrar(this.x0, this.x1, ancho, (v) => [v, this.z1]); }
  #borrar(v0, v1, ancho, sitio) {
    const { g } = this;
    g.save(); g.globalCompositeOperation = 'destination-out';
    for (let v = v0; v <= v1; v += 0.35) {
      const [x, z] = sitio(v);
      const r = ancho * (0.45 + this.rand() * 0.55), d = g.createRadialGradient(x, z, r * 0.45, x, z, r);
      d.addColorStop(0, 'rgba(0,0,0,1)'); d.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = d; g.fillRect(x - r, z - r, 2 * r, 2 * r);
    }
    g.restore();
  }
}

// Color y relieve en un material. El mismo programa para todos los suelos (se compila al abrir la pantalla).
export function materialSuelo(map, bumpMap) {
  return new THREE.MeshStandardMaterial({ map, bumpMap, bumpScale: 2.2, roughness: 0.82, transparent: true });
}

// Pinta el rectángulo `caja` con `dibuja(pincel)` y devuelve la malla, ya tumbada en su sitio.
// Las texturas van en userData.texturas: las libera la sala al desmontarse.
export function suelo(caja, rand, dibuja) {
  const p = new Pincel(caja, rand);
  dibuja(p);
  const map = canvasTexture(p.g.canvas, true), bump = canvasTexture(p.h.canvas);
  map.anisotropy = 4;
  const w = caja.x1 - caja.x0, d = caja.z1 - caja.z0;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), materialSuelo(map, bump));
  m.rotation.x = -Math.PI / 2;
  m.position.set(caja.x0 + w / 2, caja.y ?? 0.005, caja.z0 + d / 2);
  m.receiveShadow = true;
  m.renderOrder = -10;   // es transparente por el borde: va antes que los avisos del suelo, que se pintan encima
  m.userData = { noMerge: true, texturas: [map, bump] };
  return m;
}
