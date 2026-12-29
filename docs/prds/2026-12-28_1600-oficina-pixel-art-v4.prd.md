# Oficina pixel art v4 — nombres, teléfono del Jefe, pasantes que salen, asientos y manos en close-up

> PRD v4 del feature, a partir del feedback del usuario sobre v3: renombrar pizarras, quitar avatar del Jefe y recibir sus órdenes solo por teléfono, nombres aleatorios + cargo (`Joe - Builder`; en canvas solo `Joe`), más escritorios/mejor distribución, pasantes que caminan y dejan la escena, sillas/sillones en los puestos, más diálogos aleatorios y manos/brazos en la vista en primera persona.

## Status
IMPLEMENTED — verificado con 52 tests unitarios, browser smoke (42 checks), capturas y gates del pack.

## Alcance

- **Pizarras**: `MISIONES` → `RESUMEN`. `ORDEN DEL JEFE` se evaluó: como la orden ya no la da un avatar sino una llamada telefónica, pasa a `LLAMADA DEL JEFE`; mientras suena muestra el teléfono y resalta el encabezado.
- **Jefe sin avatar**: se elimina `supreme.appearance` del snapshot; en el canvas su despacho muestra una línea directa roja (`drawHotlinePhone`) con `LLAMADA ENTRANTE` y ondas; los jefes de modelo reciben el aviso con teléfono sonando; el panel lateral usa ícono de teléfono y el close-up del Jefe muestra la central telefónica (sin rostro). No hay retrato de Jefe en ningún lado.
- **Nombres y cargos**: nombres aleatorios deterministas únicos para jefes, agentes, personal y pasantes; cargo = rol del agente (`build` → `Builder`, `code-reviewer` → `Code Reviewer`, etc.), jefe `Jefe`, personal `Bibliotecaria`/`Operador`, pasantes `Pasante`. En canvas solo se dibuja el nombre; tooltip, panel lateral, detalle, feed y close-up muestran `NOMBRE - CARGO`.
- **Más escritorios**: capacidad visible hasta 18 agentes (12 con 1 jefe, 9 con 2, 6 con 3 y 4 con 4); filas centradas según la cantidad de agentes del pod y alfombra ajustada a los escritorios usados; `maxAgents` del modelo pasa de 12 a 18.
- **Pasantes**: velocidad y caminata similar al resto, nombre propio, fases `to → handoff → back → leave`; al volver caminan hasta la salida (mat `SALIDA` en el modelo) y recién desaparecen fuera del canvas. Nunca se eliminan por límite ni por cambio de oficina: se redirigen caminando a la salida.
- **Asientos visibles**: sillas, taburetes, sillón, puf y tapetes en los spots de descanso, comedor, juegos, reunión, baño, recepción y biblioteca; sprites nuevos `drawChair`, `drawStool`, `drawBeanbag`, `drawArmchair`, `drawFloorMat`.
- **Diálogos**: lista ampliada (38 frases) y conversación aleatoria por turnos entre personajes idle cercanos (`_pairDialogues`).
- **Close-up primera persona**: brazos y manos animadas con mangas/piel del personaje: teclado (escribir, terminal, planificar, investigar/navegar), lápiz sobre hoja, libro grande, libro de skill con brillo, café/taza, comida con tenedor, control de juegos, lavado bajo canilla, regadera, teléfono, señalando en reunión, charla, ventana, siesta y estiramiento. El Jefe muestra teléfono/orden sin rostro.
- **Sin pausa engañosa**: el cartel de oficina sin tareas pasa de `OFICINA EN PAUSA` a `SIN TAREAS ACTIVAS` porque los personajes siguen paseando.

## Criterios de aceptación

- [ ] AC4-01 Pizarras: `RESUMEN` y `LLAMADA DEL JEFE`, sin `MISIONES` ni `ORDEN DEL JEFE`.
- [ ] AC4-02 Jefe sin avatar; orden recibida por teléfono (canvas, panel, close-up y snapshot sin apariencia).
- [ ] AC4-03 Cada personaje tiene nombre aleatorio y cargo; canvas solo nombre; tooltip/panel/close-up `NOMBRE - CARGO`.
- [ ] AC4-04 Más escritorios y distribución centrada; asientos/sillones visibles en cada área.
- [ ] AC4-05 Pasantes caminan normal, tienen nombre y salen caminando de la escena (`leave`).
- [ ] AC4-06 Diálogos aleatorios entre personajes cercanos.
- [ ] AC4-07 Close-up con manos/brazos en primera persona para acciones y actividades.
- [ ] AC4-08 Sin regresión: 52 tests unitarios, browser smoke 42 checks, gates verdes, tokens 4898.
