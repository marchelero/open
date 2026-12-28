# Reporte — Oficina pixel art v2

> PRD: [`docs/prds/2026-12-28_1237-oficina-pixel-art-v2.prd.md`](../prds/2026-12-28_1237-oficina-pixel-art-v2.prd.md)
> Plan: [`docs/plans/2026-12-28_1237-oficina-pixel-art-v2.plan.md`](../plans/2026-12-28_1237-oficina-pixel-art-v2.plan.md)
> Base: [`docs/reports/2026-12-28_1123-oficina-pixel-art.report.md`](./2026-12-28_1123-oficina-pixel-art.report.md)

## Resultado

Upgrade visual y de comportamiento sobre la app de `.opencode/office/`, sin tocar el backend de datos, la seguridad ni los tokens del pack.

### Sprites, canvas y letras

- Canvas lógico **1120×600** a ancho completo del panel (antes 960×600 con tope por altura).
- Personajes v2 ~**1.35x** más grandes (24×44, coronas/tophats hasta 60): contorno oscuro, sombreado, ojos con brillo, cejas, nariz, boca animada, gafas redondas/cuadradas, peinados (corto, lateral, largo, rodete, pinchos, calvo, gorra), barba/bigote deterministas, capa del Jefe Supremo, robot operador rediseñado y pasantes con gorra y morral.
- Poses/animaciones: caminar con balanceo, respirar, sentarse en sofá, hablar, señalar, sostener teléfono/libro/taza/regadera, estirarse, mirar por la ventana, dormir con Zzz, leer con página que se da vuelta, escribir con lápiz y hoja.
- Todo el texto del canvas pasa a **escala 2** con fuente bitmap propia: pizarras `ORDEN DEL JEFE` y `MISIONES`, nombres en escritorios, burbujas, biblioteca, libros de skills, letreros y memos de pasantes. Nombres cortos legibles en canvas (`CODE-REV`, `DOCS-WR`, `FRONTEND`, `A11Y`, `ADR`…); panel lateral con nombres completos.
- Etiquetas fuera de pantalla se clampean; se evitan solapes en sofá/lounge con offsets por spot; etiquetas de pasantes en 3 capas verticales.

### Director de escena (frontend, sin cambios de datos)

- **Idle / área recreativa**: al quedar idle, los agentes y jefes se levantan y caminan por corredores/carriles a sofá, café, dispensador, planta, lounge o ventana; duermen, leen, conversan, se estiran, riegan, toman café/agua, hablan por celular o miran por la ventana; rotan de spot o vuelven al escritorio. Nueva oficina demo `descanso` para verlo siempre.
- **Jefes**: con agentes activos hacen rondas: llamada telefónica en su escritorio (teléfono, ondas, globo `LLAMO A …`) o caminan al escritorio/área del agente y le hablan (`BUILD READ`, `ORDEN: …`). Ante `delegate` buscan al subagente destino (aunque esté en otra área), lo visitan o le envían un pasante; si el objetivo se mueve, el jefe re-rutea (hasta 3 persecuciones) y al recibir la orden el subagente vuelve a su escritorio. Sin agentes activos, los jefes también disfrutan la lounge.
- **Biblioteca**: el agente que usa una skill camina a la biblioteca (hasta 3 puestos de lectura), la bibliotecaria le entrega el libro brillante, lee ahí y vuelve. Si llega otra tool, prioriza el escritorio; si no hay puestos libres, la skill se muestra en su escritorio.
- **Pasantes**: por cada tool running (`write`, `read`, `shell`, `research`, `browse`, `plan`, `review`…) sale un pasante con gorra/morral desde el escritorio del jefe con un memo de color y la etiqueta `READ → BUILD`, `WRITE → CODE-REV`, `PLAN → ARCH`, `DELEGATE → TDD`, etc. Sigue al agente si se mueve, entrega en mano (el agente muestra `OK!`), y vuelve; 8 pasantes simultáneos como máximo y uno activo por agente. En `delegate` telefónico se suma un pasante con carpeta.
- **Estabilidad**: orden estable de pods/escritorios por sesión (los jefes/agentes ya no cambian de escritorio cuando cambia el orden de actividad del snapshot).
- **Demo**: 4 oficinas, 5 modelos, 16 agentes; acciones `skill` con duración suficiente para completar el paseo a la biblioteca.

## Archivos tocados en v2

- `.opencode/office/lib/appearance.js`: rol `intern`.
- `.opencode/office/lib/model.js`: `internAppearance` determinista por acción running.
- `.opencode/office/lib/demo.js`: ticks de skill, oficina `descanso`.
- `.opencode/office/public/index.html`, `styles.css`, `js/app.js`: canvas 1120×600, retratos 48×52, leyenda.
- `.opencode/office/public/js/sprites.js`: reescritura v2 (personajes, robótica, props, labels).
- `.opencode/office/public/js/office.js`: reescritura v2 (layout 1120, director, render en capas).
- `.opencode/office/test/`: tests de `intern`, smoke de navegador con 8 chequeos nuevos de director.
- `.opencode/office/README.md`, `README.md`, `.opencode/README.md`.
- Docs v2 (PRD, plan, tasks, report, audit).

## Evidencia

| Check | Resultado |
|---|---|
| `node --test .opencode/office/test/*.test.js` | 51/51 pass |
| `node .opencode/office/test/browser-smoke.js` | PASS 25 checks, 0 errores de navegador |
| Smoke — idle | `atSpots=3`, actividades `["drink","coffee","read"]`, caminatas verificadas |
| Smoke — pasantes | tipos observados `delegate, plan, read, shell, write` (y `research` en corridas previas), entrega en mano |
| Smoke — biblioteca | agente camina, recibe libro y lee |
| Smoke — jefe | llamada telefónica y visita caminando con habla |
| Smoke — movimiento | 210 muestras de actores/pasantes desplazándose |
| `measure-tokens.js --max=5200` | TOTAL 4898 = baseline |
| Gates del pack | smoke 21/21, eval 27/27, wiring 8/8, subagents 211/211, plugins 41/41, installer 64/64, counts, lockfile, lint-docs, scan-secrets verdes |
| Prueba live contra servicio OpenCode | conecta, oficina `open`, jefe DeepSeek con 5 agentes, prompt legible, `shell` con intern, idle saliendo a window/coffee/sofa |
| Capturas revisadas | día, noche, descanso (idle), biblioteca (handoff/lectura), visita de jefe, live, 4 jefes sintético |

## Limitaciones

- El director es visual y determinista por sesión; no persiste posiciones entre recargas (se reinicia al abrir).
- Escenas con 4 jefes y 12 agentes simultáneos son densas; los textos siguen siendo legibles pero puede haber solapes transitorios de etiquetas en horas pico.
- Los puestos de lectura de la biblioteca son 3; si hay más skills simultáneas, las extra se muestran en el escritorio.
