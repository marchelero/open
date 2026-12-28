# Oficina pixel art v5 — sin escritorio telefónico, escritorios equipados, salida lateral y close-up con acompañante/pasillo

> PRD v5 del feature, a partir del feedback sobre v4: quitar el escritorio telefónico del Jefe que ocupaba espacio sin usarse, darle mejor espacio y escritorio al jefe IA (modelo), poner laptop y teléfono en todos los escritorios, impedir que los personajes caminen/salgan por el borde inferior, y mejorar el close-up (acompañante al hablar, pasillo al caminar, proporción de manos/objetos).

## Status
IMPLEMENTED — verificado con 52 tests unitarios, browser smoke (49 checks), capturas y gates del pack.

## Alcance

- **Escritorio telefónico del Jefe eliminado**: se quitó el mostrador rojo con línea directa y su hitbox del escenario; el espacio superior central queda libre para los pods. El pedido se sigue viendo en el pizarrón `LLAMADA DEL JEFE` (con teléfono resaltado al sonar), en el aviso telefónico de los jefes de modelo, en la tarjeta lateral `JEFE · LLAMADA` y en el close-up del Jefe (sin avatar).
- **Mejor espacio para el jefe IA (modelo)**: los pods suben al espacio liberado (`work.y0` 126), el jefe de cada modelo queda más arriba y con **escritorio ejecutivo ampliado** (`drawBossDesk`): laptop grande iluminada, teléfono, lámpara, taza, placa con la familia del modelo (`DEEPSEEK`, `GPT`, `MIMO`…) y nombre debajo; ancho adaptado a pods angostos.
- **Escritorios equipados**: todos los escritorios de agentes tienen **laptop y teléfono** (más taza) mediante `drawLaptop` integrado en `drawDesk`; los de jefe usan el escritorio ampliado con los mismos elementos.
- **Sin caminata por el borde inferior**: se quitó el carril inferior de paseo; los carriles de idle quedan dentro de los pods. El cruce entre zonas usa un pasillo central (`crossY`) en vez del borde inferior. La salida es **lateral derecha** (`exit { x: 1222, y: 592 }`), con tapete y flecha `→`; los pasantes salen caminando horizontalmente a la altura del piso y desaparecen al cruzar el borde, sin mostrar solo la cabeza abajo. Todos los actores quedan con pies/labels dentro del piso visible (`maxY <= 624` verificado).
- **Close-up con acompañante**: si el personaje está charlando, en reunión o un jefe lo visita, `actorPartner()` busca a la otra persona y la escena la dibuja en grande (escala 1.85) con su nombre/cargo y globo de diálogo; funciona para `chat`, `meet` y `visit` (jefe o agente visitado).
- **Close-up al caminar**: si `runtime.walking` es true (a su escritorio, a una zona, biblioteca, archivo, visita, pasillo), se muestra un **pasillo en primera persona** (`corridorPOV`): piso en perspectiva con líneas en movimiento, alfombra central desplazándose, puertas/ventanas, planta, luces, sombras de pasos y cartel `CAMINANDO → destino`, en vez de las manos.
- **Proporción de manos/objetos**: manos ~30×29 con dedos y pulgares más grandes, brazos/cuffs ~22/16 px; libros, teléfono, taza, plato, control, teclado y papeles se reescalaron para mantener proporciones coherentes entre escenas.
- **Tests**: smoke ampliado a 49 checks (sin escritorio del Jefe, jefe IA arriba, laptops/teléfonos, salida lateral, sin caminata en borde inferior, acompañante en close-up, pasillo al caminar).

## Criterios de aceptación

- [ ] AC5-01 Escritorio telefónico del Jefe eliminado del escenario; sin hitbox `supreme` en canvas.
- [ ] AC5-02 Jefe IA con más espacio y escritorio ejecutivo ampliado con placa del modelo.
- [ ] AC5-03 Todos los escritorios con laptop y teléfono.
- [ ] AC5-04 Nadie camina ni sale por el borde inferior; salida lateral derecha caminando.
- [ ] AC5-05 Close-up muestra al acompañante cuando habla/está en reunión/visita.
- [ ] AC5-06 Close-up al caminar muestra pasillo/piso/alfombra con destino.
- [ ] AC5-07 Manos y objetos proporcionados en el close-up.
- [ ] AC5-08 Sin regresión: 52 tests unitarios, browser smoke 49 checks, gates verdes, tokens 4898.
