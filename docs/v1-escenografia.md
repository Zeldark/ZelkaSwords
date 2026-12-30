# Escenografía de la v1

Objetivo: que las salas normales luzcan como las de jefe, con el estilo de siempre (dibujos, colores vivos) y texturas con más detalle. Rama `v1-escenografia`; `main` no se toca hasta que Miguel lo pruebe y diga que sí.

## Cómo se hace una zona

Cada zona tiene su archivo en `client-host/` y exporta un objeto como `PUEBLO` (pueblo.js):

- `calle(p, x, z, w, d)`: suelo de fuera de la sala y del pasillo de entrada.
- `pintar(p, W, D, tema)`: suelo de la sala. `p` es el pincel de `suelos.js` (`piedra`, `losa`, `arco`, `hiladas`, `tarima`, `mancha`, `charco`, `sueltos`, `grano`).
- `montar(t)`: lo que va de pie. `t` trae `P` (pieza de KayKit), `add` (malla propia), `light`, `flame`, `agua`, `time` (reloj para materiales que se mueven), `guirnalda`, `rand`, `halfW`, `halfD`, `norte`, `tema`.
- `muestras(time)` (opcional): una malla pequeña con cada material de tipo nuevo, para compilarlo al abrir la pantalla y que no dé un tirón. El atlas no hace falta si es `MeshStandardMaterial` con `map` y `emissiveMap`, como el del pueblo.

En `BIOMES`, `zona: ELOBJETO` la activa. Las paredes, muros y objetos propios se hacen con `Piezas` (obra.js) y una sola imagen por zona.

## Lo que hay que respetar

- La sala mide 24 x 16 y se ve desde el sureste. El servidor no conoce el decorado: dentro de la sala solo cosas pegadas al muro norte y al oeste, a menos de 1,2 del muro. Las piezas grandes van fuera, al oeste.
- Al norte, fuera, hay 4 de hueco hasta la sala siguiente: nada más alto de 2,1 (los postes finos y las cuerdas sí pueden). Al sur y al este, nada más alto de 0,2 junto al borde.
- Suelo sin rojos vivos ni contrastes fuertes en el centro: las zonas rojas de peligro y los muñecos tienen que verse.
- Como mucho 6 luces por sala: hay 12 para la actual y la siguiente, y si faltan se encienden de golpe al entrar.
- Las texturas propias de una sala van en `userData.texturas` para que se liberen; las de la zona se crean una vez.
- Los lienzos se crean con `LIENZO` y `canvasTexture` (lienzo.js): si no, en Safari salen vacíos.

Para mirar: `npm start` y abrir `http://localhost:3000/salas.html?sala=20` (flechas para cambiar, A abre la reja).

## Estado

- [x] El Pueblo en Fiestas (salas 20 a 22)
- [x] Mazmorras (0 a 2) · Bosque (5 a 7) · Cementerio (10 a 12) · Nieve (15 a 17) · Castillo (25 a 27)
- [x] Suelos de las salas de jefe (`jefes.js`) y la Hoguera (`hoguera.js`)
- [x] Salas de jefe rehechas (`arenas.js`): borde, puentes, foso y una construcción propia por jefe. Encima del foso, solo lo que tiene sentido que esté ahí; lo alto, al fondo
- [ ] Limpieza sin prisa: el montaje genérico de `buildRoom` y `THEMES` en `scene.js` ya no los usa ninguna zona

## Segunda capa (30-12-2026)

`client-host/adornos.js` añade a las cinco zonas (todas menos el pueblo) lo que faltaba al norte, al fondo y al este:
criptas y árboles con farolillos, casas-seta, puentes y molino, abetos con luces, iglús y trineo, celdas con esqueletos,
el tesoro, armaduras, lámparas de araña, vidrieras, setos y fuente helada. `scene.js` llama a `adornar(t)` después de
montar la zona. La tabla `SALAS` dice qué lleva cada sala y `ZONAS` lo común a las tres.

- No gasta luces de verdad: los charcos de luz del suelo son `Halos` (mallas que suman color).
- Al norte, lo alto (hasta 2,9) pegado al muro; al este, nada más alto que su distancia al borde.
- Siguiente paso: repasar con Miguel cada zona, sala por sala. A `main` solo con su sí.

### Repaso zona por zona

- **Cementerio** (30-12-2026): tumbas irregulares, suelo con microdetalle, muros caídos (`DERRUMBES` en cementerio.js),
  vegetación seca, objetos funerarios, niebla tenue dentro y una pieza principal por sala (Parca, espantapájaros, entrada del mausoleo).
  Con el visto bueno de Miguel.
- **Bosque** (30-12-2026): piezas en `maleza.js` (matas, helechos, troncos, raíces, tocones, árboles, restos del campamento),
  árboles que asoman por el borde (`ARBOLES_OESTE` y `ARBOLES_ESTE` en adornos.js), sombras de copas, hojas, musgo y tierra pintados,
  y camino de borde irregular. Dentro de la sala solo hay vegetación baja, que se pisa. Con el visto bueno de Miguel.
- **Nieve** (30-12-2026): piezas en `escarcha.js` (montones, cosas nevadas, muñecos, puestos, esquís, señales, barreras),
  colocadas en `adornos.js`. En `nieve.js`, el suelo con pisadas, surcos que se cruzan o se pierden, placas de hielo y nieve
  acumulada. `NIEVE.fuera` pinta también el terreno del este y del sur (otras zonas pueden definirlo igual).
- **Mazmorras** (30-12-2026): piezas en `ruinas.js` (cascotes, columnas, guardianes, armeros, sepulcros, estanterías, vagonetas,
  grúa), colocadas en `adornos.js`. En `mazmorra.js`, paños de muro rotos, mojados y remendados (`PANOS` y `HUECOS`), un tono de
  piedra por sala (`TONOS`), losas que faltan y remiendos. Dentro de la sala, solo grupos bajos que se pisan. Con el visto bueno de Miguel.
