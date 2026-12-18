# Modelos KayKit

Selección de los packs de KayKit (CC0) que usa el juego. Qué hay en cada carpeta y qué packs se dejaron fuera: [docs/assets.md](../../docs/assets.md).

- Personajes y animaciones: archivos `.glb` (todo en uno).
- Armas y escenario: `.gltf` + `.bin` + la textura `.png` del pack, en la misma carpeta.

Para añadir una pieza de otro pack: copia su `.gltf`, su `.bin` y su textura a una carpeta de aquí y úsala desde `shared/models.json` o `client-host/scene.js`.
