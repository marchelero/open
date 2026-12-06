#!/usr/bin/env node
/**
 * release-notes.js - extract a release body from .opencode/CHANGELOG.md
 *
 * Usage:
 *   node .opencode/bin/release-notes.js v0.4.0        # stdout: markdown body
 *   node .opencode/bin/release-notes.js 0.4.0 --check # exit 1 if no section
 *
 * Resolution order:
 *   1. "## [0.4.0]" (or "## 0.4.0") section.
 *   2. "## [Unreleased]" when the requested version has no section yet
 *      (first release, or notes not promoted before tagging).
 *
 * The body stops at the next "## " heading, so "### Added/Changed/Fixed"
 * subsections are preserved. Exit 0 with an explanatory body when neither
 * section exists, so a release never fails because of missing notes.
 */

const fs = require("fs")
const path = require("path")

const root = process.cwd()
const changelog = path.join(root, ".opencode", "CHANGELOG.md")

function argvValue(flag) {
  const i = process.argv.indexOf(flag)
  return i >= 0 ? process.argv[i + 1] : undefined
}

const raw = (argvValue("--version") || process.argv[2] || "").trim()
const check = process.argv.includes("--check")
const version = raw.replace(/^v/i, "")

function fail(msg) {
  console.error(msg)
  process.exit(1)
}

function readChangelog() {
  try {
    return fs.readFileSync(changelog, "utf8")
  } catch {
    fail(`release-notes: cannot read ${changelog}`)
  }
}

function section(text, heading) {
  const lines = text.split(/\r?\n/)
  // CHANGELOG headings carry a trailing date (`## [1.2.0] - 2026-07-28`) and
  // some are plain (`## 1.2.0`), so match on the heading prefix, not equality.
  const start = lines.findIndex((l) => {
    const t = l.trim()
    return t === heading || t.startsWith(heading + " ")
  })
  if (start < 0) return null
  const body = []
  for (let i = start + 1; i < lines.length; i++) {
    if (/^##\s/.test(lines[i])) break
    body.push(lines[i])
  }
  return body.join("\n").trim()
}

const text = readChangelog()

let body = null
let source = null
if (version) {
  body = section(text, `## [${version}]`) || section(text, `## ${version}`)
  if (body) source = version
}
if (!body && !version) {
  body = section(text, "## [Unreleased]")
  if (body) source = "Unreleased"
}
if (!body && version) {
  // Never silently ship the Unreleased section under a released version.
  fail(`release-notes: no section for ${version} in .opencode/CHANGELOG.md`)
}

if (!body) {
  if (check) fail(`release-notes: no section for ${version || "(no version)"}`)
  console.log(
    `Release ${raw || ""}`.trim() +
      "\n\nNo CHANGELOG section found. See .opencode/CHANGELOG.md."
  )
  process.exit(0)
}

if (check) {
  console.error(`release-notes: using ${source}`)
  process.exit(0)
}

const header = raw ? `Release ${raw}` : "Release"
console.log(`${header}\n\n_Source: .opencode/CHANGELOG.md (${source})_\n\n${body}`)
