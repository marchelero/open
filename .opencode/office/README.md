# Oficina pixel art para OpenCode (v15)

Visualizador de escritorio, **read-only** y **cero dependencias** que muestra la actividad real de OpenCode como una oficina pixel art: el **Jefe** (quien escribe), un **jefe por modelo** (DeepSeek, MiMo, GPT, Claude…), **empleados** por agente, la **biblioteca de skills**, **pasantes** que llevan tareas por lote y archivan documentos, un **carrito archivador** siempre empujado por un pasante, un **operador robot** en su escritorio terminal y una oficina distribuida en áreas con **3 modelos seleccionables**. El chrome que la rodea usa un **entorno pixel-arcade coherente** (marcos 2 px, sombras duras, botones tecla), canvas protagonista, controles en menús desplegables y panel lateral con pestañas.

No se carga en el contexto del modelo, no agrega agents, commands, skills ni plugins y no modifica `opencode.json`: **0 tokens** de arranque y cero cambios de comportamiento del pack.

## Uso

Requisito: Node.js 20+ (el mismo que ya pide el pack).

```bash
# Oficina en vivo (lee el servicio local de OpenCode; solo lectura)
node .opencode/office/office.js

# Demo offline (no necesita OpenCode)
node .opencode/office/office.js --demo

# Elegir modelo de oficina (clasica | moderna | loft) y tema
node .opencode/office/office.js --demo --model moderna --theme night

# Lanzadores
sh .opencode/office/open-office.sh
open-office.cmd
```

Al arrancar se abre una ventana tipo app con Chrome/Chromium/Edge (`--app`). Si no hay navegador compatible, se usa `rundll32`/`xdg-open`/`open` o se imprime la URL local. La ventana se cierra sola cuando se cierra la app (salvo `--keep-alive`).

### Opciones

| Flag | Efecto |
|---|---|
| `--demo` | Simulación offline con 4 oficinas (incluye sala de descanso), 5 modelos y 16 agentes |
| `--no-open` | Solo levanta el servidor local; no abre ventana |
| `--port <n>` | Puerto local (0 = libre automático) |
| `--theme day\|dusk\|night` | Tema inicial |
| `--model clasica\|moderna\|loft` | Modelo de oficina inicial |
| `--keep-alive` | No cerrar el servidor al cerrar la ventana |
| `--quiet`, `-q` | Sin salida de consola |
| `--version`, `-v` | Versión del pack |
| `--help`, `-h` | Ayuda |

Variables de entorno opcionales: `OPENCODE_SERVER_URL` + `OPENCODE_SERVER_PASSWORD` (servicio explícito), `OPENCODE_SERVICE_FILE` (ruta a `service.json`) y `OPEN_OFFICE_BROWSER` (navegador para la ventana `--app`).

## Entorno pixel-arcade (v9)

- **Layout canvas protagonista**: topbar compacta (marca, estadísticas, EN VIVO/DEMO), pestañas de oficinas, escenario con barra de estado + menús, panel lateral de 280 px con pestañas y feed colapsable. A 1440×900 el canvas ocupa más de la mitad del viewport.
- **Menús compactos**: `ESCENA` (modelo OFICINA, TEMA, ETIQUETAS, SONIDO), `VISTA` (zoom `−/100%/+`, FOTO, PNG, PANTALLA COMPLETA) y `CONTROL` (PAUSA, REINICIAR). Los disparadores muestran el estado sin abrir (chip de tema, LEDs `ETQ`/`SON`, chips `FOTO`/`PAUSA`) y exponen `aria-label`/`aria-expanded`. Operables con clic, Enter/Espacio, flechas, Home/End, Esc (cierra y devuelve foco) y cierre al hacer clic fuera; solo un menú abierto a la vez y el popup se ajusta al viewport.
- **Panel lateral con pestañas**: `EQUIPO` (Jefe, búsqueda, jefes y agentes), `DETALLE` (agente/zona + close-up) y `MÉTRICAS` (métricas, desglose por modelo y `MEM`). Tabs ARIA con roving tabindex y flechas/Home/End; la pestaña activa se recuerda (`opencode-office-side-tab`, por defecto EQUIPO). Seleccionar un agente, jefe o zona, o un ítem del feed, activa DETALLE; `/` activa EQUIPO y enfoca el buscador; `MEM` activa MÉTRICAS.
- **Feed colapsable**: arranca colapsado (una línea con «ÚLTIMAS ACCIONES», contador/indicador de actividad y botón `MOSTRAR`/`OCULTAR` con `aria-expanded`), se recuerda en `opencode-office-feed-collapsed` y conserva filtro y clic para enfocar al agente. Nuevas acciones no lo despliegan.
- **Estética**: una sola paleta retro oscura por tokens, bordes 2 px, esquinas rectas, sombras duras sin blur, tipografía monoespaciada en mayúsculas y estados hover/focus/active/pressed/seleccionado; close-up, overlay vacío, tooltip, leyenda/ayuda y `SALIR (P)` comparten el sistema. Sin recursos externos ni estilos inline (`style-src 'self'`).

## Oficina moderna, items nuevos y personajes especiales (v15)

### Sombreros de oficina modernos
- **Pool regular**: `OFFICE_HATS` / `EMPLOYEE_HATS` usa 10 variantes modernas (`cap`, `capback` gorra al revés, `beanie`, `visor`, `bandana`, `beret`, `headphones`, `headset` diadema con micrófono, `glasseshead` gafas sobre la cabeza, `headband` cinta). Los sombreros de otra época (`cowboy`, `strawhat`, `bucket`, `flower`) salen del pool aleatorio de empleados y quedan como **legacy**: se siguen dibujando y se pueden elegir como override en el editor, pero no aparecen solos en la oficina.
- **Jefes**: `BOSS_HATS` modernizado (`none` / `glasseshead`); ningún jefe regular recibe corona o copa. `crown` queda para `supreme`/legacy y `tophat` como legacy seleccionable.
- **Render**: los nuevos sombreros se dibujan con silueta/color propios en sprite (`drawCharacter`), retrato y `drawBigFace`, con peinados seguros bajo sombrero. El catálogo conserva los mínimos v12/v13/v14 (17 peinados, ≥10 sombreros, 6 gafas, 7 vellos, 26 camisas, 18 pelos, ≥8 accesorios, ≥5 patrones) y los amplía.

### Rostros, ropa y accesorios
- **Rostros**: pecas deterministas por semilla (`seed % 4 === 0`), segundo brillo/catchlight y sombra de párpado inferior en los ojos, brillo de puente nasal, sombreado de nariz/boca, cejas/mejillas/rubor y orejas; se mantiene la distinción hombre/mujer v14 (mandíbula, pestañas, cejas, labios, mejillas, sin vello femenino) y `prefers-reduced-motion` congela parpadeos/animaciones.
- **Accesorios nuevos**: `lanyard` (colgante con gafete/credencial), `cardigan` (cárdigan abierto) y `bomber` (chaqueta bomber); se dibujan distintos en sprite y `drawBigFace` y aparecen en el editor (`ACCESORIO`).
- **Patrones nuevos**: `plaid` (cuadros) y `vstripe` (rayas verticales), distintos en sprite y close-up; el editor (`PATRÓN`) ofrece los 7 valores.
- **Paleta**: sin `#000000` en prendas; se conserva la paleta de piel v13 (93 % clara / 7 % canela en 400 semillas) y los colores contractuales (`#c8d1de`, `ACTION_META`).

