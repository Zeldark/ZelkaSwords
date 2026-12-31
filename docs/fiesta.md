# Guía para la fiesta de Nochevieja

Chuleta para que la noche salga sin sustos. Imprímela o tenla abierta en el móvil.

## Unos días antes

- [ ] Descarga el ZIP de `main` y prueba `Jugar.bat` en **el mismo PC** y con **la misma wifi** de la fiesta.
- [ ] Prueba con 2 o 3 móviles de verdad (uno Android y uno iPhone, si puede ser): escanear el QR, jugar una sala y volver a entrar con **Continuar**.
- [ ] Si Windows preguntó por el Firewall y no le diste a **Permitir** en redes privadas, mira [Problemas de red](../README.md#problemas-de-red).
- [ ] Sube el volumen de la tele: hay música (lobby, batalla y jefes) y efectos. Si molesta, **M** silencia.

## El día 31, antes de que llegue la gente

1. PC conectado a la tele por HDMI y **enchufado a la corriente** (que no se suspenda).
2. Wifi de casa (no la de invitados: suele aislar los móviles entre sí).
3. Doble clic en **`Jugar.bat`**. Si sale el QR, todo va bien. Pulsa **F** para pantalla completa.
4. Haz clic una vez en la pantalla para que suene el audio.
5. Si sois 7, marca **Plaza extra** en el lobby.

## Durante la partida

| Tecla en el PC | Qué hace |
|---|---|
| **Enter** | Empezar (en el lobby) reintentar la sala (tras perder) o volver a la pantalla de unirse (tras ganar) |
| **P** | Pausa (para las uvas 🍇) |
| **M** | Silencio |
| **F** | Pantalla completa |

- Se puede entrar a mitad de partida con el **QR pequeño** de la esquina.
- Si un móvil se bloquea o se sale del navegador, al volver se reconecta solo con el mismo personaje (tiene 60 segundos).
- **Para que vuelvan a la partida** tras cerrar la pestaña: escanear el QR y pulsar **Continuar**.
- Si alguien quiere cambiar de clase: **Nuevo personaje** (empieza de nivel 1).

## Cómo se juega (para explicarlo en 1 minuto)

- **Joystick** a la izquierda para moverte. **Atacar**, **Bloquear** (mantén), **Esquivar** y **Especial** a la derecha.
- Cada clase ataca a su manera con **Atacar**: el **Caballero** con espada y escudo, el **Bárbaro** con un hacha que barre todo lo de delante, la **Maga** lanza bolas de fuego que explotan, el **Pícaro** acuchilla muy rápido con dos dagas y el **Arquero** dispara flechas. Los de distancia apuntan solos al esqueleto más cercano.
- **Hoguera:** después de cada jefe hay una sala de descanso. Solo ahí se compra (pulsa **🪙** en el móvil: poción de bolsillo, vida máxima, daño o pluma de fénix) y se gastan los puntos (**★**). Lo comprado dura hasta la siguiente Hoguera.
- **Cuidado con las trampas:** los barriles con anillo rojo explotan al golpearlos (también a vosotros) y los pinchos tiemblan justo antes de salir del suelo.
- **Ataque cargado:** mantén **Atacar** 2 segundos (el botón se rodea de un anillo dorado y vibra) y suelta. Caballero: **Tajo circular**; Bárbaro: **Golpe sísmico** que aturde; Maga: **Bola de fuego gigante**; Pícaro: **Abanico de cuchillos** a su alrededor; Arquero: **Multiflecha** en abanico. Cada nivel lo hace más fuerte (y más flechas).
- **Círculo rojo** bajo un esqueleto: va a pegar. **Suelo rojo** que se llena: ataque de jefe, sal de ahí o esquiva al final.
- Si caes, un amigo se queda 3 segundos a tu lado y te levanta.
- Entre oleadas, si tienes una **★** arriba en el móvil, gasta tus puntos en mejoras.
- Son 6 zonas (mazmorra, bosque, cementerio, montaña nevada, pueblo y castillo). Cada una tiene 3 salas de 3 oleadas, la sala del jefe y la Hoguera. Al final está el jefazo: 31 salas en total, más o menos una hora de partida.

## Si algo falla

| Problema | Solución |
|---|---|
| Los móviles no abren la página | Misma wifi (no datos móviles). Bajo el QR, prueba otra red en el desplegable. Firewall: permitir Node en redes privadas. |
| La wifi aísla los móviles | Activa el **punto de acceso** del PC o de un móvil y conectad todo ahí. |
| «La partida está llena» | Marca **Plaza extra** (7). Si alguien se fue, su hueco se libera al minuto. |
| No suena nada | Haz clic en la pantalla del PC. Comprueba que no esté en silencio (**M**). |
| El móvil se apaga solo | El juego intenta mantener la pantalla encendida; si no, sube el tiempo de bloqueo del móvil (iPhone: Ajustes → Pantalla y brillo → **Bloqueo automático**). |
| Algo raro de verdad | Cierra la ventana negra y vuelve a abrir `Jugar.bat`. Los personajes están guardados. |

## Si la tele es un Mac (Safari)

- Hace falta Node.js (https://nodejs.org, botón LTS).
- Abre el juego con doble clic en `iniciar-mac.command`. La primera vez macOS lo bloquea: ve a **Ajustes del Sistema → Privacidad y seguridad**, baja hasta el aviso y pulsa **Abrir igualmente** (en macOS 14 o anterior también vale clic derecho → **Abrir**). Después basta el doble clic. Hazlo unos días antes, no el 31.
- Si macOS pregunta si `node` puede aceptar conexiones entrantes, pulsa **Permitir**: si no, los móviles no entran.
- Safari tiene que ser **16.4 o más nuevo** (macOS Ventura 13.3 o posterior, o Safari actualizado). Si la pantalla sale en negro, actualiza Safari o usa Chrome.
- Haz **un clic** en la pantalla del juego (o pulsa una tecla) antes de empezar: Safari no deja sonar música ni voz hasta que tocas algo.
- Para la pausa usa **P**: en pantalla completa, **Esc** puede sacarte de ella.
- La tecla **M** silencia música, efectos y voz.
