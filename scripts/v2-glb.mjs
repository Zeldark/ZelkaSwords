// Ficha de un modelo: clips con su duración, materiales, triángulos y en qué se va el peso.
// Uso: node scripts/v2-glb.mjs archivo.glb [más archivos]
import fs from 'node:fs';

export function readGlb(file) {
  const buf = fs.readFileSync(file);
  const len = buf.readUInt32LE(12);
  return { json: JSON.parse(buf.subarray(20, 20 + len).toString('utf8')), bin: buf.subarray(28 + len) };
}

export function clips(file) {
  const { json } = readGlb(file);
  return (json.animations ?? []).map((a) => ({ name: a.name, s: +Math.max(...a.samplers.map((x) => json.accessors[x.input].max?.[0] ?? 0)).toFixed(2) }));
}

if (process.argv[1]?.endsWith('v2-glb.mjs')) {
  for (const file of process.argv.slice(2)) {
    const { json } = readGlb(file);
    const size = (views) => +([...new Set(views)].reduce((a, v) => a + (json.bufferViews[v]?.byteLength ?? 0), 0) / 1e6).toFixed(2);
    const view = (a) => json.accessors[a]?.bufferView;
    const prims = (json.meshes ?? []).flatMap((m) => m.primitives);
    const tris = prims.reduce((a, p) => a + (json.accessors[p.indices]?.count ?? 0) / 3, 0);
    console.log(`\n${file}  (${(fs.statSync(file).size / 1e6).toFixed(1)} MB, ${Math.round(tris)} triángulos)`);
    console.log('  licencia:', json.asset?.copyright ?? '¿?');
    console.log('  MB: texturas', size((json.images ?? []).map((i) => i.bufferView)), `(${[...new Set((json.images ?? []).map((i) => i.mimeType))]}, ${(json.images ?? []).length})`,
      '· malla', size(prims.flatMap((p) => [view(p.indices), ...Object.values(p.attributes).map(view)])),
      '· gestos', size(prims.flatMap((p) => (p.targets ?? []).flatMap((t) => Object.values(t).map(view)))),
      '· animación', size((json.animations ?? []).flatMap((a) => a.samplers.flatMap((x) => [view(x.input), view(x.output)]))));
    console.log('  materiales:', (json.materials ?? []).map((m) => m.name).join(', '));
    console.log('  mallas:', (json.nodes ?? []).filter((n) => n.mesh !== undefined).map((n) => n.name).slice(0, 40).join(', '));
    console.log('  clips:', clips(file).map((c) => `${c.name} ${c.s}s`).join(' · '));
  }
}