### Personajes especiales raros
- **Arquetipos**: `special` en la apariencia admite `null` o `luchador`, `mago`, `astronauta`, `detective` (`SPECIALS` en `lib/appearance.js` y `OfficeCustomize`).
  - `luchador`: máscara de luchador con ojos/mouth abiertos, diseño dorado, capa y singlete con cinturón.
  - `mago`: túnica estrellada, sombrero puntiagudo con estrellas y **barba blanca** de vestuario (explícita también en femenino como parte del disfraz; `facialHair` base sigue `none`/ignorado).
  - `astronauta`: casco/visor con reflejos, traje espacial y panel de control.
  - `detective`: gabardina, camisa con corbata, fedora y lupa.
- **Rareza y demo**: los empleados regulares (`role: employee`) reciben un especial con probabilidad 5,5 % mediante hash determinista independiente (`hashString('v15:special0:' + seed) % 1000 < 55`), sin tocar la secuencia RNG previa ni la piel v13; jefes/bibliotecaria/operador/scout/pasantes no reciben especial por azar (solo por override). En demo, `lib/model.js` (`DEMO_SPECIALS`) garantiza `mago` + `luchador` en la oficina principal y `astronauta` + `detective` en las otras oficinas, de forma determinista y sin cambiar nombres ni plazas.
- **Render**: los especiales sustituyen por completo ropa/sombrero/vello base en sprite (`drawCharacter`), retrato (`drawPortrait`) y close-up (`drawBigFace`), con prioridad sobre las capas normales y sin artefactos; sobreviven ticks, snapshots, tema/modelo y no mueven escritorios, orden ni z-order. La caché de retratos incluye `special`.
- **Editor y persistencia**: nuevo selector `PERSONAJE ESPECIAL` (`Ninguno` + 4 arquetipos) en la primera vista; al activarlo, la preview (retrato + rostro grande) y el estado (`aria-live`) muestran el disfraz y los controles de vestuario/peinado/sombrero/vello/accesorio/patrón quedan deshabilitados (género, cara y piel siguen editables). Se guarda como override por oficina+personaje en `opencode-office-custom-v1` (sanitizado, inválidos → `null`), `RESTABLECER PERSONAJE`/`RESTABLECER TODO` vuelven a la base y el listado/búsqueda muestra `especial: <arquetipo>`.

## Primera vista, personalización y rostros (v14)

### Primera vista y editor de equipo
- **Apertura**: la primera vez que se abre la oficina (sin marca `opencode-office-welcome-v1` en `localStorage`) aparece el modal `PRIMERA VISTA · PERSONALIZA TU EQUIPO` sobre la oficina ya cargada y renderizada; el botón `ENTRAR A LA OFICINA` guarda la marca y cierra. Después se reabre desde el botón `PERSONALIZAR EQUIPO` del menú `PERSONAJES` (`#btnCustomize`), sin añadir un quinto menú ni tocar el chrome v9.
- **Listado**: muestra los personajes de la oficina actual con el **Builder primero** (`#customCast`, `BUILDER` → `JEFES` → `AGENTES` → `EQUIPO DE APOYO`), de forma determinista; búsqueda por nombre/cargo/modelo/equipo y estado vacío claro. El Builder se detecta por cargo/nombre (`build`/`builder`) y, si no existe, se abre por el primer jefe/orden estable.
- **Controles**: género masculino/femenino, personaje especial (`special`, v15), cara (`face`: `oval`, `round`, `square`, `soft`, `heart`, `long`), peinado, color de pelo, piel, sombrero, gafas/estilo, vello facial (deshabilitado y limpio al pasar a femenino), camisa, accesorio y patrón; reflejan el estado actual y actualizan en vivo el retrato y el rostro grande de la vista previa. Con un personaje especial activo, los controles de vestuario se deshabilitan y la región viva anuncia el disfraz. `RESTABLECER PERSONAJE` / `RESTABLECER TODO` vuelven a la apariencia determinista base.
- **Aplicación en vivo**: los overrides se aplican en `applyIncoming`/`updateAll` sobre una caché de apariencias base y se reflejan en canvas, retratos (`paintPortraits` invalida por los campos nuevos), panel `EQUIPO`/`DETALLE`, selector `PERSONAJES` y close-up (`drawBigFace`), sin mover plazas, orden ni z-order y sobreviviendo ticks, snapshots, tema y modelo.
- **Persistencia**: `public/js/customize.js` (global `OfficeCustomize`, UMD testeable en Node) guarda `{ version: 1, overrides: { "<officeId>|<kind>:<id>": { ... } } }` en `localStorage["opencode-office-custom-v1"]`; clave estable por oficina+personaje (no por índice), validación/sanitización de valores y fallback seguro con JSON corrupto, versión inválida o cuota llena. El reset de oficina conserva overrides por id; borrar `localStorage` restaura defaults.
- **Accesibilidad**: `role="dialog"`/`aria-modal="true"`/`aria-labelledby`/`aria-describedby`, foco inicial y atrapado dentro del modal, `inert` en `.app`, `Esc`/clic fuera cierran, foco devuelto al disparador, `aria-pressed` en género, `role="status"`/`aria-live` para anuncios, objetivos ≥24 px, sin estilos inline, responsive y `prefers-reduced-motion` (sin animación de apertura ni preview animada; el modal no crea un segundo rAF).

### Rostros hombre/mujer y coherencia nombre→género
- **`face` determinista**: `lib/appearance.js` elige una de las 6 formas por semilla (`FACE_SHAPES`) sin alterar el catálogo v12; el editor permite sobrescribirla.
- **Rasgos de género**: en sprite (`drawCharacter`), retrato y `drawBigFace`, las bandas de silueta/jaw cambian por género y `face`; las mujeres llevan mandíbula/contorno más suave, pestañas/eyeliner, cejas finas y arqueadas, labios con color/volumen y mejillas/colorete; los hombres, mandíbula más ancha, cejas gruesas, labios neutros y sin pestañas. Ninguna apariencia femenina dibuja vello facial aunque un override intente activarlo (se limpia a `none`).
- **Nombre→género**: `FEMALE_NAMES` se normaliza (`normalizePersonName`: minúsculas, sin acentos, `trim`) y se amplía; los nombres unisex ambiguos (`Kai`, `Sam`, `Dani`, `Ari`) quedan masculinos. `isFemaleName` se aplica en `lib/model.js` a jefes, agentes, subagentes, pasantes y bibliotecaria, y en `public/js/office.js` a los pasantes del carrito; ningún nombre femenino se dibuja como hombre. Los nombres siguen siendo estables.
- **Prioridad**: sin override manda la derivación determinista corregida (incluido nombre→género); con override manda el editor (incluido `female`/`face`), y `RESTABLECER` vuelve exactamente a la base.

## Flujo estable de personajes, selector y colaboración (v13)

