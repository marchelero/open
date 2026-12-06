---
description: "Activate an optional MCP (anydoc, playwright, github, postgres, ...) for this project. Patches opencode.json and requires restart. Context7 is active by default. List available with `/mcp-on` (no args)."
agent: build
---

# MCP On Command

Enable an optional MCP for this project.

## Usage

`/mcp-on <name>` — where `<name>` is one of the optional MCPs defined in `.opencode/mcp.optional.json` (run `/mcp-on` with no args to see them).

## Steps

1. If `$ARGUMENTS` is empty or the name is unknown, run `node .opencode/bin/setup-mcp.js --list` and show the user the available names.
2. Run: `node .opencode/bin/setup-mcp.js activate <name>`
3. Report success + tell the user to **restart opencode** (`opencode .`) for the MCP to load.
4. Note: `context7` is active by default for docs. Every other MCP is closed by default (token optimization).

## When to use

- User needs live library docs → Context7 is already active.
- User needs document conversion (PDF/Word/PPT/Excel → Markdown) → `/mcp-on anydoc`
- Other names from the catalog as needed.
