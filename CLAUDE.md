# ZelkaSwords: notas para Claude Code

Juego cooperativo local: el PC (navegador, Three.js) es la pantalla y los móviles son mandos web. Lee README.md (protocolo y estructura) y docs/prompt-claude-code.md (requisitos completos y fases).

## Reglas

- Trabaja por fases (ver README). Antes de escribir código, resume tu plan en 10 líneas y espera el OK. Al terminar, ejecuta `npm start`, comprueba que arranca y di exactamente qué probar en el PC y en el móvil. No pases a la siguiente fase sin OK.
- Nada de números fijos de jugadores: todo depende de `MAX_PLAYERS` y del resto de constantes de `shared/config.js`.
- Servidor autoritativo: el móvil solo envía inputs, nunca posiciones. Cualquier mensaje nuevo se añade a `shared/protocol.js` y a la tabla del README.
- En los datos de un mensaje no uses un campo llamado `t`: está reservado para el tipo.
- Los personajes se crean solo con `loadCharacterModel(clase)` (client-host/models.js); el resto del código no sabe si es cápsula o modelo KayKit.
- Combos en `shared/combos.js`, modelos por clase/enemigo en `shared/models.json`, animaciones en `shared/animations.json`, jefes/oleadas/frases en `shared/content.js`, XP/niveles/mejoras/habilidades especiales en `shared/skills.js`. Catálogo de assets en `docs/assets.md`. Ajustes de juego ahí, no repartidos por el código.
- Sin dependencias nuevas salvo que simplifiquen de verdad. Código sencillo y comentado en español.
- No toques la conexión por QR para recortar tiempo: si una fase se alarga, recorta jefes o efectos.
- Antes de dar una fase por buena: `npm test` en verde. Añade tests de la lógica nueva en `test/`.
- Miguel juega descargando el ZIP de `main` y haciendo doble clic en `Jugar.bat`: no rompas ese camino (nada de pasos de build sin meterlos en el .bat).
- Los personajes se guardan fuera del repo (`DATA_DIR`, por defecto `%APPDATA%\ZelkaSwords` o `~/.zelkaswords`) para sobrevivir a un ZIP nuevo; no los vuelvas a meter en `data/`.
- Prueba de carga: `npm run bots -- 7` (con MAX_PLAYERS = 6 el séptimo bot se rechaza, como debe ser; con la **Plaza extra** del lobby marcada entran los 7).

## Versión 2 (rama `v2-sala-prueba`)

- Antes de tocarla lee `docs/v2-estado.md` (qué hay y qué falta) y `docs/v2-plan.md` (bloques, y cómo se añade cada cosa). Al acabar un bloque, actualiza el estado.
- Cada héroe, enemigo, jefe y sala tiene su archivo en `shared/v2/` y una línea en `shared/v2/indice.js`; el decorado de cada sala, en `client-v2/salas/`. La v1 no cambia y `main` no se toca hasta que Miguel lo diga.
- Agentes en `.claude/agents/`: `explorador` (busca), `programador` (un bloque en su copia) y `revisor` (antes de juntar). Quien los dirige junta las ramas y mira el resultado en pantalla.
- El repositorio es público: solo entran modelos que se puedan redistribuir, con su crédito en `CREDITS.md`.
