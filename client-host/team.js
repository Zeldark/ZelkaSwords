// Marcador del equipo en la tele: una ficha por jugador (color, clase, nivel y vida), en la
// esquina de abajo a la izquierda, que en vista isométrica queda siempre libre.
import { PLAYER_COLORS, CLASSES } from '/shared/config.js';

const cards = new Map();   // id -> { el, set }

function makeCard(p) {
  const el = document.createElement('div');
  el.className = 'mate';
  const img = Object.assign(document.createElement('img'), { alt: '', src: `/assets/ui/btn-attack-${p.cls}.png` });
  const name = document.createElement('b');
  const level = document.createElement('i');
  const bar = Object.assign(document.createElement('div'), { className: 'mate-bar' });
  const lag = Object.assign(document.createElement('span'), { className: 'mate-lag' });   // baja con retraso: se ve el golpe
  const fill = Object.assign(document.createElement('span'), { className: 'mate-fill' });
  bar.append(lag, fill);
  const note = document.createElement('em');
  el.append(img, name, level, bar, note);
  const last = {};
  // Solo se toca la página cuando algo cambia (llegan 60 snapshots por segundo).
  const put = (key, value, apply) => { if (last[key] !== value) { last[key] = value; apply(value); } };
  const set = (q) => {
    const hp = q.down ? Math.round(q.revive * 100) : Math.round((100 * q.hp) / q.maxHp);
    put('cls', q.cls, (v) => { img.src = `/assets/ui/btn-attack-${v}.png`; el.title = CLASSES[v]?.label ?? ''; });
    put('color', q.colorIndex, (v) => { el.style.setProperty('--pc', PLAYER_COLORS[v].hex); el.style.order = v; });
    put('name', q.name, (v) => { name.textContent = v; });
    put('level', q.level, (v) => { level.textContent = v; });
    put('hp', hp, (v) => { fill.style.transform = lag.style.transform = `scaleX(${Math.max(0, Math.min(100, v)) / 100})`; });
    const state = !q.connected ? 'off' : q.down ? 'down' : hp <= 30 ? 'low' : '';
    put('state', state, (v) => {
      el.className = `mate ${v}`;
      note.textContent = v === 'off' ? `${q.name}: sin conexión` : v === 'down' ? `¡Levantad a ${q.name}!` : '';
    });
  };
  return { el, set };
}

export function updateTeam(root, players) {
  for (const p of players.values()) {
    let c = cards.get(p.id);
    if (!c) { c = makeCard(p); cards.set(p.id, c); root.append(c.el); }
    c.set(p);
  }
  for (const [id, c] of cards) if (!players.has(id)) { c.el.remove(); cards.delete(id); }
}
