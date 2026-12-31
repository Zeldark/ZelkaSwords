// Encuadre con la reja abierta: la cámara se pone en medio del grupo y, si hace falta, se aleja,
// para que no se quede nadie fuera de la pantalla (por ejemplo, comprando en la Hoguera).
import { CAMERA_YAW_DEG } from '../shared/config.js';   // relativa: así también la abren las pruebas

const yaw = (CAMERA_YAW_DEG * Math.PI) / 180, S = Math.sin(yaw), C = Math.cos(yaw);
const INCLINA = Math.sin(Math.atan(0.68));   // la cámara mira ~34° hacia abajo (scene.js)
const MEDIO_ALTO = 10;                       // mitad de lo que se ve en vertical (VIEW_HEIGHT / 2)
const ZOOM_MIN = 0.7;

// Punto medio entre el primero y el último, sin salirse del camino entre las dos salas.
export function medioGrupo(ps, z0, z1) {
  if (!ps.length) return z0;
  const zs = ps.map((p) => p.z);
  return Math.min(z0, Math.max(z1, (Math.min(...zs) + Math.max(...zs)) / 2));
}

// Dónde cae un punto del suelo en la pantalla, con la cámara siguiendo a (fx, fz). De -1 a 1 en cada eje.
export function enPantalla(p, fx, fz, aspecto, zoom = 1) {
  const x = p.x - fx + 1, z = p.z - fz + 1;   // el 1 es el FOCUS_SHIFT de scene.js
  return { x: ((x * C - z * S) * zoom) / (MEDIO_ALTO * aspecto), y: (-(x * S + z * C) * INCLINA * zoom) / MEDIO_ALTO };
}

// Zoom para que quepan todos, sin que nadie quede debajo de las fichas del equipo (abajo a la izquierda).
export function zoomGrupo(ps, fx, fz, aspecto, zoom) {
  for (const p of ps) {
    const s = enPantalla(p, fx, fz, aspecto);
    zoom = Math.min(zoom, 0.88 / Math.abs(s.x || 1e-6), (s.y > 0 ? 0.7 : 0.85) / Math.abs(s.y || 1e-6));
    if (s.x < 0 && s.y < 0) zoom = Math.min(zoom, Math.max(0.46 / -s.x, 0.42 / -s.y));
  }
  return Math.max(ZOOM_MIN, zoom);
}
