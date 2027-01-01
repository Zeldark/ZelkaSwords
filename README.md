# Caos en Nochevieja (ZelkaSwords)

Juego cooperativo local de acción isométrica 3D con espadas y magia elemental (combinar elementos), para jugar en una fiesta. La pantalla del juego es el navegador del PC conectado a la tele y cada jugador usa **su móvil como mando**: escanea un QR y se abre una web, sin instalar nada.

- De 1 a 7 jugadores: 6 plazas por defecto y una **plaza extra** que se activa en el lobby.
- **Chuleta para la noche de la fiesta: [docs/fiesta.md](docs/fiesta.md).**
- Servidor autoritativo en Node.js; el móvil solo envía inputs.
- Personajes, esqueletos y mazmorra con modelos KayKit (CC0) animados. Catálogo en [docs/assets.md](docs/assets.md).

## Cómo jugar en la fiesta (Windows + wifi de casa)

El PC hace de servidor y de pantalla grande (conéctalo a la tele por HDMI). Los móviles se conectan por la wifi de casa; no hace falta internet durante la partida.

1. Necesitas [Node.js](https://nodejs.org) instalado (botón **LTS**, *Siguiente* en todo). Una sola vez por PC.
2. Descarga el juego: en GitHub, botón verde **Code → Download ZIP**, y descomprímelo (por ejemplo en el Escritorio).
3. Haz doble clic en **`Jugar.bat`** (en Mac: clic derecho en `iniciar-mac.command` → **Abrir**). La primera vez instala lo necesario (hace falta internet solo esa vez, 1-2 min).
4. Se abre el navegador con el QR. Si Windows pregunta por el Firewall, marca **Redes privadas** y pulsa **Permitir**. Pulsa **F** para pantalla completa.
5. Cada jugador, conectado a la **misma wifi**, escanea el QR con el móvil, elige **Nuevo personaje** (o **Continuar** si ya jugó), nombre y clase.
6. Cuando estén todos, pulsa **Enter** en el PC. Se puede entrar a mitad de partida con el QR pequeño de la esquina. Si sois 7, marca antes **Plaza extra**.
7. Teclas del PC: **P** pausa, **M** silencio, **F** pantalla completa, **C** calidad gráfica (automática, alta o rápida).

No cierres la ventana negra mientras jugáis: es el servidor. Para terminar, ciérrala.

**Para jugar a la última versión**, descarga otra vez el ZIP de GitHub y usa la carpeta nueva. Los personajes no se pierden: se guardan fuera de la carpeta del juego (en Windows en `%APPDATA%\ZelkaSwords`, en Mac en `~/.zelkaswords`).

Si los móviles no cargan la página: comprueba que están en la misma wifi (no en datos móviles ni en la red de invitados) y, si el PC tiene varias redes, elige otra en el desplegable **«¿Los móviles no conectan? Prueba otra red»** que sale bajo el QR. Más soluciones en [Problemas de red](#problemas-de-red).

Si el puerto 3000 está ocupado, el servidor usa el siguiente libre y el QR se actualiza solo.

## Cómo se juega

- **Joystick**: moverse. **Atacar**: golpe hacia donde miras. **Bloquear** (mantener): para el 80 % del daño, venga de donde venga, pero vas más lento y el escudo se gasta. **Los de cerca aguantan más**: Caballero y Bárbaro reciben siempre un 25 % menos de los enemigos y el Pícaro un 30 %; al parar golpes, el escudo del Caballero se gasta la mitad y el de los otros dos un 25 % menos (`armor` y `shieldCost` en `shared/config.js`). **Esquivar**: un salto rápido en el que no te pueden dar.
- Los esqueletos avisan antes de golpear con un **círculo rojo** bajo los pies: es el momento de esquivar o bloquear.
- **Jefes** (uno al final de cada zona y el jefazo final): Huesitos el Portero, El Rey Champiñón, La Archimaga de las Campanadas, El Yeti Cuñado, Belcebú del Cotillón, Tragauvas la Dragona y El Último Hueso del Año. Antes de cada ataque especial el suelo se marca en **rojo** y se va llenando: sal de ahí o esquiva en el último momento (bloquear mirando al jefe también ayuda). A mitad de vida se enfadan (barra morada): van más rápido y estrenan ataque. Cada jefe pelea en una **arena redonda** propia (`BOSS_ARENA` en config, colores en `BOSS_LOOKS` de client-host/scene.js y decorado en client-host/arenas.js) rodeada de un foso: lava, ciénaga tóxica, magia morada, agua helada, fuego rosa de verbena, río de mosto y el abismo del Fin de Año.
- **Esqueleto élite** (salas avanzadas): grande, con espada de jefe; hace un pisotón en círculo y lanza un abanico de bolas de fuego y hielo.
- **Tipos de esqueleto**: esbirro (persigue y pega), guerrero (más duro), **berserker** (dos espadas, muy rápido y frágil), **tanque** (escudo grande: de frente casi no le haces nada, rodéalo o usa un combo), **arquero** (ballesta, se queda lejos) y **mago elemental** (bolas de fuego que te queman o de hielo que te ralentizan; bloquéalas y no te pasa nada).
- **Campaña** (`ACTS` en shared/content.js): 6 zonas de 3 salas con 3 oleadas cada una, la sala del jefe (con otro aspecto) y la **Hoguera**, y al final el jefazo. Al limpiar una sala se abre la reja del norte; cuando todos la cruzáis, empieza la siguiente. A quien se queda atrás se le espera 20 s si ya ha cruzado al menos la mitad (60 s si no, o en la Hoguera) y luego aparece con el grupo (`STRAGGLER` en shared/config.js). Los enemigos salen en sitios al azar, lejos de los jugadores, y cada zona los trae más numerosos y duros (`ACT_SCALE`). La tienda y los puntos solo se usan en la Hoguera, y lo comprado dura hasta la siguiente.
- **Caído**: si te quedas sin vida, un aliado tiene que quedarse a tu lado 3 segundos para levantarte (verás un anillo verde llenándose). Al limpiar una sala, todos los caídos se levantan.
- Si caéis todos, sale el resumen. **Enter** repite la sala en la que estabais. Si ganáis, **Enter** vuelve a la pantalla de unirse.
- La vida de cada uno se ve en su móvil, y el móvil vibra cuando te dan.
- **Habilidad especial** (botón morado, con su espera en segundos): Caballero **Carga** (arrolla a los enemigos, se los lleva por delante y acaba con un porrazo que aturde a todos los de alrededor), Bárbaro **Torbellino** (golpe alrededor), Maga **Meteoro** (cae delante y quema), Pícaro **Sombra** (salta de enemigo en enemigo dando tajos sin que le puedan dar, vuelve a su sitio y se queda escondido: mientras se ve violeta y con «¡OCULTO!» encima no lo ven ni le pueden dar, y su siguiente golpe pega mucho más).
- **Experiencia y niveles**: al acabar cada oleada todos ganan XP, y más quien mata. Cada nivel da un punto: cuando tienes puntos aparece una ★ arriba en el móvil. Entre oleadas (o con la reja abierta, o en el resumen) se gastan en la Hoguera en Vida, Daño, Velocidad o Habilidad especial. La especial de cada clase empieza en el nivel 1 y sube hasta el 5 (más daño y alcance; el 5 es una versión espectacular: Carga del Campeón, Torbellino Infernal, Lluvia de meteoros, Danza de sombras, Tormenta de flechas). Valores en `SPECIALS` de shared/skills.js.
- **Se guarda todo**: nivel, XP y mejoras se guardan en el PC. Si vuelves otro día con el mismo móvil, pulsa **Continuar**. Ajustes en `shared/skills.js`.
- **Continuar otro día**: en el menú, **Empezar en** elige la zona (o **Jefazo final**). Empezáis en la Hoguera anterior, con al menos el nivel y las monedas de esa altura (quien tenga más nivel, lo conserva). Ajustes en `STARTS` (`shared/content.js`).
- **Elementos**: pulsa hasta 2 elementos (se ven encima de tu personaje y en el móvil) y luego **Atacar**: el golpe lanza el combo y vacía la cola. Un elemento solo ya hace algo (fuego quema, hielo ralentiza, rayo salta entre enemigos, tierra empuja); dos juntos hacen un combo (fuego+hielo vapor que ciega, hielo+rayo congela, fuego+tierra ola de lava…). La tabla completa está en `shared/combos.js`. Los combos atraviesan el escudo del tanque.

## Modo prueba (para probarlo solo)

Marca **Modo prueba** en el lobby y únete con un móvil. Teclas en el PC:
**1-7** ir al principio de esa zona (7 = jefazo final) · **J** jefe de la zona · **H** Hoguera de la zona · **N** acabar la oleada · **G** invencible ·
**B** añadir un bot compañero (pelea y te levanta si caes) · **V** quitar bots · **X** +3 puntos de mejora.
Mientras está activo no se guarda el progreso. Lógica en `server/testmode.js`.

## Desarrollo

```bash
npm install
npm start          # servidor + pantalla + mandos
npm test           # tests de la lógica del servidor
```

| Comando | Qué hace |
| --- | --- |
| `npm start` | Arranca el servidor, la pantalla y los mandos |
| `npm test` | Tests rápidos de la lógica (jugadores, reconexión, protocolo, combos) |
| `npm run bots -- 7` | Conecta 7 móviles falsos que se mueven y atacan (prueba de carga) |
| `npm run inspect-glb -- assets/kaykit` | Lista mallas y animaciones de cada `.glb` |

Variables de entorno: `PORT` (puerto inicial, 3000 por defecto), `HOST_IP` (fuerza la IP del QR), `DATA_DIR` (carpeta de los personajes) y `ABRIR=1` (abre el navegador al arrancar; lo usan los lanzadores).

## Problemas de red

**Windows: el móvil no carga la página.** La primera vez que arrancas, Windows pregunta si permites a Node.js en la red: marca **Redes privadas** y acepta. Si no salió el aviso:

1. Panel de control → Firewall de Windows Defender → *Permitir una aplicación a través del Firewall*.
2. Pulsa *Cambiar configuración*, busca **Node.js JavaScript Runtime** y marca la casilla **Privada**.
3. Comprueba que tu wifi está como red **privada** (Configuración → Red e Internet → tu wifi → Tipo de perfil de red: Privada).

**El router aísla a los clientes wifi** (pasa en wifis de invitados, hoteles y algunos routers de operadora): los móviles no ven al PC aunque estén en la misma red. Soluciones:

- Activa el **punto de acceso del PC** (Windows: Configuración → Red e Internet → Zona con cobertura inalámbrica móvil) y conecta los móviles a esa red.
- O activa el **punto de acceso de un móvil** y conecta a él el PC y los demás móviles.

Después vuelve a arrancar `npm start` para que el QR muestre la IP nueva.

## Estructura

```
Jugar.bat      Lanzador para Windows (doble clic)
iniciar-mac.command  Lanzador para Mac
server/        Servidor: Express, WebSocket, simulación a 30 Hz, persistencia
client-host/   Pantalla del PC: Three.js, cámara isométrica, lobby con QR. post.js es el acabado de la imagen
               (resplandor, penumbra fuera de la sala, color por zona), quality.js decide si se quita y team.js, las fichas
client-pad/    Mando del móvil: HTML/CSS/JS puro, joystick y botones táctiles
shared/        Config, protocolo, combos, modelos, animaciones y contenido (jefes, oleadas, frases)
assets/        kaykit/ (modelos 3D), audio/ (música y efectos opcionales) y ui/ (logo, iconos)
data/          Vacía. Los personajes se guardan fuera del juego (ver «Cómo jugar en la fiesta»)
scripts/       bots.mjs, inspect-glb.mjs y safari/ (pruebas en Safari y en un iPhone simulado: Actions → Safari)
test/          Tests (npm test)
docs/          Prompt para Claude Code, guía de modelos KayKit y guía para ChatGPT y otras IA
```

## Protocolo de mensajes

WebSocket en `/ws`. Cada mensaje es JSON `{ "t": TIPO, ...datos }`. Definido en `shared/protocol.js`.

| Dirección | Tipo | Datos |
| --- | --- | --- |
| cliente → servidor | `hello` | `{ role: 'host' \| 'pad', token?, drops?, why? }` (primer mensaje obligatorio; `drops` y `why`: cortes que lleva el móvil y motivo del último) |
| móvil → servidor | `join` | `{ mode: 'continue' \| 'new', name?, cls? }` |
| móvil → servidor | `input` | `{ seq, mx, my, attack, dodge, block, special }` con `mx`, `my` en [-1, 1] |
| móvil → servidor | `emote` | `{ emote: 'dance' \| 'taunt' \| 'fart' \| 'love' }`: burla que se ve y se oye en la tele (`EMOTES` en content.js) |
| móvil → servidor | `retry` | `{}`: tras perder, cualquier jugador repite la sala desde el móvil (como Enter en el PC) |
| móvil → servidor | `locate` | `{}`: «¿dónde estoy?» (botón 📍): la tele marca al jugador con un haz de luz de su color |
| móvil → servidor | `buy` | `{ item: 'heal' \| 'maxhp' \| 'sharpen' \| 'phoenix' }`: compra en la tienda del mercader (solo en la Hoguera; precios en `SHOP`) |
| móvil → servidor | `spend` | `{ skill: 'hp' \| 'damage' \| 'speed' \| 'special' \| 'combo:<clave>' }`: gasta un punto (solo fuera de combate) |
| móvil → servidor | `element` | `{ el: 'fire' \| 'ice' \| 'lightning' \| 'earth' }`: añade un elemento a la cola (máx. 2) |
| PC → servidor | `start` | `{}` el anfitrión pulsa Enter: empieza, repite la sala tras perder o vuelve al lobby tras ganar |
| PC → servidor | `intro_done` | `{}` la intro o la frase del narrador al entrar en una sala ha terminado (o se ha saltado con Escape): llega la primera oleada (`WAVE.afterTalkS` después; como mucho `WAVE.talkMaxS`) |
| PC → servidor | `set_option` | `{ key: 'friendlyFire' \| 'extraSeat' \| 'testMode', value }` o `{ key: 'difficulty', value: 'normal' \| 'dificil' \| 'locura' }` o `{ key: 'startAt', value: índice de STARTS }` (plaza extra: de `MAX_PLAYERS` a `MAX_PLAYERS_LIMIT`) |
| PC → servidor | `test` | `{ cmd: 'god' \| 'skip' \| 'room' \| 'act' \| 'goto' \| 'bot' \| 'nobots' \| 'points' \| 'event', room? }` atajos del modo prueba (solo si está activo; con `act`, `room` es el acto; con `goto`, `'boss'` o `'camp'`) |
| PC → servidor | `pause` | `{}` tecla Esc o P: pausa o reanuda (el snapshot y `pad_state` llevan `paused`) |
| PC → servidor | `pause_action` | `{ action }` menú de pausa: `restart` repite la sala (tecla R), `lobby` vuelve al menú (tecla Q) con los héroes dentro |
| PC → servidor | `set_network` | `{ ip }` cambia la IP del QR (desplegable del lobby) |
| servidor → móvil | `welcome` | `{ token, profile: { name, cls, level } \| null }` |
| servidor → móvil | `joined` | `{ id, colorIndex, name, cls }` |
| servidor → móvil | `rejected` | `{ reason }` (partida llena, abierto en otra pestaña) |
| servidor → móvil | `pad_state` | `{ state, hp, maxHp, down, elements, level, xp, xpNext, points, skills, unlocks, canSpend, special, specialCd, shadow, charged, wallet, shop, shield, shieldBroken }` (solo cuando cambia; `shield` es el aguante del escudo de 0 a 1 en pasos de 5 %; `charged` es el nombre del ataque cargado de su clase) |
| servidor → PC | `lobby` | `{ url, qr, ip, ips, state, maxPlayers, maxPlayersLimit, options, players }` |
| servidor → PC | `snapshot` | `{ time, state, room, roomName, roomCount, doorOpen, phase, phaseTimer, wave, players, enemies, projectiles, events }` a 20 Hz |
| servidor → PC | `summary` | `{ result: 'gameover' \| 'victory', room, players: [{ name, kills, damage, revives, falls, coins, bestChain, … }], grape? }` (`grape`: quien ganó la pelea por la última uva) |
| ambos | `ping` / `pong` | `{ c, rtt? }` (el móvil pregunta cada `PAD_LINK.pingMs`; `rtt` es lo que tarda la ida y vuelta en ms) |

Cada `snapshot` lleva `st`, la hora del servidor en ms cuando se tomó (sale justo después de cada tick); la tele interpola con esa hora, no con la de llegada, para que el movimiento no dé saltitos. En `snapshot`, cada jugador lleva `hp`, `maxHp`, `down`, `act` (`attack`, `block`, `dodge`), `revive` (0 a 1) e `invuln`; cada esqueleto `type`, `hp`, `state` (`spawn`, `chase`, `windup`, `recover`), `boss` y `big` si es un enemigo gigante (`BIG_ENEMY` en config.js, 20 %); el kamikaze lleva `fuse` en `fx` con la mecha encendida; jugadores y esqueletos llevan `fx` (estados: `burn`, `slow`, `frozen`, `stun`, `blind`) y los jugadores `elements` (su cola). Los jefes llevan `phase2` en la fase 2; el jefazo lleva además `form` (forma actual) y `forms` (cuántas tiene), y cambia de `type` al transformarse: cada forma empieza con la vida llena. Mientras se transforma, el `snapshot` y el estado del mando llevan `trance` (en `padState` vale `'uva'` si es la presentación de «Todos contra todos»): todo está parado y nadie recibe daño (`BOSS_EVOLVE_S`); acaba con el evento `tranceEnd`. `zones` son las zonas rojas de los ataques: `shape` (`circle` con `r` y a veces `holes`, huecos seguros; `ring` con `r0` y `r`; `rect` con lado `s`; o `line` con `ang`, `len` y `w`), `left` y `total` en segundos, `show` si solo se dibuja en sus últimos segundos (ataques en cadena) y `burn` cuando es un charco que se queda quemando. Los proyectiles llevan `kind` (`orb` o `arrow`), `el` (elemento de la bola) y `mine` si es de un jugador (`big` si es la bola de fuego cargada). Los jugadores llevan en `fx` `charging` mientras mantienen Atacar y `charged` cuando el ataque cargado está listo, además de `charge` (0 a 1) para el anillo de carga de la tele. Mientras defienden llevan `shield` (aguante del escudo, 0 a 1) y `shieldBroken` si se les ha roto. `pickups` (`kind`: `coin`, `potion`, `rage`, `haste`, `shield`; `blink` antes de desaparecer) y `breakables` (`kind`: `barrel`, `crate`, `keg` = barril explosivo) son el botín y las cajas; `traps` son los pinchos (`state`: `down`, `warn`, `up`). En la pelea por la última uva `phase` es `finale` y `phaseTimer` lo que queda. `roomEvent` es el evento sorpresa de la sala (`blackout`, `ice`, `confetti`, `drunk`; `ROOM_EVENTS` en content.js) y `slowmo` va a true durante la cámara lenta del golpe final al jefe. `events` son los sucesos desde el último snapshot (`attack`, `hit`, `hurt`, `block`, `shieldBlock`, `element`, `combo`, `comboLocked`, `special`, `bossAttack`, `bossPhase`, `zoneHit`, `blink`, `weak`, `resist`, `xp`, `levelUp`, `skill`, `dodge`, `death`, `down`, `revive`, `wave`, `waveCleared`, `roomCleared`, `roomEnter`, `shoot`, `explode`, `pickup`, `break`, `chain`, `chainEnd`, `shielded`, `finale`, `grapeWin`, `charged`, `buy`, `spikes`, `bossIntro`, `bossEvolve`, `emote`, `shieldBreak`, `locate`, `miss` (un volador esquiva el golpe), `fuse` (un kamikaze enciende la mecha)…), que la pantalla usa para sonidos, animaciones y avisos.

El joystick se envía en coordenadas de pantalla (x a la derecha, y hacia arriba). El servidor lo convierte a dirección del mundo con `stickToWorld()` según el ángulo de la cámara, así "arriba" en el móvil es "arriba" en la tele.

**Reconexión:** cada móvil guarda un token en `localStorage`. Si se corta la wifi o se bloquea la pantalla, el mando se reconecta solo y recupera su personaje y su color (el hueco se guarda 3 minutos, `RECONNECT_GRACE_S`). El móvil no espera a que el navegador avise del corte: si pasa 2,5 s sin noticias abre otra conexión (`PAD_LINK`), y el servidor deja quieto al héroe de un mando callado y lo da por desconectado a los 4 s (`PAD_SILENCE`). Cada entrada y cada corte se apuntan en `conexion.log`, junto a los personajes guardados, con el motivo, la respuesta de la wifi y el modelo de móvil.

## Fases

| Fase | Qué queda jugable | Estado |
| --- | --- | --- |
| 1 | QR, lobby y mando con joystick; cápsulas moviéndose | ✅ |
| 2 | Ataque, esquivar, bloquear, esqueletos y oleadas, en salas encadenadas | ✅ |
| 3 | Elementos y combos con efectos, más tipos de esqueleto | ✅ |
| 4 | Progresión guardada, habilidades y reconexión | ✅ |
| 5 | Modelos KayKit, animaciones, escenario, sonido y jefes (ataques avisados, 2 fases, debilidades) y élite | ✅ |
| 6 | Prueba con 7 jugadores (bots), pausa, plaza extra, chuleta de la fiesta y pulido | ✅ |

El plan completo y el prompt para Claude Code están en [`docs/prompt-claude-code.md`](docs/prompt-claude-code.md).

## Créditos

Ver [CREDITS.md](CREDITS.md).
