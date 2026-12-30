// Que ninguna ficha de shared/v2/ pida un modelo, una animación o un decorado que no existe.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { HEROES, ENEMIGOS, JEFES, SALAS, ACTOS } from '../shared/v2/indice.js';
import { CLASSES } from '../shared/config.js';
import { ABILITIES } from '../shared/content.js';
import { clips } from '../scripts/v2-glb.mjs';
import { loadRig } from '../scripts/v2-golpes.mjs';
import { borrowClip } from '../client-v2/prestar.js';

const DIR = 'assets/v2/modelos/';
const cache = new Map();
const clipsOf = (f) => { if (!cache.has(f)) cache.set(f, new Map(clips(DIR + f).map((c) => [c.name, c.s]))); return cache.get(f); };
const fighters = [...ENEMIGOS, ...JEFES];

test('no hay ids repetidos', () => {
  for (const list of [[...HEROES, ...fighters], SALAS]) assert.equal(new Set(list.map((f) => f.id)).size, list.length);
});

for (const f of [...HEROES, ...fighters]) {
  test(`${f.id}: modelo y animaciones`, () => {
    const files = [f.look.file, ...(f.look.borrow ?? [])];
    for (const file of files) assert.ok(fs.existsSync(DIR + file), `falta ${file}`);
    for (const a of ['idle', 'run', 'attack', 'death']) assert.ok(f.look.actions[a], `sin acción ${a}`);
    for (const [name, list] of Object.entries(f.look.actions)) for (const a of [list].flat()) {
      const file = files.find((x) => clipsOf(x).has(a.clip));
      assert.ok(file, `${name}: no existe el clip «${a.clip}»`);
      const s = clipsOf(file).get(a.clip);
      assert.ok((a.from ?? 0) < s, `${name}: empieza después de acabar`);
      if (a.hit) assert.ok(a.hit > (a.from ?? 0) && a.hit <= s, `${name}: el golpe (${a.hit}) cae fuera del clip`);
    }
  });
}

test('los héroes nuevos traen sus números completos', () => {
  for (const h of HEROES) for (const k of ['label', 'hp', 'damage', 'range', 'attackCd', 'attack']) assert.notEqual({ ...CLASSES[h.id], ...h.rules }[k], undefined, `${h.id}: falta ${k}`);
});

test('los enemigos traen sus números y sus ataques existen', () => {
  const ids = new Set(fighters.map((f) => f.id));
  const all = { ...ABILITIES };
  for (const f of fighters) for (const [id, a] of Object.entries(f.abilities ?? {})) all[id] = { ...all[id], ...a };
  for (const f of fighters) {
    for (const k of ['hp', 'speed', 'damage', 'range', 'windup', 'cooldown', 'radius', 'xp']) assert.equal(typeof f.rules[k], 'number', `${f.id}: falta ${k}`);
    if (f.rules.split) assert.ok(ids.has(f.rules.split.into), `${f.id}: se parte en ${f.rules.split.into}`);
    for (const id of [...(f.rules.abilities ?? []), ...(f.boss?.attacks ?? []), ...(f.boss?.phase2Attacks ?? [])]) {
      assert.ok(all[id], `${f.id}: no existe el ataque ${id}`);
      if (all[id].enemy) assert.ok(ids.has(all[id].enemy), `${id}: invoca a ${all[id].enemy}, que no está en la v2`);
    }
  }
});

test('las salas tienen decorado, y sus enemigos y jefes existen', () => {
  for (const s of SALAS) {
    assert.ok(fs.existsSync(`client-v2/salas/${s.theme ?? s.id}.js`), `${s.id}: sin decorado`);
    for (const { boss, ...mix } of s.waves) {
      if (boss) assert.ok(JEFES.some((j) => j.id === boss), `${s.id}: jefe ${boss}`);
      for (const k of Object.keys(mix)) assert.ok(ENEMIGOS.some((e) => e.id === k), `${s.id}: enemigo ${k}`);
    }
  }
  for (const a of ACTOS) for (const id of a.rooms) assert.ok(SALAS.some((s) => s.id === id), `${a.name}: sala ${id}`);
});

test('todos los modelos llevan su crédito', () => {
  const credits = fs.readFileSync('CREDITS.md', 'utf8');
  for (const f of fs.readdirSync(DIR)) assert.ok(credits.includes(`\`${f}\``), `${f} no está en CREDITS.md`);
});

test('se pueden prestar animaciones entre esqueletos distintos', async () => {
  const [from, to] = await Promise.all(['castle-knight.glb', 'skeleton-warrior.glb'].map((f) => loadRig(DIR + f)));
  const src = from.animations.find((c) => c.name === 'Sword Slash');
  const c = borrowClip(from.scene, src, to.scene);
  assert.equal(c.duration, src.duration);
  assert.ok(c.tracks.length > 15);
  for (const t of c.tracks) assert.ok(t.values.every(Number.isFinite), t.name);
  // El brazo de la espada se mueve de verdad.
  const arm = c.tracks.find((t) => t.name === 'RightArm.quaternion').values;
  assert.ok(Math.abs(arm[0] * arm[60] + arm[1] * arm[61] + arm[2] * arm[62] + arm[3] * arm[63]) < 0.99);
});
