// Simulación autoritativa de la partida. Los móviles envían inputs; aquí pasa todo lo demás:
// movimiento, golpes, esqueletos, oleadas y salas encadenadas.
import {
  MAX_PLAYERS, ARENA, PLAYER, RECONNECT_GRACE_S, CLASSES, COMBAT, ENEMIES, WAVE,
  ROOM_GAP, DOOR_HALF_WIDTH, roomCenterZ, stickToWorld,
} from '../shared/config.js';
import { ROOMS, WAVES, BOSSES, scaleCount, scaleHp } from '../shared/content.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const DEG = Math.PI / 180;

// Diferencia de ángulos en [-PI, PI].
function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

// ¿Está (x, z) dentro del arco que mira hacia `facing` desde (ox, oz)?
function inArc(ox, oz, facing, x, z, range, arcDeg) {
  const dx = x - ox, dz = z - oz;
  const dist = Math.hypot(dx, dz);
  if (dist > range) return false;
  if (dist < 0.3) return true;
  return Math.abs(angleDiff(Math.atan2(dx, dz), facing)) <= (arcDeg * DEG) / 2;
}

const emptyInput = () => ({ mx: 0, my: 0, attack: false, dodge: false, block: false, special: false });

export class Game {
  constructor({ random = Math.random } = {}) {
    this.random = random;
    this.state = 'lobby';            // 'lobby' | 'playing' | 'gameover' | 'victory'
    this.options = { friendlyFire: false };
    this.players = new Map();        // token -> jugador
    this.enemies = [];
    this.projectiles = [];
    this.events = [];                // sucesos desde el último snapshot (sonidos, animaciones)
    this.nextId = 1;
    this.time = 0;
    this.resetRun(0);
  }

  // ---------- Salas y oleadas ----------

  resetRun(roomIndex) {
    this.room = roomIndex;
    this.doorOpen = false;
    this.enemies = [];
    this.projectiles = [];
    this.waveIdx = -1;               // posición dentro de ROOMS[room].waves
    this.phase = 'intermission';     // 'intermission' | 'fighting' | 'cleared'
    this.phaseTimer = WAVE.firstDelayS;
    this.spawnQueue = [];
    this.spawnTimer = 0;
  }

  get roomZ() { return roomCenterZ(this.room); }
  get currentWave() { return WAVES.find((w) => w.wave === ROOMS[this.room]?.waves[this.waveIdx]) ?? null; }

  activePlayers() { return [...this.players.values()].filter((p) => p.connected); }
  alivePlayers() { return this.activePlayers().filter((p) => !p.down); }

  // Rectángulos por los que se puede andar ahora: la sala actual y, si la reja está abierta,
  // el pasillo y la sala siguiente.
  walkable(radius) {
    const hw = ARENA.width / 2 - radius, hd = ARENA.depth / 2 - radius;
    const rects = [{ x0: -hw, x1: hw, z0: this.roomZ - hd, z1: this.roomZ + hd }];
    if (this.doorOpen && this.room + 1 < ROOMS.length) {
      const nz = roomCenterZ(this.room + 1);
      const dw = DOOR_HALF_WIDTH - radius;
      rects.push({ x0: -dw, x1: dw, z0: nz + ARENA.depth / 2 - radius - 1, z1: this.roomZ - ARENA.depth / 2 + radius + 1 });
      rects.push({ x0: -hw, x1: hw, z0: nz - hd, z1: nz + hd });
    }
    return rects;
  }

  // Mueve una entidad sin salirse de las zonas andables (eje a eje, para deslizar por las paredes).
  moveWithin(e, dx, dz, radius) {
    const rects = this.walkable(radius);
    const inside = (x, z) => rects.some((r) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1);
    if (inside(e.x + dx, e.z)) e.x += dx;
    if (inside(e.x, e.z + dz)) e.z += dz;
    if (!inside(e.x, e.z)) {
      // Por si quedó fuera (cambio de sala, reconexión): al rectángulo más cercano.
      const r = rects[0];
      e.x = clamp(e.x, r.x0, r.x1);
      e.z = clamp(e.z, r.z0, r.z1);
    }
  }

