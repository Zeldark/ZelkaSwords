# Plan de «Caos en Nochevieja 2 - El Retorno de Tragauvas»

Mismo juego cooperativo, servidor y mandos que la v1, con aspecto realista tipo Diablo y campaña propia. Es un proyecto personal para jugar con amigos: sin gastos y solo con material gratuito que se pueda redistribuir. Cómo va cada cosa: [v2-estado.md](v2-estado.md).

## Decisiones pendientes de Miguel

![Los dieciséis candidatos a héroe](img/v2-heroes.jpg)

1. **Héroes.** Los modelos subidos son de dos calidades. Caballero, arquera (`forest-archer`) y ninja (`shadow-ninja`) son detallados y traen todas sus animaciones. Los otros trece son más sencillos (texturas casi lisas) y solo traen reposo, andar y correr; los golpes se los podemos prestar de los detallados, y funciona, pero al lado del caballero se nota la diferencia.
   - **Recomendación:** arquera para la clase de arco y ninja para el pícaro. Para las otras dos, bajar de [vinish.dev](https://vinish.dev/free-3d-models/) los de la misma serie: **North Viking** (bárbaro) y **Old Wizard** (mago).
   - Si se prefiere lo que ya hay: `barbarian`, y `wizard`, `sorceress`, `archmage` o `battlemage` para la magia.
2. **Clases nuevas** (paladín, clérigo, monje, druida, bardo, elfo espadachín). Propuesta: dejarlas para después de las cinco de siempre. Cada una necesita su especial, sus iconos y equilibrio.
3. **Orden de los actos y sus jefes**, en la tabla de abajo.

## Campaña propuesta

Dos salas de oleadas y una de jefe por acto (la del final, solo jefe). Los nombres son provisionales.

| Acto | Lugar | Enemigos | Jefe |
| --- | --- | --- | --- |
| 1 | Cripta del Cava | esqueletos, zombi, araña | Dragón de huesos (`bone-dragon`) |
| 2 | Bosque | duende, lobo, araña, limo | Dragón del bosque (`forest-dragon`) |
| 3 | Cementerio | zombi, momia, espantapájaros, caballero fantasma | Dragón de tormenta (`storm-dragon`) |
| 4 | Montaña helada | lobo, esqueletos, caballero fantasma | Dragón de hielo (`ice-dragon`) |
| 5 | Castillo | vampiro, caballero fantasma, esqueletos | Dragón acorazado (`armoured-war-dragon`) |
| Final | Salón de las Uvas | esqueletos que invoca | Tragauvas (`fire-dragon`) |

## Bloques

A, B y C pueden ir a la vez: no comparten archivos salvo `shared/v2/indice.js`, donde cada uno toca solo su apartado.

| Bloque | Archivos | Hecho cuando |
| --- | --- | --- |
| **A. Héroes** | `shared/v2/heroes/`, `test/v2-heroes.test.js` | Cada clase con modelo se puede elegir, corre sin patinar, pega cuando toca y tiene cargado, especial, defensa, golpe, caída y gestos |
| **B. Enemigos y jefes** | `shared/v2/enemigos/`, `shared/v2/jefes/`, `test/v2-enemigos.test.js` | Los nueve enemigos y los cinco dragones tienen ficha, y cada jefe, dos fases con ataques distintos |
| **C. Salas** | `shared/v2/salas/`, `client-v2/salas/`, `test/v2-salas.test.js` | Las salas de los actos 1 y 2, cada acto con su decorado y su luz. Mientras B no acabe, con esqueletos |
| **D. Juntar** (quien dirige) | `ACTOS` en `indice.js`, equilibrio | Acto 1 jugable de principio a fin, visto en pantalla. Después, el resto |
| **E. Efectos y sonido** | `client-host/vfx.js`, `client-v2/` | Fuego, hielo, rayo y veneno con las partículas de Kenney; un aliento distinto por dragón |
| **F. Remate** | varios | Trampas, cajas, Hoguera, historia y voz; prueba con móviles y con 6 jugadores |

D va después de A, B y C. E y F, después de D. Decorados de los actos 3 a 6: segunda ronda de C.

**Cómo se trabaja:** quien dirige lanza un `programador` por bloque, con el nombre del bloque y lo que haya decidido Miguel. Cuando acaba, el `revisor` mira su rama; quien dirige la junta en `v2-sala-prueba`, pasa `npm test`, lo mira en pantalla y se lo enseña a Miguel. El `explorador`, solo para dudas concretas.

## Cómo se añade cada cosa

Copia una ficha que ya exista, cambia lo que haga falta y suma su línea en `shared/v2/indice.js`. `npm test` avisa si falta un modelo, un clip, un número o el crédito.

**Héroe** (`shared/v2/heroes/<id>.js`; ejemplo: `knight.js`). El `id` es el de la v1: `knight`, `barbarian`, `mage`, `rogue` o `ranger`.
- `rules`: lo que cambia respecto a `CLASSES` de la v1. `special` y `charged`: lo que cambia de `SPECIALS` y `CHARGED` (`shared/skills.js`).
- `look`: modelo y animaciones (ver abajo). `dye` tiñe con el color del jugador solo la tela azul de esos materiales; `tint`, el material entero.

**Enemigo** (`shared/v2/enemigos/<id>.js`; ejemplo: `skeleton_minion.js`).
- `rules`: completo, no hereda nada de la v1. Los comportamientos de `ENEMIES` (`shared/config.js`) sirven tal cual: `ranged`, `shield`, `split`, `ghost`, `fuse`, `evade`, `abilities`…
- `abilities`: ataques nuevos, `{ id: { as: 'slam', … } }`, con `as` apuntando a uno de `ABILITIES` (`shared/content.js`).

**Jefe** (`shared/v2/jefes/<id>.js`; ejemplo: `boss_dragon.js`). Como un enemigo, y además `boss`: nombre, vida, `attackEvery`, `attacks`, `phase2Attacks`, `phaseLine` e `intro`. Los que invocan deben decir a quién (`enemy`), y tiene que ser un enemigo de la v2.

**Animaciones** (`look.actions`): `{ acción: { clip, hit, at, from, speed, len, hold, fade } }`, o una lista para ir alternando.
- Obligatorias: `idle`, `run`, `attack` y `death`. Convienen `hit` y `spawn`; en héroes, `dodge`, `block` y `emote_*`; en jefes, una con el nombre de cada ataque.
- `hit` es el segundo del clip en que cae el golpe. El juego acelera o frena el clip para que coincida con las reglas.
- `runSpeed`: los metros por segundo del clip de correr. `tris`: triángulos tras aligerarlo (héroe 22000, enemigo 11000, jefe 34000).
- `borrow: ['castle-knight.glb']`: coge de otro modelo los clips que este no traiga, aunque el esqueleto sea distinto.
- `node scripts/v2-golpes.mjs <modelo.glb>` mide `hit` y `runSpeed`; `node scripts/v2-glb.mjs <modelo.glb>` lista materiales y clips.
- `runSpeed` sale bien en los que andan. Los que flotan o saltan dan 0: ponles la velocidad de sus reglas.

**Sala.** Los datos van en `shared/v2/salas/<id>.js` (nombre, frase y oleadas para 4 jugadores) y el decorado en `client-v2/salas/<theme>.js`; `theme` es el `id` si no se dice otra cosa, y varias salas pueden compartirlo. Ejemplo: `cripta.js` en los dos sitios.
- El decorado exporta `build(sala)` y `mood` (colores de luna, cielo, fuego y ambiente; ver `BASE` en `client-v2/scene.js`).
- Se construye con las piezas de `client-v2/kit.js`. `suelo`, `pretil`, `reja` y `niebla` van en todas; como mucho, 6 antorchas o braseros.
- (0, 0) es el centro. Deja libres los 24 × 16 m donde se pelea y el paso de la puerta, al fondo en el centro (4 m).
- Lo que vaya pegado al muro del fondo lleva `{ norte: true }`: ese muro baja al abrirse la reja para no tapar la sala siguiente.

**Mirarlo sin jugar** (con `npm run v2` en marcha): http://localhost:3100/v2/visor.html para ver un modelo con botones, y `?id=knight&hoja` para una hoja con todas sus acciones. En el juego, con la casilla «Modo prueba»: N acaba la oleada, K quita vida al jefe, B añade un bot y G hace invencible.