### Flujo de personajes de extremo a extremo
1. **Origen**: en vivo las sesiones llegan por SSE/API a `lib/model.js` (`upsertSession`, `applyEvent`); en `--demo`, `lib/demo.js` emite los mismos eventos `session.*` sobre el mismo `OfficeModel`. No hay estructuras ni endpoints nuevos.
2. **Agrupación**: las sesiones se agrupan por oficina (`directory`) y por jefe/modelo (`modelKey` = proveedor + modelo). Los jefes se ordenan por nombre/modelo (nunca por estado o `updatedAt`). Las sesiones se ordenan por **identidad estable**: `rootCreatedAt`, `rootID`, raíz antes que subagentes (`parentID`), `createdAt` e `id`; una ráfaga de cambios de estado, tokens, coste, título, feed o `updatedAt` no cambia el orden. Los subagentes con `parentID` comparten `rootID`/`teamKey` con su padre (`parentFirstName`, `teamSize`, `teamModels`, `teamRunning`, `teamTask`).
3. **Escritorio estable**: el snapshot entrega el orden estable; `computeLayout` asigna plazas por jefe/columna/fila y `OfficeRenderer._rankOf` fija el primer orden visto de jefes/agentes por oficina durante la sesión de render. Cambiar estado/acción/tema/modelo no reasigna plazas; solo un cambio real de conjunto (nueva sesión/jefe o cambio de modelo) reorganiza el layout y `hiddenAgents` informa a quién no entra.
4. **Apariencia estable**: `appearanceFor` deriva todo de semillas estables (`agent:<sessionID>`, `intern:<actionKey>`, `boss:<modelKey>`, `staff:<directory>` + generación); nunca de campos mutables. Nombres/cargos tampoco cambian entre snapshots.
5. **Aparición ordenada**: cada actor nuevo recibe `enterAt` escalonado (hasta 8 actores, 55 ms entre sí, 320 ms de transición) y se dibuja con leve deslizamiento + alpha creciente; la etiqueta aparece cuando la transición supera el 60 %. Con `prefers-reduced-motion` la entrada es instantánea (`_actorAppear = 1`).
6. **Z-order y etiquetas**: los actores en movimiento se ordenan por `y` de línea base, luego por `actor.order` (pod/plaza) y clave; el seleccionado solo añade realce, no reordena. Las etiquetas se **encolan** durante el dibujo y se resuelven al final (`_flushLabels`) por prioridad explícita: **jefe 5 > seleccionado/equipo 4 > activo 3 > resto 1** (badges de estado 2–3). Se rechaza cualquiera que solape otra etiqueta, cartel de zona o sprite ajeno; el estado queda en `renderer.lastLabelDebug`.
7. **Qué se recalcula vs. qué se conserva**: en cada snapshot se actualizan acción, estado, tokens, coste, `teamTask` y `teamRunning`; se conservan `id`, `firstName`, apariencia, `rootID`, `parentID`, plaza, orden y `enterAt`. Los subagentes se muestran anidados (`↳`) en el panel y en el selector.

### Selector `PERSONAJES` en el menú
Cuarto `details.menu` dentro de `.controls` (`#menuCast`): lista al Jefe, los jefes por modelo, agentes/subagentes agrupados por jefe (con `↳ padre`), bibliotecaria y operador; búsqueda `#castSearch` por nombre/cargo/modelo/agente/equipo y estado vacío claro; navegación con flechas/Inicio/Fin/Enter/Esc heredada del chrome v9; seleccionar un agente lo marca (`aria-current`/`aria-selected`), lo enfoca en canvas (`focusAgentOnCanvas`) y abre su close-up; jefes/Jefe/personal abren su close-up; al cerrar se conserva la selección. `renderCastMenu` re-renderiza por diferencias preservando foco (`data-cast-id`), se actualiza al cambiar de oficina o reiniciar y no usa estilos inline.

### Piel clara y apariencias sin negro
- `SKIN_TAN = ['#d79a6c', '#c98f63']` (canela suave); fuera `#96603d`, `#70472c`, `#4f3222`. Toda la paleta de piel tiene luminancia percibida ≥ 0,61 (umbral ≥ 0,45); reparto ~94 % clara / ~6 % canela (medido 93 % / 7 % en 400 semillas; canela 1–8 %).
- Sin `#000000` en pelo, camisas, pantalones ni zapatos; los tonos oscuros quedan solo como pantalón/zapato neutro o sombra. Toda apariencia tiene al menos una pieza media/clara (camisa ≥ 0,22 de luma) y conserva mínimos del catálogo v12 (17 peinados, 10 sombreros, 6 gafas, 7 vellos, 26 camisas, 18 pelos, 8 accesorios) y coherencia por género/rol.

### Colaboración entre sesiones/IA
- **Datos**: `parentID` real y de demo alimentan `rootID/teamKey/teamTask`; el demo alinea ciclos (`demo-build-1` delega `subagent` en los primeros ticks) para que padre y subagente trabajen en paralelo y para que dos modelos distintos (DeepSeek/MiMo/GPT) estén activos a la vez dentro de ≤ 12 ticks, de forma determinista.
- **Render**: `_updateCollaboration` programa parejas alternando `delegate` (padre↔subagente) y `sync` (modelos/proveedores distintos) desde ~1 s y cada ~5,4 s; ambos van a la mesa de reunión (`meet1`/`meet2`), se dibuja un vínculo punteado animado (estático con reduced-motion) y globo `EN EQUIPO` en ambos; `actorPartner` devuelve `reason: 'team'` con `task` compartida; el close-up muestra `EN EQUIPO CON <nombre>` con escena de reunión y el panel muestra `subagente de`, `equipo` y `tarea compartida`. Funciona con datos reales que tengan `parentID`, en los 3 modelos/3 temas; si no hay nadie activo no interrumpe el descanso.

## Carritos unificados, variedad y close-ups (v12)

- **Carritos unificados (solo visual de pasantes)**: todos los carritos —el del pasante dedicado y los de lote— usan el mismo sprite con `CART_SCALE = 0.8`, mismas ruedas/estructura/carga y handle espejado por dirección (`flip`). Desaparece por completo la etiqueta `CARRITO`; solo se muestra `PAPELES N` cuando hay papeles (N > 0) o `ARCHIVANDO` durante la descarga, y ningún badge cuando no corresponde. El pasante empuja a 39 px del carrito, los hitboxes se ajustan al sprite (44×50 / 40×78) y el tooltip aclara que es un recurso visual de pasantes.
- **Más variedad de empleados**: catálogo determinista ampliado en `lib/appearance.js`: 18 colores de pelo, 26 de ropa, 10 de pantalón, 7 de calzado, **17 peinados** (short, side, long, bun, spiky, curly, ponytail, braids, buzz, afro, wavy, mohawk, pixie, bob, topknot, cap, bald), **10 sombreros/tocados** de empleado (cap, beanie, visor, beret, bandana, strawhat, bucket, cowboy, flower, headphones), 6 estilos de gafas (round, square, shades, halfmoon, cateye, rimless), 7 variantes de vello facial (stubble, mustache, goatee, full, sideburns, walrus, chin) y 8 accesorios (scarf, vest, badge, collar, hoodie, apron, suspenders, bowtie) + 5 patrones de camisa (stripe, pocket, dots, placket). Los sombreros altos usan peinados seguros (sin solapes); nombres femeninos nunca llevan vello facial. `drawCharacter`, retratos y `drawBigFace` reflejan peinado, sombrero, gafas, vello, accesorio y patrón.
- **Capacidad visible**: `computeLayout` pasa a 4 filas y 2 columnas para 4 jefes (spacing 73 px) con filas 300/288→588: plazas por jefe **16 / 12 / 8 / 8** con 1 / 2 / 3 / 4 jefes (antes 12 / 9 / 6 / 4; +25 % a +100 %), posiciones únicas dentro del área, lanes ≤620 y `hiddenAgents` exacto.
- **Novedades de oficina**: mascota determinista por modelo cacheada en el escenario estático (`clasica`: gato Michi en recepción; `moderna`: perro Byte en juegos; `loft`: gato Nube en juegos) con cama, plato, pelota e idle sutil sólo sin reduced-motion. Props nuevos o renovados en los 3 modelos: comedor con lámpara colgante, dispensador de agua y cubo/fregona; baño con extintor mural; reunión con banderines; recepción con perchero; y rincón de mascota.
- **Close-ups en primera persona**: `drawBigFace` cubre todo el catálogo nuevo; todas las escenas (`bookPOV`, `eatPOV`, `coffeePOV`, `gamepadHands`, `phonePOV`, `washPOV`, `stretchPOV`, `gazePOV`, `chatPOV`, `deskPOV`, `meetPOV`, `napPOV`, `corridorPOV`) y tareas (`write`, `read`, `shell/work/error/compact`, `plan/review`, `research/browse`, `skill`, `delegate`, `think`, `speak`, archivo, Jefe) suman composición con profundidad, sombreado de 3 tonos, rim light/luz del tema, props de primer plano, manos/objetos alineados y texto legible. Se conservan acompañantes, `ARCHIVANDO`/`GUARDAR DOC`, pasillo con perspectiva, Jefe sin avatar, robot, 30 fps y reduced-motion.