  // Punto de entrada de la sala actual (lado sur), repartido por color.
  spawnPointFor(p) {
    return { x: (p.colorIndex - (MAX_PLAYERS - 1) / 2) * 1.5, z: this.roomZ + ARENA.depth / 2 - 2 };
  }

  startNextWave() {
    this.waveIdx++;
    const w = this.currentWave;
    const n = Math.max(1, this.activePlayers().length);
    const count = (k) => Math.max(k > 0 ? 1 : 0, Math.round(k * scaleCount(n)));
    const queue = [];
    for (let i = 0; i < count(w.minion); i++) queue.push('skeleton_minion');
    for (let i = 0; i < count(w.warrior); i++) queue.push('skeleton_warrior');
    for (let i = 0; i < count(w.mage); i++) queue.push('skeleton_mage');
    // Barajado para que no salgan todos los del mismo tipo juntos.
    for (let i = queue.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [queue[i], queue[j]] = [queue[j], queue[i]];
    }
    if (w.boss) queue.unshift('boss');
    this.spawnQueue = queue;
    this.spawnTimer = 0;
    this.phase = 'fighting';
    this.event('wave', { wave: w.wave, boss: !!w.boss, room: this.room });
  }

  spawnEnemy(kind) {
    const n = Math.max(1, this.activePlayers().length);
    let type = kind, hpBase, name = null;
    if (kind === 'boss') {
      const boss = BOSSES.find((b) => b.wave === this.currentWave.wave) ?? BOSSES[0];
      type = boss.model;
      hpBase = boss.hp;
      name = boss.name;
    }
    const def = ENEMIES[type] ?? ENEMIES.skeleton_minion;
    const sp = WAVE.spawnPoints[Math.floor(this.random() * WAVE.spawnPoints.length)];
    const hp = Math.round((hpBase ?? def.hp) * (kind === 'boss' ? scaleHp(n) : 1));
    const e = {
      id: this.nextId++, type, name, boss: kind === 'boss',
      x: sp.x + (this.random() - 0.5), z: this.roomZ + sp.z + (this.random() - 0.5) * 0.5,
      r: 0, hp, maxHp: hp,
      state: 'spawn', timer: 0.8,   // 'spawn' | 'chase' | 'windup' | 'recover'
      cooldown: 0, targetId: null, stun: 0,
    };
    this.enemies.push(e);
    this.event('spawn', { id: e.id });
  }

