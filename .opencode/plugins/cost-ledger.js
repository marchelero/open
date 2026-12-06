#!/usr/bin/env node
/**
 * cost-ledger.js — per-session cost ledger (opencode V2 plugin)
 *
 * Accumulates the token usage exposed on assistant messages and writes
 * `docs/state/cost-<ISO-ts>.json`. If no token data was seen, the file is still
 * written but flagged `estimated: true` with an explicit `reason` — never a
 * corrupt or half-written file.
 *
 * Also writes a factual snapshot to `docs/sessions/` (branch, changed files,
 * tokens, cost). `LATEST.md` is only overwritten while it still looks
 * auto-generated, so a `/session-end` handoff is safe.
 *
 * V2 API (opencode >= 2). Usage is read from the documented
 * `ctx.session.hook("context")` view (`event.messages`, `event.sessionID`,
 * `event.agent`, `event.model`) and flushed on `ctx.session.hook("compaction")`.
 * The event bus (`session.idle` / `session.deleted` / `message.updated`) is
 * still subscribed to as a best-effort extra checkpoint; unknown event names
 * simply never match.
 *
 * Defensive by design: a try/catch around every handler. This plugin NEVER
 * crashes a session.
 *
 * Zero deps, CommonJS. Auto-loaded from .opencode/plugins/.
 */

const fs = require("fs")
const path = require("path")
const { execFileSync } = require("child_process")

function ledgerDir(directory) {
  return path.join(directory || process.cwd(), "docs", "state")
}

function writeLedger(acc, directory) {
  try {
    const now = new Date()
    const ts = now.toISOString()

    // Sum over DISTINCT assistant messages (message.updated fires repeatedly
    // while streaming; keying by message id avoids double counting).
    let tokensIn = 0
    let tokensOut = 0
    let costUsd = 0
    let hasCost = false
    let messages = 0
    if (acc && acc.msgs) {
      for (const m of acc.msgs.values()) {
        tokensIn += m.in || 0
        tokensOut += m.out || 0
        if (m.hasCost) {
          costUsd += m.cost || 0
          hasCost = true
        }
        messages++
      }
    }

    const real = tokensIn > 0 || tokensOut > 0
    const out = {
      timestamp: ts,
      sessionID: (acc && acc.sessionID) || "unknown",
      agent: (acc && acc.agent) || "unknown",
      model: (acc && acc.model) || "unknown",
      provider: (acc && acc.provider) || "unknown",
      tokensIn,
      tokensOut,
      costUsd: hasCost ? Number(costUsd.toFixed(6)) : null,
      estimated: !real,
      reason: real ? "tokens from message.updated usage" : "no token data exposed",
      assistantMessages: messages,
      generatedBy: "cost-ledger.js",
    }

    const dir = ledgerDir(directory)
    fs.mkdirSync(dir, { recursive: true })
    const safeTs = ts.replace(/[:.]/g, "-")
    fs.writeFileSync(
      path.join(dir, `cost-${safeTs}.json`),
      JSON.stringify(out, null, 2) + "\n",
      "utf8"
    )
  } catch {
    // Never crash the session over a ledger write failure.
  }
}

function ensureSession(sessions, sessionID) {
  const id = sessionID || "unknown"
  let a = sessions.get(id)
  if (!a) {
    a = {
      sessionID: id,
      agent: "unknown",
      model: "unknown",
      provider: "unknown",
      msgs: new Map(),
      startedAt: Date.now(),
      snapName: null,
    }
    sessions.set(id, a)
  }
  return a
}

// ────────────────────────────────────────────────────────────────────────────
// C6 — factual session snapshot (docs/sessions/), written on session.idle.
// Facts only (branch, changed files, tokens, cost). An explicit /session-end
// handoff is never clobbered: LATEST.md is only overwritten while it still
// looks auto-generated.
// ────────────────────────────────────────────────────────────────────────────

function gitInfo(directory) {
  const info = { branch: null, changed: [] }
  const opts = {
    cwd: directory || process.cwd(),
    timeout: 1500,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  }
  try {
    info.branch = execFileSync("git", ["rev-parse", "--abbrev-ref", "HEAD"], opts).trim() || null
  } catch {
    /* not a git repo, or git missing */
  }
  try {
    const s = execFileSync("git", ["status", "--porcelain"], opts)
    info.changed = s
      .split("\n")
      .map((l) => l.replace(/\s+$/, ""))
      .filter(Boolean)
      .slice(0, 50)
  } catch {
    /* ignore */
  }
  return info
}

function snapshotName(acc) {
  if (acc.snapName) return acc.snapName
  const date = new Date().toISOString().slice(0, 10)
  const sid = String(acc.sessionID || "unknown").replace(/[^a-zA-Z0-9]/g, "").slice(0, 8) || "unknown"
  acc.snapName = `${date}-session-${sid}.md`
  return acc.snapName
}