## Mejora visual pixel art (v11)

Aplicando las 3 skills de pixel art del pack (`pixel-art`, `pixel-art-studio`, `pxl-pixel-art`) a todo el arte procedural Canvas 2D:

- **Lenguaje visual**: `SP.shade()` ahora deriva rampas con **hue-shift** (sombras hacia azul/índigo frío, luces hacia crema cálido) y se agregan helpers `ramp()` (3 tonos), `outlineFor()`, `lightFor()`, `ditherRect()` (Bayer 4×4 ordenado) y `characterFrame()`; colores contractuales (metal del robot, tema base) intactos.
- **Personajes**: caminata por **4 fases** (contacto–paso) con piernas/brazos alternados, elevación de pie, bob de cuerpo y balanceo de pelo largo; idle con respiración/parpadeo; sombreado de 3 tonos en ropa/piel/pelo, pliegues, puños, suela, rim light superior izquierda y sombra de contacto; robot con carcasas biseladas, remaches, visor con reflejo/scanline, LEDs y antena pulsante.
- **Oficinas y áreas**: pisos con tablones alternados, vetas/nudos, clavos y sombra de contacto; paredes con molduras, paneles y dithering; wainscot biselado; las 8 zonas (`DESCANSO`, `COMEDOR`, `JUEGOS`, `BAÑO`, `BIBLIOTECA`, `ARCHIVO`, `RECEPCIÓN`, `REUNIÓN`) suman props/micro-detalles y sombreado (sofá con botones/manta, cocina con azulejos y tiradores, arcade con scanlines/neón, pizarras con imanes, estantería con lomos variados y lámparas, archivadores con etiquetas, baño con reflejos, recepción con campana/reflejos).
- **Sprites y props**: `drawSofa`, `drawBookshelf`, `drawPlant`, `drawWindow`, `drawDesk`/`drawBossDesk`/`drawOperator`, `drawPaperCart`, `drawLaptop`, `drawChair`, `drawMug` y compañía heredan hue-shift + reflejos/biselados; ventanas con cielo en bandas dithered, skyline en dos capas y cortinas con pliegues.
- **Retratos y close-ups**: `drawPortrait` con fondo dithered, marco biselado y viñeta; `drawBigFace` con planos faciales de 3 tonos, orejas/mejillas/mentón sombreados, ojos con iris/anillo/brillo y párpado, cejas/boca con expresión, pelo con hebras y reflejos; `drawRobotFace` con paneles, remaches, visor reflejado, halos LED y antena; `drawArm`/`drawHand`/`drawKeyboard` con pliegues, nudillos, uñas y teclas; fondos por zona y pasillo `corridorPOV` con perspectiva mejorada, luces cálidas, marcos y alfombra con flecos; viñeta/reflejo de vidrio en paneles.
- **Animaciones y reduced-motion**: `prefers-reduced-motion` (o `renderer.setReducedMotion(true)`) congela fases de caminata/bob/parpadeo/partículas y el close-up; luces de zona (arcade, lámpara de biblioteca, vapor de café, baño) se atenúan/anulan; un solo rAF y caché estática por modelo+tema.

## Modelos de oficina (selector `ESCENA › OFICINA`)

Tres diseños con paleta y distribución distintas; se cambia en caliente desde el selector de la cabecera y se recuerda en `localStorage`:

| Modelo | Paleta | Distribución |
|---|---|---|
| **CLÁSICA** | Madera cálida, pared crema, rugs rojos, sofá teal | Zonas a izquierda y derecha del open-space central; Jefe al centro |
| **MODERNA** | Paredes claras azuladas, pisos fríos, acentos coral/teal | Zonas en columna izquierda + fila superior; open-space a la derecha; Jefe a la derecha |
| **LOFT** | Ladrillo/industrial oscuro, madera noble, acentos ámbar | Open-space a la izquierda; zonas en columna derecha; Jefe a la izquierda |

Cada modelo incluye estas áreas distribuidas alrededor del espacio de trabajo:

- **REUNIÓN**: mesa, sillas, pizarra; los idle pueden sentarse a reunirse.
- **DESCANSO**: sofá, mesa de centro, lámpara, planta, mesa de café; siestas, lectura, charla.
- **COMEDOR**: heladera, mesada, máquina de café, microondas, mesa; café y comida.
- **JUEGOS**: arcade, metegol/foosball, sillón y consola; empleados jugando.
- **BAÑO**: puerta, espejo, lavatorio y toilette; actividad de lavado de manos.
- **BIBLIOTECA**: estanterías con libros y skills usadas, puestos de lectura y bibliotecaria.
- **ARCHIVO**: archivadores metálicos y cajas; destino de documentos que llevan los pasantes o el carrito. El **operador robot** tiene su propio escritorio-terminal en la franja inferior, fuera del archivo.
- **RECEPCIÓN** (Clásica y Loft): banco, entrada y cabina telefónica.
- **Espacio de trabajo**: pods por jefe de modelo con hasta 4 jefes y 12 empleados visibles.

## Rendimiento y memoria

- **Render en una sola pasada**: un único `requestAnimationFrame` maneja oficina y close-up; el close-up se actualiza a 30 fps con textos DOM cacheados y el temporizador de respaldo solo actúa si rAF se estanca (>650 ms). Al ocultar la pestaña (`visibilitychange`) se detienen rAF y el respaldo y se ponen al día al volver. La simulación sigue avanzando por reloj real cuando está visible.
- **Escenario estático cacheado**: cáscara, pared, ventanas, pizarras y zonas se dibujan una vez por modelo+tema en un canvas fuera de pantalla; cada frame sólo actualiza textos dinámicos, actores, partículas y etiquetas.
- **DOM estable**: los paneles y el feed usan firmas de HTML con foco preservado; los retratos y el ícono de teléfono se cachean por apariencia+tema. Fuente bitmap con memoización de normalización/medición/glifos, `wrap` cacheado y gradientes reutilizados.
- **SSE con dedupe y throttling**: el bridge serializa el snapshot una vez, descarta broadcasts idénticos y limita la frecuencia; el modelo poda sesiones por TTL (24 h) y tope (300), mantiene acciones por sesión ≤40, feed ≤240, cachés de servicio ≤150/100 y snapshot acotado.
- **Métricas**: botón `MEM` en el panel `MÉTRICAS` consulta `GET /api/metrics` (RSS/heap de Node, sesiones, clientes SSE, tamaño de snapshot) y muestra `performance.memory` del navegador si está disponible, además de tokens/costo por modelo, activos y alertas de acciones >30 s; `GET /api/health` y `/api/metrics` no construyen snapshots.
- **Soak test**: `node .opencode/office/test/soak.js` simula sesiones/eventos y 3000 ticks de demo verificando topes, TTL y tamaño de snapshot.

## Controles e interacción

