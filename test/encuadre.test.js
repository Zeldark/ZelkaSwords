import test from 'node:test';
import assert from 'node:assert/strict';
import { medioGrupo, zoomGrupo, enPantalla } from '../client-host/encuadre.js';
import { ROOMS, roomDims } from '../shared/content.js';
import { roomCenterZ } from '../shared/config.js';

test('con la reja abierta se ve a todos: uno en su sala y el resto ya en el centro de la siguiente', () => {
  for (let k = 0; k + 1 < ROOMS.length; k++) {
    const z0 = roomCenterZ(k), z1 = roomCenterZ(k + 1);
    const ps = [{ x: 0, z: z0 }, ...[-1, 0, 1, 2, 3].map((x) => ({ x, z: z1 }))];
    const fz = medioGrupo(ps, z0, z1), zoom = zoomGrupo(ps, 0, fz, 16 / 9, 1.2);
    for (const p of ps) {
      const s = enPantalla(p, 0, fz, 16 / 9, zoom);
      assert.ok(Math.abs(s.x) < 0.9 && Math.abs(s.y) < 0.9, `sala ${k}: fuera de pantalla ${JSON.stringify(s)}`);
      assert.ok(s.x > -0.47 || s.y > -0.43, `sala ${k}: debajo de las fichas ${JSON.stringify(s)}`);
    }
  }
});

test('el rezagado al fondo de la sala tampoco se queda fuera', () => {
  for (let k = 0; k + 1 < ROOMS.length; k++) {
    const z0 = roomCenterZ(k), z1 = roomCenterZ(k + 1);
    const ps = [{ x: 0, z: z0 + roomDims(k).depth / 2 - 1 }, { x: 0, z: z1 }];
    const fz = medioGrupo(ps, z0, z1), zoom = zoomGrupo(ps, 0, fz, 16 / 9, 1.2);
    for (const p of ps) { const s = enPantalla(p, 0, fz, 16 / 9, zoom); assert.ok(Math.abs(s.x) < 1 && Math.abs(s.y) < 1, `sala ${k}: ${JSON.stringify(s)}`); }
  }
});

test('con el grupo junto, la cámara no cambia: centro de la sala y el zoom de siempre', () => {
  const z0 = roomCenterZ(4), z1 = roomCenterZ(5);
  assert.equal(medioGrupo([], z0, z1), z0);
  assert.equal(zoomGrupo([{ x: 0, z: z0 }, { x: 2, z: z0 - 2 }], 0, z0, 16 / 9, 1.2), 1.2);
});
