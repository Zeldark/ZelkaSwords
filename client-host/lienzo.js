// Texturas dibujadas a mano en un <canvas> (nombres, números de daño, partículas, ruido del suelo…).
// En Safari pasar el canvas directamente a la gráfica puede dejar la textura vacía (visto en Safari 27),
// así que allí se le pasan los píxeles ya leídos. En el resto de navegadores no cambia nada.
import * as THREE from 'three';

export const isSafari = /^((?!chrom|android).)*safari/i.test(navigator.userAgent);
// Opciones para getContext('2d', LIENZO): en Safari el canvas vive en memoria normal y leerlo es rápido.
export const LIENZO = isSafari ? { willReadFrequently: true } : undefined;

// srgb: para dibujos con colores de verdad (placas, números, barras); si no, salen lavados.
export function canvasTexture(canvas, srgb = false) {
  const tex = isSafari ? new THREE.DataTexture(null, canvas.width, canvas.height) : new THREE.CanvasTexture(canvas);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  if (!isSafari) return tex;
  // Mismos ajustes que trae CanvasTexture.
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.flipY = true;
  tex.userData.canvas = canvas;
  redraw(tex);
  return tex;
}

// Llámala cuando cambie el dibujo del canvas.
export function redraw(tex) {
  const c = tex.userData.canvas;
  if (c) tex.image.data = new Uint8Array(c.getContext('2d', LIENZO).getImageData(0, 0, c.width, c.height).data.buffer);
  tex.needsUpdate = true;
}
