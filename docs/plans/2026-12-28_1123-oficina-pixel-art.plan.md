# Plan técnico — Oficina pixel art para OpenCode

> PRD: `docs/prds/2026-12-28_1123-oficina-pixel-art.prd.md`

## Arquitectura

```
.opencode/office/
├── office.js              # launcher CLI: flags, bridge, ventana, auto-exit
├── open-office.sh / .cmd  # lanzadores finos
├── README.md              # uso, flags, privacidad, arquitectura
├── lib/
│   ├── actions.js         # tool/evento → tipo de acción, etiqueta, partner
│   ├── appearance.js      # PRNG + apariencia determinista de personajes
│   ├── sanitize.js        # truncado, limpieza y sin secretos
│   ├── service.js         # descubrimiento service.json + cliente HTTP/SSE
│   ├── model.js           # reducer: sesiones/eventos → oficinas/jefes/agentes
│   ├── demo.js            # fuente demo determinista
│   └── server.js          # HTTP estático + /api/state + /api/events + /api/mode
├── public/
│   ├── index.html
│   ├── styles.css
│   └── js/
│       ├── app.js         # estado, SSE, selección, paneles, controles
│       ├── office.js      # render Canvas de la oficina
│       ├── sprites.js     # personajes, muebles, tipografía bitmap
│       └── font.js        # fuente pixel 5×7
└── test/
    ├── actions.test.js
    ├── appearance.test.js
    ├── model.test.js
    └── server.test.js
```

## Flujo de datos

1. `service.js` lee `service.json` y abre SSE `/api/event` + polling `/api/session/active`, `/api/session?limit=30&order=desc`.
2. Por cada sesión activa/reciente pide `/api/session/{id}/message`; extrae solo tools, tipo de mensaje, agente/modelo y último texto de usuario (truncado). Nunca guarda razonamiento ni contenido de archivos.
3. `model.js` mantiene por sesión: agente, modelo, padre, estado, última acción, acciones recientes, skills usadas, tokens. Agrupa por `directory` en oficinas, por modelo en jefes y por sesión/agente en empleados.
4. `server.js` difunde `state` sanitizado por SSE propio; el frontend lo consume y dibuja.
5. Los eventos SSE de OpenCode se aplican en caliente: `session.*` (paso, tool, skill, delegación, usage, idle/execution).

## Fases

1. Núcleo puro testeable (`actions`, `appearance`, `sanitize`, `model`, `demo`).
2. Bridge (`service`, `server`, `office.js`) con reconexión, seguridad y auto-exit.
3. Frontend pixel art (sprites, font, escena, animaciones, paneles).
4. Verificación: `node --test`, Chrome headless, captura visual, gates del pack.
5. Documentación y auditoría.

## Reversibilidad

Todo vive bajo `.opencode/office/` más docs y una sección de README. Revertir = borrar la carpeta y la sección; no hay cambios de contrato ni migraciones.
