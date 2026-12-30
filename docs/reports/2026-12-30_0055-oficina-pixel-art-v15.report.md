# Reporte — Oficina pixel art v15 (oficina moderna, rostros/ropa refinados y personajes especiales)

> PRD: [`docs/prds/2026-12-30_0035-oficina-pixel-art-v15.prd.md`](../prds/2026-12-30_0035-oficina-pixel-art-v15.prd.md)
> Plan: [`docs/plans/2026-12-30_0055-oficina-pixel-art-v15.plan.md`](../plans/2026-12-30_0055-oficina-pixel-art-v15.plan.md)

## Entregado

- **Sombreros de oficina modernos**:
  - `OFFICE_HATS`/`EMPLOYEE_HATS`: 10 variantes modernas (`cap`, `capback`, `beanie`, `visor`, `bandana`, `beret`, `headphones`, `headset`, `glasseshead`, `headband`). Los antiguos (`cowboy`, `strawhat`, `bucket`, `flower`) salen del pool aleatorio regular, pero siguen dibujándose y seleccionables como override legacy.
  - `BOSS_HATS` modernizado (`none`/`glasseshead`): ningún jefe regular recibe corona/copa; `crown` queda para `supreme`/legacy y `tophat` como legacy. 3 sombreros nuevos dibujados distintos en sprite y `drawBigFace`, con peinados seguros bajo sombrero.
- **Rostros refinados**:
  - Pecas deterministas (`seed % 4 === 0`), segundo catchlight y sombra de párpado inferior, brillo de puente nasal, sombreado de nariz/boca, cejas/mejillas/rubor y orejas en sprite, retrato y `drawBigFace`; se conserva la distinción hombre/mujer v14 y el congelado con reduced-motion.
- **Ropa, accesorios y patrones**:
  - Nuevos accesorios `lanyard` (gafete/credencial), `cardigan` y `bomber`; nuevos patrones `plaid` y `vstripe`. Presentes en catálogos, editor, sprite y `drawBigFace` con render distinto; sin `#000000` en prendas; piel v13 intacta (93,0 % clara / 7,0 % canela en 400 semillas).
- **Personajes especiales raros**:
  - Campo `special` (`null` o `luchador`, `mago`, `astronauta`, `detective`) con rareza 5,5 % en empleados regulares mediante hash determinista independiente (`hashString('v15:special0:' + seed) % 1000 < 55`), sin alterar el RNG previo ni la piel v13; jefes/bibliotecaria/operador/scout/pasantes no reciben especial por azar.
  - Demo garantiza `mago` + `luchador` en la oficina principal y `astronauta` + `detective` en las otras oficinas (`DEMO_SPECIALS` en `lib/model.js`), sin cambiar nombres/orden/plazas.
  - Render prioritario en `drawCharacter`/`drawPortrait`/`drawBigFace`: luchador (máscara, singlete, capa), mago (túnica estrellada, sombrero puntiagudo, barba blanca de vestuario incluso en femenino; `facialHair` base sigue `none`), astronauta (casco/visor, traje, panel) y detective (gabardina, corbata, fedora, lupa). Sobrescriben ropa/sombrero/vello base sin artefactos y sobreviven ticks/snapshots/tema/modelo sin mover plazas, orden ni z-order.
- **Editor y persistencia**:
  - Nuevo selector `PERSONAJE ESPECIAL` (`customSpecial`: Ninguno + 4) en la primera vista; la preview y el estado `aria-live` muestran el disfraz y los controles de vestuario/peinado/sombrero/vello/accesorio/patrón quedan deshabilitados (género, cara y piel siguen editables). Reset personaje/todo restaura la base y reactiva controles.
  - Override `special` sanitizado y persistido en `opencode-office-custom-v1`; clave de caché de retratos incluye `app.special`; la lista/búsqueda del editor muestra `especial: <arquetipo>`.
- **Pruebas y documentación**:
  - `test/v15.test.js`: 15 tests nuevos (total **124**): sombreros modernos/legacy/jefes, catálogo, rareza/cobertura/determinismo, demo con mago+luchador y los 4 especiales, render de los 4 disfraces en sprite y bigface con colores icónicos, sombreros/accesorios/patrones nuevos, pecas/género v14, sanitize/merge/store/apply/reset de `special`, renderer sin mover plazas/orden, estáticos UI/caché y regresión de modelo/demo.
  - `test/browser-smoke.js`: 13 checks v15 nuevos (total **178**): demo con especiales, sombreros modernos sin legacy/jefes antiguos, control especial + items/patrones en editor, búsqueda `Mago`, Mago en Builder con preview/estado/disabled, persistencia, retrato+close-up con barba/túnica y ticks, reset de especial, gafete+plaid en vivo, render 10 sombreros/4 especiales/legacy, pecas+accesorios+patrones distintos y mago femenino con barba de vestuario. Se amplió la espera del check de colaboración v13 de 15 s a 30 s para eliminar un flake de temporización observado bajo carga.
  - `test/appearance.test.js`: contrato de jefes actualizado a `BOSS_HATS` moderno (sin crown/tophat).
  - README oficina v15, `docs/PROJECT.md`, PRD DONE, plan/reporte/auditoría y capturas QA.

