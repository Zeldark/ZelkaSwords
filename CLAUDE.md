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
