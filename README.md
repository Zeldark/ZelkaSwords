# ZelkaSwords

Juego cooperativo local de acción isométrica 3D con espadas y magia elemental (combinar elementos), para jugar en una fiesta. La pantalla del juego es el navegador del PC conectado a la tele y cada jugador usa **su móvil como mando**: escanea un QR y se abre una web, sin instalar nada.

- De 1 a 7 jugadores (por defecto 6, cambia `MAX_PLAYERS` en `shared/config.js`).
- Servidor autoritativo en Node.js; el móvil solo envía inputs.
- Personajes provisionales con cápsulas de colores; los modelos KayKit se añaden en la Fase 5 sin tocar la lógica.

## Arrancar

Necesitas [Node.js](https://nodejs.org) 20 o superior.

```bash
npm install
npm start
```

1. Abre en el PC la dirección que aparece como **Pantalla** (`http://localhost:3000`) y ponla en pantalla completa (F11).
2. Escanea el QR con el móvil (o escribe la URL que aparece debajo). El móvil y el PC tienen que estar en la **misma wifi**.
3. Elige **Nuevo personaje** (o **Continuar** si ya jugaste), nombre y clase.
4. Cuando estén todos, pulsa **Enter** en el PC. Se puede entrar a mitad de partida con el QR pequeño de la esquina.

Si el puerto 3000 está ocupado, el servidor usa el siguiente libre y el QR se actualiza solo. Puedes forzar la IP del QR con `HOST_IP=192.168.1.50 npm start` si detecta una interfaz equivocada.

### Comandos

| Comando | Qué hace |
| --- | --- |
| `npm start` | Arranca el servidor, la pantalla y los mandos |
| `npm run bots -- 7` | Conecta 7 móviles falsos que se mueven y atacan (prueba de carga) |
| `npm run inspect-glb -- assets/kaykit` | Lista mallas y animaciones de cada `.glb` |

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
server/        Servidor: Express, WebSocket, simulación a 30 Hz, persistencia
client-host/   Pantalla del PC: Three.js, cámara isométrica, lobby con QR
client-pad/    Mando del móvil: HTML/CSS/JS puro, joystick y botones táctiles
shared/        Config, protocolo, combos y mapa de animaciones (lo usan servidor y clientes)
assets/        kaykit/ (modelos 3D) y ui/ (logo, iconos)
data/          players.json con los personajes guardados (no se sube a git)
scripts/       bots.mjs e inspect-glb.mjs
docs/          Prompt para Claude Code, guía de modelos KayKit y guía para ChatGPT y otras IA
```

## Protocolo de mensajes

WebSocket en `/ws`. Cada mensaje es JSON `{ "t": TIPO, ...datos }`. Definido en `shared/protocol.js`.

| Dirección | Tipo | Datos |
| --- | --- | --- |
| cliente → servidor | `hello` | `{ role: 'host' \| 'pad', token? }` (primer mensaje obligatorio) |
| móvil → servidor | `join` | `{ mode: 'continue' \| 'new', name?, cls? }` |
| móvil → servidor | `input` | `{ seq, mx, my, attack, dodge, block, special }` con `mx`, `my` en [-1, 1] |
| móvil → servidor | `element` | `{ el: 'fire' \| 'ice' \| 'lightning' \| 'earth' }` (Fase 3) |
| PC → servidor | `start` | `{}` el anfitrión pulsa Enter |
| PC → servidor | `set_option` | `{ key: 'friendlyFire', value }` |
| servidor → móvil | `welcome` | `{ token, profile: { name, cls, level } \| null }` |
| servidor → móvil | `joined` | `{ id, colorIndex, name, cls }` |
| servidor → móvil | `rejected` | `{ reason }` (partida llena, abierto en otra pestaña) |
| servidor → móvil | `pad_state` | `{ state: 'lobby' \| 'playing', elements }` |
| servidor → PC | `lobby` | `{ url, qr, state, maxPlayers, options, players }` |
| servidor → PC | `snapshot` | `{ time, players: [{ id, x, z, r, colorIndex, name, cls, connected }] }` a 20 Hz |
| ambos | `ping` / `pong` | `{ c }` |

El joystick se envía en coordenadas de pantalla (x a la derecha, y hacia arriba). El servidor lo convierte a dirección del mundo con `stickToWorld()` según el ángulo de la cámara, así "arriba" en el móvil es "arriba" en la tele.

**Reconexión:** cada móvil guarda un token en `localStorage`. Si se corta la wifi o se bloquea la pantalla, el mando se reconecta solo y recupera su personaje y su color (el hueco se guarda 60 s, `RECONNECT_GRACE_S`).

## Fases

| Fase | Qué queda jugable | Estado |
| --- | --- | --- |
| 1 | QR, lobby y mando con joystick; cápsulas moviéndose | ✅ |
| 2 | Ataque, esquivar, bloquear, esqueletos y oleadas | |
| 3 | Elementos y combos con efectos | |
| 4 | Progresión guardada, habilidades y reconexión | |
| 5 | Modelos KayKit, animaciones, escenario y sonido | |
| 6 | Prueba con 7 móviles y pulido | |

El plan completo y el prompt para Claude Code están en [`docs/prompt-claude-code.md`](docs/prompt-claude-code.md).

## Créditos

Ver [CREDITS.md](CREDITS.md).
