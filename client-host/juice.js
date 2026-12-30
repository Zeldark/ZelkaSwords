// "Jugo": lo que hace que los golpes se sientan. Temblor de cámara, parón cortito al golpear
// (hit-stop) y el esqueleto que se "aplasta" un instante al recibir. Solo visual, en la tele.

import { V2 } from '/shared/v2/activa.js';
const SQUASH = V2 ? 0.25 : 1;   // los modelos realistas casi no se aplastan

let shakeAmount = 0;     // fuerza del temblor (unidades del mundo), baja sola
let hitstopUntil = 0;    // hasta cuándo van a cámara lenta las animaciones
let slowUntil = 0, slowFactor = 1;   // cámara lenta larga (golpe final al jefe)

// Suma temblor (no se acumula sin límite).
export function shake(amount) {
  shakeAmount = Math.min(0.6, Math.max(shakeAmount, amount));
}

// Parón: las animaciones casi se congelan `ms` milisegundos.
export function hitstop(ms) {
  hitstopUntil = Math.max(hitstopUntil, performance.now() + ms);
}

// Cámara lenta: las animaciones van a `factor` durante `ms` milisegundos.
export function slowmo(ms, factor) {
  slowUntil = performance.now() + ms;
  slowFactor = factor;
}

// Factor de tiempo para las animaciones de los personajes.
export function animScale(now) {
  if (now < hitstopUntil) return 0.08;
  return now < slowUntil ? slowFactor : 1;
}

// Se llama cada fotograma después de colocar la cámara.
export function applyShake(camera, dt) {
  if (shakeAmount <= 0.001) return;
  camera.position.x += (Math.random() - 0.5) * 2 * shakeAmount;
  camera.position.y += (Math.random() - 0.5) * 2 * shakeAmount * 0.6;
  camera.position.z += (Math.random() - 0.5) * 2 * shakeAmount;
  shakeAmount *= Math.exp(-dt * 12);
}

// Aplastón al recibir un golpe: el modelo crece y se achata un momento.
export function punch(actor, amount = 1) {
  actor.punch = Math.max(actor.punch ?? 0, amount);
}

export function updatePunch(actor, dt) {
  const m = actor.model;
  if (!m) return;
  if (m.userData.baseScale == null) m.userData.baseScale = m.scale.x;
  const k = actor.punch ?? 0, q = k * SQUASH;
  const s = m.userData.baseScale;
  m.scale.set(s * (1 + 0.22 * q), s * (1 - 0.18 * q), s * (1 + 0.22 * q));
  actor.punch = Math.max(0, k - dt * 7);
}