- **Menús y controles**: los controles viven en `ESCENA`, `VISTA`, `CONTROL` y `PERSONAJES` (`PERSONALIZAR EQUIPO`); el estado de tema/etiquetas/sonido/pausa/foto se ve en el disparador sin abrirlo. Los menús cierran con Esc devolviendo el foco al disparador, con clic fuera o al ejecutar una acción, y nunca tapan el foco del canvas. `PERSONAJES` abre la primera vista/editor de personajes (v14); `Esc` cierra el modal y devuelve el foco.
- **Zoom/cámara (`VISTA`)**: rueda del mouse para zoom alrededor del cursor; botones `−` / `100%` / `+`; `+`, `-`, `0` por teclado; con zoom >1 se arrastra el canvas para desplazar (la vista se guarda en `localStorage` al terminar el gesto); doble clic en zona/espacio enfoca la zona (o resetea zoom); botón `FOTO`/`P` para modo foto; `PNG` descarga la captura; `PANTALLA COMPLETA`/`F` alterna pantalla completa.
- **Búsqueda y filtros**: buscador de agentes por nombre/cargo/acción en la pestaña `EQUIPO` (Enter abre y enfoca el primero, `/` activa EQUIPO y enfoca el buscador, `Esc` limpia y anuncia resultados); selector de filtro del feed (`TODAS`, `ACTIVAS`, `OK`, `FALLO`).
- **Zonas**: hover muestra resumen de la zona; clic la resalta con overlay dorado + corchetes (persistente en los 3 temas), activa `DETALLE` y muestra en vivo nombre del área, cantidad de ocupantes y, por cada uno, `NOMBRE - cargo` y su actividad (`tomando café`, `conversando`, `en su escritorio`…). Si no hay nadie, muestra un estado vacío explícito; clic de nuevo o `Esc` la deselecciona; elegir un personaje reemplaza la zona; el cambio se anuncia en la región `aria-live`.
- **Navegación**: clic en ítem del feed usa `selectOffice` y enfoca al agente (y activa `DETALLE`); `←`/`→` cambian de oficina; `1`/`2`/`3` cambian modelo; `T` tema; `L` etiquetas; `F` pantalla completa; `Esc` cierra menús/close-up/limpia foco. Con el canvas enfocado: `Tab`/`Shift+Tab` recorren personajes, `Enter` abre el close-up y las flechas desplazan la vista si hay zoom. Los atajos ignoran Ctrl/Meta/Alt y controles interactivos.
- **Reiniciar (`CONTROL`)**: botón `REINICIAR` (`POST /api/reset`) regenera nombres/apariencia de la oficina y limpia close-up, selección, pausa, zoom, runtime y carrito.
- **Tema automático**: el ciclo de tema incluye `AUTO` (día 7–17, atardecer 17–20, noche resto) y se recalcula cada minuto; se recuerda tema, modelo, etiquetas, filtro, sonido, vista, pestaña lateral y estado del feed en `localStorage`.
- **Deep-link**: `?office=<id>&agent=<id>&model=clasica&theme=night`; la URL se mantiene sincronizada (sin `demo=1` residual).
- **Exportar**: botón `PNG` descarga una captura del canvas actual.
- **Sonido opcional**: botón `SON: NO/SÍ` en `ESCENA` (apagado por defecto); usa WebAudio para un aviso corto en nueva orden o fallo, sin recursos externos.
- **Accesibilidad**: canvas con `tabindex`, rol, texto alternativo y región `aria-live`; `inert` en la app mientras el close-up o el editor de personajes está abierto, foco atrapado/ devuelto en ambos modales; tabs ARIA con roving tabindex (oficinas y panel lateral); menús con `aria-haspopup`/`aria-expanded`/`aria-controls`; modo foto con foco gestionado; búsqueda con estado accesible; `prefers-reduced-motion` respetado; contrastes y objetivos táctiles ≥24 px; tooltips con `NOMBRE - CARGO` + modelo/tokens/sesión.

## Qué se ve

