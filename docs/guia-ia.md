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

Pásale primero a ChatGPT el bloque de estilo y luego pide las 4 imágenes **de una en una**. Guárdalas en `assets/ui/` como `intro-1.jpg` … `intro-4.jpg` (o mándaselas a Claude y las coloca él). Mientras no estén, la intro usa el fondo del menú con emojis.

**Bloque de estilo (pegar una vez):**

> Voy a pedirte 4 ilustraciones para la intro de un videojuego de fiesta llamado «Caos en Nochevieja». Todas con el mismo estilo: cartoon 3D tipo juguete (personajes «chibi» cabezones, como figuras de plástico de colores), iluminación cálida de antorchas y luz azul de luna, colores vivos y saturados, tono gracioso. Formato horizontal 16:9 (1920×1080). Sin texto, sin letras, sin números, sin logotipos ni marcos. Deja la franja inferior (el 25 % de abajo) más oscura y sin nada importante, porque ahí irá el subtítulo.

1. `intro-1.jpg` (texto: «31 de diciembre. Faltan unas horas para las campanadas…»):
   > Imagen 1: un castillo medieval de noche en Nochevieja, nevando. En la torre principal, un gran reloj marca las 11 y pico. Fuegos artificiales lejanos en el cielo y guirnaldas de fiesta en las almenas. Ambiente tranquilo, de antes de la fiesta.
2. `intro-2.jpg` (texto: «…y un ejército de esqueletos ha robado TODAS las uvas del reino.»):
   > Imagen 2: un grupo de esqueletos chibi simpáticos y torpes huyendo a escondidas por el patio del castillo con sacos enormes llenos de uvas verdes. Uvas cayendo por el suelo y entre sus costillas; uno lleva un racimo en la cabeza como si fuera un gorro. Tono travieso y gracioso.
3. `intro-3.jpg` (texto: «Sin uvas no hay año nuevo: os quedaríais en este año para siempre. Y en lunes.»):
   > Imagen 3: un salón de banquete vacío y triste: 12 platitos sin uvas sobre la mesa y, en la pared, un calendario gigante atascado en «lunes 31», con una cara de agobio dibujada. Copas de cava sin servir y confeti en el suelo. Gracioso y un poco dramático.
4. `intro-4.jpg` (texto: «Coged la espada. El cava no se va a enfriar solo.»):
   > Imagen 4: cinco héroes chibi en pose heroica a la entrada de una mazmorra con antorchas: un caballero con espada y escudo, un bárbaro con un hacha enorme, una maga con un báculo de fuego, un pícaro encapuchado con dos dagas y una arquera con arco. Uno de ellos lleva una botella de cava como si fuera un arma. Épico pero gracioso.

## Imágenes del epílogo (5)

Salen al ganar, antes de las puntuaciones. Mismo método que la intro: pega el bloque de estilo y pide las imágenes **de una en una**. Guárdalas en `assets/ui/` como `final-1.jpg` … `final-5.jpg` (o mándaselas a Claude). Mientras no estén, sale el fondo del menú con emojis.

**Bloque de estilo (pegar una vez):**

> Voy a pedirte 5 ilustraciones para el final feliz de un videojuego de fiesta llamado «Caos en Nochevieja». Mismo estilo que la intro: cartoon 3D tipo juguete (personajes «chibi» cabezones, como figuras de plástico de colores), colores vivos y saturados, tono gracioso. Aquí ya es celebración: mucha luz dorada, fuegos artificiales, confeti. Formato horizontal 16:9 (1920×1080). Sin texto, sin letras, sin números, sin logotipos ni marcos. Deja la franja inferior (el 25 % de abajo) más oscura y sin nada importante, porque ahí irá el subtítulo. Los héroes son siempre estos cinco: un caballero con espada y escudo, un bárbaro con un hacha enorme, una maga con báculo de fuego, un pícaro encapuchado con dos dagas y una arquera con arco.

1. `final-1.jpg` (texto: «El Último Hueso del Año se deshace en mil huesecillos. Huele a cava y a victoria.»):
   > Imagen 1: en un salón del trono oscuro con columnas doradas, un esqueleto rey gigante con corona explota en una nube de huesecillos que salen volando, como un piñata. Los cinco héroes, de espaldas a la cámara en primer plano, se tapan la cara de la explosión. Chispas doradas y burbujas de cava en el aire.
2. `final-2.jpg` (texto: «Entre sus costillas aparecen las uvas robadas. Todas. Contadas. Y ni una pasa.»):
   > Imagen 2: sobre el suelo del salón del trono, entre un montón de huesos y una corona caída, aparece un tesoro brillante: sacos y cofres desbordando uvas verdes relucientes, con un brillo mágico como si fuera oro. Los héroes chibi las miran con la boca abierta y los ojos como estrellas.
3. `final-3.jpg` (texto: «Corréis a la plaza del reino con los bolsillos llenos de uvas. Faltan diez segundos.»):
   > Imagen 3: los cinco héroes corriendo a toda prisa por una calle nevada de un pueblo medieval de noche, con los bolsillos, el casco y la capucha llenos de uvas que se les van cayendo. Al fondo, una plaza con un gran reloj en una torre marcando casi las doce y vecinos esperando. Mucho movimiento, gracioso.
4. `final-4.jpg` (texto: «Doce campanadas, doce uvas, y nadie se atraganta. Bueno, uno. Pero poco.»):
   > Imagen 4: en la plaza bajo el gran reloj marcando las doce, los cinco héroes en fila comiéndose las uvas con los mofletes hinchados. El bárbaro se está atragantando y el caballero le da palmadas en la espalda. Campanas vibrando, primeros fuegos artificiales.
5. `final-5.jpg` (texto: «Fuegos artificiales, abrazos y un esqueleto arrepentido bailando la conga. ¡Feliz año nuevo, héroes!»):
   > Imagen 5: gran fiesta en la plaza del castillo con el cielo lleno de fuegos artificiales de colores y confeti. Los héroes y los vecinos brindan con cava y se abrazan, y un esqueleto con gorrito de fiesta encabeza una conga detrás de ellos, muy contento. Muy alegre y luminoso, la imagen más festiva de todas.

## Iconos de los botones del mando (opcional)

El mando ya trae iconos dibujados para cada clase. Si quieres unos más bonitos, pídelos a ChatGPT y guárdalos en `assets/ui/` con estos nombres (el mando los usa en lugar de los dibujados en cuanto existen):

> Pídeme iconos de botón de videojuego, PNG 512×512 con fondo transparente, objeto blanco y gris claro con contorno oscuro grueso y pequeños toques de color, estilo cartoon, centrado, sin texto, dejando un 10 % de margen en todos los lados (que no se corte nada).

- Ataque: `btn-attack-knight.png` (espada), `btn-attack-barbarian.png` (hacha a dos manos), `btn-attack-mage.png` (báculo con orbe de fuego), `btn-attack-rogue.png` (dos dagas cruzadas), `btn-attack-ranger.png` (arco con flecha).
- Habilidad especial: `btn-special-knight.png` (escudo embistiendo, Carga), `btn-special-barbarian.png` (torbellino, Torbellino), `btn-special-mage.png` (meteorito en llamas, Meteoro), `btn-special-rogue.png` (capucha con ojos en la sombra, Sombra), `btn-special-ranger.png` (flechas cayendo del cielo, Lluvia de flechas).