function buildSnapshot(acc, directory) {
  const now = new Date()
  const g = gitInfo(directory)
  let tokensIn = 0
  let tokensOut = 0
  let cost = 0
  let hasCost = false
  let msgs = 0
  if (acc.msgs) {
    for (const m of acc.msgs.values()) {
      tokensIn += m.in || 0
      tokensOut += m.out || 0
      if (m.hasCost) {
        cost += m.cost || 0
        hasCost = true
      }
      msgs++
    }
  }
  const durMin = acc.startedAt ? Math.round((Date.now() - acc.startedAt) / 60000) : null
  const lines = []
  lines.push(`# Session ${acc.sessionID || "unknown"}`)
  lines.push("")
  lines.push(`- Date: ${now.toISOString()}`)
  lines.push(`- Branch: ${g.branch || "(no git)"}`)
  lines.push(`- Agent: ${acc.agent || "unknown"}`)
  lines.push(`- Model: ${acc.model || "unknown"}`)
  lines.push(`- Assistant messages: ${msgs}`)
  lines.push(`- Tokens: in ${tokensIn} / out ${tokensOut}`)
  lines.push(`- Cost: ${hasCost ? "$" + cost.toFixed(6) : "n/a"}`)
  if (durMin !== null) lines.push(`- Duration: ~${durMin} min`)
  lines.push("")
  lines.push("## Changed files (git status --porcelain)")
  lines.push("")
  lines.push("```")
  if (g.changed.length) for (const c of g.changed) lines.push(c)
  else lines.push("(none)")
  lines.push("```")
  lines.push("")
  lines.push("_Auto-snapshot on session idle by `cost-ledger.js` — facts only. Run `/session-end` for a narrated handoff._")
  return lines.join("\n") + "\n"
}

function writeSessionSnapshot(acc, directory) {
  try {
    if (!acc || !acc.msgs || acc.msgs.size === 0) return
    const dir = path.join(directory || process.cwd(), "docs", "sessions")
    fs.mkdirSync(dir, { recursive: true })
    const content = buildSnapshot(acc, directory)
    fs.writeFileSync(path.join(dir, snapshotName(acc)), content, "utf8")
    const latest = path.join(dir, "LATEST.md")
    let clobber = true
    try {
      const cur = fs.readFileSync(latest, "utf8")
      clobber = cur.includes("generatedBy: cost-ledger.js") || cur.includes("Auto-snapshot on session idle")
    } catch {
      clobber = true
    }
    if (clobber) fs.writeFileSync(latest, content, "utf8")
  } catch {
    // Never crash the session over a snapshot write failure.
  }
}

// Fold the assistant messages visible in a context view into the accumulator.
// Keyed by message id: a message is re-sent on every step, so summing blindly
// would multiply the totals.
function accumulate(acc, messages) {
  if (!acc || !Array.isArray(messages)) return
  for (const m of messages) {
    const info = (m && m.info) || m || {}
    if (info.role && info.role !== "assistant") continue
    const id = info.id || info.messageID
    if (typeof id !== "string") continue
    if (info.providerID) acc.provider = info.providerID
    if (info.modelID) acc.model = info.modelID
    if (info.agent) acc.agent = info.agent
    else if (info.mode && acc.agent === "unknown") acc.agent = info.mode

    const t = info.tokens
    const inTok = t && typeof t.input === "number" ? t.input : 0
    const outTok = t && typeof t === "object" ? (t.output || 0) + (t.reasoning || 0) : 0
    const hasCost = typeof info.cost === "number"
    acc.msgs.set(id, { in: inTok, out: outTok, cost: hasCost ? info.cost : 0, hasCost })
  }
}

function flush(acc, directory) {
  if (!acc) return
  writeLedger(acc, directory)
  writeSessionSnapshot(acc, directory)
}

const plugin = {
  id: "cost-ledger",
  setup: async (ctx) => {
    const directory =
      (ctx && ctx.location && ctx.location.directory) || process.cwd()
    const sessions = new Map()

    if (ctx && ctx.session && typeof ctx.session.hook === "function") {
      // Documented V2 hook: the full message view for this step.
      await ctx.session.hook("context", (event) => {
        try {
          if (!event) return
          const acc = ensureSession(sessions, event.sessionID)
          if (event.agent) acc.agent = event.agent
          if (event.model) {
            if (event.model.providerID) acc.provider = event.model.providerID
            if (event.model.id) acc.model = event.model.id
          }
          accumulate(acc, event.messages)
        } catch {
          // Defensive: ignore any malformed view.
        }
      })

      // Guaranteed checkpoint: context is about to be lost.
      await ctx.session.hook("compaction", (event) => {
        try {
          const acc = sessions.get(event && event.sessionID)
          if (acc) flush(acc, directory)
        } catch {
          // Never crash compaction over a ledger write.
        }
      })
    }

    // Best effort: the bus may still expose idle/deleted/message.updated.
    // Unknown type names never match, so this cannot break anything.
    if (ctx && ctx.event && typeof ctx.event.subscribe === "function") {
      let stream
      try {
        stream = ctx.event.subscribe({})
      } catch {
        return
      }
      ;(async () => {
        try {
          for await (const e of stream) {
            const type = e && (e.type || (e.event && e.event.type))
            const props =
              (e && (e.properties || (e.event && e.event.properties))) || {}
            if (type === "message.updated") {
              const info = props.info || {}
              if (info.role === "assistant") {
                accumulate(
                  ensureSession(sessions, props.sessionID || info.sessionID),
                  [{ info }]
                )
              }
              continue
            }
            if (type === "session.idle" || type === "session.deleted") {
              const sid =
                props.sessionID || (props.session && props.session.id) || props.id
              const acc = sessions.get(sid)
              if (acc) flush(acc, directory)
              if (type === "session.deleted" && sid) sessions.delete(sid)
            }
          }
        } catch {
          // Defensive: a broken stream must never crash the session.
        }
      })()
    }
  },
}

module.exports = plugin
