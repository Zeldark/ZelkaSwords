# Qué pedir a ChatGPT y a otras IA

Reparto de trabajo: **Claude Code** escribe y prueba el código. **ChatGPT** hace imágenes 2D (logo, iconos, fondos) e ideas y textos. Para **personajes 3D animados, KayKit** es mucho más fiable que cualquier generador de IA.

| Necesitas | Herramienta | Estado |
| --- | --- | --- |
| Logo, título e iconos de elementos | ChatGPT (imágenes) | ✅ Hecho (`assets/ui/`) |
| Fondos de menú y del mando | ChatGPT (imágenes) | ✅ Hecho (`lobby-bg.jpg`, `summary-bg.jpg`) |
| Ideas: nombres, jefes, oleadas, frases | ChatGPT (texto) | ✅ Hecho en `shared/content.js` (3 jefes, 15 oleadas, frases y premios). Usa los prompts de abajo si quieres más |
| Props sueltos (cofre, antorcha, estandarte) | ~~Meshy, Tripo~~ | ✅ No hace falta: los traen Dungeon, Halloween y Holiday de KayKit |
| Personajes con animación | KayKit | ✅ Hecho: Adventurers + Skeletons + Character Animations (sin Mixamo) |
| Efectos de sonido | OpenGameArt (CC0) | ✅ Hechos: 13 efectos en `assets/audio/` (créditos en CREDITS.md). Para cambiar uno, sustituye su `sfx-<nombre>.mp3` |
| Música | OpenGameArt (CC0) | ✅ Hecha: lobby, batalla y jefes en `assets/audio/` |

Guarda las imágenes en `assets/ui/` y el audio en `assets/audio/` (nombres en [assets/audio/README.md](../assets/audio/README.md)). Apunta cada uno en [CREDITS.md](../CREDITS.md) y luego pide a Claude Code que los use.

## Contexto para pegar al empezar una conversación

Pega esto primero en ChatGPT (o cualquier otra IA) para que todas las respuestas encajen con el juego:

```text
Estoy haciendo un videojuego original llamado provisionalmente ZelkaSwords: cooperativo local para 1 a 7 jugadores, acción isométrica 3D con espadas y magia elemental, para jugar en una fiesta de fin de año. La pantalla es la tele y cada jugador usa su móvil como mando.
Estética: cartoon low-poly medieval, colores saturados, bordes gruesos, ambiente de mazmorra con antorchas. Los personajes son caballero, bárbaro, mago y pícaro; los enemigos son esqueletos (esbirro, guerrero, mago) y un jefe cada 5 oleadas.
Hay 4 elementos: Fuego (naranja), Hielo (azul claro), Rayo (amarillo) y Tierra (marrón con musgo). Se combinan de dos en dos.
Es un diseño propio: no copies personajes, logos ni nombres de otros juegos.
```

## Imágenes (ChatGPT)

**Iconos de los cuatro elementos** (`assets/ui/icon-fire.png`, `icon-ice.png`, `icon-lightning.png`, `icon-earth.png`):

```text
Crea 4 iconos de videojuego, 512x512, fondo transparente, estilo cartoon low-poly con borde grueso y colores saturados: Fuego (llama naranja), Hielo (cristal azul claro), Rayo (rayo amarillo), Tierra (roca marrón con musgo). Mismo estilo, misma luz y mismo grosor de borde en los cuatro. Sin texto.
```

Si salen en una sola imagen, pide: «Ahora dame cada icono por separado, 512x512, fondo transparente».

**Logo** (`assets/ui/logo.png`):

```text
Crea el logo de un juego cooperativo de espadas y magia elemental para fiestas con amigos. Estilo cartoon medieval, espada cruzada con llamas y hielo, título en letras gruesas. Fondo transparente, formato horizontal. Dime 3 nombres alternativos para el juego.
```

**Iconos de acciones del mando** (`assets/ui/btn-attack.png`, etc.):

```text
Crea 4 iconos de botón para un mando táctil de videojuego, 256x256, fondo transparente, silueta blanca con borde oscuro grueso, sin texto: Atacar (espada), Esquivar (pies con estela de movimiento), Bloquear (escudo), Especial (estrella mágica). Mismo estilo y grosor en los cuatro.
```

**Fondo del lobby** (`assets/ui/lobby-bg.jpg`):

```text
Crea un fondo de 1920x1080 para la pantalla de espera de un videojuego: interior de mazmorra cartoon low-poly, muros de piedra, antorchas encendidas, luz cálida, poco detalle en el centro para que se lea un código QR y una lista de nombres encima. Sin personajes y sin texto.
```

**Pantalla de resumen** (`assets/ui/summary-bg.jpg`):

```text
Mismo estilo que el fondo anterior, 1920x1080: la misma mazmorra tras una batalla, huesos de esqueleto por el suelo y un cofre abierto brillando. Zona central despejada. Sin texto.
```

Consejos: pide siempre «mismo estilo que la imagen anterior» para que todo combine, y revisa que el fondo sea transparente de verdad (no un damero dibujado).

## Ideas y datos (ChatGPT u otra IA de texto)

