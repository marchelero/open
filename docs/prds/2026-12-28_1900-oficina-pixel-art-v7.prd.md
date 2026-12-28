# Oficina pixel art v7 — close-up con PC/contexto y pulido visual pro

> PRD v7: mejoras visuales pedidas + corrección de close-ups sin contexto (manos al aire, charla sin nadie, escritorio sin equipo).

## Status
IMPLEMENTED — 52 tests unitarios, browser smoke 62 checks, soak PASS, gates verdes y tokens 4898.

## Alcance

- **Close-up de trabajo en escritorio**:
  - `PENSANDO`: monitor con `CALCULOS`, fórmulas (`Y = 2X + 3`, `A = 3.14 * R`, `F(X)=X*X`, etc.), figuras geométricas, gráfico de onda y barras animadas; teclado, mouse/notas/taza y manos tipeando.
  - `EN SU PUESTO`: PC con código de OpenCode, teclado, manos, taza y notas.
  - `RESPUESTA`: monitor con waveform + teclado/manos.
  - `write`/`read`/`delegate`: monitor de fondo además de hoja/libro/teléfono.
- **Manos con contexto**: charla con mesa y tazas (manos apoyadas/sujetando, sin gestos al aire); si no hay acompañante se muestra `LLAMADA` con teléfono en mano; reunión con mesa, cuaderno, lápiz, café; en el canvas las charlas solitarias ya no muestran burbujas.
- **Rostro expresivo**: cejas/boca según acción (pensando, foco, hablando, preocupación) + respiración sutil.
- **Visual pro**:
  - Haces de luz desde ventanas por tema, polvo/luz ambiental, vapor de café, brillo de lámpara.
  - Zonas con más props: cojines/revistero/luces, estantes/frascos/menú, póster neón/trofeo, laptop/notas/planta en reunión, póster/globo/escalera en biblioteca, diploma/reflejo de vidrio en despacho del jefe IA, toalla/jabón/alfombra en baño, campana/cuadro/registro en recepción.
  - Aro de selección/hover en personajes; animaciones sutiles en paneles, badges, tooltips y tabs.
- **Modo foto**: botón `FOTO` / tecla `P` oculta paneles y muestra solo la oficina en grande; `Esc` o `SALIR (P)` vuelve.

## Criterios de aceptación
- [ ] AC7-01 Close-up `PENSANDO` con PC, cálculos, figuras y manos en teclado.
- [ ] AC7-02 Close-up `EN SU PUESTO` con PC/equipo y manos sobre teclado.
- [ ] AC7-03 Charla con acompañante + mesa/tazas; charla sola como llamada sin burbuja al aire.
- [ ] AC7-04 Reunión con mesa/cuaderno/manos; sin manos flotando.
- [ ] AC7-05 Haces de luz, ambiente, detalles de zonas, despacho jefe IA y aro de selección.
- [ ] AC7-06 Modo foto operativo (botón/tecla/salir).
- [ ] AC7-07 Sin regresión: 52 unitarios, 62 checks smoke, soak PASS, tokens 4898, gates verdes.
