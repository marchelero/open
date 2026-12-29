# Reporte — Oficina pixel art v12 (carritos unificados, variedad y close-ups)

> PRD: [`docs/prds/2026-12-29_0114-oficina-pixel-art-v12.prd.md`](../prds/2026-12-29_0114-oficina-pixel-art-v12.prd.md)
> Plan: [`docs/plans/2026-12-29_0120-oficina-pixel-art-v12.plan.md`](../plans/2026-12-29_0120-oficina-pixel-art-v12.plan.md)

## Entregado

- **Carritos unificados y sin etiqueta `CARRITO`**:
  - `sprites.js` usa un único `CART_SCALE = 0.8` en `drawPaperCart` (se ignora cualquier variante `small`), con espejado por `flip` y handle coherente con la dirección.
  - `office.js`: el pasante dedicado empuja a 39 px, los carritos de lote usan el mismo sprite con `flip` según `facing`; hitboxes ajustados (44×50 carrito / 40×78 pasante); el badge `CARRITO` desaparece: solo `PAPELES N` con N > 0 o `ARCHIVANDO` en descarga (sin badge en vacío); tooltip aclara «Recurso visual de pasantes».
  - Simulación de archivado, rutas, pasantes de lote y reinicio intactos.
- **Variedad determinista de empleados** (`lib/appearance.js` + `sprites.js` + `closeup.js`):
  - Catálogo: 18 colores de pelo, 26 camisas, 10 pantalones, 7 calzados, 17 peinados, 10 sombreros/tocados de empleado, 6 gafas, 7 variantes de vello facial, 8 accesorios, 5 patrones de camisa, colores de accesorio y peinados seguros por sombrero.
  - Reglas: sin peinados altos bajo sombreros, sin vello facial en nombres femeninos ni roles que lo excluyen; `drawCharacter`, `drawPortrait` (vía `drawCharacter`) y `drawBigFace` dibujan todos los peinados/sombreros/gafas/vello/accesorios/patrones con 3 tonos.
- **Capacidad visible** (`computeLayout`): 4 filas (300/288→588) y 2 columnas para 4 jefes con spacing 73 px → **16 / 12 / 8 / 8** plazas por jefe con 1 / 2 / 3 / 4 jefes frente a 12 / 9 / 6 / 4 de v11 (+33 %/+33 %/+33 %/+100 %), posiciones únicas dentro del área de trabajo, lanes ≤620, huecos ≥72 px horizontal / ≥95 px vertical y `hiddenAgents` exacto.
- **Novedades de oficina** (`models.js`, `sprites.js`, `office.js`):
  - Mascota determinista por modelo cacheada en el escenario estático: `clasica` gato Michi (recepción), `moderna` perro Byte (juegos), `loft` gato Nube (juegos), con cama, plato, pelota e idle sutil (parpadeo/cola/lengua) sólo sin reduced-motion.
  - Props nuevos/renovados en los 3 modelos: lámpara colgante + dispensador de agua + cubo/fregona (comedor), extintor mural (baño), banderines (reunión), perchero (recepción), rincón de mascota.
- **Close-ups en primera persona** (`closeup.js`):
  - `drawBigFace` con todo el catálogo nuevo (sombreros, peinados, 6 gafas, 7 vellos, accesorios y patrones).
  - Pasada de detalle en `bookPOV`, `eatPOV`, `coffeePOV`, `gamepadHands`, `phonePOV`, `washPOV`, `stretchPOV`, `gazePOV`, `chatPOV`, `deskPOV`, `meetPOV`, `napPOV`, `corridorPOV`, `zoneBackdrop` (8 zonas), fondo de `drawScene` y tareas `write`, `read`, `shell/work/error/compact`, `plan/review`, `research/browse`, `skill`, `delegate`, `think`, `speak`, archivo, biblioteca y Jefe: profundidad, 3 tonos, rim light/luz del tema, props de primer plano, manos/objetos alineados y textos legibles.
  - Conservados: acompañantes en charla/llamada, `ARCHIVANDO`/`GUARDAR DOC`, `SIN AVATAR`, pasillo con perspectiva, robot, 30 fps, un rAF, caché estática y reduced-motion (congela escenas y mascota).
- **Pruebas y documentación**:
  - `test/v12.test.js`: 13 tests unitarios nuevos (total **83**).
  - `test/browser-smoke.js`: 12 checks v12 nuevos (total **136**), sin quitar checks existentes; endurecido timing de tema/reinicio para evitar flakes.
  - README oficina v12, `docs/PROJECT.md`, PRD marcado DONE, plan/reporte/auditoría, capturas QA.

## Evidencia

| Check | Resultado |
|---|---|
| `node --test .opencode/office/test/*.test.js` | **83/83** (70 base + 13 `v12.test.js`) |
| `node .opencode/office/test/browser-smoke.js` | **PASS 136 checks** (+12 v12) |
| `node .opencode/office/test/soak.js` | **PASS** (14.2 MB heap) |
| `node .opencode/bin/measure-tokens.js --max=5200` | **5164 ≤ 5200** (boot 1358) |
| `node .opencode/bin/eval-static.js` | **27/27** |
| `node .opencode/bin/smoke-test.js --quiet` | **PASS 21/21** |
| `node .opencode/bin/counts.js --check` | **exit 0** |
| `node .opencode/bin/verify-lockfile.js` | **CLEAN** — 106 skills (836 files), 68 agents |
| `node .opencode/bin/validate-frontmatter.js` | **564/564** clean |
| `node .opencode/bin/lint-docs.js` | **666 .md, 0 issues** |
| `node .opencode/bin/scan-secrets.js` | clean (1086 files) |
| `node .opencode/bin/wiring-test.js` / `plugins-test.js` | 8/8 / 41/41 |
| `node .opencode/bin/installer-test.js` | T1 PASS (instalación limpia + filtro stack + counts/catalog/smoke en copia); suite completa de 10 escenarios no re-ejecutada por duración (~18 min); sin cambios en `init-opencode.js`/instalador desde v11 (PASS 68/68) |

### Smoke v12 (evidencia)
- Carritos: `scale=0.8 box=36x36 flip=36x36`, `none=true papeles=true archivando=true`.
- Apariencia: mujer sin vello facial PASS; catálogo `hair=17 hats=10 glasses=6 facial=7 shirts=26 hairCol=18 acc=8`; 500 semillas `unique=100.0%`, todas las variantes presentes, ninguna >35 %.
- Capacidad/layout: `1:16 2:12 3:8 4:8`; `bounds=true unique=true gaps=true hidden=true`.
- Mascota estática: `clasica:cat@reception(26) moderna:dog@games(23) loft:cat@games(35)`.
- Close-ups: 12/12 actividades y 14/14 acciones con color y título; reduced-motion congelado (202 colores); `drawBigFace` refleja sombrero/gafas/vello/accesorio.
- Capturas: `%TEMP%/office-smoke-v12/office-smoke-{day,night,director}.png`, copias `%TEMP%/office-crops/qa-v12-{day,night,closeups}.png` y grilla QA `%TEMP%/v12-closeups.png` (22 escenas + retratos grandes revisados).

## Notas
- Sin dependencias nuevas, sin recursos externos, sin cambios funcionales en backend/SSE/API/`--demo` ni chrome v9; CSP/Trusted Types intactos.
- Sin commit ni push (consentimiento explícito requerido).
