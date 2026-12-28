// Libera la memoria de la gráfica de lo que sale de la escena. Three.js no lo hace solo: con quitar
// un objeto no basta, y en una partida larga se acumulan miles de geometrías y texturas.

// Lo que usan varios objetos a la vez (modelos cargados, brillos, iconos…): no se libera nunca.
const shared = new WeakSet();
export function share(o) { shared.add(o); return o; }
export function shareTree(root) {
  root.traverse((o) => { if (o.geometry) shared.add(o.geometry); });
  return root;
}

// Quita `root` de la escena y libera lo suyo: geometrías, huesos y el dibujo de sus carteles.
// Los materiales no se liberan a propósito: ocupan muy poco, y al soltar el último de un tipo
// Three.js tira su programa y habría que compilarlo otra vez (tirón en mitad de la pelea).
export function discard(root) {
  root.removeFromParent();
  root.traverse((o) => {
    if (o.isSprite) {   // la geometría de los sprites es una sola para todos (la guarda Three.js)
      const tex = o.material.map;
      if (tex && !shared.has(tex)) tex.dispose();
      return;
    }
    if (o.geometry && !shared.has(o.geometry)) o.geometry.dispose();
    if (o.isSkinnedMesh) o.skeleton.dispose();
  });
}
