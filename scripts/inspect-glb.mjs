// Lista las mallas y los nombres de animación de cada .glb / .gltf.
// Uso: npm run inspect-glb -- [carpeta=assets/kaykit] [--json]
// Lee solo el JSON interno del glTF, sin dependencias.
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const asJson = args.includes('--json');
const root = args.find((a) => !a.startsWith('--')) || 'assets/kaykit';

function* walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(p);
    else if (/\.(glb|gltf)$/i.test(entry.name)) yield p;
  }
}

function readGltfJson(file) {
  const buf = fs.readFileSync(file);
  if (file.toLowerCase().endsWith('.gltf')) return JSON.parse(buf.toString('utf8'));
  // GLB: cabecera de 12 bytes y primer chunk (JSON).
  if (buf.readUInt32LE(0) !== 0x46546c67) throw new Error('no es un GLB válido');
  const len = buf.readUInt32LE(12);
  const type = buf.readUInt32LE(16);
  if (type !== 0x4e4f534a) throw new Error('el primer chunk no es JSON');
  return JSON.parse(buf.subarray(20, 20 + len).toString('utf8'));
}

if (!fs.existsSync(root)) {
  console.error(`No existe ${root}. Descomprime los packs de KayKit ahí (ver docs/modelos-kaykit.md).`);
  process.exit(1);
}

const result = {};
for (const file of walk(root)) {
  try {
    const gltf = readGltfJson(file);
    result[path.relative(root, file)] = {
      meshes: (gltf.meshes ?? []).map((m, i) => m.name ?? `mesh_${i}`),
      animations: (gltf.animations ?? []).map((a, i) => a.name ?? `anim_${i}`),
    };
  } catch (e) {
    result[path.relative(root, file)] = { error: e.message };
  }
}

if (asJson) {
  console.log(JSON.stringify(result, null, 2));
} else {
  for (const [file, info] of Object.entries(result)) {
    console.log(`\n${file}`);
    if (info.error) { console.log(`  ERROR: ${info.error}`); continue; }
    console.log(`  Mallas (${info.meshes.length}): ${info.meshes.join(', ') || '-'}`);
    console.log(`  Animaciones (${info.animations.length}): ${info.animations.join(', ') || '-'}`);
  }
  console.log(`\n${Object.keys(result).length} archivos. Copia los nombres que necesites a shared/animations.json.`);
}