  // ---------- Jugadores ----------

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
    const c = CLASSES[cls] ? cls : 'knight';
    const p = {
      id: this.nextId++,
      token, name, colorIndex, cls: c,
      x: 0, z: 0, r: Math.PI, // mirando al norte
      hp: CLASSES[c].hp, maxHp: CLASSES[c].hp,
      down: false, reviveProgress: 0, invuln: COMBAT.respawnInvulnS,
      input: emptyInput(), prevInput: emptyInput(),
      act: null, actTimer: 0, attackCd: 0, dodgeCd: 0, pendingHit: -1,
      elements: [],
      stats: { damage: 0, kills: 0, falls: 0, revives: 0, friendlyFire: 0, blocks: 0, dodges: 0 },
      connected: true, disconnectedAt: null,
    };
    Object.assign(p, this.spawnPointFor(p));
    this.players.set(token, p);
    return p;
  }

  setDisconnected(token) {
    const p = this.players.get(token);
    if (!p) return;
    p.connected = false;
    p.disconnectedAt = this.time;
    p.input = emptyInput();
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
    if (this.state !== 'lobby') return;
    this.state = 'playing';
    this.resetRun(0);
    this.event('start', {});
  }

  // Tras perder: se repite la sala actual con todos a tope de vida.
  retry() {
    if (this.state !== 'gameover' && this.state !== 'victory') return;
    const room = this.state === 'victory' ? 0 : this.room;
    this.state = 'playing';
    this.resetRun(room);
    for (const p of this.players.values()) this.healAndPlace(p);
    this.event('start', {});
  }

  healAndPlace(p) {
    p.down = false;
    p.hp = p.maxHp;
    p.reviveProgress = 0;
    p.invuln = COMBAT.respawnInvulnS;
    p.act = null;
    Object.assign(p, this.spawnPointFor(p));
  }

  event(k, data) { this.events.push({ k, ...data }); }

  // Daño a un jugador. `from` es el punto de donde viene el golpe (para el bloqueo).
  damagePlayer(p, amount, from) {
    if (p.down || p.invuln > 0 || p.act === 'dodge') return;
    if (p.act === 'block' && from) {
      const ang = Math.atan2(from.x - p.x, from.z - p.z);
      if (Math.abs(angleDiff(ang, p.r)) <= (COMBAT.blockArcDeg * DEG) / 2) {
        amount *= 1 - COMBAT.blockReduction;
        p.stats.blocks++;
        this.event('block', { id: p.id });
      }
    }
    p.hp = Math.max(0, p.hp - Math.round(amount));
    this.event('hurt', { id: p.id, amount: Math.round(amount) });
    if (p.hp <= 0) {
      p.down = true;
      p.act = null;
      p.reviveProgress = 0;
      p.stats.falls++;
      this.event('down', { id: p.id, name: p.name });
    }
  }

  damageEnemy(e, amount, attacker) {
    if (e.hp <= 0 || e.state === 'spawn') return;
    e.hp -= amount;
    if (attacker) attacker.stats.damage += amount;
    this.event('hit', { id: e.id, amount });
    // Empujón (los jefes no se mueven).
    if (attacker && !e.boss) {
      const dx = e.x - attacker.x, dz = e.z - attacker.z, d = Math.hypot(dx, dz) || 1;
      this.moveWithin(e, (dx / d) * COMBAT.knockback, (dz / d) * COMBAT.knockback, ENEMIES[e.type].radius);
      if (e.state === 'windup') { e.state = 'recover'; e.timer = 0.3; } // golpear interrumpe
    }
    if (e.hp <= 0) {
      if (attacker) attacker.stats.kills++;
      this.event('death', { id: e.id, x: e.x, z: e.z, boss: e.boss });
    }
  }

  // ---------- Bucle ----------

  tick(dt) {
    this.time += dt;
    this.updateConnections();
    if (this.state === 'lobby' || this.state === 'playing') this.updatePlayers(dt);
    if (this.state !== 'playing') return;
    this.updateWaves(dt);
    this.updateEnemies(dt);
    this.updateProjectiles(dt);
    this.updateRoomTransition();
    // Todos caídos (y al menos uno conectado): fin de la partida.
    const active = this.activePlayers();
    if (active.length && active.every((p) => p.down)) {
      this.state = 'gameover';
      this.event('gameover', {});
    }
  }

  updateConnections() {
    for (const [token, p] of this.players) {
      // Libera el hueco de quien lleva demasiado tiempo desconectado.
      if (!p.connected && this.time - p.disconnectedAt > RECONNECT_GRACE_S) this.players.delete(token);
    }
  }

  updatePlayers(dt) {
    const fighting = this.state === 'playing';
    for (const p of this.players.values()) {
      p.invuln = Math.max(0, p.invuln - dt);
      p.attackCd = Math.max(0, p.attackCd - dt);
      p.dodgeCd = Math.max(0, p.dodgeCd - dt);
      const inp = p.input, prev = p.prevInput;
      p.prevInput = inp;
      if (p.down || !p.connected) continue;
      const cls = CLASSES[p.cls];
      const dir = stickToWorld(inp.mx, inp.my);
      const moving = dir.x || dir.z;

      // Acciones nuevas (solo al pulsar, no al mantener). En el lobby también, para practicar.
      if (inp.dodge && !prev.dodge && p.dodgeCd <= 0 && p.act !== 'dodge') {
        p.act = 'dodge';
        p.actTimer = COMBAT.dodgeTime;
        p.dodgeCd = COMBAT.dodgeCd;
        if (moving) p.r = Math.atan2(dir.x, dir.z);
        p.stats.dodges++;
        this.event('dodge', { id: p.id });
      } else if (inp.attack && !prev.attack && p.attackCd <= 0 && p.act !== 'dodge') {
        if (moving) p.r = Math.atan2(dir.x, dir.z);
        p.act = 'attack';
        p.actTimer = cls.attackCd;
        p.attackCd = cls.attackCd;
        p.pendingHit = COMBAT.attackHitDelay;
        this.event('attack', { id: p.id });
      }

      // Bloquear: mientras se mantiene, si no estás haciendo otra cosa.
      if (p.act !== 'dodge' && p.act !== 'attack') p.act = inp.block ? 'block' : null;

      // Golpe: cuenta un instante después de pulsar.
      if (p.pendingHit >= 0) {
        p.pendingHit -= dt;
        if (p.pendingHit < 0 && fighting) this.resolvePlayerHit(p, cls);
      }

      // Movimiento
      let speed = PLAYER.speed, mdx = dir.x, mdz = dir.z;
      if (p.act === 'dodge') {
        speed = COMBAT.dodgeSpeed;
        mdx = Math.sin(p.r); mdz = Math.cos(p.r);
      } else if (p.act === 'attack') speed *= COMBAT.attackMoveFactor;
      else if (p.act === 'block') speed *= COMBAT.blockMoveFactor;
      if (mdx || mdz) {
        this.moveWithin(p, mdx * speed * dt, mdz * speed * dt, PLAYER.radius);
        if (p.act !== 'dodge' && moving) p.r = Math.atan2(dir.x, dir.z);
      }

      if (p.act === 'dodge' || p.act === 'attack') {
        p.actTimer -= dt;
        if (p.actTimer <= 0) p.act = null;
      }
    }
    if (fighting) this.updateRevives(dt);
  }

  resolvePlayerHit(p, cls) {
    for (const e of this.enemies) {
      if (e.hp > 0 && inArc(p.x, p.z, p.r, e.x, e.z, cls.range + ENEMIES[e.type].radius, COMBAT.attackArcDeg)) {
        this.damageEnemy(e, cls.damage, p);
      }
    }
    if (this.options.friendlyFire) {
      for (const o of this.players.values()) {
        if (o === p || o.down || !o.connected) continue;
        if (inArc(p.x, p.z, p.r, o.x, o.z, cls.range + PLAYER.radius, COMBAT.attackArcDeg)) {
          const amount = cls.damage * COMBAT.friendlyFireFactor;
          p.stats.friendlyFire += amount;
          this.damagePlayer(o, amount, p);
        }
      }
    }
  }

  // Un aliado vivo al lado de un caído lo va levantando.
  updateRevives(dt) {
    const alive = this.alivePlayers();
    for (const p of this.players.values()) {
      if (!p.down || !p.connected) continue;
      const helper = alive.find((a) => Math.hypot(a.x - p.x, a.z - p.z) <= COMBAT.reviveRange);
      p.reviveProgress = helper ? p.reviveProgress + dt : Math.max(0, p.reviveProgress - dt * 0.5);
      if (p.reviveProgress >= COMBAT.reviveTime) {
        p.down = false;
        p.hp = Math.round(p.maxHp * COMBAT.reviveHpFactor);
        p.reviveProgress = 0;
        p.invuln = COMBAT.respawnInvulnS;
        helper.stats.revives++;
        this.event('revive', { id: p.id, name: p.name, by: helper.name });
      }
    }
  }

  updateWaves(dt) {
    if (this.phase === 'intermission') {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) this.startNextWave();
      return;
    }
    if (this.phase !== 'fighting') return;
    this.spawnTimer -= dt;
    const alive = this.enemies.filter((e) => e.hp > 0).length;
    if (this.spawnQueue.length && this.spawnTimer <= 0 && alive < WAVE.maxAlive) {
      this.spawnEnemy(this.spawnQueue.shift());
      this.spawnTimer = WAVE.spawnEveryS;
    }
    // Quita a los muertos (el PC ya recibió el evento 'death' para animarlos).
    this.enemies = this.enemies.filter((e) => e.hp > 0);
    if (!this.spawnQueue.length && !this.enemies.length) {
      const room = ROOMS[this.room];
      if (this.waveIdx + 1 < room.waves.length) {
        this.phase = 'intermission';
        this.phaseTimer = WAVE.intermissionS;
        this.event('waveCleared', { wave: this.currentWave.wave });
      } else if (this.room + 1 < ROOMS.length) {
        this.phase = 'cleared';
        this.doorOpen = true;
        this.projectiles = [];
        // Los caídos se levantan al limpiar la sala, para que nadie se quede atrás.
        for (const p of this.players.values()) if (p.down) { p.down = false; p.hp = Math.round(p.maxHp * COMBAT.reviveHpFactor); }
        this.event('roomCleared', { room: this.room });
      } else {
        this.state = 'victory';
        this.event('victory', {});
      }
    }
  }

  // Con la reja abierta, cuando todos los vivos han llegado a la sala siguiente, cambia de sala.
  updateRoomTransition() {
    if (!this.doorOpen) return;
    const nextZ = roomCenterZ(this.room + 1);
    const edge = nextZ + ARENA.depth / 2 - PLAYER.radius - 0.5;
    const alive = this.alivePlayers();
    if (!alive.length || !alive.every((p) => p.z <= edge)) return;
    this.room++;
    this.doorOpen = false;
    this.waveIdx = -1;
    this.phase = 'intermission';
    this.phaseTimer = WAVE.intermissionS;
    // Desconectados y rezagados aparecen en la entrada de la sala nueva.
    for (const p of this.players.values()) {
      if (p.z > edge + 0.5) Object.assign(p, this.spawnPointFor(p));
    }
    this.event('roomEnter', { room: this.room });
  }

  updateEnemies(dt) {
    const alive = this.alivePlayers();
    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      const def = ENEMIES[e.type];
      e.cooldown = Math.max(0, e.cooldown - dt);
      if (e.state === 'spawn' || e.state === 'recover') {
        e.timer -= dt;
        if (e.timer <= 0) e.state = 'chase';
        continue;
      }
      // Objetivo: el jugador vivo más cercano.
      let target = null, best = Infinity;
      for (const p of alive) {
        const d = Math.hypot(p.x - e.x, p.z - e.z);
        if (d < best) { best = d; target = p; }
      }
      if (!target) { e.state = 'chase'; continue; }
      const dx = target.x - e.x, dz = target.z - e.z;
      const reach = def.range + PLAYER.radius;

      if (e.state === 'windup') {
        e.timer -= dt;
        if (e.timer <= 0) {
          if (def.ranged) this.shoot(e, def);
          else {
            for (const p of alive) {
              if (inArc(e.x, e.z, e.r, p.x, p.z, reach + 0.3, 120)) this.damagePlayer(p, def.damage, e);
            }
          }
          e.state = 'recover';
          e.timer = 0.4;
          e.cooldown = def.cooldown;
        }
        continue;
      }

      e.r = Math.atan2(dx, dz);
      // Atacar si está a tiro.
      if (best <= reach && e.cooldown <= 0) {
        e.state = 'windup';
        e.timer = def.windup;
        this.event('windup', { id: e.id });
        continue;
      }
      // Moverse: los magos guardan distancia; el resto se acerca.
      let mx = 0, mz = 0;
      if (def.ranged && best < def.keepDistance) { mx = -dx / best; mz = -dz / best; }
      else if (best > reach * 0.8) { mx = dx / best; mz = dz / best; }
      // Separación para que no se amontonen.
      for (const o of this.enemies) {
        if (o === e || o.hp <= 0) continue;
        const ox = e.x - o.x, oz = e.z - o.z, od = Math.hypot(ox, oz);
        const minD = def.radius + ENEMIES[o.type].radius;
        if (od > 0 && od < minD) { mx += (ox / od) * 0.8; mz += (oz / od) * 0.8; }
      }
      const ml = Math.hypot(mx, mz);
      if (ml > 0) this.moveWithin(e, (mx / ml) * def.speed * dt, (mz / ml) * def.speed * dt, def.radius);
    }
  }

  shoot(e, def) {
    const ang = e.r;
    this.projectiles.push({
      id: this.nextId++, x: e.x + Math.sin(ang) * 0.6, z: e.z + Math.cos(ang) * 0.6,
      vx: Math.sin(ang) * def.projectileSpeed, vz: Math.cos(ang) * def.projectileSpeed,
      damage: def.damage, ttl: 2.5,
    });
    this.event('shoot', { id: e.id });
  }

  updateProjectiles(dt) {
    for (const b of this.projectiles) {
      b.x += b.vx * dt;
      b.z += b.vz * dt;
      b.ttl -= dt;
      for (const p of this.players.values()) {
        if (p.down || !p.connected || b.ttl <= 0) continue;
        if (Math.hypot(p.x - b.x, p.z - b.z) < PLAYER.radius + 0.25) {
          this.damagePlayer(p, b.damage, { x: b.x - b.vx, z: b.z - b.vz });
          b.ttl = 0;
        }
      }
    }
    this.projectiles = this.projectiles.filter((b) => b.ttl > 0);
  }

  // ---------- Lo que se envía ----------

  snapshot() {
    const events = this.events;
    this.events = [];
    const room = ROOMS[this.room];
    const n = (v) => +v.toFixed(2);
    return {
      time: Math.round(this.time * 1000),
      state: this.state,
      room: this.room,
      roomName: room?.name,
      roomCount: ROOMS.length,
      doorOpen: this.doorOpen,
      phase: this.phase,
      phaseTimer: n(Math.max(0, this.phaseTimer)),
      wave: this.currentWave?.wave ?? null,
      players: [...this.players.values()].map((p) => ({
        id: p.id, x: n(p.x), z: n(p.z), r: n(p.r),
        colorIndex: p.colorIndex, name: p.name, cls: p.cls, connected: p.connected,
        hp: p.hp, maxHp: p.maxHp, down: p.down, act: p.act,
        revive: p.down ? n(p.reviveProgress / COMBAT.reviveTime) : 0,
        invuln: p.invuln > 0,
      })),
      enemies: this.enemies.filter((e) => e.hp > 0).map((e) => ({
        id: e.id, type: e.type, name: e.name, boss: e.boss,
        x: n(e.x), z: n(e.z), r: n(e.r), hp: e.hp, maxHp: e.maxHp, state: e.state,
      })),
      projectiles: this.projectiles.map((b) => ({ id: b.id, x: n(b.x), z: n(b.z) })),
      events,
    };
  }

  // Resumen para la pantalla final.
  summary() {
    return [...this.players.values()].map((p) => ({ id: p.id, name: p.name, colorIndex: p.colorIndex, ...p.stats }));
  }

  lobbyPlayers() {
    return [...this.players.values()].map(({ id, name, cls, colorIndex, connected }) => ({
      id, name, cls, colorIndex, connected,
    }));
  }

  // Lo que necesita saber cada móvil de su jugador.
  padStatus(token) {
    const p = this.players.get(token);
    if (!p) return null;
    return { state: this.state, hp: p.hp, maxHp: p.maxHp, down: p.down, elements: p.elements };
  }
}
