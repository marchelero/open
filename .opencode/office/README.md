# Oficina pixel art para OpenCode (v3)

Visualizador de escritorio, **read-only** y **cero dependencias** que muestra la actividad real de OpenCode como una oficina pixel art: el **Jefe** (quien escribe), un **jefe por modelo** (DeepSeek, MiMo, GPT, Claude…), **empleados** por agente, la **biblioteca de skills**, **pasantes** con instrucciones y una oficina distribuida en áreas con **3 modelos seleccionables**.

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
- **ARCHIVO**: archivadores metálicos, cajas y robot operador; destino de los documentos escritos.
- **RECEPCIÓN** (Clásica y Loft): banco, entrada y cabina telefónica.
- **Espacio de trabajo**: pods por jefe de modelo con hasta 4 jefes y 12 empleados visibles.

## Qué se ve

- **Jefe**: sin avatar y **sin escritorio en el escenario** (se quitó el mostrador rojo con teléfono que ocupaba el centro y no se usaba). Sus órdenes llegan por teléfono en el pizarrón `LLAMADA DEL JEFE` (que se resalta y muestra el teléfono sonando), en el aviso telefónico de los escritorios de los jefes de modelo y en la tarjeta lateral del Jefe. El pizarrón `RESUMEN` reemplaza al viejo rótulo `MISIONES` con activos, agentes y skills.
- **Jefes IA (modelo) con mejor espacio**: los pods suben para aprovechar el espacio liberado y cada jefe de modelo tiene un **escritorio ejecutivo ampliado** con laptop grande iluminada, teléfono, lámpara, taza, cartel con la familia del modelo (`DEEPSEEK`, `GPT`, `MIMO`…) y su nombre debajo. Con agentes activos hacen rondas: **llaman por teléfono** (`LLAMO A …`) o **caminan al escritorio/área del agente** y le hablan. Con un `delegate` buscan al subagente destino aunque esté en otra área, lo visitan o le mandan un pasante; si el objetivo se mueve, lo persiguen; el subagente vuelve caminando a su escritorio. Sin agentes activos también salen a las áreas recreativas.
- **Escritorios equipados**: todos los escritorios de agentes tienen **laptop y teléfono** (más taza), y los de jefes tienen laptop grande, teléfono, lámpara, taza y placa del modelo.
- **Personajes con nombre**: cada agente, jefe, pasante, bibliotecaria y operador recibe un **nombre aleatorio determinista** y un **cargo** (p. ej. `Joe - Builder`, `Julia - Frontend Reviewer`, `Iker - Operador`). En el canvas solo se dibuja el nombre (`JOE`) para no ocupar lugar; al pasar el mouse, al hacer clic en el panel lateral, en el feed y en el close-up se muestra `NOMBRE - CARGO`.
- **Agentes**: cada sesión (principal o subagente) es un empleado con apariencia aleatoria determinista (piel, pelo, ropa, gorra, barba, **gafas sí/no**). Cuando están idle **se levantan y caminan** a un área recreativa: sofá, sillón, café, comedor, juegos, reunión, baño, recepción o ventana; duermen, leen, charlan, comen, juegan, se estiran, se lavan las manos, riegan o miran por la ventana; rotan de spot o vuelven al escritorio.
- **Más escritorios y mejor distribuidos**: hasta 18 agentes visibles (hasta 12 con un jefe, 9 con dos, 6 con tres y 4 con cuatro), filas centradas dinámicamente según cuántos agentes tenga cada pod y alfombras que se ajustan a los escritorios usados. En las zonas hay **sillas, taburetes, sillones, pufs y tapetes visibles** en cada puesto para leer, comer, jugar, reunirse, descansar o lavarse las manos.
- **Pasantes**: por cada acción en curso sale un pasante con nombre, gorra y morral desde el escritorio del jefe con un memo de color (`READ`, `WRITE`, `SHELL`, `PLAN`, `RESEARCH`, `DELEGATE`, `REVIEW`…). **Camina normal** (misma velocidad que los empleados), entrega en mano (el agente muestra `OK!`) y **vuelve caminando hasta la puerta lateral derecha** (tapete con flecha `→`); recién desaparece al cruzar el borde derecho, a la altura del piso, sin salir por abajo ni mostrar solo la cabeza. Si se libera o cambia una oficina, también camina a la salida en vez de borrarse de golpe.
- **Nadie camina por el borde inferior**: se quitó el carril de paseo inferior; los actores y pasantes se mueven por los carriles de los pods, el pasillo central entre jefe y empleados y la salida lateral. Los rótulos y pies quedan siempre dentro del piso visible.
- **Sin teletransportes**: cuando llega una instrucción nueva, el empleado que está en otra área **camina de vuelta a su escritorio** antes de mostrar la acción; si estaba en la biblioteca o en el archivo, prioriza el regreso.
- **Skills**: el agente **camina hasta la biblioteca**, la bibliotecaria le entrega un libro brillante, lee ahí y vuelve. Si hay otra tool, regresa caminando; si los puestos están ocupados, la skill se muestra en su escritorio.
- **Escribir = guardar**: con `write`/`edit` el agente escribe en su hoja y luego **camina con el papel hasta el ARCHIVO**, abre el archivador, guarda el documento (`GUARDANDO` / `GUARDAR <archivo>`) y vuelve a su escritorio. Los `write`/`edit` de la demo duran lo suficiente para ver el paseo completo.
- **Diálogos al azar**: además de las charlas de sofá/comedor/reunión, dos personajes idle cercanos intercambian diálogos aleatorios por turnos (decenas de frases: café, bugs, libros, el Jefe, descanso, juegos…).
- **Etiquetas limpias**: los letreros de escritorio solo se muestran cuando el personaje está sentado ahí (sin duplicados ni carteles colgados en escritorios vacíos); etiquetas de nombres limitadas al lienzo, con offsets en sofá/lounge/recepción y 5 capas verticales para pasantes.
- **Close-up**: clic en un agente, jefe, Jefe, bibliotecaria u operador abre una vista **primera persona pixel art** con el rostro grande a un costado (gafas, ojos que parpadean, boca al hablar, peinado, corona/capa/gorra) y la escena de lo que está haciendo:
  - **Manos y brazos proporcionados** (manos grandes de primer plano, acorde a laptops, libros, teléfono, taza, plato/tenedor, control, teclado, canilla, etc.): escribiendo con lápiz, tipeando en teclado, leyendo un libro grande, skill brillante, café, comida, juegos, lavado de manos, regadera, teléfono, reunión, charla, ventana, siesta y estiramiento.
  - **Acompañante en charlas**: cuando está charlando, en reunión o un jefe lo visita, aparece **la otra persona** (personaje pixel art con su nombre y cargo, hablando) en la escena.
  - **Caminando**: si el personaje está caminando (a su escritorio, a una zona, a la biblioteca, al archivo, a visitar), la escena muestra un **pasillo en primera persona** con piso en perspectiva, alfombra desplazándose, puertas/ventanas, planta y el cartel `CAMINANDO → destino`, en lugar de las manos.
  - El close-up del Jefe muestra la central telefónica (sin avatar). Se cierra con `Esc`, el botón `CERRAR` o clic afuera. También se abre desde el botón `VER CLOSE-UP` del detalle o `VER` en cada jefe.
