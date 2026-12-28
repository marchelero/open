# Oficina pixel art v2 — sprites claros, vida e intermediarios

> PRD v2 del feature `docs/prds/2026-12-28_1123-oficina-pixel-art.prd.md`. Pedido del usuario tras revisar la v1: sprites/letras más claros, movimiento constante, jefes que llamen o caminen, empleados idle en áreas recreativas, ida a la biblioteca por skills, subagentes visitados en otras áreas y pasantes que repartan instrucciones (`read`, `shell`, `write`, etc.).

## Status
IMPLEMENTED — verificado con tests, smoke de navegador y capturas.

## Objetivo

Subir la calidad visual y la sensación de oficina viva sin tocar el backend de datos ni sumar tokens: sprites más grandes y detallados, tipografía de canvas legible, simulación de movimiento en el frontend (empleados, jefes, pasantes) desacoplada de la duración real de las tools.

## Alcance

- Canvas lógico 1120×600 (antes 960×600) y CSS a ancho completo; textos de canvas en escala 2 con nombres cortos.
- Sprites v2: personajes ~1.35x más grandes, contorno, sombreado, caras, gafas, peinados, coronas, robot operador, pasantes con gorra y morral, animaciones de caminar, respirar, hablar, señalar, teléfono, café, regar, estirarse, dormir.
- Director de escena en frontend:
  - Idle: los agentes/jefes salen del escritorio, caminan a sofá, café, dispensador, planta, ventana o área lounge; duermen, leen, conversan, se estiran, riegan, miran por la ventana; vuelven al escritorio o rotan de spot.
  - Jefes: llaman por teléfono o caminan al escritorio/área del agente para supervisar; al recibir un `delegate` llaman o van a buscar al subagente destino (aunque esté en otra área) y lo envían a su escritorio.
  - Skills: el agente camina hasta la biblioteca, recibe el libro de la bibliotecaria, lee ahí y vuelve; si aparece otra acción, prioriza escritorio.
  - Pasantes: por cada acción en curso aparece un pasante con gorra/morral que lleva un memo con el nombre de la instrucción (`READ`, `WRITE`, `SHELL`, `SKILL`, `DELEGATE`, `PLAN`, `RESEARCH`…) desde el jefe/escritorio hasta el agente; entrega, choca los cinco o señala y vuelve. Tope de pasantes simultáneos.
  - Más personajes visibles: jefes, agentes visibles, bibliotecaria, operador robot y pasantes.

## Fuera de alcance

- Cambiar la fuente de datos, el modelo de negocio, el backend, la seguridad o los tokens del pack.
- Pathfinding complejo con colisiones físicas; se usan corredores y carriles predefinidos.
- Sonido.

## Criterios de aceptación

- [ ] AC2-01 Legibilidad: nombre de agente/jefe, burbujas, pizarras, biblioteca y feed de instrucciones se leen en captura 1440×920; textos de canvas a escala 2.
- [ ] AC2-02 Sprites: personajes más grandes con contorno/sombreado y variaciones visibles; robot y pasantes diferenciados.
- [ ] AC2-03 Idle: en demo con agentes idle se observan caminatas y al menos 3 actividades recreativas distintas; al activarse una acción vuelven al escritorio.
- [ ] AC2-04 Jefe: aparecen llamadas telefónicas y visitas del jefe a agentes; `delegate` mueve al jefe o envía pasante al subagente destino.
- [ ] AC2-05 Skill: el agente camina a la biblioteca, interactúa con la bibliotecaria y vuelve.
- [ ] AC2-06 Pasantes: cada acción running muestra un pasante con memo de instrucción entregándolo al agente; se ven al menos 3 tipos (`READ`, `WRITE`, `SHELL`/`SKILL`).
- [ ] AC2-07 Sin regresión: tests unitarios 51+, browser-smoke actualizado PASS, gates del pack verdes, tokens 4898 sin cambios.
- [ ] AC2-08 Documentación v2 (PRD/plan/tasks/report/audit + README).