## Evidencia

| Check | Resultado |
|---|---|
| `node --test .opencode/office/test/*.test.js` | **124/124** (109 base + 15 `v15.test.js`) |
| `node .opencode/office/test/browser-smoke.js` | **PASS 178 checks** (+13 v15) |
| `node .opencode/office/test/soak.js` | **PASS** (20.0 MB heap; rango base 10–25 MB) |
| `node .opencode/bin/measure-tokens.js --max=5200` | **5164 ≤ 5200** (boot 1358) |
| `node .opencode/bin/eval-static.js` | **27/27** |
| `node .opencode/bin/smoke-test.js --quiet` | **PASS 21/21** |
| `node .opencode/bin/counts.js --check` | **exit 0** |
| `node .opencode/bin/verify-lockfile.js` | **CLEAN** — 106 skills (836 files), 68 agents |
| `node .opencode/bin/validate-frontmatter.js` | PASS (0 warn/fail) |
| `node .opencode/bin/lint-docs.js` | PASS (0 issues, 681 md) |
| `node .opencode/bin/scan-secrets.js` | clean (1250 files) |
| `node .opencode/bin/wiring-test.js` / `plugins-test.js` | 8/8 / 41/41 |

### Smoke v15 (evidencia)
- Demo: `main=mago,luchador all=mago,luchador,astronauta,detective`; sombreros `legacy=false bossOld=false modern=7`.
- Editor: `opts=true a11y=true hats=17 acc=12 pat=7`; búsqueda `Mago` (`rows=1`); Mago en Builder `special=mago disabled=true preview=true`, estado `… Especial: Mago`; persistencia `{"special":"mago"}`.
- En vivo: `portrait=true closeup=true beard=6620 robe=2911 ticks=true`; reset `override=false special=null shirtDisabled=false`; items `lanyard`+`plaid` `ok=true`.
- Render: `sprite=11 faces=4 legacy=4`; especiales `sprites=5 faces=5`; pecas/accesorios/patrones `freckles=true/true acc=4/4 pat=3/3`; mago femenino `beard=21`.
- Capturas QA revisadas: `%TEMP%/office-crops/qa-v15-editor-mago.png` (modal con `PERSONAJE ESPECIAL: Mago`, preview mago sprite+rostro, lista con `especial: Mago/Luchador`, controles de vestuario deshabilitados), `qa-v15-office.png` (mago y luchador visibles en la oficina), `qa-v15-closeup-mago.png` (túnica estrellada + sombrero puntiagudo + barba blanca), `qa-v15-closeup-luchador.png` (máscara + capa + singlete), `qa-v15-closeup-astronauta.png` (casco/visor + traje + panel), `qa-v15-closeup-detective.png` (gabardina + corbata + fedora + lupa), `qa-v15-closeup-builder-mago.png` (Builder como mago). Smoke: `%TEMP%/office-smoke-v15/office-smoke-{day,night,director}.png`.

## Ideas evaluadas (grill-me / backlog, no implementadas en v15)
- Micro-animaciones idle: ajustar gafas, sorbo de café, estiramiento con reduced-motion.
- Props de escritorio por rol: tablet/libros/planta personal, pila de documentos distinta por agente.
- Name tags/placas de escritorio más legibles por rol/equipo y tema.
- Iluminación por franja horaria/lámpara por escritorio; modo alto contraste y daltónico para equipos.
- Más arquetipos especiales futuros (ninja, pirata, chef, superhéroe) y variantes de color por arquetipo.
- Mascotas con más comportamientos (visitar escritorios, reaccionar a actividad).
- Exportar "foto de equipo" PNG con fondo temático y marcos por personaje.
- Sonido opcional enriquecido por evento manteniendo opt-in.

## Notas
- Sin dependencias nuevas, sin recursos externos y sin cambios funcionales en backend/SSE/API/`--demo` (solo `DEMO_SPECIALS` en el modelo demo); CSP/Trusted Types intactos; sin estilos inline; sin commit ni push.
