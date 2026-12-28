// Lo que sale de la escena libera su memoria de la gráfica, menos lo que comparten varios objetos.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { discard, share, shareTree } from '../client-host/limpiar.js';

function spy(o) { o.freed = 0; o.addEventListener('dispose', () => { o.freed++; }); return o; }

test('discard libera lo propio y respeta lo compartido', () => {
  const scene = new THREE.Scene(), root = new THREE.Group();
  const own = spy(new THREE.BoxGeometry()), common = share(spy(new THREE.BoxGeometry()));
  const mat = spy(new THREE.MeshBasicMaterial());
  const tag = spy(new THREE.Texture()), icon = share(spy(new THREE.Texture()));
  root.add(new THREE.Mesh(own, mat), new THREE.Mesh(common, mat));
  for (const map of [tag, icon]) root.add(new THREE.Sprite(new THREE.SpriteMaterial({ map })));
  scene.add(root);
  discard(root);
  assert.equal(root.parent, null);
  assert.equal(own.freed, 1);
  assert.equal(tag.freed, 1);
  assert.equal(common.freed, 0);
  assert.equal(icon.freed, 0);
  assert.equal(mat.freed, 0, 'los materiales no se sueltan: habría que recompilar en mitad de la pelea');
});

test('discard suelta los huesos de una copia sin tocar el modelo cargado', () => {
  const geo = spy(new THREE.BoxGeometry());
  const mesh = new THREE.SkinnedMesh(geo, new THREE.MeshBasicMaterial());
  mesh.bind(new THREE.Skeleton([new THREE.Bone()]));
  shareTree(mesh);
  mesh.skeleton.computeBoneTexture();
  const bones = spy(mesh.skeleton.boneTexture);
  discard(mesh);
  assert.equal(bones.freed, 1);
  assert.equal(geo.freed, 0);
});