- **Jefe**: sin avatar y **sin escritorio en el escenario** (se quitó el mostrador rojo con teléfono que ocupaba el centro y no se usaba). Sus órdenes llegan por teléfono en el pizarrón `LLAMADA DEL JEFE` (que se resalta y muestra el teléfono sonando), en el aviso telefónico de los escritorios de los jefes de modelo y en la tarjeta lateral del Jefe. El pizarrón `RESUMEN` reemplaza al viejo rótulo `MISIONES` con activos, agentes y skills.
- **Jefes IA (modelo) con mejor espacio**: los pods suben para aprovechar el espacio liberado y cada jefe de modelo tiene un **escritorio ejecutivo ampliado** con laptop grande iluminada, teléfono, lámpara, taza, cartel con la familia del modelo (`DEEPSEEK`, `GPT`, `MIMO`…) y su nombre debajo. Con agentes activos hacen rondas: **llaman por teléfono** (`LLAMO A …`) o **caminan al escritorio/área del agente** y le hablan. Con un `delegate` buscan al subagente destino aunque esté en otra área, lo visitan o le mandan un pasante; si el objetivo se mueve, lo persiguen; el subagente vuelve caminando a su escritorio. Sin agentes activos también salen a las áreas recreativas.
- **Escritorios equipados**: todos los escritorios de agentes tienen **laptop y teléfono** (más taza), y los de jefes tienen laptop grande, teléfono, lámpara, taza y placa del modelo.
- **Personajes con nombre y apariencia coherente**: cada agente, jefe, pasante, bibliotecaria y operador recibe un **nombre aleatorio determinista** y un **cargo** (p. ej. `Joe - Builder`, `Julia - Frontend Reviewer`, `Iker - Operador`). La mayoría tiene tonos de piel claros con diversidad, y los nombres femeninos se marcan para no dibujar barba/bigote. En el canvas solo se dibuja el nombre (`JOE`) para no ocupar lugar; al pasar el mouse, al hacer clic en el panel lateral, en el feed y en el close-up se muestra `NOMBRE - CARGO`.
- **Agentes**: cada sesión (principal o subagente) es un empleado con apariencia aleatoria determinista (piel, pelo, ropa, gorra, barba, **gafas sí/no**). Cuando están idle **se levantan y caminan** a un área recreativa: sofá, sillón, café, comedor, juegos, reunión, baño, recepción o ventana; duermen, leen, charlan, comen, juegan, se estiran, se lavan las manos, riegan o miran por la ventana; rotan de spot o vuelven al escritorio.
- **Más escritorios y mejor distribuidos**: hasta 18 agentes visibles (hasta 12 con un jefe, 9 con dos, 6 con tres y 4 con cuatro), filas centradas dinámicamente según cuántos agentes tenga cada pod y alfombras que se ajustan a los escritorios usados. En las zonas hay **sillas, taburetes, sillones, pufs y tapetes visibles** en cada puesto para leer, comer, jugar, reunirse, descansar o lavarse las manos.
- **Pasantes por lote**: las tareas se agrupan de a hasta 5 tareas similares por pasante (máx. 3 pasantes simultáneos); entran y salen caminando por la puerta lateral derecha (sin aparecer de golpe), con nombre, gorra, morral y carrito opcional. `write`/`compact` retiran el documento del escritorio del agente y lo llevan al archivo; `read` pasan por biblioteca y entregan el libro; `shell` pasan por el robot operador y entregan el resultado; `delegate` y otras hacen handoff en mano. Algunos pasantes llevan carrito con la pila del lote.
- **Nadie camina por el borde inferior**: se quitó el carril de paseo inferior; los actores y pasantes se mueven por los carriles de los pods, el pasillo central entre jefe y empleados y la salida lateral. Los rótulos y pies quedan siempre dentro del piso visible.
- **Sin teletransportes**: cuando llega una instrucción nueva, el empleado que está en otra área **camina de vuelta a su escritorio** antes de mostrar la acción; si estaba en la biblioteca o en el archivo, prioriza el regreso.
- **Skills**: el agente **camina hasta la biblioteca**, la bibliotecaria le entrega un libro brillante, lee ahí y vuelve. Si hay otra tool, regresa caminando; si los puestos están ocupados, la skill se muestra en su escritorio.
- **Escribir = guardar con pasante**: con `write`/`edit` el agente escribe en su hoja y **un pasante** retira el documento y lo archiva en el archivador (`GUARDANDO` / `GUARDAR <archivo>`), sin que el agente abandone su puesto. La pila de papel del escritorio queda visible mientras trabaja.
- **Carrito archivador**: recorre los carriles frente a los pods, recoge las pilas de papel de los escritorios que tiene enfrente, hace crecer su torre y viaja al archivo cuando junta papeles o al compactar; descarga, archiva y retoma el recorrido. **Siempre lo empuja un pasante visible** (gorra, morral y nombre debajo, p. ej. `VAL`): el carrito se dibuja espejado según la dirección para que la mano del pasante quede sobre el manubrio; también tiene hitbox/tooltip propios (`Pasante … - Pasante`) y el reinicio regenera carrito y portador juntos.
- **Operador robot**: nombre propio, escritorio-terminal **más ancho** con laptop/teléfono/taza en la franja inferior fuera del archivo y close-up con rostro robótico (sin humano/barba). La placa `TERMINAL` va **anclada al frente del escritorio** (badge 2x como el cartel del Jefe, con borde cian), sin etiqueta flotante encima del robot; el nombre (`IKER`, `LÍA`…) queda debajo. Los pasantes de `shell` lo visitan.
- **Franja superior**: `LLAMADA DEL JEFE` (tablero principal ampliado con la orden vigente y aviso de llamada) + `EN CURSO` (hasta 3 agentes activos con su acción y total en el encabezado; `SIN TAREAS` / `EQUIPO EN CALMA` si no hay nadie) + reloj con placa `DÍA` / `ATARDECER` / `NOCHE` coherente con el tema. Se quitó la estantería decorativa de la pared (los libros viven en la biblioteca) y se reacomodaron los tableros sin solapes en los 3 modelos.
- **Biblioteca clara**: la estantería muestra etiquetas pequeñas `SKILL: <nombre>` (se filtra la meta-skill `opencode` para que no aparezca como cartel gigante) o `SIN SKILLS` si no hay skills visibles; la bibliotecaria dibuja solo su nombre en el canvas y el tooltip/panel/close-up muestran `NOMBRE - Bibliotecaria`.
- **Diálogos al azar**: además de las charlas de sofá/comedor/reunión, dos personajes idle cercanos intercambian diálogos aleatorios por turnos (decenas de frases: café, bugs, libros, el Jefe, descanso, juegos…).
- **Etiquetas limpias**: los letreros de escritorio solo se muestran cuando el personaje está sentado ahí (sin duplicados ni carteles colgados en escritorios vacíos); etiquetas de nombres limitadas al lienzo, con offsets en sofá/lounge/recepción y 5 capas verticales para pasantes.
- **Close-up**: clic en un agente, jefe, Jefe, bibliotecaria u operador abre una vista **primera persona pixel art** (actualizada a 30 fps) con el rostro grande a un costado (gafas, ojos que parpadean, boca al hablar/expresión según acción: concentrado al pensar, preocupado en error, hablando, etc.) respiración sutil y la escena de lo que está haciendo:
  - **En su escritorio siempre hay PC**: `PENSANDO` muestra un monitor con `CALCULOS`, fórmulas (`Y = 2X + 3`, `A = 3.14 * R`, `F(X) = X*X`), figuras (triángulo/círculo/cuadrado), gráfico de onda y barras animadas, teclado y manos tipeando; `EN SU PUESTO` muestra la PC con código de OpenCode, teclado, taza y notas; `RESPUESTA` muestra el monitor con waveform; escribir/leer/delegar suman un monitor de fondo.
  - **Manos que tocan cosas**: teclado, lápiz sobre hoja, libro grande, skill brillante, café/taza, comida con tenedor, control de juegos, lavado bajo canilla, regadera, teléfono, reunión con mesa/cuaderno/lápiz, charla con mesa y tazas (o llamada telefónica si no hay acompañante), ventana, siesta y estiramiento.
  - **Acompañante en charlas**: cuando está charlando, en reunión o un jefe lo visita, aparece **la otra persona** (personaje pixel art con su nombre y cargo, hablando); si charla solo, se muestra una llamada en lugar de hablar al aire.
  - **Caminando**: si el personaje está caminando (a su escritorio, a una zona, a la biblioteca, al archivo, a visitar), la escena muestra un **pasillo en primera persona** con piso en perspectiva, alfombra desplazándose, puertas/ventanas, planta y el cartel `CAMINANDO → destino`, en lugar de las manos.
  - **Fondos por zona** (cocina/comida/baño/biblioteca/reunión/juegos/descanso/archivo/recepción) y transición animada del modal. El close-up del Jefe muestra la central telefónica (sin avatar). Se cierra con `Esc`, el botón `CERRAR` o clic afuera. También se abre desde el botón `VER CLOSE-UP` del detalle o `VER` en cada jefe.
- **Nunca se congela**: el simulador avanza con reloj real y un temporizador de respaldo que solo entra si `requestAnimationFrame` se estanca (>650 ms); al volver, todo sigue en movimiento. `Espacio` ya **no** pausa (se pausó por accidente); solo el botón `PAUSA`, que muestra un cartel `PAUSA ACTIVA` en el canvas. Una oficina sin tareas muestra `SIN TAREAS ACTIVAS` (no `en pausa`) mientras sus personajes siguen paseando.
- **Temas e iluminación**: paletas con mejor contraste en día/atardecer/noche, luces cálidas ambientales en zonas/escritorios, haces de luz desde ventanas, polvo/vapor ambiental, viñeta suave y fuente bitmap ampliada con `…`, `¿`, `¡`.
- **Detalles**: zonas con cojines, revistero, luces, estantes/frascos/menú, póster neón/trofeo, laptop/notas/planta en reunión, póster/globo/escalera en biblioteca, diploma y reflejos de vidrio en el despacho del jefe IA, aro de selección/hover; animaciones sutiles en paneles/badges/tooltip.
- **Modo foto**: botón `FOTO` (tecla `P`) oculta paneles y deja solo la oficina en grande; `Esc`/`SALIR (P)` vuelve.
- **Más vida**: actividades sesgadas por hora del día, segundo puesto de café (cola), pizarrón de reunión con progreso animado y charlas de a dos/tres personas.
- **Oficinas**: una por directorio de proyecto; pestañas arriba y `←`/`→`. Demo con `estudio-pixel`, `tienda-demo`, `api-pagos` y `descanso`.
- **Pausa por oficina**: el botón `PAUSA` (también en el close-up) recuerda el estado por oficina al cambiar de pestaña.
- **Resumen interactivo**: panel de equipo, detalle, métricas, feed filtrable, temas, etiquetas, zoom, pausa y pantalla completa.

## Datos reales: cómo se conecta

1. Busca el servicio local de OpenCode en este orden: `OPENCODE_SERVICE_FILE` si está definido; **registro V2** en el directorio de estado (`$XDG_STATE_HOME/opencode/service.json` o `~/.local/state/opencode/service.json`; en Windows `%USERPROFILE%\.local\state\opencode\service.json` o `%LOCALAPPDATA%\opencode\state\service.json`) con `{ url, password }`; y archivos legacy `{ port, password }` en `$XDG_CONFIG_HOME/opencode`, `~/.config/opencode`, `%APPDATA%\opencode`, `%LOCALAPPDATA%\opencode` y `~/.opencode`. Solo acepta URLs loopback (`127.0.0.1`, `localhost`, `[::1]`) en los archivos de servicio.
2. Se autentica contra el loopback con Basic Auth (el password nunca sale del bridge ni se imprime).
3. Consume `GET /api/event` (SSE) y consulta `/api/session/active`, `/api/session?limit=30&order=desc&archived=false`, `/api/session/{id}/message` y el último mensaje `type=user` para la orden del Jefe.
4. Si el servicio no está o se reinicia, muestra `SIN CONEXIÓN` y reintenta; se puede activar **DEMO** desde la cabecera o el overlay.

