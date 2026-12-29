# Reporte — Oficina pixel art v7

> PRD: [`docs/prds/2026-12-28_1900-oficina-pixel-art-v7.prd.md`](../prds/2026-12-28_1900-oficina-pixel-art-v7.prd.md)

## Entregado

- **Close-up con PC y contexto**:
  - Pensar en el escritorio: monitor con `CALCULOS`, fórmulas (`Y = 2X + 3`, `A = 3.14 * R`, `F(X) = X * X`, etc.), figuras (triángulo/círculo/cuadrado), gráfico de onda y barras animadas; teclado y manos tipeando.
  - En su puesto: monitor con código `OPENCODE`, teclado, manos, taza y notas.
  - Respuesta: monitor con waveform; escribir/leer/delegar suman monitor de fondo.
  - Charla: mesa con tazas y manos apoyadas; con acompañante se lo dibuja; si charla solo se muestra `LLAMADA` con teléfono en mano (sin `HOLA` al aire); en el mapa tampoco hay burbujas de charla sin pareja.
  - Reunión: mesa, cuaderno, lápiz, café y manos; sin manos apuntando al vacío.
  - Rostro con expresión según estado (pensando/preocupado/foco/hablando/calma) y respiración sutil.
- **Visual pro**: haces de luz desde ventanas por tema, polvo/luz ambiental, vapor de café, más props por zona (cojines/revistero, frascos/menú, póster neón/trofeo, laptop/notas/planta, póster/globo/escalera, diploma/reflejo de vidrio en despacho jefe IA, toalla/jabón, campana/cuadro), aro de selección/hover, micro-animaciones CSS en paneles/badges/tooltips.
- **Modo foto**: botón `FOTO` / tecla `P`; oculta paneles y deja la oficina en grande con `SALIR (P)`/`Esc`.

## Evidencia

| Check | Resultado |
|---|---|
| `node --test .opencode/office/test/*.test.js` | 52/52 |
| `node .opencode/office/test/browser-smoke.js` | PASS 62 checks, 0 errores |
| `node .opencode/office/test/soak.js` | PASS |
| Capturas revisadas | `PENSANDO` (PC+cálculos+manos), `EN SU PUESTO` (PC), charla sola (`LLAMADA` teléfono), charla con acompañante (mesa/tazas), mapa principal y modo foto |
| `measure-tokens.js --max=5200` | 4898 = baseline |
| Gates del pack | smoke, eval-static, wiring, subagent, plugins, stack-env, installer, counts, lockfile, lint-docs, scan-secrets, catalog-digest verdes |

## Notas
- Reiniciar la oficina en ejecución para ver v7.
- Sin dependencias externas ni cambios de boot/tokens.
