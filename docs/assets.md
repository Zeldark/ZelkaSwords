# Catálogo de assets

Qué hay en `assets/kaykit/` y de dónde sale. Todo es de Kay Lousberg (KayKit) con licencia CC0; cada carpeta trae su `LICENSE.txt`.
Para ver las animaciones y mallas de un archivo: `npm run inspect-glb -- assets/kaykit/<carpeta>`.

## Lo que usa el juego

| Carpeta | Pack de origen | Qué hay | Para qué |
| --- | --- | --- | --- |
| `adventurers/` | Adventurers 2.0 | Knight, Barbarian, Mage, Rogue, Rogue_Hooded, Ranger + espadas, hachas, dagas, bastón, varita, libro, escudos, arco, ballesta, jarra | Jugadores y sus armas |
| `skeletons/` | Skeletons 1.1 | Skeleton_Minion, Warrior, Mage, Rogue + hoja, hacha, bastón, escudos, ballesta | Enemigos y jefes |
| `animations/` | Character Animations 1.1 | Rig_Medium: General, MovementBasic, MovementAdvanced, CombatMelee, CombatRanged, Special | Todas las animaciones (los personajes comparten esqueleto) |
| `dungeon/` | Dungeon Pack 1.1 | Las 211 piezas: suelos, muros, puertas, columnas, antorchas, estandartes, cofres, barriles, mesas, monedas… | La sala |
| `weapons/` | Fantasy Weapons Bits | 31 armas (espadas A–E, hachas, martillos, alabarda, lanza…) | Arma del jefe final y botín futuro |
| `halloween/` | Halloween Bits | Tumbas, huesos, calaveras, ataúdes, cripta, velas, farolas | Rincón de la cripta de los esqueletos |
| `holiday/` | Holiday Bits | Árbol decorado, regalos, campana, farolillo, corona, muñeco de nieve… | Toque de fin de año |
| `platformer/` | Platformer Pack 1.0 | Bomba roja (`bomb_A_red`) | La bomba del esqueleto bombardero |

Los modelos y las armas de cada clase se eligen en `shared/models.json`, y las animaciones en `shared/animations.json`. La sala se monta en `client-host/scene.js` (`buildDungeon`).

## Esqueletos chibi, limos y dragón

- **Chibi Skeletons** (`assets/chibi/`, CC BY 4.0, crédito en CREDITS.md): 13 esqueletos disfrazados con sus propias animaciones. Cambian el aspecto de esbirros, guerreros, berserkers, magos y élites según la zona (`variants` en `shared/models.json`): caballero, minero y vikingo en la mazmorra; granjero, vampiro y demonio en el cementerio; fiestero, Papá Noel, elfo, bufón, payaso, mago y el Rey (élite) en el castillo. Cogen las armas del tipo de esqueleto al que sustituyen.
- **Cute Animated Monsters** (`assets/monsters/Slime_*.gltf`): los limos (`slime`, que al morir se parte en dos `slime_small`). Cíclope, demonio verde y calavera en la mazmorra; seta, fantasma y Cthulhu (vuela) en el cementerio; pingüino, yeti y panda en el castillo.
- **Ultimate Monsters** (`assets/monsters/Dragon.gltf`, CC0): Tragauvas el Dragón, jefe sorpresa de las cocinas (oleada 12).
- Los tres traen sus animaciones dentro del modelo (`ownAnims` en models.json; conjuntos `chibi`, `slime`, `slimeFlying` y `dragon` en animations.json).

## Animaciones útiles

| Acción | Animación |
| --- | --- |
| Quieto / correr | `Idle_A`, `Running_A` (esqueletos: `Skeletons_Idle`, `Skeletons_Walking`) |
| Atacar | `Melee_1H_Attack_Chop`, `Melee_Dualwield_Attack_Slice` (pícaro), `Ranged_Magic_Spellcasting` (mago), `Melee_2H_Attack_Spin` (jefe) |
| Bloquear / esquivar | `Melee_Blocking`, `Melee_Block_Hit`, `Dodge_Forward/Backward/Left/Right` |
| Golpeado / muerte | `Hit_A`, `Hit_B`, `Death_A` (esqueletos: `Skeletons_Death`, `Skeletons_Death_Resurrect`) |
| Aparecer | `Spawn_Ground`, `Skeletons_Spawn_Ground`, `Skeletons_Awaken_Floor` |
| Celebrar | `Skeletons_Taunt` |

## Las tres zonas del viaje

Cada sala tiene una zona (`biome` en `shared/content.js` ROOMS) que decide suelo, muros, reja y luz (`client-host/scene.js` BIOMES):

| Zona | Salas | Piezas |
| --- | --- | --- |
| Mazmorra | 1-3 | Dungeon (suelo de piedra, muros, antorchas) + Halloween (tumbas) |
| Cementerio del bosque | 4-6 | Dungeon (suelo de tierra), Halloween (valla, farolillos, calabazas, tumbas), Forest Nature (árboles, matojos), Medieval Hexagon (torre y capilla de la Maga) |
| Castillo en fiesta | 7-9 | Dungeon (suelo de madera, ventanales, mesas largas), Restaurant (cocina y comida), Furniture (sofá, lámpara, cuadro), Holiday (árbol, regalos, alfombra) |

Solo se copian las piezas que se usan (carpetas `forest/`, `medieval/`, `restaurant/`, `furniture/` en `assets/kaykit/`).

## Packs que no hemos metido (y por qué)

Se quedan en tu PC por si hacen falta. Ninguno es necesario para este juego.

| Pack | Motivo |
| --- | --- |
| Board Game Bits | Dados, fichas y monedas; la mazmorra ya trae monedas |
| Resource Bits | Lingotes y pepitas: posible botín más adelante |
| RPG Tools Bits | Herramientas (yunque, mapas, antorchas sueltas) |
| Mixed Bag | Cosas variadas (cadenas, guitarras, ídolos) |
| Prototype, Block Bits (y el resto de Platformer) | Piezas de plataformas y prototipado, otro estilo (de Platformer solo se usa la bomba) |
| City Builder, Space Base | Ciudad moderna y espacio: no pegan con la historia |

## ¿Falta algo?

Para este juego no. Con los packs de arriba están cubiertos jugadores, enemigos, jefes, animaciones y escenario. Las clases se repiten entre jugadores y se distinguen por el anillo de color y el nombre. Lo único que no es KayKit es el audio (ver `assets/audio/README.md`) y las imágenes 2D (logo e iconos, ver `docs/guia-ia.md`).
