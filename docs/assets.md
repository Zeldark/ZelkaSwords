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

Los modelos y las armas de cada clase se eligen en `shared/models.json`, y las animaciones en `shared/animations.json`. La sala se monta en `client-host/scene.js` (`buildDungeon`).

## Animaciones útiles

| Acción | Animación |
| --- | --- |
| Quieto / correr | `Idle_A`, `Running_A` (esqueletos: `Skeletons_Idle`, `Skeletons_Walking`) |
| Atacar | `Melee_1H_Attack_Chop`, `Melee_Dualwield_Attack_Slice` (pícaro), `Ranged_Magic_Spellcasting` (mago), `Melee_2H_Attack_Spin` (jefe) |
| Bloquear / esquivar | `Melee_Blocking`, `Melee_Block_Hit`, `Dodge_Forward/Backward/Left/Right` |
| Golpeado / muerte | `Hit_A`, `Hit_B`, `Death_A` (esqueletos: `Skeletons_Death`, `Skeletons_Death_Resurrect`) |
| Aparecer | `Spawn_Ground`, `Skeletons_Spawn_Ground`, `Skeletons_Awaken_Floor` |
| Celebrar | `Skeletons_Taunt` |

## Packs que no hemos metido (y por qué)

Se quedan en tu PC por si hacen falta. Ninguno es necesario para este juego.

| Pack | Motivo |
| --- | --- |
| Medieval Hexagon | Pueblos y castillos en hexágonos: bueno para un mapa exterior, no para la mazmorra |
| Forest Nature | Árboles, rocas y hierba: solo si hacemos una sala de bosque |
| Board Game Bits | Dados, fichas y monedas; la mazmorra ya trae monedas |
| Resource Bits | Lingotes y pepitas: posible botín más adelante |
| RPG Tools Bits | Herramientas (yunque, mapas, antorchas sueltas) |
| Mixed Bag | Cosas variadas (cadenas, guitarras, ídolos) |
| Platformer, Prototype, Block Bits | Piezas de plataformas y prototipado, otro estilo |
| City Builder, Space Base, Restaurant, Furniture | Ciudad moderna, espacio, cocina y muebles: no pegan en una mazmorra |

## ¿Falta algo?

Para este juego no. Con Adventurers + Skeletons + Character Animations + Dungeon están cubiertos jugadores, enemigos, jefes, animaciones y escenario. Las clases se repiten entre jugadores y se distinguen por el anillo de color y el nombre. Lo único que no es KayKit es el audio (ver `assets/audio/README.md`) y las imágenes 2D (logo e iconos, ver `docs/guia-ia.md`).