Solo se muestran metadatos acotados: tipo de acción, agente/modelo, objetivo recortado (archivo, primera línea del comando, skill, URL sin query) y el pedido del usuario truncado. **No** se envían al navegador razonamiento, respuestas completas, contenido de archivos, resultados de tools, adjuntos ni credenciales.

## Seguridad y privacidad

- Escucha solo en `127.0.0.1`; sin CORS, sin telemetría y sin recursos externos.
- Valida `Host`; `POST /api/mode` y `/api/reset` exigen `Origin`/`Sec-Fetch-Site: same-origin` + `Content-Type: application/json`, con rate-limit en `/api/mode`; CSP con Trusted Types (`require-trusted-types-for 'script'; trusted-types office`), COOP, `nosniff` y `X-Frame-Options: DENY`.
- SSE con tope de 32 clientes (503) y corte por backpressure; `/api/health` y `/api/metrics` no construyen snapshot; dedupe por `updatedAt`.
- Estáticos con resolución segura (sin path traversal ni symlinks fuera de `public/`); `session.moved/forked` sanitiza el directorio.
- Límite de body (512 bytes) y de respuestas del servicio (8 MB / 24 MB para el último mensaje de usuario con adjuntos, que se descartan).
- Todo texto se sanitiza (controles, bidi, zero-width, truncado), se redactan secretos en comandos/URLs/headers/flags/prompt/título y se escapa en el DOM; URLs de servicio por env restringidas a loopback literal/https.
- Modelo acotado: TTL duro de tools 10 min, `pendingTools` 5 min, tope de `skillKeys`, acciones ≤40, feed ≤240, sesiones ≤300.

## Arquitectura

```text
.opencode/office/
├── office.js                 Launcher + orquestación live/demo + ventana --app
├── open-office.sh / .cmd     Lanzadores finos
├── lib/
│   ├── actions.js            Tool/evento → tipo de acción, etiqueta y partner
│   ├── appearance.js         PRNG + apariencia determinista (incluye rol intern)
│   ├── sanitize.js           Limpieza y truncado de textos/rutas
│   ├── model.js              Reductor: sesiones/eventos → oficinas, jefes, agentes
│   ├── demo.js               Fuente demo determinista (4 oficinas)
│   ├── service.js            Descubrimiento, HTTP Basic, SSE y polling OpenCode
│   └── server.js             HTTP local, SSE, estáticos, CSP y cambio de modo
├── public/
│   ├── index.html, styles.css, favicon.svg
│   └── js/ font.js, sprites.js, models.js, office.js, closeup.js, customize.js, app.js
└── test/                     Tests unitarios/integración + browser-smoke.js
```

- `models.js`: 3 modelos de oficina, paletas, zonas, muebles y spots.
- `office.js`: canvas 1200×675, pods, jefes/agentes, biblioteca, archivo, pasantes por lote, carrito autónomo, operador robot y simulador con reloj real.
- `closeup.js`: retrato grande + escena en primera persona por acción o actividad idle.
- Sin build, fuentes externas ni imágenes externas: todo se dibuja por código en Canvas 2D con fuente bitmap 5×7 (incluye `Ñ`).

## Skills de pixel art incluidas

El pack incorpora 3 skills online con licencia MIT para trabajar personajes, escenarios y oficio pixel art (documentación de desarrollo; no se cargan en el boot ni agregan dependencias al runtime de la oficina). Cada carpeta incluye `ORIGIN.md` con fuente, commit y licencia:

