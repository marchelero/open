---
description: "List all MCPs available to this project: active (loaded from opencode.json) and optional (in mcp.optional.json, opt-in via /mcp-on), with use-when guidance"
agent: build
---

# List MCPs Command

Show the catalog of MCPs available to this project. Two sources:

- **Active**: declared in `opencode.json` → `mcp` block. Loaded automatically by opencode at boot.
- **Optional**: declared in `.opencode/mcp.optional.json` (template file, ignored by opencode). Opt-in via `/mcp-on <name>` or `node .opencode/bin/setup-mcp.js activate <name>`.

## Usage

- `/list-mcps` — show both active and optional
- `/list-mcps active` — only active (loaded)
- `/list-mcps optional` — only optional (opt-in)
- `/list-mcps <name>` — detail for one MCP (active or optional), with full setup info

## Output format

```
MCPs (13 total: 0 active, 13 optional)

ACTIVE (auto-loaded by opencode at boot)
  (none — the pack ships with 0 active MCPs)

OPTIONAL (opt-in via /mcp-on <name>)
  • context7
    Type:     local
    Cmd:      npx -y @upstash/context7-mcp@3.2.3
    Use:      Fetch up-to-date library/framework docs via Context7
    Activate: /mcp-on context7

  • anydoc
    Type:     local
    Cmd:      npx -y mcp-server-anydoc
    Use:      Convert PDF/Word/PPT/Excel/CSV/EPUB/RTF to clean Markdown
    Activate: /mcp-on anydoc

  • github
    Use:      Read GitHub issues, PRs, code search, repo metadata
    Activate: /mcp-on github

  • postgres
    Use:      Read-only SQL queries against a PostgreSQL database
    Activate: /mcp-on postgres
```

For `/list-mcps <name>`, show full detail:

```
github (OPTIONAL — not loaded)

Type:        stdio
Command:     npx -y @modelcontextprotocol/server-github
Env vars:    GITHUB_PERSONAL_ACCESS_TOKEN (required)
Docs:        https://github.com/modelcontextprotocol/servers

Description:
  Read GitHub issues, PRs, code search, repo metadata directly from
  the agent. Replaces manual `gh` CLI invocations with structured
  MCP tools (list_issues, get_pull_request, search_code, etc).

Use when:
  - Reviewing PRs that need GitHub context
  - Fetching issues, code search across the org
  - Automating release notes from merged PRs

Activate:    /mcp-on github
Disable:     /mcp-off github
```

## Your Task

1. Read `opencode.json` → `mcp.servers` (V2) or `mcp` (V1) for active MCPs
2. Read `.opencode/mcp.optional.json` if it exists (optional MCPs)
3. Filter by `$ARGUMENTS` if provided (`active` / `optional` / name)
4. For each MCP, show: name, type, command (if local), env vars required, description, use-when
5. Sort: active first, then optional. Alphabetical within each group.
6. For each optional MCP, append the activation line

## File locations

- Active MCPs: `<project>/opencode.json` → `mcp.servers` (V2) or `mcp` (V1)
- Optional MCPs: `<project>/.opencode/mcp.optional.json` (NOT loaded by opencode — it's a template)

If `mcp.optional.json` doesn't exist, show only active and note "No optional MCPs available".

## See also

- `/mcp-on <name>` - activate an optional MCP (writes to `opencode.json`)
- `/mcp-off <name>` - remove an active MCP
- `/mcp-on` (no args) - list the optional catalog
- `.opencode/manual/MCP.md` — full MCP pack documentation
