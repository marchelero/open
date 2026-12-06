---
description: "Auditoría de superficie de seguridad: secretos, dependencias, config de opencode (policies/permissions), MCPs y auth/input. Sin scanners externos sin pin."
agent: security-reviewer
---

# Security Scan Command

Escanear la superficie de seguridad del proyecto: $ARGUMENTS

## Paso 1 — Lo que el pack ya mide

| Superficie | Comando | Qué busca |
|---|---|---|
| Secretos (working tree) | `node .opencode/bin/scan-secrets.js` | API keys, tokens, private keys; respeta `.opencode/secrets-allowlist.json` |
| Secretos (lo que se va a commitear) | `node .opencode/bin/scan-secrets.js --staged` | idem sobre el índice |
| Dependencias | el audit del stack: `npm audit --json`, `pip-audit`, `cargo audit`, `govulncheck ./...` | CVEs conocidos |
| Config de opencode | leer `opencode.json` | `policies`/`permissions` presentes, `external_directory: ask`, sin reglas `*: allow` amplias |
| MCPs | leer `opencode.json` + `.opencode/mcp.optional.json` | `npx` sin versión pinneada, servers con shell/filesystem, secretos en `command`/`environment` en vez de `{env:VAR}` |

## Paso 2 — Lectura manual (lo que ningún scanner ve)

1. **Auth**: rutas protegidas, sesión/JWT, hashing de passwords, rate limit en login, reset de password.
2. **Input**: SQL/NoSQL injection, XSS, path traversal, SSRF, deserialización insegura.
3. **Secrets**: hardcodeados, en logs, en `NEXT_PUBLIC_*`, en fixtures de tests.
4. **Deps**: paquetes abandonados, typosquatting, `postinstall` scripts.
5. **Superficie IA**: prompt injection desde contenido externo, tools con permisos de más, output de tools tratado como instrucciones.

## Paso 3 — Salida

Tabla: `severidad | superficie | evidencia (archivo:línea) | fix concreto`, ordenada por severidad y explotabilidad.
Sin findings inventados: si no hay evidencia, no hay finding.
Si el usuario pide reporte: `docs/reports/<fecha>-security-scan.report.md`.

## AgentShield (opcional, nunca `npx -y`)

- Instalado localmente: `agentshield scan --path . --format text`.
- En CI: pinneá la action a un **commit SHA**, no a `@v1`.
- Nunca vía `npx` sin versión: es ejecución de código de terceros en tu máquina.

## Reglas

- No aplicar fixes sin confirmación explícita.
- Nunca imprimir el valor de un secreto encontrado: archivo:línea y tipo, nada más.
