// Comprueba que los modelos y animaciones configurados existen de verdad.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { CLASSES } from '../shared/config.js';
import { BOSSES } from '../shared/content.js';

const ROOT = 'assets/kaykit';
const models = JSON.parse(fs.readFileSync('shared/models.json', 'utf8'));
const anims = JSON.parse(fs.readFileSync('shared/animations.json', 'utf8'));

function gltfJson(file) {
  const buf = fs.readFileSync(path.join(ROOT, file));
  if (file.endsWith('.gltf')) return JSON.parse(buf.toString('utf8'));
  const len = buf.readUInt32LE(12);
  return JSON.parse(buf.subarray(20, 20 + len).toString('utf8'));
}

test('cada clase jugable y cada jefe tiene modelo', () => {
  for (const cls of Object.keys(CLASSES)) assert.ok(models.characters[cls], `falta ${cls}`);
  for (const b of BOSSES) assert.ok(models.characters[b.model], `falta ${b.model}`);
});

test('existen los archivos de personajes, armas y sus dependencias', () => {
  for (const [id, def] of Object.entries(models.characters)) {
    for (const file of [def.file, def.right, def.left].filter(Boolean)) {
      const json = gltfJson(file);
      const dir = path.dirname(path.join(ROOT, file));
      for (const uri of [...(json.buffers ?? []), ...(json.images ?? [])].map((x) => x.uri).filter(Boolean)) {
        assert.ok(fs.existsSync(path.join(dir, uri)), `${id}: falta ${uri} de ${file}`);
      }
    }
  }
});

test('todas las animaciones de animations.json existen en los archivos Rig_Medium', () => {
  const available = new Set(models.animationFiles.flatMap((f) => (gltfJson(f).animations ?? []).map((a) => a.name)));
  for (const [set, map] of Object.entries(anims)) {
    if (set.startsWith('_')) continue;
    for (const [action, name] of Object.entries(map)) {
      assert.ok(available.has(name), `${set}.${action} = ${name} no existe`);
    }
  }
});

test('las frases de la tele caben (máximo 40 caracteres) y los premios usan stats que existen', async () => {
  const { LINES, AWARDS } = await import('../shared/content.js');
  for (const [key, list] of Object.entries(LINES)) {
    for (const l of list) assert.ok(l.length <= 40, `${key}: "${l}" (${l.length})`);
  }
  const { Game } = await import('../server/game.js');
  const g = new Game();
  g.addPlayer('t', { name: 'P', cls: 'knight' });
  const row = g.summary()[0];
  for (const a of AWARDS) assert.ok(a.stat in row, `stat ${a.stat}`);
});

test('la historia tiene una frase por sala y los jefes de la historia existen', async () => {
  const { ROOMS, STORY, BOSSES } = await import('../shared/content.js');
  assert.equal(STORY.rooms.length, ROOMS.length);
  for (const name of Object.keys(STORY.bossIntro)) assert.ok(BOSSES.some((b) => b.name === name), name);
  assert.ok(STORY.intro.length > 0 && STORY.introMaxS > 0 && STORY.introImages.length === STORY.intro.length);
});

test('las piezas de escenario que usa la tele existen en assets/kaykit', async () => {
  const fs = await import('node:fs');
  const src = fs.readFileSync(new URL('../client-host/scene.js', import.meta.url), 'utf8');
  const files = [...src.matchAll(/'([a-z]+\/[A-Za-z0-9_]+\.gltf)'/g)].map((m) => m[1]);
  assert.ok(files.length > 50);
  for (const f of files) assert.ok(fs.existsSync(new URL(`../assets/kaykit/${f}`, import.meta.url)), f);
});
