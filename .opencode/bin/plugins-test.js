#!/usr/bin/env node
/**
 * plugins-test.js — V2 hook-registration gate + behaviour tests for local plugins.
 *
 * WHY THIS GATE EXISTS
 *   Every local plugin used to export `{ id, setup: async () => ({ <V1 hook map> }) }`.
 *   On opencode V2 `setup(ctx)` is expected to REGISTER hooks on the context
 *   (`await ctx.shell.hook("create.before", cb)`, `await ctx.session.hook(...)`);
 *   returning a V1 hook map registers nothing. All six plugins were therefore
 *   inert while every self-test stayed green, because the self-tests called the
 *   V1 handler functions directly and never went through the runtime.
 *
 *   This gate drives `setup()` with a recording mock context and fails when:
 *     - a plugin does not export `id` + `setup`;
 *     - `setup()` returns a plain object (the V1-map trap);
 *     - a plugin registers no hook at all without being on the allowlist;
 *     - a known plugin does not register the hook it is supposed to register.
 *
 * Behaviour tests then invoke the REGISTERED callbacks (not the internal
 * functions), so a regression in registration fails here.
 *
 * No opencode runtime, no model calls, no network. Exit 0 = all green.
 */

const fs = require("fs")
const os = require("os")
const path = require("path")

const ROOT = path.resolve(__dirname, "..", "..")
const PLUGINS_DIR = path.join(ROOT, ".opencode", "plugins")

let pass = 0
let fail = 0

function check(name, cond, detail) {
  if (cond) {
    pass++
    console.log("  PASS  " + name)
  } else {
    fail++
    console.log("  FAIL  " + name + (detail ? "  [" + detail + "]" : ""))
  }
}

// Plugins that legitimately register no hook (load-time side effect only).
const NO_HOOK_ALLOWLIST = new Set(["deps-guard"])

// Hooks each known plugin must register on a V2 context.
const EXPECTED = {
  "stack-env": { shell: ["create.before"] },
  "cost-ledger": { session: ["context", "compaction"], subscribe: true },
  memory: { session: ["prompt"] },
}

function makeCtx(opts = {}) {
  const reg = {
    session: {},
    shell: {},
    tool: {},
    permission: {},
    subscribe: 0,
    transforms: 0,
  }
  const ctx = {
    location: { directory: opts.directory || ROOT },
    app: { version: "2.3.0" },
    session: {
      hook: async (kind, cb) => {
        reg.session[kind] = cb
      },
      get: async ({ sessionID }) => {
        if (opts.sessionGetThrows) throw new Error("session unavailable")
        return {
          id: sessionID,
          parentID: opts.parentID === undefined ? null : opts.parentID,
        }
      },
    },
    shell: {
      hook: async (kind, cb) => {
        reg.shell[kind] = cb
      },
    },
    tool: {
      hook: async (kind, cb) => {
        reg.tool[kind] = cb
      },
      transform: () => {
        reg.transforms++
      },
    },
    permission: {
      hook: async (kind, cb) => {
        reg.permission[kind] = cb
      },
    },
    model: { transform: () => (reg.transforms += 1) },
    event: {
      subscribe: () => {
        reg.subscribe++
        return (async function* () {})()
      },
    },
  }
  return { ctx, reg }
}

function registeredCount(reg) {
  return (
    Object.keys(reg.session).length +
    Object.keys(reg.shell).length +
    Object.keys(reg.tool).length +
    Object.keys(reg.permission).length +
    reg.subscribe +
    reg.transforms
  )
}

function tempDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix))
}

async function testRegistration() {
  let files = []
  try {
    files = fs.readdirSync(PLUGINS_DIR).filter((f) => f.endsWith(".js"))
  } catch {
    check("plugins dir exists", false, PLUGINS_DIR)
    return
  }
  check("plugins dir has files", files.length > 0, "files=" + files.length)

  for (const f of files) {
    const full = path.join(PLUGINS_DIR, f)
    let plugin
    try {
      plugin = require(full)
    } catch (e) {
      check(f + ": require()", false, e && e.message)
      continue
    }
    check(f + ": exports id", typeof plugin.id === "string" && plugin.id.length > 0)
    check(f + ": exports setup()", typeof plugin.setup === "function")

    const { ctx, reg } = makeCtx()
    let ret
    try {
      ret = await plugin.setup(ctx)
    } catch (e) {
      check(f + ": setup() does not throw", false, e && e.message)
      continue
    }
    // The V1 trap: setup() returning a hook map registers NOTHING on V2.
    const isMap = ret !== null && typeof ret === "object"
    check(
      f + ": setup() does not return a V1 hook map",
      !isMap,
      isMap ? "returned " + Object.keys(ret).join(",") : ""
    )

    const count = registeredCount(reg)
    if (NO_HOOK_ALLOWLIST.has(plugin.id)) {
      check(f + ": no-hook plugin is allowlisted", count === 0, "hooks=" + count)
    } else {
      check(f + ": registers at least one V2 hook", count > 0, "hooks=" + count)
    }

    const exp = EXPECTED[plugin.id]
    if (exp) {
      for (const kind of exp.session || []) {
        check(f + ': registers session.hook("' + kind + '")', typeof reg.session[kind] === "function")
      }
      for (const kind of exp.shell || []) {
        check(f + ': registers shell.hook("' + kind + '")', typeof reg.shell[kind] === "function")
      }
      if (exp.subscribe) {
        check(f + ": subscribes to the event bus", reg.subscribe > 0, "subscribe=" + reg.subscribe)
      }
    }
  }
}

