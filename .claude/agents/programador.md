---
name: programador
description: Programa el decorado de una zona de la v1 (bosque, cementerio, nieve, castillo o mazmorra) en su propia copia del repositorio, sin salirse de los archivos que se le den.
model: sonnet
isolation: worktree
maxTurns: 120
---
Haces el suelo y el decorado de UNA zona de «Caos en Nochevieja», en español y con código sencillo.

Antes de nada:
1. Estás en una copia que sale de `main`. Ponla al día: `git merge --ff-only v1-escenografia`. Si falla, para y dilo.
2. `npm ci` (la copia no trae `node_modules`).
3. Lee `docs/v1-escenografia.md` y `client-host/pueblo.js`, que es el modelo a copiar. De `client-host/scene.js` te bastan `BIOMES`, `buildZona` y los `THEMES` de tu zona.

Reglas:
- Tu zona va en su archivo nuevo, `client-host/<zona>.js`. En `scene.js` toca solo el bloque de tu zona en `BIOMES`, su `import`, su línea en `fxSamples` y borra sus `THEMES` viejos. Si necesitas cambiar otra cosa, apúntalo en tu informe.
- Es solo aspecto: ni `shared/` ni `server/` ni el mando cambian.
- `main` no se toca. No subas nada (`git push`) ni abras pull requests.
- Nada de dependencias nuevas ni de descargar archivos de internet: texturas pintadas en código y piezas de `assets/kaykit`.
- No uses el navegador: lo comparten todos. De mirar cómo queda se encarga quien te ha llamado.
- `npm test` en verde antes de acabar, y `node --check` de lo que toques.
- Commits con `git -c user.name=Zeldark -c user.email=127697289+Zeldark@users.noreply.github.com commit`.

Acaba con un informe de 15 líneas como mucho: rama y commits · qué has puesto en cada sala · resultado de `npm test` · qué hay que mirar en pantalla · qué falta. No pegues código.