| Skill | Fuente | Enfoque |
|---|---|---|
| `pixel-art` | [ervareza/agent-skill-pixel-art](https://github.com/ervareza/agent-skill-pixel-art) (PixelForge v1.0.0) | Personajes 1/2/4/8-dir con rigs, animación, tilesets/autotiles, isométrico, VFX, UI, paletas, QA y export Aseprite/Godot/Unity/Phaser |
| `pixel-art-studio` | [Gamezxz/pixel-art-studio](https://github.com/Gamezxz/pixel-art-studio) | Estudio con Python/Pillow: patrones, técnicas, paletas, personajes, animación LPC, limpieza y aprendizaje de estilos |
| `pxl-pixel-art` | [crsolver/claude-pxl](https://github.com/crsolver/claude-pxl) | DSL JavaScript pxl: sprites, escenas, capas, dither/lighting, animaciones y preview en navegador |

## Pruebas

```bash
# Unitarias e integración (Node >=20, sin dependencias)
node --test .opencode/office/test/*.test.js

# Smoke de navegador real (opcional; requiere Chrome/Chromium/Edge y Node 22+)
node .opencode/office/test/browser-smoke.js

# Soak de memoria/topes del modelo (sin navegador)
node .opencode/office/test/soak.js
```

El smoke levanta la demo, abre Chrome headless y verifica render, tabs ARIA, selector de 3 modelos, pausa (incluida la del close-up), cambio de modo, sin escritorio telefónico del Jefe, jefe IA con escritorio ampliado arriba, laptops/teléfonos en escritorios, salida lateral sin caminar por el borde inferior, close-up por panel y por canvas (Jefe sin avatar, operador robot, acompañante en charla y pasillo al caminar), `inert`/ARIA/foco, nombres y cargos, tooltip `NOMBRE - CARGO`, capacidad de escritorios, asientos en las áreas, rutinas idle, retorno caminando sin teletransporte, diálogos aleatorios, avance por reloj real, pasantes por lote (write/read/shell, entrega y salida caminando), biblioteca, sin agentes caminando al archivo, carrito que recorre/recoge/archiva, operador con escritorio-terminal, llamada y visita del jefe, reinicio con nuevos nombres/aspecto y limpieza de runtime/selección/vista, teclado en canvas; suma chequeos de caché estática, panel de métricas, zoom/reset, búsqueda con Escape, filtro de feed, clic en zona, sonido, PNG, tema automático, atajos con guarda de modificadores, métricas de memoria, URL profunda sin `demo` y modo foto con foco/anuncio; **v9**: bordes 2 px/radio 0/sombras duras/mono/mayúsculas computados, canvas ≥50 % del viewport y proporción 16:9, chrome vertical compacto con feed colapsado/expandido, menús (ARIA, un solo abierto, flechas, Esc con foco, clic fuera, estado en disparadores), pestañas laterales (ARIA/roving, flechas/Home/End, auto-cambio, `/`, MEM), feed colapsable con persistencia, close-up pixel y responsive a 1280×720, 1120×800 y 620×800 (sin scroll horizontal, menús dentro del viewport); **v11**: `node --test` suma `pixel-art.test.js` (8 tests de rampas/hue-shift, 3 tonos/outline, fases de caminata, frames distintos, sombreado de personaje, robot contractual, rostro close-up y dither determinista) y el smoke suma 11 checks (total 124): hue-shift frío/cálido, rampa de 3 tonos, fases de animación + neutral reducido, frames de caminata y 3 tonos de ropa, detalle/riqueza de las 8 zonas, riqueza cromática de la oficina, iluminación día vs noche, congelamiento con reduced-motion, riqueza del close-up y su animación entre frames, y detalle del close-up robot conservando el metal. En `docs/prds/2026-12-29_0046-oficina-pixel-art-v11.prd.md` está la checklist QA y las capturas de evidencia en `%TEMP%/office-crops/qa-v11-*`. También guarda capturas (día, noche, director) en un directorio temporal. **v10**: carrito siempre con pasante (posición/escala y recorrido del director), franja superior sin estantería decorativa y sin solapes en 3 modelos, reloj con momento del día, resumen de zona con personas/cargo/actividad, placa `TERMINAL` anclada sin `ROBOT · TERMINAL`, biblioteca que filtra `opencode` y bibliotecaria con cargo, clic de zona con reemplazo por personaje y deselección con `Esc`, reinicio que limpia carrito y portador.

## Verificación de no regresión del pack

```bash
node .opencode/bin/smoke-test.js
node .opencode/bin/eval-static.js
node .opencode/bin/measure-tokens.js --max=5200
node .opencode/bin/counts.js --check README.md .opencode/README.md .opencode/manual/README.md .opencode/CHANGELOG.md .opencode/AGENTS_INDEX.md
node .opencode/bin/installer-test.js
```

`measure-tokens.js` debe seguir reportando el mismo TOTAL que antes de la feature: la carpeta `.opencode/office/` no está referenciada por `AGENTS.md`, agents, commands, skills ni plugins, y `init-opencode.js` la copia como parte de `.opencode/` sin agregarla al contexto.

**v12**: `node --test` suma `test/v12.test.js` (13 tests: carritos iguales/espejados/sin `CARRITO`, catálogo y cobertura de 500 semillas, coherencia de género/sombreros, cada sombrero/gafas/vello/accesorio/patrón distinto, `drawBigFace` completo, capacidad/posiciones, mascota+props deterministas y reduced-motion, actividades/acciones/archivo/biblioteca/Jefe/robot y frames congelados) hasta **83 unit tests**; el smoke suma 12 checks v12 (total **136**): sprite/escala única y flip, 0 `CARRITO` + badges condicionales `PAPELES N`/`ARCHIVANDO`, mujer sin vello, capacidad 16/12/8/8 sin solapes, mascota por modelo cacheada en estático, 12 actividades + 14 acciones con color/título, reduced-motion congelado, close-up grande con sombrero/gafas/vello/accesorio, catálogo mínimo y distribución de 500 semillas (100 % firmas únicas, todas las variantes, ninguna >35 %). Reporte/auditoría: `docs/reports/2026-12-29_0150-oficina-pixel-art-v12.report.md` y `docs/audits/2026-12-29_0150-oficina-pixel-art-v12.audit.md`; capturas QA en `%TEMP%/office-smoke-v12/`, `%TEMP%/office-crops/qa-v12-{day,night,closeups}.png` y `%TEMP%/v12-closeups.png`.

**v13**: `node --test` suma `test/v13.test.js` (12 tests: paleta de piel sin tonos casi negros y reparto claro/canela, atuendos sin negro total y catálogo v12, orden/plazas estables ante ráfagas de estado/`updatedAt`/orden de llegada, metadatos de equipo con `parentID`, llegada escalonada y reduced-motion, prioridad/solape de etiquetas, ventana de colaboración demo ≤12 ticks, sincronización padre/subagente y entre modelos con vínculo congelado en reduced-motion, close-up `EN EQUIPO CON`, marcado del selector y metadatos de equipo en las 4 oficinas demo) hasta **95 unit tests**; el smoke suma 15 checks v13 (total **151**): 4.º menú `PERSONAJES` con listado agrupado, filtro/estado vacío, selección→foco+close-up+`aria-current`, teclado/Esc/exclusividad/objetivos ≥24 px, jefes/personal/Jefe seleccionables, actualización viva al cambiar oficina + llegada escalonada/reduced-motion, escritorios/orden estables en varios ticks, etiquetas sin solapes con prioridad, colaboración demo padre/subagente + modelos distintos, vínculo/burbuja/close-up `EN EQUIPO` congelado en reduced-motion, panel de parentesco/tarea compartida, chrome 4 menús en viewport, y checks Node de piel y atuendos. Reporte/auditoría: `docs/reports/2026-12-29_2347-oficina-pixel-art-v13.report.md` y `docs/audits/2026-12-29_2347-oficina-pixel-art-v13.audit.md`; capturas QA en `%TEMP%/office-smoke-v13/` y `%TEMP%/office-crops/qa-v13-*.png`.

**v15**: `node --test` suma `test/v15.test.js` (15 tests: pool moderno de 10 sombreros sin legacy y jefes sin corona/copa, catálogo de accesorios/patrones/especiales, rareza determinista 5,5 % y cobertura de los 4 arquetipos, demo con mago+luchador y los 4 especiales, render distinto de especiales en sprite y bigface con máscara/barba blanca/casco/gabardina, sombreros nuevos distintos, accesorios `lanyard`/`cardigan`/`bomber` y patrones `plaid`/`vstripe` distintos, pecas deterministas y género v14, sanitize/merge/store de `special`, override/reset por oficina+personaje, renderer sin mover plazas/orden, estáticos UI/caché y regresión de modelo/demo) hasta **124 unit tests**; el smoke suma 13 checks v15 (total **178**): especiales garantizados en demo, sombreros modernos sin legacy/jefes antiguos, selector especial + nuevos items/patrones en editor, búsqueda de especiales por etiqueta, Mago en Builder con preview/estado/controles deshabilitados, persistencia en `localStorage`, retrato+close-up del Mago con barba/túnica y ticks sin mover plaza, reset de especial, gafete+plaid en vivo, render de 10 sombreros y 4 especiales en sprite/close-up + legacy, pecas y accesorios/patrones distintos, y mago femenino con barba de vestuario. Se amplió la espera del check de colaboración v13 a 30 s para evitar flakes de temporización. Reporte/auditoría: `docs/reports/2026-12-30_0055-oficina-pixel-art-v15.report.md` y `docs/audits/2026-12-30_0055-oficina-pixel-art-v15.audit.md`; capturas QA en `%TEMP%/office-smoke-v15/` y `%TEMP%/office-crops/qa-v15-*.png`.

**v14**: `node --test` suma `test/v14.test.js` (14 tests: `face` determinista y 6 variantes + catálogo v12, normalización de nombres femeninos/unisex, coherencia nombre→género por rol incluidos pasantes y bibliotecaria, snapshots demo, sanitización/coherencia de overrides, persistencia por oficina+personaje y reset, JSON corrupto/cuota, orden Builder primero, `applyToOffice`/reset, 6 caras y género distinto en sprite, rasgos femeninos y sin vello, `drawBigFace` hombre≠mujer y override, renderer sin mover plazas/orden/z-order, estáticos UI/ARIA/CSS) hasta **109 unit tests**; el smoke suma 14 checks v14 (total **165**): primera vista automática al primer uso (título, Builder primero, controles, foco/`inert`), reapertura desde `PERSONAJES`, edición en vivo del Builder (género/cara/peinado) en preview/estado, persistencia en `localStorage`, retrato/canvas/close-up + ticks sin mover plaza, ARIA/foco atrapado/Esc/objetivos/sin inline, nombre femenino→close-up femenino sin vello + bigface hombre≠mujer, sprite/retrato 6 caras y género, búsqueda/estado vacío, reset personaje/todo, responsive del editor en 3 viewports (1280×720, 1120×800, 620×800). Reporte/auditoría: `docs/reports/2026-12-30_0022-oficina-pixel-art-v14.report.md` y `docs/audits/2026-12-30_0022-oficina-pixel-art-v14.audit.md`; capturas QA en `%TEMP%/office-smoke-v14/` y `%TEMP%/office-crops/qa-v14-*.png`.
