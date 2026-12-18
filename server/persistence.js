// Guarda los personajes en data/players.json, indexados por el token de cada móvil.
// En la Fase 1 solo se usan nombre y clase; nivel, XP y habilidades llegan en la Fase 4.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const FILE = path.resolve('data', 'players.json');
let profiles = {};
let saveTimer = null;

export function loadProfiles() {
  try {
    profiles = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  } catch {
    profiles = {};
  }
  return profiles;
}

export function newToken() {
  return crypto.randomBytes(16).toString('hex');
}

export function getProfile(token) {
  return token ? profiles[token] ?? null : null;
}

export function saveProfile(token, data) {
  profiles[token] = {
    level: 1, xp: 0, skillPoints: 0, skills: {}, unlocks: [],
    ...profiles[token],
    ...data,
    updatedAt: new Date().toISOString(),
  };
  scheduleSave();
  return profiles[token];
}

// Agrupa escrituras para no tocar el disco en cada cambio. Escritura atómica (tmp + rename).
function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    fs.mkdirSync(path.dirname(FILE), { recursive: true });
    const tmp = FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(profiles, null, 2));
    fs.renameSync(tmp, FILE);
  }, 500);
}
