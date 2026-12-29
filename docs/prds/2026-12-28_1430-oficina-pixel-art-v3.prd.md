# Oficina pixel art v3 — 3 modelos, áreas, close-up y vida continua

> PRD v3 del feature. Pedido del usuario tras revisar v2: etiquetas duplicadas/tapadas, renombrar Jefe Supremo → Jefe, oficina más amplia con áreas (reunión, descanso, comida, juegos, baño, archivo), 3 modelos de oficina con colores y distribuciones distintas, guardar documentos en archivador, close-up en primera persona, personajes que no se detengan nunca y que caminen de vuelta al escritorio en vez de teletransportarse.

## Status
IMPLEMENTED — verificado con tests, smoke de navegador (34 checks) y capturas.

## Alcance

- Canvas lógico **1200×675** (16:9) y 3 modelos seleccionables desde `OFICINA` o `--model`: **Clásica**, **Moderna**, **Loft** (paletas y distribuciones distintas).
- Zonas en todos los modelos: **REUNIÓN, DESCANSO, COMEDOR, JUEGOS, BAÑO, BIBLIOTECA, ARCHIVO** y **RECEPCIÓN** (Clásica/Loft), alrededor del open-space con pods.
- Spots recreativos nuevos: sofá, café, comedor, juegos (arcade/foosball), reunión, lavado de manos en baño, recepción/cabina, lectura, descanso.
- `write`/`edit`: el agente escribe y **camina al ARCHIVO** con el papel, guarda en el archivador y vuelve; burbujas `GUARDAR <archivo>` / `GUARDANDO`.
- **Close-up**: clic en agente/jefe/Jefe/personal o botones `VER/VER CLOSE-UP`; modal pixel art con rostro grande animado + escena POV por acción/actividad; `Esc`/botón cierra.
- Fixes: etiquetas de escritorio solo si el personaje está sentado (sin duplicados); etiquetas clampeadas y con offsets; `JEFE` en vez de `Jefe Supremo`; retorno caminando al escritorio al llegar una instrucción (sin teletransporte); simulador avanza por reloj real con temporizador de respaldo si rAF se pausa; `Espacio` ya no pausa; cartel `PAUSA ACTIVA` cuando se pausa con el botón.
- Demo: 4 oficinas, 5 modelos, 16 agentes; write/edit y skill con duración suficiente para archivo/biblioteca.

## Criterios de aceptación

- [ ] AC3-01 3 modelos de oficina seleccionables con paleta y distribución distintas, persistidos en localStorage/URL/flag.
- [ ] AC3-02 Áreas distribuidas: reunión, descanso, comedor, juegos, baño, biblioteca, archivo y recepción visibles y usables.
- [ ] AC3-03 Etiquetas: sin letreros duplicados en escritorios vacíos; Jefe llamado `JEFE`; sin solapes graves.
- [ ] AC3-04 Guardado: `write`/`edit` llevan al agente al archivador y vuelven.
- [ ] AC3-05 Close-up pixel art con rostro y escena por acción/actividad, abierto por clic o botón y cerrado con Esc.
- [ ] AC3-06 Vida continua: fallback por reloj real, sin pausa accidental con Espacio, cartel de pausa activa.
- [ ] AC3-07 Sin teletransporte: al llegar una instrucción, el personaje camina desde donde está hasta su escritorio.
- [ ] AC3-08 Sin regresión: tests unitarios, browser-smoke PASS, gates del pack verdes, tokens 4898 sin cambios.
