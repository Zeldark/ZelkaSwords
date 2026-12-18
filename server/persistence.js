// Guarda los personajes en players.json, indexados por el token de cada móvil.
// En la Fase 1 solo se usan nombre y clase; nivel, XP y habilidades llegan en la Fase 4.
//
// El archivo vive FUERA de la carpeta del juego, para no perder los personajes al
// descargar un ZIP nuevo: en Windows en %APPDATA%\ZelkaSwords y en Mac/Linux en ~/.zelkaswords.
// Se puede cambiar con la variable DATA_DIR.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';

export const DATA_DIR = process.env.DATA_DIR
  || (process.platform === 'win32' && process.env.APPDATA
    ? path.join(process.env.APPDATA, 'ZelkaSwords')
    : path.join(os.homedir(), '.zelkaswords'));
const FILE = path.join(DATA_DIR, 'players.json');
// Ubicación antigua (dentro de la carpeta del juego): si existe, se copia la primera vez.
const LEGACY_FILE = path.resolve('data', 'players.json');
let profiles = {};
let saveTimer = null;

export function loadProfiles() {
  if (!fs.existsSync(FILE) && fs.existsSync(LEGACY_FILE)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.copyFileSync(LEGACY_FILE, FILE);
  }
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
