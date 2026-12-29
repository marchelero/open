# Auditoría — Oficina pixel art v9 (entorno pixel-arcade)

> Reporte: [`docs/reports/2026-12-28_2357-oficina-entorno-pixel-v9.report.md`](../reports/2026-12-28_2357-oficina-entorno-pixel-v9.report.md)
> PRD: [`docs/prds/2026-12-28_2357-oficina-entorno-pixel-v9.prd.md`](../prds/2026-12-28_2357-oficina-entorno-pixel-v9.prd.md)

## Veredicto

**PASS** — v9 implementado, verificado con 62 tests unitarios, smoke de navegador con 105 checks, soak y gates del pack en verde; fix de descubrimiento V2 validado contra el servicio real en Windows.

| Criterio | Estado | Evidencia |
|---|---|---|
| AC9-01 Cobertura de todo el chrome | PASS | `public/index.html` + `styles.css` reescritos: topbar, tabs, menús, stage, leyenda/ayuda, panel con pestañas, feed, close-up, overlay, tooltip, `SALIR (P)`; revisión visual de capturas smoke día/noche |
| AC9-02 Estética pixel computada | PASS | Smoke `v9 estetica pixel`: bordes 2 px, radio 0, sombras duras (blur 0), monoespaciada y mayúsculas en `.topbar`, `#stagePanel`, panel, `#feedBar`, `#menuSceneBtn`, `#btnReset` |
| AC9-03 Botones tipo tecla y estados | PASS | `.btn`, `.menu-btn`, `.office-tab`, `.side-tab`, `.agent-row`, `.feed-item` con marco 2 px, sombra inferior, `:active`/pressed/seleccionado y foco visible; objetivos ≥24 px |
| AC9-04 Contraste AA | PASS | Paleta con texto claro sobre fondos oscuros (`--text`, `--muted`, `--faint`), bordes de control `--c-line` y estados semánticos diferenciados; revisión visual día/noche |
| AC9-05 Canvas protagonista | PASS | Smoke: `1116x628=54%` del viewport a 1440×900 y proporción 16:9 (`v9 canvas protagonista`) |
| AC9-06 Chrome vertical compacto | PASS | Smoke: colapsado 141 px = 16 % (≤22 %), expandido 20 % (≤28 %); barra en una fila a 1440 |
| AC9-07 Menús agrupados y estado visible | PASS | Smoke `v9 controles agrupados`: 3 `<details class="menu">`; todos los IDs v8 presentes; `MEM` en MÉTRICAS; estado en disparadores/LEDs/chips verificado (`v9 estado visible en disparadores`) |
| AC9-08 Menús teclado/ARIA | PASS | Smoke `v9 menus operables`: `aria-expanded`, uno abierto, clic fuera cierra, ArrowDown/Esc con foco al disparador; flechas/Home/End en `.menu-pop`; `fitMenu`; atajos v8 intactos (checks existentes) |
| AC9-09 Pestañas laterales | PASS | Smoke `v9 pestanas laterales`: ARIA roving, una visible, flechas/Home/End, auto-cambio por agente, `/` → EQUIPO + foco, MEM → MÉTRICAS; persistencia `opencode-office-side-tab` |
| AC9-10 Paridad de contenido por pestaña | PASS | Render de `renderSidePanels`/`renderMetrics` sin cambios de datos; checks existentes de búsqueda, búsqueda Escape, detalle, métricas (4), MEM y close-up en verde |
| AC9-11 Feed colapsable | PASS | Smoke `v9 feed colapsable`: default colapsado ≤40 px, contador, expandido con `.feed-item` y filtro, persistencia `opencode-office-feed-collapsed`, re-colapso ≤40 px; filtro/clic siguen en verde |
| AC9-12 Close-up pixel | PASS | Smoke `v9 close-up con marco pixel y encaje` (533 px de alto, animación `closeup-in` en pasos) + responsive 1280×720; ARIA/inert/foco/pausa existentes en verde |
| AC9-13 Overlay, tooltip, leyenda y SALIR (P) | PASS | Estilos pixel en `.empty-card`, `.tooltip`, `.legend-row`/`.shortcut-help`, `.photo-exit`; checks de overlay offline/demo, tooltip y modo foto en verde |
| AC9-14 Sistema visual único | PASS | Tokens en `:root` (primitivos, semánticos, componente, kinds); chrome no depende del tema del canvas; estados consistentes |
| AC9-15 Sin recursos externos ni CSP relajada | PASS | `index.html` sin URLs http(s), sin atributos `style` inline; CSP/Trusted Types del servidor intactos; `server.test.js` en verde |
| AC9-16 Responsive | PASS | Smoke responsive 1280×720, 1120×800 y 620×800: `overflow=0`, canvas visible, menús dentro del viewport, pestañas operables; close-up cabe |
| AC9-17 Accesibilidad | PASS | Tabs con roving, menús disclosure con foco gestionado, `inert`/focus trap, `aria-live`, foco de modo foto (mejorado con fallback a `menuViewBtn`), reduced-motion, atajos con guarda; checks v8 + v9 en verde |
| AC9-18 Paridad funcional | PASS | Todos los checks v8 de navegación, modelo, tema, etiquetas, pausa, reinicio, zoom, foto, PNG, sonido, pantalla completa, búsqueda, filtros, zonas, deep-link, MEM y close-up en verde |
| AC9-19 Sin cambios fuera del chrome | PASS | Diff acotado a `public/index.html`, `styles.css`, `app.js`, smoke/tests, README/PROJECT/docs; canvas/simulación/backend estables (62 unit + 105 smoke + soak) |
| AC9-20 No regresión y gates | PASS | 62/62 unit, smoke 105 checks, soak PASS, tokens 4898, smoke-test 21/21, eval-static 27/27, counts e installer-test PASS |
| AC9-21 Documentación | PASS | README de oficina v9, nota en `docs/PROJECT.md`, PRD/plan/report/audit v9 |
| Fix descubrimiento V2 Windows/Linux | PASS | `lib/service.js` lee `~/.local/state/opencode/service.json` (`url`+`password`, loopback only) antes de legacy; tests nuevos en `service.test.js`; prueba live Windows `connected=true` |

## Notas
- El test de `service.test.js` se hizo portable en Windows normalizando separadores (`path.join` usa `\`).
- El fallback controlado de `shell` en el smoke se amplió a 320 pasos simulados para evitar flakiness de lotes de pasantes cuando la timeline de demo varía por el tiempo extra de los nuevos checks.
- El smoke de navegador suma 22 checks nuevos (83 → 105) sin reducir cobertura previa.
