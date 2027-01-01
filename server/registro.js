// Apunta las entradas y los cortes de los mandos en conexion.log (junto a los personajes guardados),
// para saber después de una partida qué móvil se cortaba y por qué.
import fs from 'node:fs';
import path from 'node:path';
import { DATA_DIR } from './persistence.js';

export const LOG_FILE = path.join(DATA_DIR, 'conexion.log');
const MAX_BYTES = 1_000_000;   // al arrancar, si ha crecido mucho, se empieza de nuevo

try { if (fs.statSync(LOG_FILE).size > MAX_BYTES) fs.rmSync(LOG_FILE); } catch {}

export function logPad(what, ws, name, code) {
  const secs = ws.joinedAt ? Math.round((performance.now() - ws.joinedAt) / 1000) : 0;
  const parts = [new Date().toISOString(), what, name ?? '?'];
  if (what === 'entra') parts.push(`cortes ${ws.drops ?? 0}`, ws.why ? `último: ${ws.why}` : '', ws.agent ?? '');
  else parts.push(`duró ${secs} s`, `wifi ${ws.rtt ?? '?'} ms (peor ${ws.rttMax ?? '?'} ms)`, code ? `código ${code}` : '');
  const line = parts.filter(Boolean).join(' | ').replace(/[\r\n]+/g, ' ') + '\n';
  // Sin esperar y sin fallar: el registro nunca debe frenar la partida.
  fs.mkdir(DATA_DIR, { recursive: true }, () => fs.appendFile(LOG_FILE, line, () => {}));
}