- **Nunca se congela**: el simulador avanza con reloj real y un temporizador de respaldo (`setInterval`) aunque Chrome acelere/pause `requestAnimationFrame` al ocultar u ocluir la ventana; al volver, todo sigue en movimiento. `Espacio` ya **no** pausa (se pausó por accidente); solo el botón `PAUSA`, que muestra un cartel `PAUSA ACTIVA` en el canvas. Una oficina sin tareas muestra `SIN TAREAS ACTIVAS` (no `en pausa`) mientras sus personajes siguen paseando.
- **Oficinas**: una por directorio de proyecto; pestañas arriba y `←`/`→`. Demo con `estudio-pixel`, `tienda-demo`, `api-pagos` y `descanso`.
- **Resumen interactivo**: panel de equipo, detalle, feed, temas día/atardecer/noche, etiquetas, pausa y pantalla completa.

## Datos reales: cómo se conecta

1. Busca `service.json` en `$XDG_CONFIG_HOME/opencode`, `~/.config/opencode`, `%APPDATA%\opencode`, `%LOCALAPPDATA%\opencode` y `~/.opencode`.
2. Se autentica contra el loopback con Basic Auth (el password nunca sale del bridge ni se imprime).
3. Consume `GET /api/event` (SSE) y consulta `/api/session/active`, `/api/session?limit=30&order=desc&archived=false`, `/api/session/{id}/message` y el último mensaje `type=user` para la orden del Jefe.
4. Si el servicio no está o se reinicia, muestra `SIN CONEXIÓN` y reintenta; se puede activar **DEMO** desde la cabecera o el overlay.