Estos prompts piden la respuesta en el formato de los archivos del repo, para pegarla o pasársela a Claude Code.

**Equilibrar combos** (para `shared/combos.js`):

```text
Este es el archivo de combos de mi juego (pego shared/combos.js abajo). Propón valores equilibrados para partidas de 10 a 15 minutos con 6 jugadores: que ningún combo domine, que las mezclas sean más fuertes que un elemento solo pero con algo de riesgo. Devuélveme el objeto COMBOS completo con las mismas claves y campos, y una línea explicando cada cambio.
[pega aquí el contenido de shared/combos.js]
```

**Diseñar jefes:**

```text
Diseña 3 jefes esqueleto originales para mi juego (uno cada 5 oleadas: oleadas 5, 10 y 15). Para cada uno: nombre en español, aspecto (que se pueda hacer con un modelo de esqueleto low-poly más grande y algún prop), 3 ataques con señal visual clara antes de golpear, a qué elemento es débil y resistente, y cómo escala su vida con el número de jugadores (1 a 7). Formato: lista breve, sin relleno.
```

**Oleadas:**

```text
Propón una tabla de 15 oleadas para un juego cooperativo con esqueletos esbirro, guerrero y mago. Columnas: oleada, esbirros, guerreros, magos, jefe (sí/no). Pensado para 4 jugadores; añade una regla simple para escalar con 1 a 7 jugadores. Devuélvelo también como array JSON [{ wave, minion, warrior, mage, boss }].
```

**Textos y humor para la fiesta:**

```text
Escribe en español, con humor ligero y apto para todos: 20 frases cortas (máximo 40 caracteres) para cuando cae un jugador, 10 para cuando lo reviven, 10 para cuando empieza una oleada de jefe y 10 títulos graciosos para el resumen final (por ejemplo "Más daño a sus amigos"). Devuélvelo como JSON { fall: [], revive: [], boss: [], awards: [] }.
```

## Props 3D (Meshy, Tripo u otro texto a 3D)

Solo para objetos que no se mueven. Exporta en `.glb`, comprueba la licencia del plan que uses y revisa la malla en <https://gltf-viewer.donmccurdy.com> antes de meterla.

```text
Low-poly stylized medieval wooden treasure chest with iron bands, cartoon style, bright saturated colors, thick shapes, game-ready, under 3000 triangles, single object, no base, no background.
```

```text
Low-poly stylized wall torch with iron holder and orange flame, cartoon dungeon style, game-ready, under 1500 triangles, single object.
```

```text
Low-poly stylized hanging war banner with simple sword emblem, cartoon medieval style, saturated colors, game-ready, under 2000 triangles, single object.
```

Si la malla sale sucia o pesada, usa el equivalente de KayKit Dungeon o Kenney: es más rápido que arreglarla.

## Sonido y música

> Ya hay efectos y música CC0 de OpenGameArt en `assets/audio/`. Esto es por si quieres cambiar alguno.

ChatGPT no genera audio. Busca en Kenney (audio), freesound.org y Pixabay con estas palabras clave, y apunta autor y licencia de cada archivo en CREDITS.md:

| Sonido | Buscar |
| --- | --- |
| Golpe de espada | `sword slash`, `sword hit` |
| Bloqueo | `shield block`, `metal clang` |
| Esquivar | `whoosh`, `swoosh` |
| Fuego / hielo / rayo / tierra | `fire burst`, `ice crack`, `electric zap`, `rock impact` |
| Esqueleto | `bones rattle`, `skeleton death` |
| Subir de nivel | `level up`, `power up` |
| Música | `medieval battle loop`, `dungeon ambient` (Pixabay Music) |

Puedes pedir a ChatGPT: «Dame 10 términos de búsqueda en inglés para encontrar sonidos de [X] en freesound.org» si no encuentras algo.

## Imágenes de la intro (4)

Guárdalas en `assets/ui/` como `intro-1.jpg` … `intro-4.jpg` (horizontal 16:9, sin texto). Mientras no estén, la intro usa el fondo del menú con emojis. Mismo estilo que el logo y los fondos (cartoon, colores vivos, mazmorra medieval).

1. `intro-1.jpg`: «Ilustración cartoon 16:9, sin texto: un castillo medieval de noche en Nochevieja, un gran reloj en la torre marcando casi las 12, fuegos artificiales lejanos, nieve. Estilo juego de dibujos, colores vivos.»
2. `intro-2.jpg`: «Ilustración cartoon 16:9, sin texto: un grupo de esqueletos simpáticos y torpes huyendo de noche con sacos llenos de uvas, uvas cayendo por el suelo y por sus costillas. Tono gracioso.»
3. `intro-3.jpg`: «Ilustración cartoon 16:9, sin texto: un calendario gigante atascado en el 31 de diciembre, con una cara de agobio, y un caballero mirándolo con horror. Tono gracioso.»
4. `intro-4.jpg`: «Ilustración cartoon 16:9, sin texto: cuatro héroes (caballero, bárbaro, maga y pícaro) en pose heroica a la entrada de una mazmorra, uno lleva una botella de cava en lugar de escudo. Colores vivos.»
