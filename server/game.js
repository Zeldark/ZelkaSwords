// Simulación autoritativa de la partida. Los móviles envían inputs; aquí pasa todo lo demás:
// movimiento, golpes, esqueletos, oleadas y salas encadenadas.
import { spawnTraps, updateTraps } from './traps.js';
import { botInput, BOT_CLASSES } from './testmode.js';
import {
  spawnBreakables, hitsBreakable, breakInArc, dropFromEnemy, updateLoot, buffDamage, buffSpeed, hasShield, addChain,
} from './loot.js';
import {
  MAX_PLAYERS, MAX_PLAYERS_LIMIT, PLAYER, RECONNECT_GRACE_S, CLASSES, COMBAT, ENEMIES, WAVE, LOOT, FINALE, SHOP, SHOP_HEAL, POTION, BOSS_INTRO_S, BOSS_PUSH_R, BOSS_EVOLVE_S, TRANCE_INVULN_S,
  ROOM_GAP, DOOR_HALF_WIDTH, STRAGGLER, roomCenterZ, stickToWorld, BIG_ENEMY } from '../shared/config.js';
import { ROOMS, WAVES, BOSSES, STORY, DIFFICULTIES, ROOM_EVENTS, EMOTES, scaleCount, scaleHp, scaleEnemyHp, actScale, ACTS, roomDims, inRoomShape, STARTS } from '../shared/content.js';
import { ELEMENTS, MAX_QUEUED_ELEMENTS, PLAYER_STATUS, SLOWMO } from '../shared/config.js';
import { getCombo, comboKey } from '../shared/combos.js';
import { startAbility, finishAbility, updateSpin, inZone } from './abilities.js';
import { PROGRESSION, specialStats, specialLevel, CHARGED, chargedStats, addXp, waveXp, xpToNext, statMultipliers, buy, comboUnlocked } from '../shared/skills.js';

// Progreso de un personaje nuevo (o copia del guardado).
function freshProgress(src = {}) {
  return {
    level: src.level ?? 1, xp: src.xp ?? 0, skillPoints: src.skillPoints ?? 0,
    skills: migrateSkills(src.skills), unlocks: [...(src.unlocks ?? [])],
  };
}

// Personajes guardados antes de las especiales por niveles: los puntos de «Enfriamiento»
// pasan a «Habilidad especial» (hasta su tope) para no perderlos.
function migrateSkills(skills = {}) {
  const out = { ...skills };
  if (out.cooldown) {
    out.special = Math.min(4, (out.special ?? 0) + out.cooldown);
    delete out.cooldown;
  }
  return out;
}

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

// ¿Está (x, z) dentro de una franja que sale de (ox, oz) hacia `facing`?
function inLine(ox, oz, facing, x, z, length, width) {
  const dx = x - ox, dz = z - oz;
  const fx = Math.sin(facing), fz = Math.cos(facing);
  const along = dx * fx + dz * fz;
  const side = Math.abs(dx * fz - dz * fx);
  return along >= -0.3 && along <= length && side <= width / 2;
}

const emptyInput = () => ({ mx: 0, my: 0, attack: false, dodge: false, block: false, special: false });
const PRESS_KEYS = ['attack', 'dodge', 'special'];   // botones de pulsar (bloquear es de mantener)

export class Game {
  constructor({ random = Math.random } = {}) {
    this.random = random;
    this.state = 'lobby';            // 'lobby' | 'playing' | 'gameover' | 'victory'
    this.options = { friendlyFire: false, maxPlayers: MAX_PLAYERS, testMode: false, god: false, difficulty: 'normal', startAt: 0 };   // startAt: índice de STARTS
    this.startKit = null;  // lo mínimo que lleva cada uno si se ha empezado a mitad (ver STARTS)
    this.paused = false;   // el anfitrión pulsa P
    this.players = new Map();        // token -> jugador
    this.retired = new Map();        // token -> progreso de quien se desconectó demasiado rato
    this.enemies = [];
    this.projectiles = [];
    this.events = [];                // sucesos desde el último snapshot (sonidos, animaciones)
    this.nextId = 1;
    this.time = 0;
    this.resetRun(0);
  }

  // ---------- Salas y oleadas ----------

  resetRun(roomIndex) {
    this.stragglerT = 0;             // segundos esperando a los rezagados
    this.room = roomIndex;
    this.doorOpen = false;
    this.enemies = [];
    this.projectiles = [];
    this.zones = [];                 // zonas rojas de los ataques de jefes y élites
    this.fallen = [];                // esqueletos muertos (para "Resaca eterna")
    this.waveIdx = -1;               // posición dentro de ROOMS[room].waves
    this.phase = 'intermission';     // 'intermission' | 'fighting' | 'cleared'
    this.phaseTimer = WAVE.firstDelayS;
    this.spawnQueue = [];
    this.spawnTimer = 0;
    this.pickups = [];               // monedas, pociones y potenciadores en el suelo
    this.grapeWinner = null;         // quien gana la pelea por la última uva
    this.shots = [];                 // disparos de los jugadores (bolas de fuego y flechas)
    this.traps = [];
    this.later = [];                 // golpes retrasados de las especiales (meteoros, vueltas, ráfagas)
    spawnBreakables(this);           // cajas y barriles
    spawnTraps(this);                // barriles explosivos y pinchos
    this.won = false;                // el jefazo final ya ha caído: no se puede perder
    this.trance = 0;                 // segundos que quedan de transformación del jefazo (todo parado)
    this.slowmo = 0;                 // segundos de cámara lenta que quedan (al caer un jefe)
    this.pickRoomEvent();
    if (this.roomDef?.kind === 'camp') this.enterCamp();
  }

  get roomDef() { return ROOMS[this.room] ?? null; }

  // La Hoguera: sin enemigos, reja abierta, todos curados. Solo aquí se compra y se gastan puntos.
  // Lo comprado en la tienda anterior se acaba aquí (dura «hasta la próxima hoguera»).
  enterCamp() {
    this.phase = 'camp';
    this.doorOpen = true;
    this.spawnQueue = [];
    this.traps = [];
    this.breakables = [];
    for (const p of this.players.values()) {
      p.bought = { hp: 0, damage: 0 };
      p.phoenix = false;
      p.potions = 0;
      this.recompute(p);
      p.down = false;
      p.hp = p.maxHp;
      p.reviveProgress = 0;
    }
    this.event('camp', { room: this.room });
    this.remindUnspent();
  }

  // Evento sorpresa de la sala (ROOM_EVENTS): solo en salas sin jefe y desde `fromRoom`.
  pickRoomEvent() {
    this.roomEvent = null;
    const room = ROOMS[this.room];
    if (!room || room.kind !== 'waves' || this.room < ROOM_EVENTS.fromRoom || this.random() >= ROOM_EVENTS.chance) return;
    const keys = Object.keys(ROOM_EVENTS.list);
    this.roomEvent = keys[Math.floor(this.random() * keys.length)];
  }

  get roomEventDef() { return this.roomEvent ? ROOM_EVENTS.list[this.roomEvent] : null; }

  // Burla desde el móvil: solo se ve y se oye en la tele.
  // «¿Dónde estoy?» desde el móvil: la tele marca al jugador un par de segundos (máx. 1 por segundo).
  locate(token) {
    const p = this.players.get(token);
    if (!p || (p.pingAt ?? -9) > this.time - 1) return;
    p.pingAt = this.time;
    this.event('locate', { id: p.id, name: p.name });
  }

  emote(token, emote) {
    const p = this.players.get(token);
    if (!p || !EMOTES.list[emote] || this.time < (p.emoteAt ?? -99)) return;
    p.emoteAt = this.time + EMOTES.cooldownS;
    this.event('emote', { id: p.id, emote });
  }

  get roomZ() { return roomCenterZ(this.room); }
  get currentWave() { return WAVES.find((w) => w.wave === ROOMS[this.room]?.waves[this.waveIdx]) ?? null; }

  activePlayers() { return [...this.players.values()].filter((p) => p.connected); }
  alivePlayers() { return this.activePlayers().filter((p) => !p.down); }

  // Rectángulos por los que se puede andar ahora: la sala actual y, si la reja está abierta,
  // el pasillo y la sala siguiente.
  walkable(radius) {
    const A = roomDims(this.room);
    const hw = A.width / 2 - radius, hd = A.depth / 2 - radius;
    // Sala redonda (jefe): un círculo; las demás, un rectángulo.
    const rects = [A.round ? { cx: 0, cz: this.roomZ, r: hw } : { x0: -hw, x1: hw, z0: this.roomZ - hd, z1: this.roomZ + hd }];
    if (this.doorOpen && this.room + 1 < ROOMS.length) {
      const nz = roomCenterZ(this.room + 1);
      const N = roomDims(this.room + 1);
      const dw = DOOR_HALF_WIDTH - radius;
      rects.push({ x0: -dw, x1: dw, z0: nz + N.depth / 2 - radius - 1, z1: this.roomZ - A.depth / 2 + radius + 1 });
      const nw = N.width / 2 - radius, nd = N.depth / 2 - radius;
      rects.push(N.round ? { cx: 0, cz: nz, r: nw } : { x0: -nw, x1: nw, z0: nz - nd, z1: nz + nd });
    }
    return rects;
  }

  // Mueve una entidad sin salirse de las zonas andables (eje a eje, para deslizar por las paredes).
  moveWithin(e, dx, dz, radius) {
    const rects = this.walkable(radius);
    const inside = (x, z) => rects.some((r) => (r.r !== undefined ? Math.hypot(x - r.cx, z - r.cz) <= r.r : x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1));
    // Las cajas también estorban (salvo si ya estaba encima, para no quedarse atascado).
    // Los fantasmas atraviesan las cajas.
    const box = (x, z) => !(e.type && ENEMIES[e.type]?.ghost) && this.breakables?.length && hitsBreakable(this, x, z, radius) && !hitsBreakable(this, e.x, e.z, radius);
    if (inside(e.x + dx, e.z) && !box(e.x + dx, e.z)) e.x += dx;
    if (inside(e.x, e.z + dz) && !box(e.x, e.z + dz)) e.z += dz;
    if (!inside(e.x, e.z)) {
      // Por si quedó fuera (cambio de sala, reconexión): al rectángulo más cercano.
      const r = rects[0];
      if (r.r !== undefined) {
        const d = Math.hypot(e.x - r.cx, e.z - r.cz);
        if (d > r.r) { e.x = r.cx + ((e.x - r.cx) / d) * r.r; e.z = r.cz + ((e.z - r.cz) / d) * r.r; }
      } else {
        e.x = clamp(e.x, r.x0, r.x1);
        e.z = clamp(e.z, r.z0, r.z1);
      }
    }
  }

  // Punto de entrada de la sala actual (lado sur), repartido por color.
  spawnPointFor(p) {
    const A = roomDims(this.room);
    return { x: (p.colorIndex - (MAX_PLAYERS_LIMIT - 1) / 2) * Math.min(1.5, (A.width - 2) / MAX_PLAYERS_LIMIT), z: this.roomZ + A.depth / 2 - Math.min(2, A.depth / 4) };
  }

  startNextWave() {
    this.waveIdx++;
    this.fallen = [];
    const w = this.currentWave;
    const n = Math.max(1, this.activePlayers().length);
    const count = (k) => Math.max(k > 0 ? 1 : 0, Math.round(k * scaleCount(n) * this.difficulty().count));
    const queue = [];
    // Cada clave de la oleada es un tipo de ENEMIES (slime…) o skeleton_<clave> (minion, tank…).
    for (const [key, k] of Object.entries(w)) {
      const type = ENEMIES[key] ? key : `skeleton_${key}`;
      if (!ENEMIES[type] || typeof k !== 'number') continue;
      for (let i = 0; i < count(k); i++) queue.push(type);
    }
    // Barajado para que no salgan todos los del mismo tipo juntos.
    for (let i = queue.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [queue[i], queue[j]] = [queue[j], queue[i]];
    }
    if (w.boss) queue.unshift('boss');
    this.spawnQueue = queue;
    this.spawnTimer = 0;
    this.phase = 'fighting';
    this.event('wave', { wave: w.wave, boss: !!w.boss, room: this.room, n: this.waveIdx + 1, of: this.roomDef.waves.length });
  }

