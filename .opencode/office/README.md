# Oficina pixel art para OpenCode (v8)

Visualizador de escritorio, **read-only** y **cero dependencias** que muestra la actividad real de OpenCode como una oficina pixel art: el **Jefe** (quien escribe), un **jefe por modelo** (DeepSeek, MiMo, GPT, Claude…), **empleados** por agente, la **biblioteca de skills**, **pasantes** que llevan tareas por lote y archivan documentos, un **carrito archivador** recorriendo la oficina, un **operador robot** en su terminal y una oficina distribuida en áreas con **3 modelos seleccionables**.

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

## Modelos de oficina (selector `OFICINA`)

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

- **Zoom/cámara**: rueda del mouse para zoom alrededor del cursor; botones `−` / `100%` / `+`; `+`, `-`, `0` por teclado; con zoom >1 se arrastra el canvas para desplazar (la vista se guarda en `localStorage` al terminar el gesto); doble clic en zona/espacio enfoca la zona (o resetea zoom); botón `FOTO`/`P` para modo foto.
- **Búsqueda y filtros**: buscador de agentes por nombre/cargo/acción en `EQUIPO` (Enter abre y enfoca el primero, `/` enfoca el buscador, `Esc` limpia y anuncia resultados); selector de filtro del feed (`TODAS`, `ACTIVAS`, `OK`, `FALLO`).
- **Zonas**: hover muestra resumen de la zona; clic la resalta (borde punteado) y muestra en `DETALLE` quiénes están y qué hacen.
- **Navegación**: clic en ítem del feed usa `selectOffice` y enfoca al agente; `←`/`→` cambian de oficina; `1`/`2`/`3` cambian modelo; `T` tema; `L` etiquetas; `F` pantalla completa; `Esc` cierra close-up/limpia foco. Con el canvas enfocado: `Tab`/`Shift+Tab` recorren personajes, `Enter` abre el close-up y las flechas desplazan la vista si hay zoom. Los atajos ignoran Ctrl/Meta/Alt y controles interactivos.
- **Reiniciar**: botón `REINICIAR` (`POST /api/reset`) regenera nombres/apariencia de la oficina y limpia close-up, selección, pausa, zoom, runtime y carrito.
- **Tema automático**: el ciclo de tema incluye `AUTO` (día 7–17, atardecer 17–20, noche resto) y se recalcula cada minuto; se recuerda tema, modelo, etiquetas, filtro, sonido y vista en `localStorage`.
- **Deep-link**: `?office=<id>&agent=<id>&model=clasica&theme=night`; la URL se mantiene sincronizada (sin `demo=1` residual).
- **Exportar**: botón `PNG` descarga una captura del canvas actual.
- **Sonido opcional**: botón `SON: NO/SÍ` (apagado por defecto); usa WebAudio para un aviso corto en nueva orden o fallo, sin recursos externos.
- **Accesibilidad**: canvas con `tabindex`, rol, texto alternativo y región `aria-live`; `inert` en la app mientras el close-up está abierto, foco atrapado entre cerrar/pausar y devuelto al cerrar; tabs ARIA con roving tabindex; modo foto con foco gestionado; búsqueda con estado accesible; `prefers-reduced-motion` respetado; contrastes y objetivos táctiles ≥24 px; tooltips con `NOMBRE - CARGO` + modelo/tokens/sesión.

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
- **Carrito archivador**: recorre los carriles frente a los pods, recoge las pilas de papel de los escritorios que tiene enfrente, hace crecer su torre y viaja al archivo cuando junta papeles o al compactar; descarga, archiva y retoma el recorrido. Ya no se queda fijo en recepción.
- **Operador robot**: nombre propio, escritorio-terminal con laptop/teléfono en la franja inferior fuera del archivo, etiqueta `ROBOT · TERMINAL` y close-up con rostro robótico (sin humano/barba). Los pasantes de `shell` lo visitan.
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

1. Busca `service.json` en `$XDG_CONFIG_HOME/opencode`, `~/.config/opencode`, `%APPDATA%\opencode`, `%LOCALAPPDATA%\opencode` y `~/.opencode`.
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
│   └── js/ font.js, sprites.js, models.js, office.js, closeup.js, app.js
└── test/                     Tests unitarios/integración + browser-smoke.js
```

- `models.js`: 3 modelos de oficina, paletas, zonas, muebles y spots.
- `office.js`: canvas 1200×675, pods, jefes/agentes, biblioteca, archivo, pasantes por lote, carrito autónomo, operador robot y simulador con reloj real.
- `closeup.js`: retrato grande + escena en primera persona por acción o actividad idle.
- Sin build, fuentes externas ni imágenes externas: todo se dibuja por código en Canvas 2D con fuente bitmap 5×7 (incluye `Ñ`).

## Pruebas

```bash
# Unitarias e integración (Node >=20, sin dependencias)
node --test .opencode/office/test/*.test.js

# Smoke de navegador real (opcional; requiere Chrome/Chromium/Edge y Node 22+)
node .opencode/office/test/browser-smoke.js

# Soak de memoria/topes del modelo (sin navegador)
node .opencode/office/test/soak.js
```

El smoke levanta la demo, abre Chrome headless y verifica render, tabs ARIA, selector de 3 modelos, pausa (incluida la del close-up), cambio de modo, sin escritorio telefónico del Jefe, jefe IA con escritorio ampliado arriba, laptops/teléfonos en escritorios, salida lateral sin caminar por el borde inferior, close-up por panel y por canvas (Jefe sin avatar, operador robot, acompañante en charla y pasillo al caminar), `inert`/ARIA/foco, nombres y cargos, tooltip `NOMBRE - CARGO`, capacidad de escritorios, asientos en las áreas, rutinas idle, retorno caminando sin teletransporte, diálogos aleatorios, avance por reloj real, pasantes por lote (write/read/shell, entrega y salida caminando), biblioteca, sin agentes caminando al archivo, carrito que recorre/recoge/archiva, operador con escritorio-terminal, llamada y visita del jefe, reinicio con nuevos nombres/aspecto y limpieza de runtime/selección/vista, teclado en canvas; suma chequeos de caché estática, panel de métricas, zoom/reset, búsqueda con Escape, filtro de feed, clic en zona, sonido, PNG, tema automático, atajos con guarda de modificadores, métricas de memoria, URL profunda sin `demo` y modo foto con foco/anuncio; guarda capturas (día, noche, director) en un directorio temporal.

## Verificación de no regresión del pack

```bash
node .opencode/bin/smoke-test.js
node .opencode/bin/eval-static.js
node .opencode/bin/measure-tokens.js --max=5200
node .opencode/bin/counts.js --check README.md .opencode/README.md .opencode/manual/README.md .opencode/CHANGELOG.md .opencode/AGENTS_INDEX.md
node .opencode/bin/installer-test.js
```

`measure-tokens.js` debe seguir reportando el mismo TOTAL que antes de la feature: la carpeta `.opencode/office/` no está referenciada por `AGENTS.md`, agents, commands, skills ni plugins, y `init-opencode.js` la copia como parte de `.opencode/` sin agregarla al contexto.
