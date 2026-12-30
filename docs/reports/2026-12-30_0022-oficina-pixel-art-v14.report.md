# Reporte — Oficina pixel art v14 (primera vista editable, caras hombre/mujer y nombre→género)

> PRD: [`docs/prds/2026-12-30_0002-oficina-pixel-art-v14.prd.md`](../prds/2026-12-30_0002-oficina-pixel-art-v14.prd.md)
> Plan: [`docs/plans/2026-12-30_0022-oficina-pixel-art-v14.plan.md`](../plans/2026-12-30_0022-oficina-pixel-art-v14.plan.md)

## Entregado

- **Primera vista y editor de equipo (`PRIMERA VISTA · PERSONALIZA TU EQUIPO`)**:
  - Al primer uso (sin `opencode-office-welcome-v1` en `localStorage`) se abre `#welcomeModal` sobre la oficina ya cargada; `ENTRAR A LA OFICINA` guarda la marca y cierra. Se reabre desde `PERSONAJES` → `PERSONALIZAR EQUIPO` (`#btnCustomize`), sin un quinto menú.
  - Lista de la oficina actual con **Builder primero** (`#customCast`: `BUILDER` → `JEFES` → `AGENTES` → `EQUIPO DE APOYO`), búsqueda por nombre/cargo/modelo/equipo y estado vacío; Builder detectado por cargo/nombre (`build`/`builder`), con fallback determinista.
  - Preview pixel en vivo (retrato `#customPortrait` + rostro grande `#customFaceCanvas`) y controles para género, `face` (`oval`/`round`/`square`/`soft`/`heart`/`long`), peinado, pelo, piel, sombrero, gafas/estilo, vello facial (deshabilitado/limpio en femenino), camisa, accesorio y patrón; botones `RESTABLECER PERSONAJE` y `RESTABLECER TODO`.
  - Modal accesible: `role="dialog"`, `aria-modal="true"`, `aria-labelledby`/`aria-describedby`, foco inicial y atrapado, `inert` en `.app`, `Esc`/clic fuera cierran devolviendo foco al disparador, `aria-pressed` en género, `role="status"`/`aria-live`, objetivos ≥24 px, sin estilos inline, responsive a 1280×720, 1120×800 y 620×800 y animación de apertura desactivada con `prefers-reduced-motion`; sin rAF nuevo.
- **Aplicación en vivo, persistencia y reset**:
  - `public/js/customize.js` (`OfficeCustomize`, UMD testeable en Node) guarda overrides por oficina+personaje (`<officeId>|<kind>:<id>`) en `opencode-office-custom-v1` con versión 1; sanitiza valores y hace fallback seguro ante JSON corrupto, versión inválida o cuota llena.
  - En `app.js`, cada snapshot guarda la apariencia base y aplica overrides en `applyIncoming`/`updateAll`; se reflejan en canvas, retratos (clave de caché ampliada con género, `face`, accesorio, patrón, colores, etc.), panel `EQUIPO`/`DETALLE`, selector `PERSONAJES` y close-up, sin mover plazas, orden ni z-order y sobreviviendo ticks, tema y modelo.
  - Reset de personaje devuelve exactamente la base determinista; reset total limpia todos los overrides manteniendo la marca de bienvenida y el editor abierto; tras recargar se restauran los overrides; borrar `localStorage` vuelve a defaults.
- **Caras hombre/mujer y coherencia nombre→género**:
  - `lib/appearance.js`: `FACE_SHAPES` (6) y `face` determinista por semilla; catálogo v12, piel v13 y colores contractuales intactos.
  - `sprites.js` y `closeup.js` (`drawBigFace`): bandas de silueta por género+`face`; femenino con mandíbula/contorno más suave, pestañas/eyeliner, cejas finas/arqueadas, labios con color/volumen y mejillas; masculino con mandíbula más ancha, cejas gruesas, labios neutros y sin pestañas; ninguna apariencia femenina lleva vello facial.
  - `lib/model.js`: `FEMALE_NAMES` normalizado (`normalizePersonName`: minúsculas, sin acentos, `trim`) y ampliado; unisex ambiguos (`Kai`, `Sam`, `Dani`, `Ari`) quedan masculinos; coherencia aplicada a jefes, agentes, subagentes, pasantes y bibliotecaria. `office.js` sincroniza los pasantes del carrito. Los nombres siguen siendo estables.
  - Prioridad: sin override manda la derivación determinista corregida; con override manda el editor; reset vuelve a la base.
