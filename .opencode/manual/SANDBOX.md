# Sandbox / confinamiento lógico

Esta página documenta qué **sí** hace el pack en materia de alcance y qué **no**
hace. La capa de contenido (secretos, comandos irreversibles) está en
[POLICIES.md](./POLICIES.md); acá va el eje distinto: **scope**.

> Corto: el pack trae una **cerca lógica** (políticas declarativas + permisos), no
> un sandbox. Para aislamiento real, corré opencode dentro de un contenedor
> (recetas abajo). Nada de esto agrega dependencias al pack.

## 1. Qué trae el pack

| Capa | Dónde | Qué hace |
|---|---|---|
| `permissions` → `external_directory: ask` | `opencode.json` | Cualquier acceso fuera del proyecto pide confirmación. En V2 el default es **allow**, así que esta entrada es la que instala la cerca. |
| `permissions` → `shell` (`ask`) | `opencode.json` | Los comandos destructivos recuperables se confirman antes de correr. |
| `policies` → `tool.use` (`deny`) | `opencode.json` | Los irreversibles no corren nunca. |
| `permissions` → `skill` (`deny` + allowlist) | `.opencode/agents/*.md` | Cada subagente solo puede cargar las skills de su dominio. |

Detalle de reglas y orden de evaluación: [POLICIES.md](./POLICIES.md).

## 2. Qué decide y qué no

- `external_directory` cubre **rutas**, no contenido: un `read` de `/etc/passwd` pide
  permiso; un `curl` a internet no pasa por ahí.
- `shell` evalúa el **texto** del comando. Un script, un subshell, un binario
  renombrado o una ruta calculada en runtime pueden evadir un patrón. Es una cerca
  de fricción, no de imposibilidad.
- No hay control de red. Si necesitás eso, contenedor con `--network none`.

## 3. Ajustar la cerca

```jsonc
// opencode.json del proyecto
"permissions": [
  { "action": "external_directory", "resource": "*", "effect": "ask" },
  { "action": "external_directory", "resource": "/ruta/al/monorepo/*", "effect": "allow" }
]
```

El último statement gana: poné el `ask` amplio primero y las excepciones después.
Si un build escribe en un directorio temporal fuera del proyecto, agregalo como
`allow` en vez de apagar la cerca.

## 4. Aislamiento real (opt-in, lo corrés vos)

El pack no puede traer un sandbox de kernel con cero dependencias. Si lo necesitás,
corré el pack entero dentro de tu runtime. Estas recetas no agregan nada al pack.

### Docker (workspace de solo lectura, sin red, non-root)

```bash
docker run --rm -it \
  --read-only \
  --tmpfs /tmp \
  --mount type=bind,source="$PWD",target=/work \
  --workdir /work \
  --network none \
  --user "$(id -u):$(id -g)" \
  --cap-drop ALL \
  --security-opt no-new-privileges \
  node:18 bash
```

- `--network none` elimina la salida a red (más fuerte que cualquier patrón).
- `--read-only` + un mount escribible explícito deja el resto del sistema fuera de alcance.
- `--user` corre con tu UID, no root.

### Podman (rootless)

```bash
podman run --rm -it --userns=keep-id \
  --read-only --tmpfs /tmp \
  -v "$PWD":/work:Z -w /work \
  --network none \
  --cap-drop ALL \
  docker.io/library/node:18 bash
```

### Windows Sandbox

Activá la feature "Windows Sandbox" y mapeá el proyecto como carpeta compartida de
solo lectura; arranca sin red si no le adjuntás adaptador.

### Herramientas de host (Linux)

`bubblewrap` o `firejail` pueden envolver un comando con bind read-only del workspace
y sin red. Son paquetes tuyos; el pack no depende de ellos.

## 5. Qué NO garantiza

- **No es una frontera de kernel.** No hay namespace, seccomp ni hypervisor. Las
  políticas ven argumentos (strings), no el efecto real.
- **Node corre con tus privilegios.** Una escritura fuera de la cerca que no se
  detecte (por ofuscación) funciona a nivel OS.
- **No hay dry-run real.** `ask` pregunta; no simula la operación en un entorno contenido.
- **No previene** ofuscación, subshells, binarios renombrados ni rutas calculadas.
- **No reemplaza** las reglas de contenido de [POLICIES.md](./POLICIES.md): son ejes
  distintos (scope vs peligro).
