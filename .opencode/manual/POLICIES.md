# Policies y permissions (seguridad nativa V2)

La seguridad del pack **no vive en plugins**. Vive en dos bloques de `opencode.json`
que opencode evalúa en cada llamada a herramienta.

| Bloque | Efecto | Interactivo | Uso |
|---|---|---|---|
| `policies` | `allow` \| `deny` (binario) | No | Barreras duras: lo irreversible |
| `permissions` | `allow` \| `ask` \| `deny` | Sí (`ask` te pregunta) | Lo recuperable: git destructivo, DDL, edits sensibles |

`policies` **no** puede desactivarse desde el repo: gana sobre `permissions` y sobre
"Allow always". `permissions` es la capa normal de opencode.

## Reglas de matching

- El `resource` de `tool.use` es `<accion>:<valor>`, comparado contra cada recurso
  que la herramienta declara. Para `shell` el valor es el **texto del comando**.
- Wildcards: `*` = 0 o más caracteres (cruza `/`), `?` = 1 carácter. No hay regex.
- Un patrón que termina en ` *` también matchea sin argumentos.
- **El último statement que matchea gana.** No hay regla de especificidad: poné los
  `deny` amplios primero y las excepciones `allow` después.
- Es case-sensitive: `DROP DATABASE` y `drop database` necesitan dos entradas.

## Lo que trae el pack

- **Secretos** (`policies`): `edit`/`write` denegado en `.env`, `*.env.*`, `*.pem`,
  `*.key`, `*.p12`, `*.pfx`, `*id_rsa*`, `*id_ed25519*`, con `allow` posterior para
  `*.env.example|sample|template`.
- **Irreversible** (`policies`): `rm -rf /`, `rm -fr /`, `rm -rf ~`, `mkfs*`,
  `dd *of=/dev/*`, `> /dev/sd*`, `format ?:`, `diskpart`, `clear-disk`,
  `format-volume`, `remove-partition`, `vssadmin *delete*`, `git push --force`,
  `DROP DATABASE/SCHEMA`.
- **Recuperable** (`permissions: ask`): `git push`, `git reset --hard`,
  `git clean`, `git branch -D`, `git update-ref -d`, `--no-verify`, `core.hooksPath`,
  `rm -rf ../*`, borrados recursivos de Windows (`del /s`, `rd /s`, `Remove-Item -Recurse`),
  `DROP TABLE`, `TRUNCATE`, `DELETE FROM`, `shutdown`/`reboot`/`halt`, y edits a
  configs de linters/formatters.
- **Confianza** (`permissions`): `external_directory: ask` (V2 lo permite por defecto),
  `skill: *` allow global + `deny` por agente con su allowlist.

Los borrados recursivos están en `ask`, no en `deny`: `deny` bloquea incluso el
cleanup legítimo (incluido el de un agente), y eso rompe más de lo que protege.

## Probar un cambio

```bash
# 1) JSON válido + forma esperada (sin imprimir los system prompts)
node -e "const c=require('./opencode.json');console.log(c.policies.length,'policies',c.permissions.length,'permissions')"

# 2) El gate del pack valida forma, acciones válidas y orden deny->allow
node .opencode/bin/eval-static.js --only E19
node .opencode/bin/eval-static.js --only E20

# 3) Prueba real: pedile al agente que ejecute algo de la lista y mirá si pregunta
#    o si responde "Blocked by configuration policy".
```

## Límites (honestos)

- No es un sandbox: no hay namespaces, seccomp ni firewall. Ver [SANDBOX.md](./SANDBOX.md).
- `shell` matchea el **string** del comando: un script, un subshell o una ruta
  calculada en runtime pueden evadir un patrón. Por eso lo irreversible también
  está en `ask`.
- No hay `warn`: si querés solo visibilidad, usá `ask` y respondé siempre sí.
- Las reglas son globales del proyecto; para bajar el ruido en un repo puntual,
  editá `permissions` en el `opencode.json` de ese proyecto (el merge del instalador
  conserva tus entradas).

## Historial

Hasta 2026-12-06 el pack traía un motor propio (`.opencode/plugins/hookify.js`,
`gateguard.js`, `policy-rules.json`, `bin/lib/policy-engine.js`). Nunca corrió en
opencode V2 (la API de plugins cambió), así que se reemplazó por lo nativo.
`POLICY-ENGINE.md` documentaba ese motor y se eliminó con él.
