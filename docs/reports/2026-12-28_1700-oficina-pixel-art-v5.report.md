# Reporte — Oficina pixel art v5

> PRD: [`docs/prds/2026-12-28_1700-oficina-pixel-art-v5.prd.md`](../prds/2026-12-28_1700-oficina-pixel-art-v5.prd.md)

## Entregado

- **Escritorio telefónico del Jefe eliminado**: se quitó el mostrador rojo central, el teléfono de línea directa y su hitbox; se liberó el centro superior. El pedido se mantiene en el pizarrón `LLAMADA DEL JEFE` (resaltado + teléfono al sonar), en el teléfono que suena en los escritorios de los jefes de modelo, en la tarjeta lateral `JEFE · LLAMADA` y en el close-up del Jefe.
- **Mejor espacio para el jefe IA**: pods reubicados arriba (`work.y0` 126, jefes en y 196/176); escritorio ejecutivo ampliado (`drawBossDesk`) con laptop grande, teléfono, lámpara, taza y placa `DEEPSEEK`/`GPT`/`MIMO`; nombre del jefe debajo y barra de actividad reubicada.
- **Escritorios equipados**: todos los escritorios de agentes tienen laptop (pantalla con código) y teléfono; los de jefes suman laptop grande, teléfono, lámpara, taza y placa.
- **Sin caminata/salida por el borde inferior**: se quitó el carril inferior de paseo y el cruce entre zonas usa un pasillo central (`crossY`). La salida es lateral derecha (`x 1222, y 592`) con tapete y flecha `→`; los pasantes salen caminando horizontalmente y desaparecen al cruzar el borde derecho. Todos los actores quedan dentro del piso visible (smoke: `maxY=592`).
- **Close-up con acompañante**: `actorPartner` detecta charla, reunión o visita; la escena dibuja al otro personaje (1.85×, nombre/cargo, globo) tanto si el close-up es del que habla como del visitado.
- **Close-up al caminar**: `runtime.walking` activa `corridorPOV` con pasillo en perspectiva, piso con líneas en movimiento, alfombra desplazándose, puertas/ventanas, planta, luces, sombras de pasos y cartel `CAMINANDO → destino` (`A SU ESCRITORIO`, `A LA BIBLIOTECA`, `AL ARCHIVO`, `A JUGAR`, etc.).
- **Proporciones**: manos y brazos más grandes (palma 30×21, dedos 6×14, brazo 22/16, puño 26×12) y objetos reescalados (libro 224×120, teléfono 62×118, taza 48×42, plato 120, control/teclado/papel ajustados) para que no haya manos diminutas junto a objetos gigantes.
- **Tests**: `browser-smoke.js` con 49 checks; se agregaron verificaciones de ausencia del escritorio del Jefe, jefe IA arriba, laptops/teléfonos, salida lateral, sin caminata en el borde inferior, acompañante en close-up y pasillo al caminar.

## Evidencia

| Check | Resultado |
|---|---|
| `node --test .opencode/office/test/*.test.js` | 52/52 |
| `node .opencode/office/test/browser-smoke.js` | PASS 49 checks, 0 errores de navegador |
| Smoke — escenario | sin hitbox `supreme`; `bossPos.y=196`; `exit={x:1222,y:592}`; carriles 224..536 |
| Smoke — close-up | acompañante `Rafa - Researcher`; pasillo al caminar con `walking=true`; 52+ colores |
| Smoke — pasantes | salida caminando (`leave=true`); `walkMaxY=592`; movimientos 300+ |
| `measure-tokens.js --max=5200` | 4898 = baseline |
| Gates del pack | smoke, eval-static, wiring, subagent, plugins, stack-env, installer, counts, lockfile, lint-docs, scan-secrets, catalog-digest verdes |
| Capturas revisadas | Clásica/Moderna/Loft; close-up de café/comida/juego/lavado/teléfono/lectura/escritura/terminal/skill/plan; acompañante en charla/reunión; pasillo al caminar |

## Notas

- Reiniciar la oficina en ejecución para servir el frontend/backend actualizados (`Ctrl+C` y relanzar `node .opencode/office/office.js --demo` o live).
- Sin cambios en el bridge, endpoints, seguridad ni tokens.
