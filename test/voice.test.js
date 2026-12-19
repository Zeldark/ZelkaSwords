// Tests de la voz grabada: ids únicos, textos únicos y la lista docs/voz.md al día.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { voiceLines } from '../shared/voice.js';
import { voiceDoc } from '../scripts/voz.mjs';

test('cada frase grabable tiene id y texto únicos', () => {
  const lines = voiceLines();
  assert.equal(new Set(lines.map((l) => l.id)).size, lines.length);
  assert.equal(new Set(lines.map((l) => l.text)).size, lines.length);
  for (const l of lines) assert.match(l.id, /^[a-z0-9-]+$/);
});

test('docs/voz.md está al día (si falla: npm run voz)', () => {
  assert.equal(fs.readFileSync('docs/voz.md', 'utf8'), voiceDoc());
});
