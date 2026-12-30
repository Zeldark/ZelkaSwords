// Presta animaciones de un modelo a otro con distinto esqueleto. Hace falta porque casi todos los
// héroes de vinish.dev solo traen Idle, Walk y Run: los golpes salen del caballero o de la arquera.
import * as THREE from 'three';

// Hueso común -> cómo se llama en cada tipo de esqueleto (el primero que exista).
const NAMES = {
  hips: ['Hips'], spine: ['Spine', 'Spine1'], chest: ['Chest', 'Spine2'], neck: ['Neck', 'Neck1'], head: ['Head', 'Head_1'],
};
for (const [s, Side] of [['L', 'Left'], ['R', 'Right']]) {
  Object.assign(NAMES, {
    [`arm${s}`]: [`UpperArm_${s}`, `${Side}Arm`], [`fore${s}`]: [`LowerArm_${s}`, `${Side}ForeArm`], [`hand${s}`]: [`Hand_${s}`, `${Side}Hand`],
    [`thigh${s}`]: [`UpperLeg_${s}`, `${Side}UpLeg`, `${Side}Thigh`], [`shin${s}`]: [`LowerLeg_${s}`, `${Side}Leg`, `${Side}Shin`], [`foot${s}`]: [`Foot_${s}`, `${Side}Foot`],
  });
}
// Hacia dónde apunta cada hueso: para casar brazos en cruz con brazos caídos.
const NEXT = { armL: 'foreL', foreL: 'handL', armR: 'foreR', foreR: 'handR', thighL: 'shinL', shinL: 'footL', thighR: 'shinR', shinR: 'footR' };
const FROM = { handL: 'foreL', handR: 'foreR' };   // las manos giran lo mismo que su antebrazo

// Huesos de un modelo, con su postura de reposo.
function rig(scene) {
  scene.updateMatrixWorld(true);
  const bones = new Map();
  scene.traverse((o) => { if (o.isBone) bones.set(o.name, o); });
  const out = {};
  for (const [key, names] of Object.entries(NAMES)) {
    const b = names.map((n) => bones.get(n)).find(Boolean);
    if (b) out[key] = { b, q: b.getWorldQuaternion(new THREE.Quaternion()), p: b.getWorldPosition(new THREE.Vector3()) };
  }
  return { bones: [...bones.values()], out };
}

// Copia `clip` del modelo `from` al modelo `to` (dos escenas en reposo). Devuelve un clip nuevo.
export function borrowClip(from, clip, to, fps = 30) {
  const A = rig(from).out, T = rig(to), B = T.out;
  const rest = new Map(T.bones.map((b) => [b, { q: b.quaternion.clone(), p: b.position.clone() }]));
  const keys = Object.keys(B).filter((k) => A[k]);
  const keyOf = new Map(keys.map((k) => [B[k].b, k]));
  // Giro que lleva la postura de reposo del destino a la del origen.
  const fix = {};
  for (const [k, n] of Object.entries(NEXT)) {
    fix[k] = new THREE.Quaternion();
    if (A[k] && A[n] && B[k] && B[n]) fix[k].setFromUnitVectors(B[n].p.clone().sub(B[k].p).normalize(), A[n].p.clone().sub(A[k].p).normalize());
  }
  for (const [k, f] of Object.entries(FROM)) fix[k] = fix[f];

  const mixer = new THREE.AnimationMixer(from);
  mixer.clipAction(clip).play();
  const N = Math.max(2, Math.round(clip.duration * fps) + 1), times = new Float32Array(N);
  const quats = Object.fromEntries(keys.map((k) => [k, new Float32Array(N * 4)])), hips = new Float32Array(N * 3);
  const scale = B.hips.p.y / A.hips.p.y, wq = new THREE.Quaternion(), pq = new THREE.Quaternion(), v = new THREE.Vector3();
  for (let i = 0; i < N; i++) {
    times[i] = (i / (N - 1)) * clip.duration;
    mixer.setTime(Math.min(times[i], clip.duration - 1e-3));
    from.updateMatrixWorld(true);
    // `bones` va de padre a hijo: al llegar a cada uno, su padre ya está colocado.
    for (const b of T.bones) {
      const k = keyOf.get(b);
      if (k) {
        A[k].b.getWorldQuaternion(wq).multiply(pq.copy(A[k].q).invert());
        if (fix[k]) wq.multiply(fix[k]);
        wq.multiply(B[k].q);
        b.quaternion.copy(b.parent.getWorldQuaternion(pq).invert().multiply(wq));
        if (k === 'hips') {
          A.hips.b.getWorldPosition(v).sub(A.hips.p).multiplyScalar(scale).add(B.hips.p);
          b.position.copy(b.parent.worldToLocal(v));
          b.position.toArray(hips, i * 3);
        }
        b.quaternion.toArray(quats[k], i * 4);
      }
      b.updateMatrixWorld(true);
    }
  }
  // Los dos modelos vuelven a su postura de reposo, porque de ellos se sacan las copias.
  mixer.stopAllAction(); mixer.uncacheRoot(from);
  for (const [b, r] of rest) { b.quaternion.copy(r.q); b.position.copy(r.p); }
  to.updateMatrixWorld(true);
  return new THREE.AnimationClip(clip.name, clip.duration, [
    new THREE.VectorKeyframeTrack(`${B.hips.b.name}.position`, times, hips),
    ...keys.map((k) => new THREE.QuaternionKeyframeTrack(`${B[k].b.name}.quaternion`, times, quats[k])),
  ]);
}
