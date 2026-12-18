# Prompt para Claude Code

Este es el prompt original del juego. **La Fase 1 ya está hecha en este repositorio**, así que para seguir no hace falta pegarlo entero: abre Claude Code en la carpeta del repo y usa el prompt corto de continuación. Claude Code lee también `CLAUDE.md`, que resume las reglas.

## Prompt corto para continuar

```text
Lee CLAUDE.md, README.md y docs/prompt-claude-code.md. La Fase 1 ya está hecha.
Antes de escribir código, resume en 10 líneas tu plan para la Fase 2 y espera mi OK.
Al terminar, ejecútalo, comprueba que arranca y dime exactamente qué probar en el PC y en el móvil.
```

Cambia "Fase 2" por la fase que toque. Si un día te quedas sin tiempo:

```text
Recorta esta fase al mínimo jugable y deja lo demás en una lista de pendientes en docs/pendientes.md.
```

## Calendario

| Fase | Qué queda jugable | Objetivo |
| --- | --- | --- |
| 1 | QR, lobby y mando con joystick; cápsulas moviéndose | 19 dic ✅ |
| 2 | Ataque, esquivar, bloquear, esqueletos y oleadas | 21 dic |
| 3 | Elementos y combos con efectos | 24 dic |
| 4 | Progresión guardada, habilidades y reconexión | 26 dic |
| 5 | Modelos KayKit, animaciones, escenario y sonido | 28 dic |
| 6 | Prueba con 7 móviles y pulido | 30 dic |

El 31 es solo para jugar. Si una fase se alarga, recorta jefes o efectos, pero no toques la conexión por QR.

## Prompt completo (original)

```text
Eres mi ingeniero de videojuegos. Construye desde cero un juego cooperativo local de acción isométrica 3D con espadas, inspirado en Magicka (combinar elementos), para una fiesta de fin de año. La pantalla del juego es el navegador del PC (conectado a la tele) y cada jugador usa su móvil como mando, sin instalar nada: escanea un QR y se abre una web.

REQUISITOS
- 6 jugadores a la vez, escalable a 7. Toda la lógica depende de una constante MAX_PLAYERS (por defecto 6) en shared/config.js; nada de números fijos. Debe funcionar con 1 a 7 jugadores.
- El móvil es un mando táctil SIN giroscopio ni gestos. Joystick virtual a la izquierda (movimiento). A la derecha: Ataque, Esquivar, Bloquear, 4 elementos (Fuego, Hielo, Rayo, Tierra) y Habilidad especial.
- Unión por QR: el PC muestra un QR con la URL de la red local (http://IP-LAN:3000/play) y también la URL en texto. Detecta la IP LAN automáticamente con os.networkInterfaces, ignorando adaptadores virtuales (WSL, VirtualBox, Docker, VPN).
- Progresión persistente: cada móvil guarda un token en localStorage y el servidor guarda en data/players.json (nombre, clase, nivel, XP, puntos de habilidad, desbloqueos). Al volver a escanear se recupera el personaje. Pantalla de entrada: Continuar o Nuevo personaje.
- Combate tipo Magicka: el jugador pulsa hasta 2 elementos, que se muestran encima del personaje. Al atacar, la espada queda imbuida con esa combinación y se vacía la cola.

COMBOS (ajustables en shared/combos.js)
- Un elemento: Fuego = quemadura (daño en el tiempo). Hielo = ralentiza. Rayo = encadena a enemigos cercanos. Tierra = empuja y aturde.
- Dos iguales: versión potenciada del elemento.
- Fuego+Hielo: nube de vapor que ciega. Fuego+Rayo: explosión en área. Fuego+Tierra: ola de lava hacia delante. Hielo+Rayo: congela, y los congelados reciben daño extra. Hielo+Tierra: pinchos de hielo en línea. Rayo+Tierra: onda de choque.
- Fuego amigo: opción del anfitrión, desactivada por defecto.

STACK
- Node.js 20+, Express, ws (WebSocket) y qrcode. Un único comando: npm start.
- Cliente del PC: Three.js con módulos ES (usa Vite solo si simplifica de verdad), cámara isométrica ortográfica, modelos .glb con GLTFLoader y AnimationMixer.
- Cliente móvil: HTML, CSS y JS puro, pointer events con multitouch, pantalla completa, orientación horizontal, sin zoom ni scroll, pantalla siempre encendida (Screen Wake Lock API con alternativa), vibración si el navegador la soporta.
- Servidor autoritativo: simulación a 30 Hz y snapshots a unos 20 Hz; el PC interpola. El móvil solo envía inputs, nunca posiciones.
- Define el protocolo de mensajes en shared/protocol.js y documéntalo en el README.

ESTRUCTURA
server/, client-host/, client-pad/, shared/, assets/, data/, scripts/. Código sencillo y comentado, sin dependencias innecesarias.

MODELOS (KayKit, CC0)
- Estarán en assets/kaykit/ (Adventurers, Skeletons, Dungeon Remastered). Hasta que los pongamos, usa cápsulas y cubos de colores detrás de una función loadCharacterModel(clase), para cambiarlos después sin tocar la lógica.
- Crea scripts/inspect-glb.mjs, que liste mallas y nombres de animaciones de cada .glb, y un mapa configurable shared/animations.json (idle, correr, ataque, bloquear, golpeado, muerte).
- Cada jugador tiene un color propio (anillo bajo los pies y nombre encima). Define 7 colores bien distinguibles. Las clases pueden repetirse entre jugadores.

JUEGO
- Oleadas en una sala de mazmorra con esqueletos (esbirro, guerrero, mago) y un jefe cada 5 oleadas. Vida y cantidad de enemigos escalan con los jugadores conectados.
- Jugador caído: un aliado lo revive quedándose a su lado 3 s. Si caen todos, pantalla de resumen con XP por jugador y opción de reiniciar.
- XP al acabar cada oleada. Cada nivel da puntos de habilidad (vida, daño, velocidad, enfriamiento, desbloqueo de combos), que se gastan desde el móvil entre oleadas.
- Lobby: el PC muestra el QR y los jugadores unidos. El anfitrión pulsa Enter para empezar. Se puede entrar a mitad de partida.

ROBUSTEZ
- El móvil se reconecta solo sin perder personaje.
- Si el puerto 3000 está ocupado, usa el siguiente libre y actualiza el QR.
- En el README explica cómo permitir Node en el Firewall de Windows (red privada) y qué hacer si el router aísla a los clientes wifi: usar el punto de acceso del PC o del móvil.
- scripts/bots.mjs: conecta 7 clientes WebSocket falsos que se mueven y atacan, para probar la carga.

FORMA DE TRABAJAR
Trabaja por fases. Al terminar cada una, ejecútala, comprueba que arranca y dime exactamente qué probar. No pases a la siguiente sin mi OK.
Fase 1: servidor, QR, lobby y mando con joystick; los jugadores aparecen como cápsulas de colores moviéndose en una sala.
Fase 2: ataque, esquivar y bloquear, esqueletos con IA simple y oleadas.
Fase 3: elementos, combos y efectos visuales sencillos (partículas).
Fase 4: progresión persistente, habilidades desde el móvil y reconexión.
Fase 5: modelos KayKit con animaciones, escenario, sonido y jefes.
Fase 6: pulido, prueba con 7 jugadores y README para la fiesta.
Empieza por la Fase 1. Antes de escribir código, resume en 10 líneas tu plan y la arquitectura.
```