  // El jefazo cambia de forma: otro modelo (e.type), nombre y ataques. Aparta a quien tenga pegado, se borran
  // los ataques en marcha y entra el trance: todo parado hasta que acaba de transformarse (ver tick).
  evolveBoss(e) {
    const f = e.bossDef.forms[e.form ?? 0];
    e.form = (e.form ?? 0) + 1;
    // Cada forma empieza con la barra llena (más vida cuanto más avanzada).
    e.baseHp ??= e.maxHp;
    e.maxHp = Math.round(e.baseHp * (f.hp ?? 1));
    e.hp = e.maxHp;
    e.type = f.model;
    e.name = f.name;
    e.enraged = true;
    e.cast = null; e.spin = 0;
    e.state = 'spawn'; e.timer = 0.5;   // corre al acabar el trance
    e.abilityCd = 2;
    this.zones = []; this.projectiles = []; this.shots = []; this.later = [];
    this.trance = BOSS_EVOLVE_S;
    for (const p of this.activePlayers()) {
      this.endDash(p);
      const dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz) || 1;
      if (d < BOSS_PUSH_R) this.moveWithin(p, (dx / d) * (BOSS_PUSH_R - d), (dz / d) * (BOSS_PUSH_R - d), PLAYER.radius);
    }
    this.event('bossEvolve', { id: e.id, name: f.name, line: f.line, form: e.form, x: e.x, z: e.z, s: BOSS_EVOLVE_S });
  }

  // `at`: posición fija (invocados y revividos) y `hpFactor` para empezar con menos vida.
  spawnEnemy(kind, at = null) {
    const n = Math.max(1, this.activePlayers().length);
    let type = kind, hpBase, name = null, bossDef = null;
    if (kind === 'boss') {
      bossDef = BOSSES.find((b) => b.wave === this.currentWave?.wave) ?? BOSSES[0];
      type = bossDef.model;
      hpBase = bossDef.hp;
      name = bossDef.name;
    }
    const def = ENEMIES[type] ?? ENEMIES.skeleton_minion;
    // Los enemigos normales pegan y aguantan más en cada acto (los jefes llevan su vida en BOSSES).
    const act = actScale(this.currentWave?.act ?? Math.min(this.roomDef?.act ?? 0, ACTS.length - 1));
    const maxHp = Math.round((hpBase ?? def.hp * act.hp) * (kind === 'boss' ? scaleHp(n) : scaleEnemyHp(n)) * this.difficulty().hp);
    // Gigante: a veces un enemigo normal sale más grande (BIG_ENEMY en config.js).
    const big = kind !== 'boss' && !at && this.random() < BIG_ENEMY.chance;
    const fullHp = big ? Math.round(maxHp * BIG_ENEMY.hp) : maxHp;
    const hp = Math.max(1, Math.round(fullHp * (at?.hpFactor ?? 1)));
    const pos = at ? { x: at.x, z: at.z } : this.randomSpawnPoint();
    const e = {
      id: this.nextId++, type, name, boss: kind === 'boss', bossDef, big,
      dmgMult: kind === 'boss' ? 1 : act.dmg * (big ? BIG_ENEMY.damage : 1),
      ...pos,
      r: 0, hp, maxHp: fullHp,
      // Ataques especiales (jefes y élites): espera hasta el siguiente, cast en curso, remolino, fase 2.
      abilityCd: bossDef ? 2.5 : def.abilityEvery ?? 0, cast: null, spin: 0, spinTick: 0, enraged: false,
      state: 'spawn', timer: 0.8,   // 'spawn' | 'chase' | 'windup' | 'recover'
      ghostT: 0, ethereal: false,   // fantasmas: ciclo sólido/etéreo
      cooldown: 0, targetId: null,
      // Estados de los elementos (segundos que quedan)
      burn: 0, burnDps: 0, slow: 0, slowFactor: 0, stun: 0, frozen: 0, frozenBonus: 1, blind: 0,
    };
    if (at) this.moveWithin(e, 0, 0, def.radius);
    // Jefe: surge en el centro de la sala (dentro del círculo de runas), se presenta y los esbirros
    // esperan a que acabe. Los que estén en el centro salen despedidos hasta el borde del círculo.
    if (e.boss && !at) {
      e.x = 0; e.z = this.roomZ;
      for (const p of this.alivePlayers()) {
        const dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz);
        if (d >= BOSS_PUSH_R) continue;
        const a = d > 0.01 ? Math.atan2(dz, dx) : Math.PI / 2;   // si está justo encima, hacia la entrada
        this.moveWithin(p, e.x + Math.cos(a) * BOSS_PUSH_R - p.x, e.z + Math.sin(a) * BOSS_PUSH_R - p.z, PLAYER.radius);
      }
      e.timer = BOSS_INTRO_S;
      this.spawnTimer = Math.max(this.spawnTimer, BOSS_INTRO_S);
      this.event('bossIntro', { id: e.id, name: e.name, title: bossDef.title, x: e.x, z: e.z, s: BOSS_INTRO_S });
    }
    this.enemies.push(e);
    this.event('spawn', { id: e.id });
  }

  // Punto al azar por la sala para que salga un enemigo: lejos de los jugadores (no os sale encima)
  // y sin caer encima de una caja. Si no encuentra uno bueno, el menos malo.
  randomSpawnPoint() {
    const A = roomDims(this.room), hw = A.width / 2 - 1.2, hd = A.depth / 2 - 1.2;
    const players = this.alivePlayers();
    let best = null;
    for (let i = 0; i < 14; i++) {
      // La mitad de las veces pegado a un borde (salen de las paredes) y la otra mitad por la sala.
      let x = (this.random() * 2 - 1) * hw, z = (this.random() * 2 - 1) * hd;
      if (this.random() < 0.5) { if (this.random() < 0.5) x = Math.sign(x || 1) * hw; else z = Math.sign(z || 1) * hd; }
      const pt = { x, z: this.roomZ + z };
      if (!inRoomShape(this.room, x, z, 1)) continue;
      if (this.breakables?.length && hitsBreakable(this, pt.x, pt.z, 0.6)) continue;
      const near = players.reduce((m, p) => Math.min(m, Math.hypot(p.x - pt.x, p.z - pt.z)), 99);
      if (near >= WAVE.spawnMinDist) return pt;
      if (!best || near > best.near) best = { ...pt, near };
    }
    return best ? { x: best.x, z: best.z } : { x: 0, z: this.roomZ - hd };
  }

  addZone(z) {
    this.zones.push({ id: this.nextId++, ...z });
  }

  // Cuenta atrás de las zonas: al llegar a 0 dañan a los que estén dentro.
  updateZones(dt) {
    for (const z of this.zones) {
      // Zona que sigue a su dueño (mecha del kamikaze).
      if (z.follow) { const o = this.enemies.find((e) => e.id === z.owner && e.hp > 0); if (o) { z.x = o.x; z.z = o.z; } }
      z.left -= dt;
      if (z.left > 0) continue;
      const owner = this.enemies.find((e) => e.id === z.owner) ?? { x: z.x, z: z.z };
      // Charco que se queda: tras el golpe, quema poco a poco mientras dure.
      if (z.fired) {
        z.linger -= dt; z.tick -= dt;
        if (z.tick <= 0) {
          z.tick = z.tickS;
          for (const p of this.alivePlayers()) if (inZone(z, p.x, p.z, 0)) this.damagePlayer(p, z.tickDamage, owner);
        }
        continue;
      }
      if (z.linger) { z.fired = true; z.tick = z.tickS; }
      if (z.damage) {
        for (const p of this.alivePlayers()) if (inZone(z, p.x, p.z)) this.damagePlayer(p, z.damage, owner);
      }
      // Fin de la mecha: el kamikaze explota.
      if (z.follow && owner.hp > 0 && ENEMIES[owner.type]?.fuse) this.explodeKamikaze(owner, ENEMIES[owner.type].fuse);
      const n = (v) => (v == null ? undefined : +v.toFixed(2));
      this.event('zoneHit', { shape: z.shape, x: n(z.x), z: n(z.z), r: n(z.r), r0: n(z.r0), s: n(z.s), ang: n(z.ang), len: n(z.len), w: n(z.w),
        holes: z.holes });
    }
    this.zones = this.zones.filter((z) => z.left > 0 || z.linger > 0);
  }

  // Debilidades de los jefes: x2 con su elemento débil, /2 con el que resiste.
  elementFactor(e, elements) {
    if (!e.bossDef || !elements?.length) return 1;
    if (elements.includes(e.bossDef.weakTo)) { this.event('weak', { id: e.id }); return 2; }
    if (elements.includes(e.bossDef.resists)) { this.event('resist', { id: e.id }); return 0.5; }
    return 1;
  }

  // ---------- Jugadores ----------

  // Slot de color libre más bajo, o -1 si la sala está llena.
  freeColorIndex() {
    const used = new Set([...this.players.values()].map((p) => p.colorIndex));
    for (let i = 0; i < this.options.maxPlayers; i++) if (!used.has(i)) return i;
    return -1;
  }

  // Añade (o recupera, si ya estaba) al jugador de este token.
  // `progress`: nivel, XP, puntos y mejoras guardados. `reset`: personaje nuevo en el mismo móvil.
  addPlayer(token, { name, cls, progress, reset = false }) {
    const existing = this.players.get(token);
    if (existing) {
      existing.connected = true;
      existing.disconnectedAt = null;
      existing.name = name;
      if (reset) {
        existing.cls = CLASSES[cls] ? cls : 'knight';
        existing.prog = freshProgress(progress);
        existing.maxHp = CLASSES[existing.cls].hp;
        this.recompute(existing, true);
        this.giveStartKit(existing);
      }
      return existing;
    }
    const colorIndex = this.freeColorIndex();
    if (colorIndex < 0) return null;
    const c = CLASSES[cls] ? cls : 'knight';
    // ¿Se le caducó la plaza hace poco? Recupera lo que llevaba en esta sesión.
    const back = !reset && this.retired.get(token)?.cls === c ? this.retired.get(token) : null;
    this.retired.delete(token);
    if (back) progress = back.prog;
    const p = {
      id: this.nextId++,
      token, name, colorIndex, cls: c,
      x: 0, z: 0, r: Math.PI, // mirando al norte
      hp: CLASSES[c].hp, maxHp: CLASSES[c].hp,
      down: false, reviveProgress: 0, invuln: COMBAT.respawnInvulnS,
      input: emptyInput(), prevInput: emptyInput(), buf: { attack: 0, dodge: 0, special: 0 },
      act: null, actTimer: 0, attackCd: 0, dodgeCd: 0, pendingHit: -1,
      elements: [],
      burn: 0, burnDps: 0, burnTick: 0, slow: 0, slowFactor: 0,   // estados por los magos
      wallet: 0, bought: { hp: 0, damage: 0 },   // monedas para la tienda y lo comprado en ella
      stats: { damage: 0, kills: 0, falls: 0, revives: 0, friendlyFire: 0, blocks: 0, dodges: 0, combos: 0, xp: 0, coins: 0, bestChain: 0 },
      buffs: {}, chain: 0, chainTimer: 0,   // potenciadores activos y racha de golpes
      pendingCombo: null,
      connected: true, disconnectedAt: null,
      // Progresión (Fase 4)
      prog: freshProgress(progress), mult: statMultipliers(), waveXp: 0, dirty: false,
      specialCd: 0, shadow: 0, shadowStrike: false, holdT: 0,
      shield: COMBAT.shield.max, shieldBroken: 0, shieldIdle: 0,   // aguante del escudo (Defender)   // holdT: segundos manteniendo Atacar (ataque cargado)
    };
    if (back) { p.wallet = back.wallet; p.bought = back.bought; }
    this.recompute(p, true);
    if (!back) this.giveStartKit(p);   // se une a una partida empezada a mitad
    Object.assign(p, this.spawnPointFor(p));
    this.players.set(token, p);
    return p;
  }

  // Partida empezada a mitad: sube a cada uno hasta el nivel y las monedas de esa altura del juego
  // (los niveles de más llegan como puntos por gastar). A quien ya tenga más no se le toca.
  giveStartKit(p) {
    if (!this.startKit) return;
    const { level, coins } = this.startKit;
    if (p.prog.level < level) {
      p.prog.skillPoints += (level - p.prog.level) * PROGRESSION.pointsPerLevel;
      p.prog.level = level;
      p.prog.xp = 0;
      p.dirty = true;
    }
    p.wallet = Math.max(p.wallet ?? 0, coins);
  }

  // Recalcula los multiplicadores de las mejoras y la vida máxima.
  recompute(p, full = false) {
    p.mult = statMultipliers(p.prog.skills);
    p.mult.damage *= 1 + (p.bought?.damage ?? 0);   // piedras de afilar de la tienda
    const maxHp = Math.round(CLASSES[p.cls].hp * p.mult.hp) + (p.bought?.hp ?? 0);
    if (full) p.hp = maxHp;
    else if (!p.down) p.hp += maxHp - p.maxHp;   // la vida ganada se nota al momento
    p.maxHp = maxHp;
  }

  // Lo que se guarda en disco de cada jugador.
  progressOf(p) {
    const { level, xp, skillPoints, skills, unlocks } = p.prog;
    return { level, xp, skillPoints, skills, unlocks };
  }

  // Gasta un punto de mejora desde el móvil. Solo entre oleadas (o fuera de partida).
  spend(token, skill) {
    const p = this.players.get(token);
    if (!p || !this.canSpendNow() || typeof skill !== 'string') return false;
    if (!buy(p.prog, skill)) return false;
    this.recompute(p);
    p.dirty = true;
    this.event('skill', { id: p.id, skill });
    return true;
  }

  // Tienda del mercader: solo en la Hoguera.
  shopOpen() {
    return this.state === 'playing' && this.roomDef?.kind === 'camp';
  }

  buy(token, item) {
    const p = this.players.get(token);
    const it = SHOP[item];
    if (!p || !it || !this.shopOpen() || p.down || (p.wallet ?? 0) < it.price) return false;
    if (item === 'heal' && (p.potions ?? 0) >= POTION.max) return false;
    if (item === 'phoenix' && p.phoenix) return false;
    p.wallet -= it.price;
    if (item === 'heal') p.potions = (p.potions ?? 0) + 1;
    else if (item === 'maxhp') { p.bought.hp += it.hp; this.recompute(p); }
    else if (item === 'sharpen') { p.bought.damage += it.damage; this.recompute(p); }
    else if (item === 'phoenix') p.phoenix = true;
    this.event('buy', { id: p.id, name: p.name, item, label: it.label });
    return true;
  }

  // Los puntos solo se gastan en la Hoguera (y en el lobby, para preparar el personaje).
  canSpendNow() {
    return this.state === 'lobby' || this.shopOpen();
  }

  // Avisa en la tele de quién tiene puntos sin gastar.
  remindUnspent() {
    const names = [...this.players.values()].filter((p) => !p.bot && p.connected && p.prog.skillPoints > 0).map((p) => p.name);
    if (names.length) this.event('unspent', { names });
  }

  // Reparte la XP de la oleada: la base para todos los conectados y la de sus muertes a cada uno.
  grantWaveXp(withBase = true) {
    const wave = this.currentWave?.wave ?? 1;
    for (const p of this.players.values()) {
      if (!p.connected) { p.waveXp = 0; continue; }
      const amount = (withBase ? waveXp(wave) : 0) + p.waveXp;
      p.waveXp = 0;
      if (amount <= 0) continue;
      const ups = addXp(p.prog, amount);
      p.stats.xp += amount;
      p.dirty = true;
      this.event('xp', { id: p.id, amount });
      if (ups) this.event('levelUp', { id: p.id, name: p.name, level: p.prog.level });
    }
  }

  setDisconnected(token) {
    const p = this.players.get(token);
    if (!p) return;
    p.connected = false;
    p.disconnectedAt = this.time;
    p.input = emptyInput();
  }

  // El mando lleva un momento callado (wifi atascada): el héroe suelta todo y se queda quieto.
  releaseInput(token) {
    const p = this.players.get(token);
    if (!p) return;
    p.holdT = 0;   // que no suelte solo un ataque cargado
    p.input = emptyInput();
  }

  // Solo se aceptan valores de input, nunca posiciones.
  applyInput(token, msg) {
    const p = this.players.get(token);
    if (!p) return;
    let mx = Number(msg.mx) || 0, my = Number(msg.my) || 0;
    const len = Math.hypot(mx, my);
    if (len > 1) { mx /= len; my /= len; }
    const next = {
      mx, my,
      attack: !!msg.attack, dodge: !!msg.dodge, block: !!msg.block, special: !!msg.special,
    };
    // Si llegan "pulsado" y "suelto" entre dos ticks, la pulsación no se pierde: se guarda un momento.
    for (const k of PRESS_KEYS) if (next[k] && !p.input[k]) p.buf[k] = COMBAT.inputBufferS;
    p.input = next;
  }

  // El jugador pulsa un elemento: se añade a su cola (máximo 2; si está llena, sale el más antiguo).
  addElement(token, el) {
    const p = this.players.get(token);
    if (!p || p.down || !ELEMENTS[el]) return;
    p.elements.push(el);
    while (p.elements.length > MAX_QUEUED_ELEMENTS) p.elements.shift();
    this.event('element', { id: p.id, el });
  }

  start() {
    if (this.state !== 'lobby') return;
    this.state = 'playing';
    this.paused = false;
    const from = STARTS[this.options.startAt] ?? STARTS[0];
    if (from.room > 0) {
      // Continuar a mitad: a la Hoguera anterior, sin intro, para comprar y gastar puntos antes de seguir.
      this.startKit = from;
      for (const p of this.players.values()) this.giveStartKit(p);
      this.resetRun(from.room);
      for (const p of this.players.values()) this.healAndPlace(p);
      this.event('start', {});
      return;
    }
    this.resetRun(0);
    // La primera vez, unos segundos de historia antes de la primera oleada.
    this.phaseTimer += STORY.introMaxS;
    this.inIntro = true;
    this.event('start', {});
    this.event('intro', {});
  }

  // La tele ha terminado de contar la intro o la frase de la sala (o se ha saltado):
  // la primera oleada llega enseguida.
  introDone() {
    if (!this.inIntro && !this.inTalk) return;
    this.inIntro = false;
    this.inTalk = false;
    this.phaseTimer = Math.min(this.phaseTimer, WAVE.afterTalkS);
  }

  // Enter en el PC: empieza desde el lobby, vuelve a él tras ganar y repite la sala tras perder.
  pressStart() {
    if (this.state === 'lobby') this.start();
    else if (this.state === 'victory') this.toLobby();
    else this.retry();
  }

  // Tras perder: se repite la sala actual con todos a tope de vida.
  retry() {
    if (this.state !== 'gameover') return;
    this.paused = false;
    const room = this.room;
    this.state = 'playing';
    this.resetRun(room);
    for (const p of this.players.values()) this.healAndPlace(p);
    this.event('start', {});
  }

  // Menú de pausa: repetir la sala actual desde el principio, todos curados (como al perder).
  restartRoom() {
    if (this.state !== 'playing') return;
    this.inIntro = false;
    this.inTalk = false;
    this.state = 'gameover';
    this.retry();
  }

  // Menú de pausa: volver al lobby. Los héroes siguen dentro y conservan nivel y mejoras.
  toLobby() {
    if (this.state === 'lobby') return;
    if (this.state === 'victory') this.options.startAt = 0;   // juego acabado: la próxima, desde el principio
    this.startKit = null;
    this.resetRun(0);
    this.state = 'lobby';
    this.paused = false;
    this.inIntro = false;
    this.inTalk = false;
    for (const p of this.players.values()) this.healAndPlace(p);
    this.event('lobby', {});
  }

  healAndPlace(p) {
    p.buffs = {}; p.chain = 0;
    p.down = false;
    p.hp = p.maxHp;
    p.reviveProgress = 0;
    p.invuln = COMBAT.respawnInvulnS;
    p.act = null;
    p.burn = 0; p.slow = 0;
    p.specialCd = 0; p.dash = null; p.shadow = 0; p.shadowStrike = false; p.waveXp = 0;
    Object.assign(p, this.spawnPointFor(p));
  }

  // ---------- Modo prueba ----------

  // Salta a una sala (0 = la primera) con todos curados en la entrada.
  jumpToRoom(room) {
    if (this.state === 'lobby') this.start();
    this.state = 'playing';
    this.paused = false;
    this.resetRun(room);
    for (const p of this.players.values()) this.healAndPlace(p);
    this.event('start', {});
    this.event('roomEnter', { room });
  }

  // Compañero manejado por el servidor (no se guarda en disco). null si no cabe.
  addBot() {
    const n = [...this.players.values()].filter((p) => p.bot).length + 1;
    const cls = BOT_CLASSES[(n - 1) % BOT_CLASSES.length];
    const p = this.addPlayer(`bot-${this.nextId}`, { name: `Bot ${n}`, cls });
    if (p) p.bot = true;
    return p;
  }

  removeBots() {
    let n = 0;
    for (const [token, p] of this.players) if (p.bot) { this.players.delete(token); n++; }
    return n;
  }

  event(k, data) { this.events.push({ k, ...data }); }

  difficulty() { return DIFFICULTIES[this.options.difficulty] ?? DIFFICULTIES.normal; }

  // Daño a un jugador. `from` es el punto de donde viene el golpe (para el bloqueo).
  damagePlayer(p, amount, from) {
    if (p.down || p.invuln > 0 || p.act === 'dodge' || p.dash) return false;
    if (p.shadow > 0 && this.phase !== 'finale') return false;   // en la sombra no le da nadie, tampoco las zonas de los jefes (en la última uva sí)
    if (this.options.god && !p.bot) return false;   // modo prueba: invencible
    if (hasShield(p)) { this.event('shielded', { id: p.id }); return false; }   // potenciador de escudo
    const foe = !from?.token;              // golpe de un enemigo (no de otro jugador)
    const cls = CLASSES[p.cls];
    // Los que pelean de cerca llevan armadura: reciben todos los golpes que a distancia ni llegan.
    // Contra otros jugadores (fuego amigo y la pelea por la uva) no cuenta.
    if (foe) amount *= this.difficulty().dmg * (1 - (cls.armor ?? 0));
    let blocked = false;
    // Escudo burbuja: para el golpe venga de donde venga, pero cada golpe gasta aguante.
    if (p.act === 'block') {
      const stopped = amount * COMBAT.blockReduction;
      amount -= stopped;
      blocked = true;
      p.stats.blocks++;
      this.event('block', { id: p.id });
      this.drainShield(p, stopped * COMBAT.shield.hitCost * (foe ? cls.shieldCost ?? 1 : 1));
    }
    p.hp = Math.max(0, p.hp - Math.round(amount));
    this.event('hurt', { id: p.id, amount: Math.round(amount) });
    // Poción de bolsillo (tienda): se bebe sola al bajar de POTION.below.
    if (p.hp > 0 && p.potions > 0 && p.hp < p.maxHp * POTION.below) {
      p.potions--;
      p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * SHOP_HEAL));
      this.event('potion', { id: p.id });
    }
    if (p.hp <= 0 && p.phoenix) {
      // Pluma de fénix (tienda): en vez de caer, se levanta solo con media vida. Una vez.
      p.phoenix = false;
      p.hp = Math.round(p.maxHp * 0.5);
      p.invuln = COMBAT.respawnInvulnS;
      this.event('phoenix', { id: p.id, name: p.name });
      return !blocked;
    }
    if (p.hp <= 0) {
      p.down = true;
      p.act = null;
      p.elements = [];
      p.reviveProgress = 0;
      p.stats.falls++;
      p.burn = 0; p.slow = 0;
      this.event('down', { id: p.id, name: p.name });
    }
    return !blocked;   // true si el golpe entró de verdad (para los estados)
  }

  // Quemado o lento por las bolas del mago elemental.
  applyPlayerStatus(p, element) {
    const st = PLAYER_STATUS[element];
    if (!st || p.down) return;
    if (st.burn) { p.burn = Math.max(p.burn, st.burn); p.burnDps = st.burnDps; p.burnTick = p.burnTick || 0; }
    if (st.slow) { p.slow = Math.max(p.slow, st.slow); p.slowFactor = st.slowFactor; }
  }

  // Cuenta atrás de los estados del jugador; el quemado hace daño cada medio segundo.
  updatePlayerStatus(p, dt) {
    if (p.slow > 0) p.slow = Math.max(0, p.slow - dt);
    if (p.shadow > 0 && this.phase !== 'finale') p.burn = 0;
    if (p.burn > 0) {
      p.burn = Math.max(0, p.burn - dt);
      p.burnTick += dt;
      if (p.burnTick >= 0.5) {
        p.burnTick -= 0.5;
        // Daño directo: ni el bloqueo ni la invulnerabilidad apagan el fuego.
        if (this.options.god && !p.bot) return;
        p.hp = Math.max(1, p.hp - Math.round(p.burnDps * 0.5));
        this.event('hurt', { id: p.id, amount: Math.round(p.burnDps * 0.5), dot: true });
      }
    }
  }

  // `pierce`: los combos elementales atraviesan el escudo del tanque.
  // `elements`: los del combo o la habilidad, para las debilidades de los jefes.
  damageEnemy(e, amount, attacker, { silent = false, pierce = false, elements = null } = {}) {
    if (e.hp <= 0 || e.state === 'spawn') return;
    if (e.ethereal) { if (!silent) this.event('ethereal', { id: e.id }); return; }   // fantasma etéreo: no se le puede dañar
    // Voladores: esquivan parte de los golpes (las áreas, la mitad de veces).
    const evade = ENEMIES[e.type].evade;
    if (evade && !silent && attacker && this.random() < (pierce ? evade / 2 : evade)) { this.event('miss', { id: e.id }); return; }
    if (elements && !silent) amount = Math.round(amount * this.elementFactor(e, elements));
    if (e.frozen > 0) amount = Math.round(amount * e.frozenBonus);   // congelado: recibe más
    const shield = ENEMIES[e.type].shield;
    // Escudo: si el golpe viene de frente y el tanque no está congelado ni aturdido, lo para.
    if (shield && attacker && !pierce && !silent && e.frozen <= 0 && e.stun <= 0) {
      const ang = Math.atan2(attacker.x - e.x, attacker.z - e.z);
      if (Math.abs(angleDiff(ang, e.r)) <= (shield.arcDeg * DEG) / 2) {
        amount = Math.max(1, Math.round(amount * (1 - shield.reduction)));
        this.event('shieldBlock', { id: e.id });
      }
    }
    e.hp -= amount;
    if (attacker) { attacker.stats.damage += amount; if (!silent) addChain(this, attacker); }
    // Jefe con varias formas (el jefazo): cuando se le acaba la vida, se transforma en la siguiente.
    const forms = e.bossDef?.forms;
    const next = forms?.[e.form ?? 0];
    if (next && e.hp <= 0) this.evolveBoss(e);
    // Fase 2 del jefe a mitad de vida.
    else if (e.bossDef && !forms && !e.enraged && e.hp > 0 && e.hp <= e.maxHp / 2) {
      e.enraged = true;
      e.abilityCd = Math.min(e.abilityCd, 1);
      this.event('bossPhase', { id: e.id, name: e.name, line: e.bossDef.phaseLine });
    }
    this.event('hit', { id: e.id, amount, dot: silent || undefined });
    // Empujón (los jefes no se mueven).
    if (attacker && !e.boss && !e.big && !silent) {
      const dx = e.x - attacker.x, dz = e.z - attacker.z, d = Math.hypot(dx, dz) || 1;
      this.moveWithin(e, (dx / d) * COMBAT.knockback, (dz / d) * COMBAT.knockback, ENEMIES[e.type].radius);
      if (e.state === 'windup') { e.state = 'recover'; e.timer = 0.3; } // golpear interrumpe
    }
    if (e.hp <= 0) {
      if (attacker) { attacker.stats.kills++; attacker.waveXp += Math.round((ENEMIES[e.type].xp ?? 0) * (e.big ? BIG_ENEMY.xp : 1)); }
      if (!e.boss && !ENEMIES[e.type].abilities) {
        this.fallen.push({ type: e.type, x: e.x, z: e.z });
        if (this.fallen.length > 12) this.fallen.shift();
      }
      e.cast = null;
      // Si muere el jefe, sus zonas desaparecen (y la mecha de un kamikaze se apaga).
      this.zones = this.zones.filter((z) => z.owner !== e.id || !(e.boss || z.follow));
      this.event('death', { id: e.id, x: e.x, z: e.z, boss: e.boss, by: e.boss ? attacker?.name : undefined });
      // Jefe derrotado: cámara lenta un momento (no en la pelea final).
      if (e.boss && this.phase !== 'finale') this.slowmo = SLOWMO.durationS;
      dropFromEnemy(this, e);
      if (e.boss && this.room === ROOMS.length - 1) this.fallWithBoss();
      // Limo grande: se parte en limos pequeños (no en la pelea final).
      const split = ENEMIES[e.type].split;
      if (split && this.phase !== 'finale') {
        for (let i = 0; i < split.count; i++) {
          const ang = (i / split.count) * Math.PI * 2 + this.random();
          this.spawnEnemy(split.into, { x: e.x + Math.sin(ang) * 0.7, z: e.z + Math.cos(ang) * 0.7 });
        }
      }
    }
  }

  // Al caer el jefazo final caen con él sus esbirros: ya habéis ganado y no se puede perder después.
  fallWithBoss() {
    this.won = true;
    this.spawnQueue = []; this.zones = []; this.projectiles = []; this.later = [];
    for (const o of this.enemies) {
      if (o.hp <= 0) continue;
      o.hp = 0; o.cast = null;
      this.event('death', { id: o.id, x: o.x, z: o.z, boss: false });
    }
  }

  // ---------- Bucle ----------

  // Pausa del anfitrión: solo durante la partida.
  setPaused(on) {
    this.paused = !!on && this.state === 'playing';
    this.event(this.paused ? 'paused' : 'resumed', {});
  }

  tick(dt) {
    if (this.paused && this.state === 'playing') return;   // todo congelado, también los relojes
    if (this.trance > 0 && this.state === 'playing') { this.updateTrance(dt); return; }
    // Cámara lenta: el reloj de verdad corre igual, pero el juego avanza más despacio.
    if (this.slowmo > 0) { this.slowmo = Math.max(0, this.slowmo - dt); dt *= SLOWMO.factor; }
    this.time += dt;
    this.updateConnections();
    // Los bots del modo prueba deciden su input aquí, como si fuera un móvil más.
    for (const p of this.players.values()) if (p.bot) p.input = botInput(this, p);
    if (this.state === 'lobby' || this.state === 'playing') this.updatePlayers(dt);
    if (this.state !== 'playing') return;
    this.updateWaves(dt);
    this.updateEnemies(dt);
    this.updateProjectiles(dt);
    this.updateShots(dt);
    this.updateZones(dt);
    this.updateLater();
    updateLoot(this, dt);
    if (this.state === 'playing' && !this.paused) updateTraps(this, dt);
    this.updateRoomTransition(dt);
    if (this.phase === 'finale') { this.updateFinale(dt); return; }
    // Todos caídos (y al menos uno conectado): fin de la partida.
    const active = this.activePlayers();
    if (!this.won && active.length && active.every((p) => p.down)) {
      this.grantWaveXp(false);   // lo de las muertes no se pierde
      this.state = 'gameover';
      this.event('gameover', {});
    }
  }

  // El jefazo se transforma: como una pausa que se acaba sola. Al terminar, todos se sueltan a la vez.
  updateTrance(dt) {
    this.trance = Math.max(0, this.trance - dt);
    for (const p of this.players.values()) {   // lo que se pulse mientras tanto no cuenta
      if (p.act !== 'block') { p.act = null; p.actTimer = 0; p.pendingHit = -1; }
      p.holdT = 0; p.prevInput = p.input;
      for (const k of PRESS_KEYS) p.buf[k] = 0;
      if (this.trance === 0) p.invuln = Math.max(p.invuln, TRANCE_INVULN_S);
    }
    if (this.trance === 0) this.event('tranceEnd', {});
  }

  updateConnections() {
    for (const [token, p] of this.players) {
      // Libera el hueco de quien lleva demasiado tiempo desconectado.
      if (!p.connected && this.time - p.disconnectedAt > RECONNECT_GRACE_S) {
        // Guardamos su progreso en memoria: si vuelve (aunque sea en modo prueba, que no
        // escribe en disco) recupera nivel, puntos, mejoras y monedas.
        this.retired.set(token, { cls: p.cls, prog: p.prog, wallet: p.wallet, bought: p.bought });
        this.players.delete(token);
      }
    }
  }

  updatePlayers(dt) {
    const fighting = this.state === 'playing';
    for (const p of this.players.values()) {
      p.invuln = Math.max(0, p.invuln - dt);
      p.attackCd = Math.max(0, p.attackCd - dt);
      p.dodgeCd = Math.max(0, p.dodgeCd - dt);
      p.specialCd = Math.max(0, p.specialCd - dt);
      p.shadow = Math.max(0, p.shadow - dt);
      const inp = p.input, prev = p.prevInput;   // prev: para detectar pulsaciones de los bots
      p.prevInput = inp;
      if (p.down || !p.connected) continue;
      if (fighting) this.updatePlayerStatus(p, dt);
      if (p.dash) {   // en plena Carga o tajos de la Sombra: va solo
        if (!p.down && fighting) { this.updateDash(p, dt); continue; }
        this.endDash(p);
        if (p.down) continue;
      }
      const cls = CLASSES[p.cls];
      const dir = stickToWorld(inp.mx, inp.my);
      const moving = dir.x || dir.z;
      // Pulsaciones (también las de los bots, que no pasan por applyInput).
      for (const k of PRESS_KEYS) if (inp[k] && !prev[k]) p.buf[k] = COMBAT.inputBufferS;

      // Ataque cargado: mantener Atacar carga; al soltar con la carga completa sale el golpe fuerte.
      if (inp.attack) p.holdT += dt;
      else {
        if (p.holdT >= CHARGED.holdS && fighting && p.act !== 'dodge') {
          p.r = this.aimFor(p, cls, dir, moving);
          this.castCharged(p);
        }
        p.holdT = 0;
      }
      const charging = p.holdT >= CHARGED.startS;

      // Acciones nuevas. En el lobby también, para practicar. Cada toque de Atacar es un golpe.
      if (p.buf.dodge > 0 && p.dodgeCd <= 0 && p.act !== 'dodge') {
        p.buf.dodge = 0;
        p.act = 'dodge';
        p.actTimer = COMBAT.dodgeTime;
        p.dodgeCd = COMBAT.dodgeCd * p.mult.cooldown;
        if (moving) p.r = Math.atan2(dir.x, dir.z);
        p.stats.dodges++;
        this.event('dodge', { id: p.id });
      } else if (p.buf.attack > 0 && p.attackCd <= 0 && p.act !== 'dodge' && !charging) {
        p.buf.attack = 0;
        p.r = this.aimFor(p, cls, dir, moving);
        p.act = 'attack';
        p.actTimer = cls.attackCd;
        p.attackCd = cls.attackCd * p.mult.cooldown;
        p.pendingHit = COMBAT.attackHitDelay;
        // La espada sale imbuida con la cola de elementos, que se vacía.
        p.pendingCombo = p.elements.length ? comboKey(p.elements) : null;
        // Combo bloqueado: sale solo el primer elemento (hay que desbloquearlo con puntos).
        if (p.pendingCombo && !comboUnlocked(p.prog, p.pendingCombo)) {
          this.event('comboLocked', { id: p.id, combo: p.pendingCombo });
          p.pendingCombo = p.elements[0];
        }
        p.elements = [];
        this.event('attack', { id: p.id, combo: p.pendingCombo });
      }

      // Habilidad especial de la clase.
      if (p.buf.special > 0 && p.specialCd <= 0 && p.act !== 'dodge' && fighting) {
        p.buf.special = 0;
        p.r = this.aimFor(p, cls, dir, moving);
        this.castSpecial(p);
        if (p.dash) continue;   // desde aquí lo lleva updateDash
      }

      // Bloquear: mientras se mantiene, si no estás haciendo otra cosa y el escudo no está roto.
      // Mantenerlo gasta aguante; soltarlo lo recarga (tras un instante).
      const S = COMBAT.shield;
      if (p.shieldBroken > 0) p.shieldBroken = Math.max(0, p.shieldBroken - dt);
      const canBlock = inp.block && p.shieldBroken <= 0 && p.shield > 0;
      if (p.act !== 'dodge' && p.act !== 'attack') p.act = canBlock ? 'block' : null;
      if (p.act === 'block') {
        p.shieldIdle = 0;
        this.drainShield(p, S.drainPerS * dt);
      } else if (p.shieldBroken <= 0) {
        p.shieldIdle += dt;
        if (p.shieldIdle >= S.regenDelayS) p.shield = Math.min(S.max, p.shield + S.regenPerS * dt);
      }

      for (const k of PRESS_KEYS) p.buf[k] = Math.max(0, p.buf[k] - dt);

      // Golpe: cuenta un instante después de pulsar.
      if (p.pendingHit >= 0) {
        p.pendingHit -= dt;
        if (p.pendingHit < 0 && fighting) this.resolvePlayerHit(p, cls);
      }

      // Movimiento
      let speed = PLAYER.speed * p.mult.speed * buffSpeed(p) * (p.slow > 0 ? 1 - p.slowFactor : 1), mdx = dir.x, mdz = dir.z;
      if (p.act === 'dodge') {
        speed = COMBAT.dodgeSpeed;
        mdx = Math.sin(p.r); mdz = Math.cos(p.r);
      } else if (p.act === 'attack') speed *= COMBAT.attackMoveFactor;
      else if (p.act === 'block') speed *= COMBAT.blockMoveFactor;
      if (charging) speed *= CHARGED.moveFactor;
      let vx = mdx * speed, vz = mdz * speed;
      // Suelo de hielo: la velocidad cambia poco a poco, así que se resbala (esquivar no).
      const grip = fighting && this.roomEventDef?.grip;
      if (grip && p.act !== 'dodge') {
        const k = Math.min(1, grip * dt);
        p.vx = (p.vx ?? 0) + (vx - (p.vx ?? 0)) * k;
        p.vz = (p.vz ?? 0) + (vz - (p.vz ?? 0)) * k;
        vx = p.vx; vz = p.vz;
      } else { p.vx = vx; p.vz = vz; }
      if (Math.abs(vx) + Math.abs(vz) > 0.01) {
        this.moveWithin(p, vx * dt, vz * dt, PLAYER.radius);
        if (p.act !== 'dodge' && moving) p.r = Math.atan2(dir.x, dir.z);
      }

      if (p.act === 'dodge' || p.act === 'attack') {
        p.actTimer -= dt;
        if (p.actTimer <= 0) p.act = null;
      }
    }
    if (fighting) this.updateRevives(dt);
  }

  // Ayuda a apuntar (en el móvil cuesta): al atacar te giras hacia el esqueleto más cercano a tu
  // alcance; si mueves el joystick, solo hacia uno que esté más o menos hacia ese lado.
  aimFor(p, cls, dir, moving) {
    const want = moving ? Math.atan2(dir.x, dir.z) : p.r;
    // Blancos: los esqueletos y, en la pelea por la última uva, también los demás jugadores
    // (sin esto la maga y el arquero disparaban al aire contra otro jugador).
    const alive = this.enemies.filter((e) => e.hp > 0 && e.state !== 'spawn')
      .map((e) => ({ x: e.x, z: e.z, radius: ENEMIES[e.type].radius }));
    if (this.phase === 'finale') {
      for (const o of this.players.values()) {
        if (o !== p && !o.down && o.connected) alive.push({ x: o.x, z: o.z, radius: PLAYER.radius });
      }
    }
    // Si ya hay alguien delante a tiro, no se toca la dirección.
    if (alive.some((e) => inArc(p.x, p.z, want, e.x, e.z, cls.range + e.radius, COMBAT.attackArcDeg))) return want;
    let best = null, bestD = Infinity;
    for (const e of alive) {
      const dx = e.x - p.x, dz = e.z - p.z, d = Math.hypot(dx, dz);
      if (d > cls.range + e.radius + COMBAT.aimAssistExtra || d >= bestD) continue;
      if (moving && Math.abs(angleDiff(Math.atan2(dx, dz), want)) > (COMBAT.aimAssistDeg * DEG) / 2) continue;
      best = e; bestD = d;
    }
    return best ? Math.atan2(best.x - p.x, best.z - p.z) : want;
  }

  resolvePlayerHit(p, cls) {
    const comboKeyUsed = p.pendingCombo;
    const combo = p.pendingCombo ? getCombo(p.pendingCombo.split('+')) : null;
    p.pendingCombo = null;
    const hits = [];
    let damage = Math.round(cls.damage * p.mult.damage * buffDamage(p));
    // Golpe desde la sombra del pícaro: daño multiplicado y se acaba la sombra.
    if (p.shadowStrike) {
      const sp = specialStats(p.cls, specialLevel(p.prog));
      damage = Math.round(damage * (sp?.strikeMultiplier ?? 2));
      // Nivel 5 (Danza de sombras): el golpe de sombra alcanza a todos los de alrededor.
      if (sp?.strikeRadius) {
        for (const e of this.enemies.filter((e) => e.hp > 0 && e.state !== 'spawn'
          && Math.hypot(e.x - p.x, e.z - p.z) <= sp.strikeRadius + ENEMIES[e.type].radius)) {
          this.damageEnemy(e, damage, p, { pierce: true });
        }
        this.event('special', { id: p.id, kind: 'shadowBurst', x: +p.x.toFixed(2), z: +p.z.toFixed(2), radius: sp.strikeRadius });
      }
      p.shadowStrike = false;
      // Al pegar se delata, pero no al instante: le queda `escapeS` para apartarse (quien machaca Atacar
      // gastaba la sombra nada más volver y se quedaba vendido al lado del jefe).
      p.shadow = Math.min(p.shadow, sp?.escapeS ?? 0);
    }
    if (cls.attack === 'fireball' || cls.attack === 'arrow') {
      // A distancia: sale un disparo hacia donde mira (el apuntado automático ya lo ha girado).
      this.shots.push({
        id: this.nextId++, owner: p, kind: cls.attack, x: p.x + Math.sin(p.r) * 0.6, z: p.z + Math.cos(p.r) * 0.6,
        vx: Math.sin(p.r) * cls.shotSpeed, vz: Math.cos(p.r) * cls.shotSpeed, ttl: cls.range / cls.shotSpeed,
        damage, pierce: cls.pierce ?? 0, hit: new Set(),
      });
      this.event('shoot', { id: p.id, kind: cls.attack });
      return;
    }
    for (const e of this.enemies) {
      if (e.hp > 0 && inArc(p.x, p.z, p.r, e.x, e.z, cls.range + ENEMIES[e.type].radius, cls.arcDeg ?? COMBAT.attackArcDeg)) {
        hits.push(e);
        this.damageEnemy(e, damage, p);
      }
    }
    breakInArc(this, p, cls.range, inArc);
    if (combo) this.castCombo(p, combo, hits, comboKeyUsed);
    const finale = this.phase === 'finale';
    if (this.options.friendlyFire || finale) {
      for (const o of this.players.values()) {
        if (o === p || o.down || !o.connected) continue;
        if (inArc(p.x, p.z, p.r, o.x, o.z, cls.range + PLAYER.radius, cls.arcDeg ?? COMBAT.attackArcDeg)) {
          const amount = damage * (finale ? FINALE.damageFactor : COMBAT.friendlyFireFactor);
          p.stats.friendlyFire += amount;
          this.damagePlayer(o, amount, p);
        }
      }
    }
  }

  // ---------- Combos elementales ----------

  castCombo(p, c, hits, key = '') {
    const elements = key.split('+');
    const fx = Math.sin(p.r), fz = Math.cos(p.r);
    const alive = () => this.enemies.filter((e) => e.hp > 0 && e.state !== 'spawn');
    const ev = { id: p.id, effect: c.effect, name: c.name, x: +p.x.toFixed(2), z: +p.z.toFixed(2), r: +p.r.toFixed(2) };
    const dmg = Math.round(c.damage * p.mult.damage * buffDamage(p));   // las mejoras y la furia también cuentan
    const hitAll = (targets, extra) => { for (const e of targets) { this.damageEnemy(e, dmg, p, { pierce: true, elements }); extra?.(e); } };
    // Las áreas también pueden dar a los aliados si el anfitrión activó el fuego amigo.
    const hitFriends = (test) => {
      if (!this.options.friendlyFire) return;
      for (const o of this.players.values()) {
        if (o !== p && !o.down && o.connected && test(o)) {
          const amount = dmg * COMBAT.friendlyFireFactor;
          p.stats.friendlyFire += amount;
          this.damagePlayer(o, amount, p);
        }
      }
    };
    p.stats.combos = (p.stats.combos ?? 0) + 1;

    switch (c.effect) {
      case 'burn':
        hitAll(hits, (e) => { e.burn = Math.max(e.burn, c.duration); e.burnDps = Math.max(e.burnDps, c.dps); e.burnBy = p; });
        break;
      case 'slow':
        hitAll(hits, (e) => this.applySlow(e, c.slow, c.duration));
        break;
      case 'knockback':
        hitAll(hits, (e) => { this.push(e, p, c.force); e.stun = Math.max(e.stun, e.boss ? c.stun / 3 : c.stun); });
        break;
      case 'freeze':
        hitAll(hits, (e) => { e.frozen = e.boss ? c.duration / 2 : c.duration; e.frozenBonus = c.frozenBonus; });
        break;
      case 'chain': {
        // Del primer golpeado salta al esqueleto más cercano, y así `jumps` veces.
        const links = [];
        let from = hits[0];
        const done = new Set(hits);
        hitAll(hits);
        for (let j = 0; from && j < c.jumps; j++) {
          const next = alive().filter((e) => !done.has(e) && Math.hypot(e.x - from.x, e.z - from.z) <= c.range)
            .sort((a, b) => Math.hypot(a.x - from.x, a.z - from.z) - Math.hypot(b.x - from.x, b.z - from.z))[0];
          if (!next) break;
          links.push([+from.x.toFixed(2), +from.z.toFixed(2), +next.x.toFixed(2), +next.z.toFixed(2)]);
          done.add(next);
          this.damageEnemy(next, Math.round(dmg * 0.8), p, { pierce: true, elements });
          from = next;
        }
        ev.links = links;
        break;
      }
      case 'blind':
      case 'explosion': {
        const cx = p.x + fx * 2, cz = p.z + fz * 2;
        const inside = (o) => Math.hypot(o.x - cx, o.z - cz) <= c.radius;
        hitAll(alive().filter(inside), c.effect === 'blind' ? (e) => { e.blind = Math.max(e.blind, c.duration); } : null);
        hitFriends(inside);
        Object.assign(ev, { cx: +cx.toFixed(2), cz: +cz.toFixed(2), radius: c.radius, duration: c.duration ?? 0 });
        break;
      }
      case 'lava_wave':
      case 'ice_spikes': {
        const inside = (o) => inLine(p.x, p.z, p.r, o.x, o.z, c.length, c.width);
        hitAll(alive().filter(inside), (e) => {
          if (c.effect === 'lava_wave') { e.burn = Math.max(e.burn, c.duration); e.burnDps = Math.max(e.burnDps, c.dps); e.burnBy = p; }
          else this.applySlow(e, c.slow, c.duration);
        });
        hitFriends(inside);
        Object.assign(ev, { length: c.length, width: c.width });
        break;
      }
      case 'shockwave': {
        const inside = (o) => Math.hypot(o.x - p.x, o.z - p.z) <= c.radius;
        hitAll(alive().filter(inside), (e) => this.push(e, p, c.force));
        hitFriends(inside);
        ev.radius = c.radius;
        break;
      }
    }
    this.event('combo', ev);
  }

  // ---------- Habilidad especial (botón Especial) ----------

  castSpecial(p) {
    const sp = specialStats(p.cls, specialLevel(p.prog));
    if (!sp) return;
    p.specialCd = sp.cooldown * p.mult.special;
    const dmg = Math.round((sp.damage ?? 0) * p.mult.damage);
    const fx = Math.sin(p.r), fz = Math.cos(p.r);
    const alive = () => this.enemies.filter((e) => e.hp > 0 && e.state !== 'spawn');
    const near = (cx, cz, r) => alive().filter((e) => Math.hypot(e.x - cx, e.z - cz) <= r + ENEMIES[e.type].radius);
    const ev = { id: p.id, kind: sp.kind, name: sp.name, level: sp.level, x: +p.x.toFixed(2), z: +p.z.toFixed(2), r: +p.r.toFixed(2) };
    // Un meteoro en (cx, cz): daño en círculo y quemadura.
    const meteor = (cx, cz, radius, damage) => {
      for (const e of near(cx, cz, radius)) {
        this.damageEnemy(e, damage, p, { pierce: true, elements: ['fire'] });
        e.burn = Math.max(e.burn, sp.burn); e.burnDps = Math.max(e.burnDps, sp.burnDps); e.burnBy = p;
      }
    };
    // Una lluvia de flechas en (cx, cz): daño y ralentiza.
    const rain = (cx, cz) => {
      for (const e of near(cx, cz, sp.radius)) {
        this.damageEnemy(e, dmg, p, { pierce: true });
        e.slow = Math.max(e.slow ?? 0, sp.slow); e.slowFactor = sp.slowFactor;
      }
    };
    // Una vuelta del torbellino alrededor de (x, z).
    const spin = (x, z) => {
      for (const e of near(x, z, sp.radius)) { this.damageEnemy(e, dmg, p, { pierce: true }); this.push(e, p, sp.force); }
    };
    switch (sp.kind) {
      case 'charge':
        // El avance, los golpes y el porrazo final van tick a tick en updateDash.
        this.startDash(p, { kind: 'charge', sp, dmg: Math.round(dmg * buffDamage(p)), left: sp.length, hit: new Set() });
        break;
      case 'whirlwind': {
        spin(p.x, p.z);
        ev.radius = sp.radius;
        // Nivel 5: más vueltas seguidas, siguiendo al bárbaro.
        for (let i = 1; i < (sp.pulses ?? 1); i++) {
          this.later.push({ at: this.time + i * sp.pulseS, run: () => {
            if (p.down) return;
            spin(p.x, p.z);
            this.event('special', { id: p.id, kind: 'whirlwind', x: +p.x.toFixed(2), z: +p.z.toFixed(2), radius: sp.radius, level: sp.level });
          } });
        }
        break;
      }
      case 'meteor': {
        const cx = p.x + fx * sp.distance, cz = p.z + fz * sp.distance;
        meteor(cx, cz, sp.radius, dmg);
        Object.assign(ev, { cx: +cx.toFixed(2), cz: +cz.toFixed(2), radius: sp.radius });
        // Nivel 5: después del grande, una lluvia de meteoros pequeños por la zona de delante.
        for (let i = 0; i < (sp.meteors ?? 0); i++) {
          const a = this.random() * Math.PI * 2, d = Math.sqrt(this.random()) * sp.area;
          const mx = cx + Math.cos(a) * d, mz = cz + Math.sin(a) * d, r = +(sp.radius * 0.6).toFixed(2);
          this.later.push({ at: this.time + 0.3 + i * sp.stepS, run: () => {
            meteor(mx, mz, r, Math.round(dmg * sp.meteorDamage));
            this.event('special', { id: p.id, kind: 'meteor', small: true, cx: +mx.toFixed(2), cz: +mz.toFixed(2), radius: r });
          } });
        }
        break;
      }
      case 'rain': {
        // Lluvia de flechas del arquero: cae delante, daña y ralentiza.
        const cx = p.x + fx * sp.distance, cz = p.z + fz * sp.distance;
        rain(cx, cz);
        Object.assign(ev, { cx: +cx.toFixed(2), cz: +cz.toFixed(2), radius: sp.radius });
        // Nivel 5: más lluvias, cada una un poco más adelante.
        for (let i = 1; i < (sp.volleys ?? 1); i++) {
          const x = cx + fx * sp.step * i, z = cz + fz * sp.step * i;
          this.later.push({ at: this.time + i * sp.volleyS, run: () => {
            rain(x, z);
            this.event('special', { id: p.id, kind: 'rain', cx: +x.toFixed(2), cz: +z.toFixed(2), radius: sp.radius });
          } });
        }
        break;
      }
      case 'shadow':
        p.shadow = sp.duration;
        p.shadowStrike = true;
        p.burn = 0;   // al desaparecer se apaga el fuego: escondido no le hace daño nada
        // Con alguien cerca, primero los tajos (updateDash); si no hay nadie, solo se esconde.
        if (near(p.x, p.z, sp.reach).length) {
          this.startDash(p, { kind: 'cuts', sp, dmg: Math.round(dmg * buffDamage(p)), left: sp.cuts, wait: 0, home: { x: p.x, z: p.z }, hit: new Map() });
          ev.s = +(sp.cuts * sp.cutS).toFixed(2);   // cuánto duran los tajos (la tele se oscurece ese rato)
        }
        // Los que lo tenían fichado pierden el golpe que preparaban.
        for (const e of alive()) if (e.state === 'windup') { e.state = 'recover'; e.timer = 0.3; }
        break;
    }
    this.event('special', ev);
  }

  // ---------- Especiales con movimiento: Carga (caballero) y tajos de la Sombra (pícaro) ----------
  // Mientras dura `p.dash` el jugador no se controla y no le pueden dar (ver damagePlayer).
  startDash(p, dash) {
    p.dash = dash;
    p.act = 'dash';
    p.pendingHit = -1;
  }

  endDash(p) {
    p.dash = null;
    if (p.act === 'dash') p.act = null;
  }

  updateDash(p, dt) {
    if (p.dash.kind === 'charge') this.dashCharge(p, p.dash, dt);
    else this.dashCuts(p, p.dash, dt);
  }

  // Carga: avanza a pasos cortos (para no atravesar paredes) llevándose a los enemigos por delante.
  dashCharge(p, d, dt) {
    const { sp } = d, fx = Math.sin(p.r), fz = Math.cos(p.r);
    let move = Math.min(d.left, sp.speed * dt), stop = false;
    while (move > 1e-6 && !stop) {
      const step = Math.min(0.3, move);
      move -= step; d.left -= step;
      // Las cajas y barriles que pilla saltan por los aires.
      breakInArc(this, p, sp.width / 2, (x, z, r, tx, tz, range) => Math.hypot(tx - x, tz - z) <= range);
      const x0 = p.x, z0 = p.z;
      this.moveWithin(p, fx * step, fz * step, PLAYER.radius);
      if ((p.x - x0) * fx + (p.z - z0) * fz < step * 0.3) stop = true;   // pared
      for (const e of [...this.enemies]) {
        if (e.hp <= 0 || e.state === 'spawn') continue;
        if (Math.hypot(e.x - p.x - fx * 0.5, e.z - p.z - fz * 0.5) > sp.width / 2 + ENEMIES[e.type].radius) continue;
        if (!d.hit.has(e)) {
          d.hit.add(e);
          this.damageEnemy(e, d.dmg, p, { pierce: true });
          if (p.dash !== d) return;   // el golpe ha cambiado la escena (el jefazo se transforma)
          e.stun = Math.max(e.stun, e.boss ? sp.stun / 3 : sp.stun);
          if (e.boss) stop = true;    // contra un jefe se frena en seco: ahí mismo cae el porrazo
        }
        if (!e.boss && !e.big && e.hp > 0) this.moveWithin(e, fx * step, fz * step, ENEMIES[e.type].radius);
      }
    }
    if (!stop && d.left > 1e-6) return;
    // Frenazo: porrazo en el suelo que vuelve a dar a todos los de alrededor y los lanza.
    this.endDash(p);
    const x = p.x + fx * 0.6, z = p.z + fz * 0.6;
    for (const e of [...this.enemies]) {
      if (e.hp <= 0 || e.state === 'spawn' || Math.hypot(e.x - x, e.z - z) > sp.shockR + ENEMIES[e.type].radius) continue;
      this.damageEnemy(e, Math.round(d.dmg * sp.shockDamage), p, { pierce: true });
      e.stun = Math.max(e.stun, e.boss ? sp.stun / 3 : sp.stun);
      this.push(e, { x, z }, 3);
    }
    this.event('special', { id: p.id, kind: 'shockwave', x: +x.toFixed(2), z: +z.toFixed(2), radius: sp.shockR });
  }

  // Sombra: cada `cutS` aparece junto a un enemigo y le da un tajo. Reparte entre todos los que
  // haya a su alcance y, si quedan menos que tajos, repite (contra un jefe se los lleva todos él).
  dashCuts(p, d, dt) {
    const { sp, home } = d;
    d.wait -= dt;
    while (d.wait <= 1e-6) {
      const near = this.enemies.filter((e) => e.hp > 0 && e.state !== 'spawn' && !e.ethereal
        && Math.hypot(e.x - home.x, e.z - home.z) <= sp.reach + ENEMIES[e.type].radius);
      const times = (e) => d.hit.get(e) ?? 0, dist = (e) => Math.hypot(e.x - p.x, e.z - p.z);
      const e = d.left > 0 && near.sort((a, b) => times(a) - times(b) || dist(a) - dist(b))[0];
      if (!e) {
        // Se acabó: vuelve a donde estaba, escondido y con el golpe de sombra preparado.
        const x1 = p.x, z1 = p.z;
        this.moveWithin(p, home.x - p.x, home.z - p.z, PLAYER.radius);
        this.endDash(p);
        p.shadow = sp.duration;
        this.event('special', { id: p.id, kind: 'cutEnd', x1: +x1.toFixed(2), z1: +z1.toFixed(2), x: +p.x.toFixed(2), z: +p.z.toFixed(2) });
        return;
      }
      d.left--; d.wait += sp.cutS;
      d.hit.set(e, times(e) + 1);
      // Pasa de lado a lado: aparece detrás de él según venía (si repite, cada vez por un sitio).
      const x1 = p.x, z1 = p.z, gap = ENEMIES[e.type].radius + 0.7;
      const a = Math.atan2(e.x - x1, e.z - z1) + (times(e) > 1 ? 0.7 : 0);
      this.moveWithin(p, e.x + Math.sin(a) * gap - p.x, e.z + Math.cos(a) * gap - p.z, PLAYER.radius);
      p.r = Math.atan2(e.x - p.x, e.z - p.z);
      this.event('special', { id: p.id, kind: 'cut', x1: +x1.toFixed(2), z1: +z1.toFixed(2), x: +p.x.toFixed(2), z: +p.z.toFixed(2),
        tx: +e.x.toFixed(2), tz: +e.z.toFixed(2), boss: e.boss || undefined });
      this.damageEnemy(e, d.dmg, p, { pierce: true });
      if (p.dash !== d) return;
    }
  }

  // Golpes retrasados de las especiales de nivel 5.
  updateLater() {
    if (!this.later?.length) return;
    const due = this.later.filter((l) => l.at <= this.time);
    this.later = this.later.filter((l) => l.at > this.time);
    for (const l of due) l.run();
  }

  applySlow(e, factor, duration) {
    e.slow = Math.max(e.slow, duration);
    e.slowFactor = Math.max(e.slowFactor, factor);
  }

  // Empuja a un esqueleto lejos de `from` (los jefes no se mueven).
  // ---------- Ataque cargado (mantener Atacar) ----------
  castCharged(p) {
    const c = chargedStats(p.cls, p.prog.level);
    if (!c) return;
    const dmg = Math.round(c.damage * p.mult.damage * buffDamage(p));
    const fx = Math.sin(p.r), fz = Math.cos(p.r);
    const alive = this.enemies.filter((e) => e.hp > 0 && e.state !== 'spawn');
    const ev = { id: p.id, kind: c.kind, name: c.name, x: +p.x.toFixed(2), z: +p.z.toFixed(2), r: +p.r.toFixed(2), radius: c.radius };
    // Área redonda: esqueletos, cajas y (en la pelea por la uva o con fuego amigo) jugadores.
    const circle = (cx, cz, radius, extra) => {
      for (const e of alive) {
        if (Math.hypot(e.x - cx, e.z - cz) > radius + ENEMIES[e.type].radius) continue;
        this.damageEnemy(e, dmg, p, { pierce: true });
        extra?.(e);
      }
      breakInArc(this, { x: cx, z: cz, r: 0 }, radius, (x, z, r, tx, tz, range) => Math.hypot(tx - x, tz - z) <= range);
      this.hitPlayersInCircle(p, cx, cz, radius, dmg);
    };
    switch (c.kind) {
      case 'spin':
        circle(p.x, p.z, c.radius, (e) => this.push(e, p, c.force));
        break;
      case 'slam': {
        const cx = p.x + fx * c.distance, cz = p.z + fz * c.distance;
        circle(cx, cz, c.radius, (e) => { e.stun = Math.max(e.stun, e.boss ? c.stun / 3 : c.stun); });
        Object.assign(ev, { cx: +cx.toFixed(2), cz: +cz.toFixed(2) });
        break;
      }
      case 'bigFireball':
        this.shots.push({
          id: this.nextId++, owner: p, kind: 'fireball', big: true, x: p.x + fx * 0.6, z: p.z + fz * 0.6,
          vx: fx * c.speed, vz: fz * c.speed, ttl: c.range / c.speed, damage: dmg, blastR: c.radius,
          burn: c.burn, burnDps: c.burnDps, pierce: 0, hit: new Set(),
        });
        break;
      case 'knives':
        // Dagas en círculo alrededor del pícaro.
        for (let i = 0; i < c.arrows; i++) {
          const a = p.r + (i / c.arrows) * Math.PI * 2;
          this.shots.push({
            id: this.nextId++, owner: p, kind: 'arrow', x: p.x + Math.sin(a) * 0.5, z: p.z + Math.cos(a) * 0.5,
            vx: Math.sin(a) * c.speed, vz: Math.cos(a) * c.speed, ttl: c.range / c.speed, damage: dmg, pierce: c.pierce, hit: new Set(),
          });
        }
        break;
      case 'volley': {
        // Abanico de flechas: cada una atraviesa a varios esqueletos.
        const cls = CLASSES[p.cls];
        for (let i = 0; i < c.arrows; i++) {
          const a = p.r + ((i / (c.arrows - 1) - 0.5) * c.spreadDeg) * DEG;
          this.shots.push({
            id: this.nextId++, owner: p, kind: 'arrow', x: p.x + Math.sin(a) * 0.6, z: p.z + Math.cos(a) * 0.6,
            vx: Math.sin(a) * cls.shotSpeed, vz: Math.cos(a) * cls.shotSpeed, ttl: cls.range / cls.shotSpeed,
            damage: dmg, pierce: c.pierce, hit: new Set(),
          });
        }
        break;
      }
    }
    p.act = 'attack';
    p.actTimer = CLASSES[p.cls].attackCd;
    this.event('charged', ev);
  }

  // Daño en círculo a otros jugadores: solo en la pelea por la uva o con fuego amigo.
  hitPlayersInCircle(p, cx, cz, radius, dmg) {
    const finale = this.phase === 'finale';
    if (!finale && !this.options.friendlyFire) return;
    for (const o of this.players.values()) {
      if (o === p || o.down || !o.connected || Math.hypot(o.x - cx, o.z - cz) > radius + PLAYER.radius) continue;
      const amount = dmg * (finale ? FINALE.damageFactor : COMBAT.friendlyFireFactor);
      p.stats.friendlyFire += amount;
      this.damagePlayer(o, amount, p);
    }
  }

  push(e, from, force) {
    if (e.boss || e.big || e.hp <= 0) return;
    const dx = e.x - from.x, dz = e.z - from.z, d = Math.hypot(dx, dz) || 1;
    this.moveWithin(e, (dx / d) * force * 0.5, (dz / d) * force * 0.5, ENEMIES[e.type].radius);
    if (e.state === 'windup') { e.state = 'recover'; e.timer = 0.3; }
  }

  // Quemadura, lentitud, congelación… cuentan hacia atrás cada tick.
  updateStatus(e, dt) {
    if (e.burn > 0) {
      e.burn -= dt;
      e.burnAcc = (e.burnAcc ?? 0) + e.burnDps * dt;
      if (e.burnAcc >= 1) {
        const dmg = Math.floor(e.burnAcc);
        e.burnAcc -= dmg;
        this.damageEnemy(e, dmg, e.burnBy, { silent: true });
      }
      if (e.burn <= 0) e.burnDps = 0;
    }
    if (e.slow > 0 && (e.slow -= dt) <= 0) e.slowFactor = 0;
    if (e.stun > 0) e.stun -= dt;
    if (e.frozen > 0 && (e.frozen -= dt) <= 0) e.frozenBonus = 1;
    if (e.blind > 0) e.blind -= dt;
  }

  // Un aliado vivo al lado de un caído lo va levantando.
  updateRevives(dt) {
    if (this.phase === 'finale') return;   // en la pelea por la uva no se levanta a nadie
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
        this.grantWaveXp();
        this.event('waveCleared', { wave: this.currentWave.wave });
      } else if (this.room + 1 < ROOMS.length) {
        this.phase = 'cleared';
        this.doorOpen = true;
        this.projectiles = [];
        this.zones = [];
        // Los caídos se levantan al limpiar la sala, para que nadie se quede atrás.
        for (const p of this.players.values()) if (p.down) { p.down = false; p.hp = Math.round(p.maxHp * COMBAT.reviveHpFactor); }
        // Respiro: todos recuperan un poco de vida al limpiar la sala.
        for (const p of this.players.values()) if (!p.down) p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * LOOT.roomClearHeal));
        this.grantWaveXp();
        this.event('roomCleared', { room: this.room });
      } else {
        if (this.slowmo > 0) return;   // primero se ve entero el golpe final al jefazo
        this.grantWaveXp();
        if (this.activePlayers().length >= FINALE.minPlayers) this.startFinale();
        else { this.state = 'victory'; this.event('victory', {}); }
      }
    }
  }

  // ---------- La última uva: todos contra todos ----------
  startFinale() {
    this.phase = 'finale';
    this.finaleTimer = FINALE.durationS;
    this.pickups = [];
    this.shots = [];
    this.grapeWinner = null;
    // Todos curados, en corro en el centro de la sala y con un instante para prepararse.
    const ps = this.activePlayers();
    ps.forEach((p, i) => {
      const a = (i / ps.length) * Math.PI * 2;
      Object.assign(p, { down: false, hp: p.maxHp, reviveProgress: 0, invuln: FINALE.startInvulnS, buffs: {},
        x: Math.sin(a) * 3.5, z: this.roomZ + Math.cos(a) * 3.5, r: a + Math.PI });
    });
    this.trance = FINALE.introS;   // todos quietos mientras sale el cartel; al acabar se sueltan a la vez
    this.event('finale', { s: FINALE.durationS, intro: FINALE.introS });
  }

  updateFinale(dt) {
    this.finaleTimer -= dt;
    const alive = this.activePlayers().filter((p) => !p.down);
    if (alive.length > 1 && this.finaleTimer > 0) return;
    // Último en pie, o el que más vida conserve si se acaba el tiempo (o caen los últimos a la vez).
    const pool = alive.length ? alive : this.activePlayers();
    const winner = [...pool].sort((a, b) => b.hp / b.maxHp - a.hp / a.maxHp)[0];
    this.grapeWinner = winner?.name ?? null;
    if (winner) winner.stats.grape = 1;
    this.state = 'victory';
    this.event('grapeWin', { id: winner?.id, name: this.grapeWinner });
    this.event('victory', {});
  }

  // Con la reja abierta, cuando todos los vivos han llegado a la sala siguiente, cambia de sala.
  // A quien se queda atrás (móvil encendido en la mesa) se le espera un rato y luego aparece con el grupo.
  updateRoomTransition(dt) {
    if (!this.doorOpen) { this.stragglerT = 0; return; }
    const nextZ = roomCenterZ(this.room + 1);
    const edge = nextZ + roomDims(this.room + 1).depth / 2 - PLAYER.radius - 0.5;
    const alive = this.alivePlayers();
    const crossed = alive.filter((p) => p.z <= edge).length;
    if (!crossed) { this.stragglerT = 0; return; }
    if (crossed < alive.length) {
      const most = crossed * 2 >= alive.length && this.roomDef?.kind !== 'camp';
      this.stragglerT += dt;
      if (this.stragglerT < (most ? STRAGGLER.mostS : STRAGGLER.fewS)) return;
    }
    this.stragglerT = 0;
    this.room++;
    this.doorOpen = false;
    this.waveIdx = -1;
    this.phase = 'intermission';
    this.phaseTimer = WAVE.intermissionS;
    this.pickups = [];
    spawnBreakables(this);
    spawnTraps(this);
    this.pickRoomEvent();
    // Desconectados y rezagados aparecen en la entrada de la sala nueva.
    for (const p of this.players.values()) {
      if (p.z > edge + 0.5) Object.assign(p, this.spawnPointFor(p));
    }
    this.event('roomEnter', { room: this.room, roomEvent: this.roomEvent });
    if (this.roomDef?.kind === 'camp') this.enterCamp();
    // Mientras el narrador presenta la sala no salen enemigos (para que se le oiga).
    else { this.inTalk = true; this.phaseTimer = WAVE.talkMaxS; }
  }

  updateEnemies(dt) {
    const alive = this.alivePlayers();
    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      const def = ENEMIES[e.type];
      this.updateStatus(e, dt);
      if (e.hp <= 0) continue;
      e.cooldown = Math.max(0, e.cooldown - dt);
      if (e.bossDef?.teleportEvery) e.teleportCd = (e.teleportCd ?? e.bossDef.teleportEvery) - dt;   // corre también mientras ataca
      // Fantasma: ciclo sólido → etéreo (no recibe daño ni ataca mientras está etéreo).
      if (def.ghost) {
        e.ghostT += dt;
        const cycle = def.ghost.solidS + def.ghost.etherealS;
        e.ethereal = e.ghostT % cycle >= def.ghost.solidS && e.state !== 'spawn';
        if (e.ethereal && e.state === 'windup') e.state = 'chase';
      }
      // Congelado o aturdido: no hace nada (y pierde el golpe que preparaba).
      if (e.frozen > 0 || e.stun > 0) {
        if (e.state === 'windup') e.state = 'chase';
        continue;
      }
      if (e.state === 'spawn' || e.state === 'recover') {
        e.timer -= dt;
        if (e.timer <= 0) e.state = 'chase';
        continue;
      }
      // Objetivo: el jugador vivo más cercano (al pícaro en la sombra no lo ven).
      let target = null, best = Infinity;
      for (const p of alive) {
        if (p.shadow > 0) continue;
        const d = Math.hypot(p.x - e.x, p.z - e.z);
        if (d < best) { best = d; target = p; }
      }
      if (!target) { e.state = 'chase'; continue; }
      const dx = target.x - e.x, dz = target.z - e.z;
      const reach = def.range + PLAYER.radius;

      // Kamikaze: al tocar a un héroe enciende la mecha y, pasado `fuse.s`, explota.
      if (def.fuse) {
        // (la explosión la lanza su zona al acabar, en updateZones, aunque esté aturdido)
        if (!(e.fuseT > 0) && best <= reach) {
          e.fuseT = def.fuse.s;
          this.zones.push({ id: this.nextId++, owner: e.id, follow: true, shape: 'circle', x: e.x, z: e.z, r: def.fuse.radius,
            left: def.fuse.s, total: def.fuse.s, damage: Math.round(def.fuse.damage * (e.dmgMult ?? 1)) });
          this.event('fuse', { id: e.id });
        }
        // Sigue persiguiendo (más despacio con la mecha encendida); nunca golpea.
        e.r = Math.atan2(dx, dz);
        const sp = def.speed * (1 - e.slowFactor) * (e.fuseT > 0 ? def.fuse.speedFactor : 1);
        if (best > PLAYER.radius + def.radius) this.moveWithin(e, (dx / best) * sp * dt, (dz / best) * sp * dt, def.radius);
        continue;
      }

      if (e.state === 'windup') {
        e.timer -= dt;
        if (e.timer <= 0) {
          if (def.ranged) this.shoot(e, def);
          else {
            for (const p of alive) {
              if (inArc(e.x, e.z, e.r, p.x, p.z, reach + 0.3, 120)) this.damagePlayer(p, def.damage * (e.dmgMult ?? 1), e);
            }
          }
          e.state = 'recover';
          e.timer = 0.4;
          e.cooldown = def.cooldown;
        }
        continue;
      }

      // Jefes y élites: remolino en curso, ataque especial en curso o toca empezar uno.
      if (e.spin > 0) { updateSpin(this, e, dt, target); continue; }
      if (e.cast) {
        e.cast.left -= dt;
        if (e.cast.left <= 0) finishAbility(this, e);
        continue;
      }
      // La Archimaga: desaparece y aparece por la sala, aparte de sus ataques.
      if (e.teleportCd <= 0 && e.blind <= 0) {
        e.teleportCd = e.bossDef.teleportEvery * (e.enraged ? 0.65 : 1);
        e.abilityCd = Math.max(e.abilityCd, 1.4);   // al aparecer deja un respiro antes de atacar
        startAbility(this, e, target, 'blink');
        continue;
      }
      if (e.abilityCd > 0 || e.bossDef || def.abilities) {
        e.abilityCd -= dt;
        if (e.abilityCd <= 0 && (e.bossDef || def.abilities) && e.blind <= 0) {
          const every = e.bossDef ? e.bossDef.attackEvery : def.abilityEvery;
          e.abilityCd = every * (e.enraged ? 0.65 : 1);
          if (startAbility(this, e, target)) continue;
        }
      }

      e.r = Math.atan2(dx, dz);
      // Atacar si está a tiro (cegado por el vapor no puede).
      if (best <= reach && e.cooldown <= 0 && e.blind <= 0 && !e.ethereal) {
        e.state = 'windup';
        e.timer = def.windup;
        this.event('windup', { id: e.id });
        continue;
      }
      // Moverse: los magos guardan distancia; el resto se acerca.
      let mx = 0, mz = 0;
      if (def.keepDistance && best < def.keepDistance) { mx = -dx / best; mz = -dz / best; }
      else if (best > reach * 0.8) { mx = dx / best; mz = dz / best; }
      // Separación para que no se amontonen.
      for (const o of this.enemies) {
        if (o === e || o.hp <= 0) continue;
        const ox = e.x - o.x, oz = e.z - o.z, od = Math.hypot(ox, oz);
        const minD = def.radius + ENEMIES[o.type].radius;
        if (od > 0 && od < minD) { mx += (ox / od) * 0.8; mz += (oz / od) * 0.8; }
      }
      // Voladores: revolotean en zigzag mientras se acercan.
      if (def.flying && (mx || mz)) {
        const a = Math.sin(this.time * 4 + e.id * 2.1) * 0.9;
        [mx, mz] = [mx * Math.cos(a) - mz * Math.sin(a), mx * Math.sin(a) + mz * Math.cos(a)];
      }
      // Esqueletos de fiesta: van haciendo eses (el jefe no, que tiene dignidad).
      const drunk = this.roomEventDef?.wobble;
      if (drunk && !e.boss && (mx || mz)) {
        const a = Math.sin(this.time * 2.3 + e.id * 1.7) * drunk;
        [mx, mz] = [mx * Math.cos(a) - mz * Math.sin(a), mx * Math.sin(a) + mz * Math.cos(a)];
      }
      const ml = Math.hypot(mx, mz);
      const speed = def.speed * (1 - e.slowFactor) * (e.blind > 0 ? 0.4 : 1) * (e.enraged ? 1.3 : 1)
        * (drunk && !e.boss ? this.roomEventDef.speedFactor : 1);
      if (ml > 0) this.moveWithin(e, (mx / ml) * speed * dt, (mz / ml) * speed * dt, def.radius);
    }
  }

  // Explosión del kamikaze: el daño a los jugadores lo pone su zona roja (que acaba a la vez);
  // aquí daña a los esqueletos de alrededor y desaparece sin dar XP.
  explodeKamikaze(e, fuse) {
    for (const o of this.enemies) {
      if (o === e || o.hp <= 0 || o.boss) continue;
      if (Math.hypot(o.x - e.x, o.z - e.z) <= fuse.radius + ENEMIES[o.type].radius) this.damageEnemy(o, fuse.enemyDamage, null, { pierce: true });
    }
    e.hp = 0;
    this.event('explode', { x: +e.x.toFixed(2), z: +e.z.toFixed(2), r: fuse.radius, big: true });
    this.event('death', { id: e.id, x: e.x, z: e.z, boss: false });
  }

  shoot(e, def, ang = e.r) {
    // El mago elemental elige al azar uno de sus elementos para cada bola.
    const element = def.elements ? def.elements[Math.floor(this.random() * def.elements.length)] : null;
    this.projectiles.push({
      id: this.nextId++, x: e.x + Math.sin(ang) * 0.6, z: e.z + Math.cos(ang) * 0.6,
      vx: Math.sin(ang) * def.projectileSpeed, vz: Math.cos(ang) * def.projectileSpeed,
      damage: def.damage * (e.dmgMult ?? 1), ttl: 2.5, kind: def.projectile === 'seed' ? 'orb' : def.projectile ?? 'orb', element: def.projectile === 'seed' ? 'seed' : element,
      burnEl: element,   // la semilla del calabacero quema como el fuego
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
          const from = { x: b.x - b.vx, z: b.z - b.vz };
          const hurt = this.damagePlayer(p, b.damage, from);
          if (hurt && b.element) this.applyPlayerStatus(p, b.burnEl ?? b.element);
          b.ttl = 0;
        }
      }
    }
    this.projectiles = this.projectiles.filter((b) => b.ttl > 0);
  }

  // Disparos de los jugadores: la flecha da al primero que toca (y atraviesa `pierce` más);
  // la bola de fuego explota al chocar (o al llegar al final) y daña en un radio.
  updateShots(dt) {
    const A = roomDims(this.room);
    for (const b of this.shots) {
      b.x += b.vx * dt;
      b.z += b.vz * dt;
      b.ttl -= dt;
      const cls = CLASSES[b.owner.cls];
      // Los muros paran el disparo (la bola de fuego explota contra ellos).
      if (Math.abs(b.x) > A.width / 2 || Math.abs(b.z - this.roomZ) > A.depth / 2) {
        if (b.kind === 'arrow') { b.ttl = 0; continue; }
        b.ttl = Math.min(b.ttl, 0.0001);
      }
      // Las cajas paran el disparo (y se rompen).
      if (this.breakables.some((o) => Math.hypot(o.x - b.x, o.z - b.z) < LOOT.breakables.radius + 0.2)) {
        breakInArc(this, { x: b.x - b.vx * 0.05, z: b.z - b.vz * 0.05, r: Math.atan2(b.vx, b.vz) }, 0.6, inArc);
        if (b.kind === 'arrow') { b.ttl = 0; continue; }
        b.ttl = Math.min(b.ttl, 0.0001);
      }
      // En la pelea por la uva, los disparos también dan a los demás jugadores.
      if (this.phase === 'finale') {
        for (const o of this.players.values()) {
          if (b.ttl <= 0 || o === b.owner || o.down || !o.connected || b.hit.has(o)) continue;
          if (Math.hypot(o.x - b.x, o.z - b.z) > PLAYER.radius + COMBAT.shotHitExtra) continue;
          b.hit.add(o);
          if (b.kind === 'arrow') { this.damagePlayer(o, b.damage * FINALE.damageFactor, b.owner); b.ttl = 0; }
          else b.ttl = Math.min(b.ttl, 0.0001);
        }
      }
      for (const e of this.enemies) {
        if (b.ttl <= 0 || e.hp <= 0 || b.hit.has(e) || e.state === 'spawn') continue;
        if (Math.hypot(e.x - b.x, e.z - b.z) > ENEMIES[e.type].radius + COMBAT.shotHitExtra) continue;
        if (b.kind === 'arrow') {
          b.hit.add(e);
          this.damageEnemy(e, b.damage, b.owner);
          if (b.hit.size > b.pierce) b.ttl = 0;
        } else {
          b.ttl = Math.min(b.ttl, 0.0001);   // la bola explota aquí
        }
      }
      if (b.kind === 'fireball' && b.ttl <= 0.0001) {
        const blastR = b.blastR ?? cls.blastR;   // la bola cargada es más grande
        breakInArc(this, { x: b.x, z: b.z, r: 0 }, blastR, (x, z, r, tx, tz, range) => Math.hypot(tx - x, tz - z) <= range);
        for (const e of this.enemies) {
          if (e.hp <= 0 || Math.hypot(e.x - b.x, e.z - b.z) > blastR + ENEMIES[e.type].radius) continue;
          this.damageEnemy(e, b.damage, b.owner);
          if (b.burn) { e.burn = Math.max(e.burn ?? 0, b.burn); e.burnDps = Math.max(e.burnDps ?? 0, b.burnDps); e.burnBy = b.owner; }
        }
        if (this.phase === 'finale') {
          for (const o of this.players.values()) {
            if (o !== b.owner && !o.down && o.connected && Math.hypot(o.x - b.x, o.z - b.z) <= blastR + PLAYER.radius) {
              this.damagePlayer(o, b.damage * FINALE.damageFactor, b.owner);
            }
          }
        }
        this.event('explode', { x: +b.x.toFixed(2), z: +b.z.toFixed(2), r: blastR, big: b.big || undefined });
        b.ttl = 0;
      }
    }
    this.shots = this.shots.filter((b) => b.ttl > 0);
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
      paused: this.paused || undefined,
      room: this.room,
      roomName: room?.name,
      roomCount: ROOMS.length,
      doorOpen: this.doorOpen,
      roomEvent: this.roomEvent ?? undefined,
      slowmo: this.slowmo > 0 || undefined,
      trance: this.trance > 0 || undefined,   // el jefazo se transforma: todo parado
      phase: this.phase,
      phaseTimer: n(Math.max(0, this.phase === 'finale' ? this.finaleTimer : this.phaseTimer)),
      wave: this.currentWave?.wave ?? null,
      players: [...this.players.values()].map((p) => ({
        id: p.id, x: n(p.x), z: n(p.z), r: n(p.r),
        colorIndex: p.colorIndex, name: p.name, cls: p.cls, connected: p.connected,
        hp: p.hp, maxHp: p.maxHp, down: p.down, act: p.act,
        revive: p.down ? n(p.reviveProgress / COMBAT.reviveTime) : 0,
        invuln: p.invuln > 0,
        elements: p.elements,
        fx: [p.burn > 0 && 'burn', p.slow > 0 && 'slow', p.shadow > 0 && 'shadow', p.dash && p.dash.kind, ...Object.keys(p.buffs),
          p.holdT >= CHARGED.holdS ? 'charged' : p.holdT >= CHARGED.startS && 'charging'].filter(Boolean),
        level: p.prog.level,
        chain: p.chain || undefined,
        // Escudo: aguante (0..1) mientras defiende y si está roto, para la burbuja de la tele.
        shield: p.act === 'block' ? n(p.shield / COMBAT.shield.max) : undefined,
        shieldBroken: p.shieldBroken > 0 || undefined,
        // Carga del ataque cargado (0..1) para el anillo de la tele.
        shadow: p.shadow > 0 && !p.dash ? n(Math.min(1, p.shadow / (specialStats(p.cls, specialLevel(p.prog))?.duration || 1))) : undefined,   // lo que le queda oculto (0..1)
        charge: p.holdT >= CHARGED.startS ? n(Math.min(1, (p.holdT - CHARGED.startS) / (CHARGED.holdS - CHARGED.startS))) : undefined,
      })),
      enemies: this.enemies.filter((e) => e.hp > 0).map((e) => ({
        id: e.id, type: e.type, name: e.name, boss: e.boss, big: e.big || undefined,
        x: n(e.x), z: n(e.z), r: n(e.r), hp: e.hp, maxHp: e.maxHp, state: e.state,
        fx: [e.burn > 0 && 'burn', e.slow > 0 && 'slow', e.frozen > 0 && 'frozen', e.stun > 0 && 'stun', e.blind > 0 && 'blind',
          e.spin > 0 && 'spin', e.cast && 'cast', e.ethereal && 'ethereal', e.fuseT > 0 && 'fuse'].filter(Boolean),
        phase2: e.enraged || undefined,
        form: e.form || undefined,           // forma del jefazo (1 y 2 = transformado)
        forms: e.bossDef?.forms ? e.bossDef.forms.length + 1 : undefined,
      })),
      // Zonas rojas: `left` y `total` en segundos para dibujarlas llenándose.
      zones: this.zones.map((z) => ({
        id: z.id, shape: z.shape, x: n(z.x), z: n(z.z), r: z.r, ang: z.ang != null ? n(z.ang) : undefined,
        len: z.len, w: z.w, r0: z.r0, s: z.s, holes: z.holes, show: z.show, burn: z.fired || undefined, left: n(Math.max(0, z.left)), total: z.total,
      })),
      pickups: this.pickups.map((it) => ({ id: it.id, kind: it.kind, x: n(it.x), z: n(it.z), blink: it.life < 3 || undefined })),
      breakables: this.breakables.map((b) => ({ id: b.id, kind: b.kind, x: n(b.x), z: n(b.z) })),
      traps: this.traps.map((t) => ({ id: t.id, kind: t.kind, x: n(t.x), z: n(t.z), state: t.state })),
      projectiles: [
        ...this.projectiles.map((b) => ({ id: b.id, x: n(b.x), z: n(b.z), kind: b.kind, el: b.element ?? undefined })),
        // Disparos de los jugadores: la bola de fuego se dibuja como un orbe de fuego.
        ...this.shots.map((b) => ({ id: b.id, x: n(b.x), z: n(b.z), kind: b.kind === 'arrow' ? 'arrow' : 'orb', el: b.kind === 'fireball' ? 'fire' : undefined, mine: true, big: b.big || undefined })),
      ],
      events,
    };
  }

  // Resumen para la pantalla final.
  summary() {
    return [...this.players.values()].map((p) => ({ id: p.id, name: p.name, cls: p.cls, colorIndex: p.colorIndex, level: p.prog.level, ...p.stats }));
  }

  lobbyPlayers() {
    return [...this.players.values()].map(({ id, name, cls, colorIndex, connected, prog }) => ({
      id, name, cls, colorIndex, connected, level: prog.level,
    }));
  }

  // Lo que necesita saber cada móvil de su jugador.
  // Gasta aguante del escudo; si se acaba, se rompe y no se puede defender durante un rato.
  drainShield(p, amount) {
    p.shield = Math.max(0, p.shield - amount);
    if (p.shield <= 0 && p.shieldBroken <= 0) {
      p.shieldBroken = COMBAT.shield.brokenS;
      if (p.act === 'block') p.act = null;
      this.event('shieldBreak', { id: p.id, name: p.name });
    }
  }

  padStatus(token) {
    const p = this.players.get(token);
    if (!p) return null;
    const sp = specialStats(p.cls, specialLevel(p.prog));
    return {
      state: this.state, paused: this.paused, hp: p.hp, maxHp: p.maxHp, down: p.down, elements: p.elements,
      level: p.prog.level, xp: p.prog.xp, xpNext: xpToNext(p.prog.level),
      points: p.prog.skillPoints, skills: p.prog.skills, unlocks: p.prog.unlocks,
      canSpend: this.canSpendNow(),
      special: sp?.name, specialLevel: sp?.level, specialCd: Math.ceil(p.specialCd), shadow: p.shadow > 0,
      trance: this.trance > 0 ? (this.phase === 'finale' ? 'uva' : true) : undefined,
      charged: CHARGED[p.cls]?.name,
      wallet: p.wallet ?? 0, shop: this.shopOpen(),
      potions: p.potions ?? 0, phoenix: !!p.phoenix,   // lo comprado en la tienda
      // Aguante del escudo en pasos de 5 % (para no mandar un mensaje cada fotograma).
      shield: Math.round((p.shield / COMBAT.shield.max) * 20) / 20, shieldBroken: p.shieldBroken > 0,
    };
  }
}
