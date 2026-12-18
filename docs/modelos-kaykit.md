# Conseguir los modelos de KayKit desde cero

> **Ya hecho (18 dic):** la selección de packs está en `assets/kaykit/` y los personajes ya se ven en el juego. Catálogo en [assets.md](assets.md). Esta guía queda por si quieres añadir más.

KayKit es de Kay Lousberg y se descarga gratis en itch.io, sin cuenta. Sus packs suelen ser CC0 (uso libre); **confírmalo en la página de cada pack** al descargar y apunta la fuente en [CREDITS.md](../CREDITS.md).

1. Entra en <https://kaylousberg.itch.io> en el navegador del PC.
2. Abre cada pack de la lista de abajo y pulsa **Download Now**. Si pide pagar, elige 0 € o *No thanks, just take me to the downloads*.
3. Descarga el `.zip` de cada uno.
4. Descomprímelos en `assets/kaykit/`, una subcarpeta por pack (`adventurers/`, `skeletons/`, `dungeon/`, `animations/`).
5. Usa los archivos glTF (`.glb` o `.gltf`), que Three.js carga directamente. Ignora FBX y OBJ.
6. Para ver un modelo y sus animaciones, arrastra el `.glb` a <https://gltf-viewer.donmccurdy.com>.
7. Ejecuta `npm run inspect-glb` para listar los nombres de animación de cada `.glb` y pide a Claude Code que rellene `shared/animations.json` con ellos. No los copies a mano.

| Pack | Para qué lo usas |
| --- | --- |
| KayKit Adventurers | Jugadores: caballero, bárbaro, mago, pícaro |
| KayKit Skeletons | Enemigos: esbirro, guerrero, mago, pícaro |
| KayKit Dungeon Remastered | Suelo, paredes, columnas, cofres y antorchas |
| KayKit Character Animations | Animaciones extra, si no vienen ya en los packs de arriba |

Hay pocas clases para 6 o 7 jugadores, y no hace falta más: las clases se repiten y cada jugador se distingue por su **anillo de color** bajo los pies y su **nombre** encima (ya funciona así con las cápsulas).

## Si te falta algo

Gratis y de estilo parecido:

- **Quaternius** (quaternius.com): más personajes y enemigos low-poly.
- **Kenney** (kenney.nl): escenario, props, interfaz y audio.
- **Mixamo** (mixamo.com, cuenta Adobe gratuita): animaciones sueltas para cualquier humanoide.
- **Poly Pizza**: modelos sueltos; mira la licencia de cada uno.

## Cómo se conectan al juego

Toda la carga de personajes pasa por `loadCharacterModel(clase)` en `client-host/models.js`. Hoy devuelve una cápsula; en la Fase 5 se cambia por un `GLTFLoader` que cargue el `.glb` de la clase y cree su `AnimationMixer`. El resto del juego no cambia.
