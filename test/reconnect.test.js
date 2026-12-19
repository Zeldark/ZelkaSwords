// Volver tras minimizar el móvil mucho rato no debe hacer perder el nivel (ni en modo prueba).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../server/game.js';
import { RECONNECT_GRACE_S } from '../shared/config.js';
import { CHARGED } from '../shared/skills.js';

test('si la plaza caduca, al volver recupera nivel, puntos y monedas', () => {
  const g = new Game();
  g.options.testMode = true;
  const p = g.addPlayer('tok', { name: 'Miguel', cls: 'mage' });
  p.prog.level = 5; p.prog.skillPoints = 3; p.wallet = 12;
  g.setDisconnected('tok');
  for (let i = 0; i < (RECONNECT_GRACE_S + 2) * 10; i++) g.tick(0.1);
  assert.equal(g.players.has('tok'), false, 'la plaza caduca');
  // El perfil del disco (modo prueba) seguiría en nivel 1: debe ganar lo de la sesión.
  const back = g.addPlayer('tok', { name: 'Miguel', cls: 'mage', progress: { level: 1, xp: 0, skillPoints: 0, skills: {}, unlocks: [] } });
  assert.equal(back.prog.level, 5);
  assert.equal(back.prog.skillPoints, 3);
  assert.equal(back.wallet, 12);
});

test('un personaje nuevo en el mismo móvil empieza de cero', () => {
  const g = new Game();
  const p = g.addPlayer('tok', { name: 'A', cls: 'mage' });
  p.prog.level = 5;
  g.setDisconnected('tok');
  for (let i = 0; i < (RECONNECT_GRACE_S + 2) * 10; i++) g.tick(0.1);
  const fresh = g.addPlayer('tok', { name: 'A', cls: 'knight', reset: true });
  assert.equal(fresh.prog.level, 1);
});

test('el snapshot lleva la carga del ataque cargado', () => {
  const g = new Game();
  const p = g.addPlayer('t', { name: 'P', cls: 'knight' });
  g.state = 'playing';
  p.holdT = CHARGED.holdS + 0.1;
  const sp = g.snapshot().players[0];
  assert.equal(sp.charge, 1);
  p.holdT = 0;
  assert.equal(g.snapshot().players[0].charge, undefined);
});