- **Castillo** (30-12-2026): piezas exclusivas en `palacio.js` (columnas, estatuas, cortinajes, balcones, retratos, mesas servidas,
  horno, chimenea, Gran Reloj, músicos), colocadas en `adornos.js`. Las tres salas van a más: cocinas, banquete y baile. En `castillo.js`,
  suelos con la esfera del reloj y `fuera(p, tema)` con la galería del este. Con el visto bueno de Miguel.
- **Sin tirones al cambiar de sala** (30-12-2026): la sala siguiente se monta a trocitos mientras se juega (`turnos.js`), y con la reja abierta
  se adelanta ya la de después. Los talleres de `adornar` y `montarArena` apuntan las piezas (`aplazar`) y las hacen luego (`cocer`).
  Al medir, dibujar a 60 por segundo y sin otro juego abierto: si no, los parones salen inflados.
- **Pueblo** (30-12-2026): piezas en `aldea.js` (vecinos, faroles, bancos, macetas, tendederos, carteles, carros, mesas de género,
  escenario, mesas largas, restos de fiesta), colocadas en `adornos.js`. Va de plaza a mercado y a plaza de celebración. En `pueblo.js`,
  puestos de varios tamaños y cerrados (`ponPuesto`) y `fuera`, que alarga la calle al este y al sur. Lo del centro de la plaza es bajito
  porque encima se pelea. Con el visto bueno de Miguel.

### Salas de jefe, una a una

- Cada sala puede tener medidas propias en `ROOM_SIZES` (shared/config.js); `antes` y `despues` alargan los pasillos para que quepa.
  El encuadre y la claridad van en `VISTAS` (scene.js). Una prueba comprueba que ninguna sala pisa a la siguiente.
- La barra de vida del jefe tapa el 10 % de arriba de la pantalla: lo importante de la fachada tiene que quedar por debajo.
- **1, el Portero** (30-12-2026): `portero.js`. Un 20 % más de diámetro, puerta-fortaleza con calavera, borde doble y roto, emblema en el
  suelo, armas y huesos en la orilla, fuegos en grupo y ceniza (`forja` en ambient.js). Con el visto bueno de Miguel.
- **2, el Rey Champiñón** (30-12-2026): `champinon.js`. Se pelea en un círculo como el del Portero, pero la orilla sobresale en lóbulos (`orla`, en
  jefes.js; solo aspecto) y las raíces cruzan el foso y siguen pintadas en el suelo (`RAICES`). Trono de raíces bajo una seta gigante, setas con luz
  en vez de braseros, resplandor que late (`t.brillo`), burbujas, niebla y esporas (`dominio` en ambient.js). Con el visto bueno de Miguel.
- Cada jefe puede cambiar el borde (`borde`) y la orilla de fuera (`ondas`) en su objeto de `JEFES`.
- **3, la Archimaga** (30-12-2026): `archimaga.js`. Torre del reloj con arcos, engranajes y balcones; doce campanas contadas (una rota). Lo que se mueve
  (manecillas, engranajes, campanas, péndulos, libros) va con `suelto`. En el suelo, doce fases de la luna; polvo de estrellas (`astral` en
  ambient.js). Con el visto bueno de Miguel.
- **4, el Yeti** (30-12-2026): `yeti.js`. Boca de cueva con colmillos de hielo y una lengua que prolonga la arena (solo aspecto; `hueco` quita las
  rocas de delante), huellas y golpes en el suelo, expedición destruida, árboles arrancados y ventisca. Fuera la sombrilla y la barbacoa.
  Con el visto bueno de Miguel.
- **5, Belcebú** (30-12-2026): `belcebu.js`. Escenario grande con pasarela, bola de discoteca con cuernos y gorro, focos que barren, pista que
  cambia de luces al compás (floja a propósito, para no tapar los avisos rojos), orilla alargada (`orlaFeria`, solo aspecto), tómbola, máquina
  de fuerza, puestos, público de cartón y humo. `sinCuerda` quita los banderines de delante del escenario. Miguel siguió con el siguiente sin pegas.
- **6, Tragauvas** (30-12-2026): `tragauvas.js`. Bodega real de 23,4 de diámetro (un 30 % más), alargada hacia los lados (`orlaBodega`, solo
  aspecto; el foso la sigue), dos toneles gigantes, trono de barricas con la barrica real reventada, racimo de oro, vid, botelleros, muro
  derrumbado, zarpazos y pisadas. Con el visto bueno de Miguel.

- **Jefe 7, El Último Hueso: la Plaza de la Última Campanada** (`client-host/final.js`). Sin foso: la plaza flota sobre
  un vacío. Tres actos montados desde el principio, uno por forma del jefe: 23:59 (plaza entera), El Tiempo Roto (se
  parte) y 00:00 (solo el núcleo, con restos de las seis zonas). Se pelea siempre en el mismo círculo. Cada pieza dice en
  qué actos sale (`pieza`, `de`/`a`). Al cambiar de forma hay trance (`BOSS_EVOLVE_S`): nadie se mueve ni recibe daño.
  Con el visto bueno de Miguel. Falta medir los tirones con la gráfica libre.

### Después de los jefes

- [x] **El Campamento de las Campanadas** (`hoguera.js`, idea de Miguel del 30-12-2026): las seis Hogueras son el mismo claro, que evoluciona con `acto`. Se suma un recuerdo por jefe vencido (`RECUERDOS`), crecen el fuego y el campamento, y la salida anticipa la zona siguiente. En la última hay cielo violeta, grietas y el Gran Reloj. Pendiente del visto bueno de Miguel.
