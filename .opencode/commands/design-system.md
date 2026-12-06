---
description: "Generar o auditar el design system del proyecto: tokens, escala tipografica, spacing, color, dark mode y consistencia visual."
agent: build
---

# Design System

Carga la skill `ui-design` y trabaja con sus secciones §1 (token stack), §2 (las cuatro escalas), §7 (dirección
visual) y §9 (rutina de auditoría). Para cumplimiento de contraste/foco/teclado, `accessibility`.

## Modo generar

1. Escanea CSS/Tailwind/styled-components y extrae lo que ya existe: colores, tipografía, spacing, radios, sombras, breakpoints.
2. Propón el token stack (primitivos → semánticos → de componente) y detecta duplicados (4+ grises = colapsar).
3. Entrega `design-tokens.json` (o custom properties) + `DESIGN.md` con la razón de cada decisión. Sin dependencias.

## Modo auditar

Puntúa 0–10 con evidencia `file:line`: consistencia de color, jerarquía tipográfica, ritmo de spacing, consistencia
de componentes, responsive, dark mode, motion, accesibilidad, densidad, polish.

## Modo slop-check

Busca los tells de UI generada listados en `ui-design` §7 (cream + serif + terracota, SaaS-card kit, eyebrow en
mayúsculas, `→` en CTAs, fade-up por sección) y di cuáles son elección y cuáles default.

## Output

- Nuevo sistema: `DESIGN.md` + `design-tokens.json`.
- Auditoría: tabla `dimension | score | evidencia (file:line) | fix`.