async function testStackEnv() {
  const plugin = require(path.join(PLUGINS_DIR, "stack-env.js"))
  const dir = tempDir("stack-env-test-")
  try {
    fs.writeFileSync(
      path.join(dir, "package.json"),
      JSON.stringify({ name: "fixture", scripts: { test: "vitest run" } })
    )
    fs.writeFileSync(path.join(dir, "pnpm-lock.yaml"), "lockfileVersion: '9.0'\n")

    const { ctx, reg } = makeCtx({ directory: dir })
    await plugin.setup(ctx)
    const hook = reg.shell["create.before"]
    check("stack-env: hook registered", typeof hook === "function")
    if (typeof hook !== "function") return

    const event = { command: "echo hi", cwd: dir, env: {} }
    await hook(event)
    check(
      "stack-env: injects OPENCODE_STACK_* into event.env",
      event.env.OPENCODE_STACK_PACKAGE_MANAGER === "pnpm" &&
        event.env.OPENCODE_STACK_ENV === "1",
      JSON.stringify(event.env)
    )

    const seeded = { command: "echo hi", cwd: dir, env: { OPENCODE_STACK_PACKAGE_MANAGER: "mystery" } }
    await hook(seeded)
    check("stack-env: no-clobber", seeded.env.OPENCODE_STACK_PACKAGE_MANAGER === "mystery")

    const prev = process.env.OPENCODE_STACK_ENV
    process.env.OPENCODE_STACK_ENV = "off"
    const off = { command: "echo hi", cwd: dir, env: {} }
    await hook(off)
    check("stack-env: opt-out is a no-op", Object.keys(off.env).length === 0, JSON.stringify(off.env))
    if (prev === undefined) delete process.env.OPENCODE_STACK_ENV
    else process.env.OPENCODE_STACK_ENV = prev
  } finally {
    try {
      fs.rmSync(dir, { recursive: true, force: true })
    } catch {}
  }
}

async function testMemory() {
  const plugin = require(path.join(PLUGINS_DIR, "memory.js"))
  const dir = tempDir("memory-test-")
  const digestFile = path.join(dir, "DIGEST.md")
  fs.writeFileSync(
    digestFile,
    "<!-- generated by instinct.js digest — do not edit by hand -->\n" +
      "# Memory digest\n\n" +
      "_Updated: test · scope: project · 2/2 instincts_\n\n" +
      "- [0.90] ts: run tsc --noEmit before commit\n"
  )
  const prevFile = process.env.OPENCODE_MEMORY_FILE
  const prevAuto = process.env.OPENCODE_MEMORY_AUTO
  process.env.OPENCODE_MEMORY_FILE = digestFile
  delete process.env.OPENCODE_MEMORY_AUTO
  try {
    // 1. default OFF (token economy): the prompt is untouched.
    {
      const { ctx, reg } = makeCtx({ directory: dir })
      await plugin.setup(ctx)
      const hook = reg.session.prompt
      check("memory: prompt hook registered", typeof hook === "function")
      const event = { sessionID: "s1", prompt: { text: "hola" } }
      await hook(event)
      check("memory: default is OFF (no injection)", event.prompt.text === "hola", event.prompt.text)
    }

    // 2. opt-in + primary session -> one injection
    process.env.OPENCODE_MEMORY_AUTO = "1"
    {
      const { ctx, reg } = makeCtx({ directory: dir })
      await plugin.setup(ctx)
      const hook = reg.session.prompt
      const event = { sessionID: "s2", prompt: { text: "hola" } }
      await hook(event)
      check(
        "memory: opt-in injects the digest once",
        event.prompt.text.includes("<memory-digest") &&
          event.prompt.text.includes("tsc --noEmit"),
        event.prompt.text.slice(0, 80)
      )
      const again = { sessionID: "s2", prompt: { text: "otra vez" } }
      await hook(again)
      check("memory: no duplicate injection in the same session", again.prompt.text === "otra vez")
    }

    // 3. child (subagent) session -> never pays the tokens
    {
      const { ctx, reg } = makeCtx({ directory: dir, parentID: "ses_parent" })
      await plugin.setup(ctx)
      const event = { sessionID: "s3", prompt: { text: "hi" } }
      await reg.session.prompt(event)
      check("memory: subagent session is skipped", event.prompt.text === "hi")
    }

    // 4. unknown session shape -> fail closed
    {
      const { ctx, reg } = makeCtx({ directory: dir, sessionGetThrows: true })
      await plugin.setup(ctx)
      const event = { sessionID: "s4", prompt: { text: "hi" } }
      await reg.session.prompt(event)
      check("memory: undeterminable session fails closed", event.prompt.text === "hi")
    }

    // 5. malformed event never throws
    {
      const { ctx, reg } = makeCtx({ directory: dir })
      await plugin.setup(ctx)
      let threw = false
      try {
        await reg.session.prompt({})
        await reg.session.prompt(null)
      } catch {
        threw = true
      }
      check("memory: malformed events never throw", !threw)
    }
  } finally {
    if (prevFile === undefined) delete process.env.OPENCODE_MEMORY_FILE
    else process.env.OPENCODE_MEMORY_FILE = prevFile
    if (prevAuto === undefined) delete process.env.OPENCODE_MEMORY_AUTO
    else process.env.OPENCODE_MEMORY_AUTO = prevAuto
    try {
      fs.rmSync(dir, { recursive: true, force: true })
    } catch {}
  }
}

