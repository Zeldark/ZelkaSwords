// Mide las animaciones de un modelo para no tener que ajustarlas a ojo:
//  - golpes: segundo del clip en que la parte que pega va más deprisa (el `hit` de shared/v2/)
//  - andar: metros por segundo a los que los pies no patinan (el `runSpeed`)
// Uso: node scripts/v2-golpes.mjs assets/v2/modelos/zombie.glb [«Clip 1,Clip 2»] [--md]
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { readGlb } from './v2-glb.mjs';

globalThis.self ??= globalThis;
globalThis.ProgressEvent ??= class {};

// Carga la malla y las animaciones, sin texturas (en Node no hay imágenes).
export async function loadRig(file) {
  const { json, bin } = readGlb(file);
  for (const k of ['images', 'textures', 'samplers', 'extensionsUsed', 'extensionsRequired']) delete json[k];
  json.materials = json.materials?.map((m) => ({ name: m.name }));
  json.buffers[0].uri = `data:application/octet-stream;base64,${bin.toString('base64')}`;
  return new Promise((ok, ko) => new GLTFLoader().parse(JSON.stringify(json), '', ok, ko));
}

const STRIKERS = /hand|sword|weapon|sickle|jaw|head|foot|claw|tail|leg|spine|body|bandage|wrist|arm|fang|tarsus|front\b|L\d_End/i;
const FEET = /foot|toe|paw|L\d_End/i;

export async function measure(file, only) {
  const g = await loadRig(file);
  const mixer = new THREE.AnimationMixer(g.scene);
  const bones = [];
  g.scene.traverse((o) => { if (o.isBone) bones.push(o); });
  const box = new THREE.Box3().setFromObject(g.scene);
  const rows = [];
  for (const clip of g.animations) {
    if (only && !only.includes(clip.name)) continue;
    mixer.stopAllAction();
    mixer.clipAction(clip).reset().play();
    const N = Math.round(clip.duration * 60), dt = clip.duration / N;
    const track = bones.map(() => []);
    for (let i = 0; i < N; i++) {
      mixer.setTime(i * dt);
      g.scene.updateMatrixWorld(true);
      bones.forEach((b, k) => track[k].push(b.getWorldPosition(new THREE.Vector3())));
    }
    // Golpe: la parte del cuerpo que va más deprisa hacia delante (+Z), y cuándo.
    let hit = { v: 0 };
    bones.forEach((b, k) => {
      if (!STRIKERS.test(b.name)) return;
      for (let i = 2; i < N - 2; i++) {
        const v = track[k][i + 2].distanceTo(track[k][i - 2]) / (4 * dt);
        if (v > hit.v && track[k][i].z > 0) hit = { v, s: i * dt, bone: b.name };
      }
    });
    // Andar: velocidad hacia atrás de cada pie mientras está apoyado.
    const speeds = [];
    bones.forEach((b, k) => {
      if (!FEET.test(b.name)) return;
      const ys = track[k].map((p) => p.y), low = Math.min(...ys), high = Math.max(...ys);
      if (high - low < 0.02) return;
      for (let i = 1; i < N; i++) if (ys[i] < low + (high - low) * 0.15) speeds.push((track[k][i - 1].z - track[k][i].z) / dt);
    });
    speeds.sort((a, b) => a - b);
    rows.push({ clip: clip.name, s: clip.duration, hit, stride: speeds.length ? speeds[speeds.length >> 1] : 0 });
  }
  return { height: box.max.y - box.min.y, length: box.max.z - box.min.z, rows, bones: bones.map((b) => b.name) };
}

if (process.argv[1]?.endsWith('v2-golpes.mjs')) {
  const [file, only] = process.argv.slice(2).filter((a) => a !== '--md');
  const m = await measure(file, only?.split(','));
  const walk = /walk|run|hop|scuttle|shamble|glide|rush/i;
  if (process.argv.includes('--md')) {
    console.log(`Alto ${m.height.toFixed(1)} m · largo ${m.length.toFixed(1)} m\n\n| Clip | Dura | Golpe (s) | Andar (m/s) |\n| --- | --- | --- | --- |`);
    for (const r of m.rows) console.log(`| ${r.clip} | ${r.s.toFixed(2)} | ${!walk.test(r.clip) && r.hit.v > 2.5 ? r.hit.s.toFixed(2) : ''} | ${walk.test(r.clip) && r.stride > 0.05 ? r.stride.toFixed(2) : ''} |`);
  } else {
    console.log(file, `alto ${m.height.toFixed(2)} m, largo ${m.length.toFixed(2)} m`);
    console.log('huesos:', m.bones.join(' '));
    for (const r of m.rows) console.log(`${r.clip.padEnd(26)} ${r.s.toFixed(2)} s  golpe ${r.hit.s?.toFixed(2)} (${r.hit.bone}, ${r.hit.v.toFixed(1)} m/s)  andar ${r.stride.toFixed(2)} m/s`);
  }
}