Solo se muestran metadatos acotados: tipo de acción, agente/modelo, objetivo recortado (archivo, primera línea del comando, skill, URL sin query) y el pedido del usuario truncado. **No** se envían al navegador razonamiento, respuestas completas, contenido de archivos, resultados de tools, adjuntos ni credenciales.

## Seguridad y privacidad

- Escucha solo en `127.0.0.1`; sin CORS, sin telemetría y sin recursos externos.
- Valida `Host` y `Origin`; CSP estricta, `nosniff`, `X-Frame-Options: DENY`.
- Estáticos con resolución segura (sin path traversal ni symlinks fuera de `public/`).
- Límite de body (512 bytes en `/api/mode`) y de respuestas del servicio (8 MB / 24 MB para el último mensaje de usuario con adjuntos, que se descartan).
- Todo texto se sanitiza (controles, bidi, zero-width, truncado) y se escapa en el DOM.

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
- `office.js`: canvas 1200×675, pods, jefes/agentes, biblioteca, archivo, pasantes y simulador con reloj real.
- `closeup.js`: retrato grande + escena en primera persona por acción o actividad idle.
- Sin build, fuentes externas ni imágenes externas: todo se dibuja por código en Canvas 2D con fuente bitmap 5×7 (incluye `Ñ`).

## Pruebas

```bash
# Unitarias e integración (Node >=20, sin dependencias)
node --test .opencode/office/test/*.test.js

# Smoke de navegador real (opcional; requiere Chrome/Chromium/Edge y Node 22+)
node .opencode/office/test/browser-smoke.js
```

El smoke levanta la demo, abre Chrome headless y verifica render, tabs, selector de 3 modelos, pausa, cambio de modo, sin escritorio telefónico del Jefe, jefe IA con escritorio ampliado arriba, laptops/teléfonos en escritorios, salida lateral sin caminar por el borde inferior, close-up por panel y por canvas (incluido el Jefe sin avatar, acompañante en charla y pasillo al caminar), nombres y cargos, tooltip `NOMBRE - CARGO`, capacidad de escritorios, asientos en las áreas, rutinas idle, retorno caminando sin teletransporte, diálogos aleatorios entre personajes, avance por reloj real, pasantes con nombre/tipos de memo/salida caminando, biblioteca, archivo, llamada y visita del jefe, y movimiento; guarda capturas (día, noche, director) en un directorio temporal.

## Verificación de no regresión del pack

```bash
node .opencode/bin/smoke-test.js
node .opencode/bin/eval-static.js
node .opencode/bin/measure-tokens.js --max=5200
node .opencode/bin/counts.js --check README.md .opencode/README.md .opencode/manual/README.md .opencode/CHANGELOG.md .opencode/AGENTS_INDEX.md
node .opencode/bin/installer-test.js
```

`measure-tokens.js` debe seguir reportando el mismo TOTAL que antes de la feature: la carpeta `.opencode/office/` no está referenciada por `AGENTS.md`, agents, commands, skills ni plugins, y `init-opencode.js` la copia como parte de `.opencode/` sin agregarla al contexto.
