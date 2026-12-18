// Simulación autoritativa de la partida. Los móviles envían inputs; aquí se mueven los jugadores.
import {
  MAX_PLAYERS, ARENA, PLAYER, RECONNECT_GRACE_S, CLASSES, stickToWorld,
} from '../shared/config.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export class Game {
  constructor() {
    this.state = 'lobby';            // 'lobby' | 'playing'
    this.options = { friendlyFire: false };
    this.players = new Map();        // token -> jugador
    this.nextId = 1;
    this.time = 0;
  }

  // Slot de color libre más bajo, o -1 si la sala está llena.
  freeColorIndex() {
    const used = new Set([...this.players.values()].map((p) => p.colorIndex));
    for (let i = 0; i < MAX_PLAYERS; i++) if (!used.has(i)) return i;
    return -1;
  }

  // Añade (o recupera, si ya estaba) al jugador de este token.
  addPlayer(token, { name, cls }) {
    const existing = this.players.get(token);
    if (existing) {
      existing.connected = true;
      existing.disconnectedAt = null;
      existing.name = name;
      existing.cls = cls;
      return existing;
    }
    const colorIndex = this.freeColorIndex();
    if (colorIndex < 0) return null;
    const p = {
      id: this.nextId++,
      token, name, colorIndex,
      cls: CLASSES[cls] ? cls : 'knight',
      // Aparecen en círculo alrededor del centro.
      x: Math.cos(colorIndex) * 2,
      z: Math.sin(colorIndex) * 2,
      r: 0,
      input: { mx: 0, my: 0, attack: false, dodge: false, block: false, special: false },
      elements: [],
      connected: true,
      disconnectedAt: null,
    };
    this.players.set(token, p);
    return p;
  }

  setDisconnected(token) {
    const p = this.players.get(token);
    if (!p) return;
    p.connected = false;
    p.disconnectedAt = this.time;
    p.input = { ...p.input, mx: 0, my: 0 };
  }

  // Solo se aceptan valores de input, nunca posiciones.
  applyInput(token, msg) {
    const p = this.players.get(token);
    if (!p) return;
    let mx = Number(msg.mx) || 0, my = Number(msg.my) || 0;
    const len = Math.hypot(mx, my);
    if (len > 1) { mx /= len; my /= len; }
    p.input = {
      mx, my,
      attack: !!msg.attack, dodge: !!msg.dodge, block: !!msg.block, special: !!msg.special,
    };
  }

  start() {
    if (this.state === 'lobby') this.state = 'playing';
  }

  tick(dt) {
    this.time += dt;
    const halfW = ARENA.width / 2 - PLAYER.radius;
    const halfD = ARENA.depth / 2 - PLAYER.radius;

    for (const [token, p] of this.players) {
      // Libera el hueco de quien lleva demasiado tiempo desconectado.
      if (!p.connected && this.time - p.disconnectedAt > RECONNECT_GRACE_S) {
        this.players.delete(token);
        continue;
      }
      const dir = stickToWorld(p.input.mx, p.input.my);
      if (dir.x || dir.z) {
        p.x = clamp(p.x + dir.x * PLAYER.speed * dt, -halfW, halfW);
        p.z = clamp(p.z + dir.z * PLAYER.speed * dt, -halfD, halfD);
        p.r = Math.atan2(dir.x, dir.z); // rotación alrededor del eje Y
      }
    }
  }

  snapshot() {
    return {
      time: Math.round(this.time * 1000),
      players: [...this.players.values()].map((p) => ({
        id: p.id,
        x: +p.x.toFixed(3),
        z: +p.z.toFixed(3),
        r: +p.r.toFixed(3),
        colorIndex: p.colorIndex,
        name: p.name,
        cls: p.cls,
        connected: p.connected,
      })),
    };
  }

  lobbyPlayers() {
    return [...this.players.values()].map(({ id, name, cls, colorIndex, connected }) => ({
      id, name, cls, colorIndex, connected,
    }));
  }
}