async function testCostLedger() {
  const plugin = require(path.join(PLUGINS_DIR, "cost-ledger.js"))
  const dir = tempDir("cost-ledger-test-")
  try {
    const { ctx, reg } = makeCtx({ directory: dir })
    await plugin.setup(ctx)
    check("cost-ledger: context hook registered", typeof reg.session.context === "function")
    check("cost-ledger: compaction hook registered", typeof reg.session.compaction === "function")
    if (typeof reg.session.context !== "function" || typeof reg.session.compaction !== "function") return

    await reg.session.context({
      sessionID: "sess-1",
      agent: "build",
      model: { providerID: "acme", id: "model-x" },
      messages: [
        { info: { id: "m1", role: "user" } },
        {
          info: {
            id: "m2",
            role: "assistant",
            tokens: { input: 120, output: 30, reasoning: 5 },
            cost: 0.001,
          },
        },
      ],
    })
    // Same message re-sent on the next step must not double count.
    await reg.session.context({
      sessionID: "sess-1",
      agent: "build",
      model: { providerID: "acme", id: "model-x" },
      messages: [
        {
          info: {
            id: "m2",
            role: "assistant",
            tokens: { input: 120, output: 30, reasoning: 5 },
            cost: 0.001,
          },
        },
      ],
    })

    await reg.session.compaction({ sessionID: "sess-1" })

    const stateDir = path.join(dir, "docs", "state")
    const files = fs.existsSync(stateDir) ? fs.readdirSync(stateDir).filter((f) => f.startsWith("cost-")) : []
    check("cost-ledger: writes docs/state/cost-*.json", files.length === 1, "files=" + files.length)
    if (files.length === 1) {
      const data = JSON.parse(fs.readFileSync(path.join(stateDir, files[0]), "utf8"))
      check("cost-ledger: tokens counted once", data.tokensIn === 120 && data.tokensOut === 35, JSON.stringify(data))
      check("cost-ledger: cost recorded", data.costUsd === 0.001 && data.estimated === false, JSON.stringify(data))
      check("cost-ledger: model/agent captured", data.model === "model-x" && data.agent === "build", JSON.stringify(data))
    }
    const sessionsDir = path.join(dir, "docs", "sessions")
    const snaps = fs.existsSync(sessionsDir) ? fs.readdirSync(sessionsDir) : []
    check("cost-ledger: writes a factual session snapshot", snaps.length >= 1, "files=" + snaps.length)

    // A malformed view must never throw.
    let threw = false
    try {
      await reg.session.context({})
      await reg.session.context(null)
      await reg.session.compaction({})
    } catch {
      threw = true
    }
    check("cost-ledger: malformed views never throw", !threw)
  } finally {
    try {
      fs.rmSync(dir, { recursive: true, force: true })
    } catch {}
  }
}

async function main() {
  console.log("plugins-test: V2 hook registration")
  await testRegistration()
  console.log("")
  console.log("plugins-test: stack-env behaviour")
  await testStackEnv()
  console.log("")
  console.log("plugins-test: memory behaviour")
  await testMemory()
  console.log("")
  console.log("plugins-test: cost-ledger behaviour")
  await testCostLedger()
  console.log("")
  console.log("================================================")
  console.log("  PASS: " + pass + "   FAIL: " + fail)
  console.log("================================================")
  if (fail > 0) {
    console.log("  PLUGINS TEST FAILED")
    process.exit(1)
  }
  console.log("  PLUGINS TEST PASSED")
}

main().catch((err) => {
  console.error("plugins-test crashed:", err && err.message ? err.message : err)
  process.exit(1)
})