- **Pruebas y documentación**:
  - `test/v14.test.js`: 14 tests nuevos (total **109**): `face` determinista y 6 formas, normalización de nombres, coherencia por rol incluidos pasantes/bibliotecaria, snapshots demo, sanitización/coherencia, persistencia/reset por oficina+personaje, JSON corrupto/cuota, orden Builder primero, `applyToOffice`/reset, 6 caras y género en sprite, rasgos femeninos/sin vello, `drawBigFace`, renderer sin mover plazas/orden/z-order, estáticos UI/ARIA/CSS.
  - `test/browser-smoke.js`: 14 checks v14 nuevos (total **165**, base v13 151 intacta): primera vista automática y reapertura, edición en vivo del Builder, persistencia, retrato/canvas/close-up + ticks, ARIA/foco/Esc/objetivos/sin inline, nombre femenino→close-up femenino sin vello + bigface distinto, sprite/retrato con 6 caras y género, búsqueda/estado vacío, reset personaje/todo y responsive en 3 viewports.
  - README oficina v14, `docs/PROJECT.md`, PRD DONE, plan/reporte/auditoría y capturas QA.

## Evidencia

| Check | Resultado |
|---|---|
| `node --test .opencode/office/test/*.test.js` | **109/109** (95 base + 14 `v14.test.js`) |
| `node .opencode/office/test/browser-smoke.js` | **PASS 165 checks** (+14 v14) |
| `node .opencode/office/test/soak.js` | **PASS** (11.5 MB heap) |
| `node .opencode/bin/measure-tokens.js --max=5200` | **5164 ≤ 5200** (boot 1358) |
| `node .opencode/bin/eval-static.js` | **27/27** |
| `node .opencode/bin/smoke-test.js --quiet` | **PASS 21/21** |
| `node .opencode/bin/counts.js --check` | **exit 0** |
| `node .opencode/bin/verify-lockfile.js` | **CLEAN** — 106 skills (836 files), 68 agents |
| `node .opencode/bin/validate-frontmatter.js` | PASS (0 warn/fail) |
| `node .opencode/bin/lint-docs.js` | PASS (0 issues) |
| `node .opencode/bin/scan-secrets.js` | clean (1250 files) |
| `node .opencode/bin/wiring-test.js` / `plugins-test.js` | 8/8 / 41/41 |

### Smoke v14 (evidencia)
- Primera vista al primer uso: `open=true`, título `PRIMERA VISTA · PERSONALIZA TU EQUIPO`, primer ítem Builder (`Rex - Builder`, `.is-builder`), 11 personajes, controles con opciones y `.app.inert=true`.
- Reapertura desde `PERSONAJES`: grupos `BUILDER,JEFES,AGENTES,EQUIPO DE APOYO`, preview con píxeles, `face` ≥6 opciones y camisa ≥20.
- Edición Builder: `female=true face=heart hair=bob preview=true`; persistencia en clave `demo/estudio-pixel|agent:demo-build-1`; retrato/canvas/close-up cambian y sobreviven ticks sin mover la plaza.
- Accesibilidad: `label=true trap=true/true sizes=true inline=true esc=true`; reset personaje `override=false base=true`; reset todo `before=2 after=0 ok=true`; responsive del editor en 1280×720, 1120×800 y 620×800 con `overflow=0`.
- Género: 18/29 personajes femeninos en el snapshot demo, todos sin vello; close-up femenino y `drawBigFace` hombre≠mujer; sprite/retrato distinguen hombre/mujer y las 6 caras (`facesS=6 facesP=6`).
- Capturas QA revisadas: `%TEMP%/office-crops/qa-v14-welcome.png` (modal inicial, Builder masculino seleccionado, lista completa), `qa-v14-editor-inicial.png`, `qa-v14-editor-femenino.png` (Builder con `Cara Corazón`, `Bob`, `Femenino`, vello `Ninguno`, preview femenino con labios/cejas/mejillas), `qa-v14-builder-closeup.png` (close-up `REX - BUILDER` con rasgos femeninos y escena `ESCRIBIENDO DOC`). Smoke: `%TEMP%/office-smoke-v14/office-smoke-{day,night,director}.png`.

## Notas
- Sin dependencias nuevas, sin recursos externos y sin cambios funcionales en backend/SSE/API/`--demo`; CSP/Trusted Types intactos; sin estilos inline; sin commit ni push.
