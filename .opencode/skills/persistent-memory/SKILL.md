---
disable-model-invocation: true
name: persistent-memory
description: "Use when the user wants to persist knowledge, decisions, or context across sessions beyond the built-in session memory."
triggers: [memory, memoria, persist, persistir, recordar, remember, "cross-session", sesiones, knowledge, conocimiento]
---

# Persistent Memory Skill

Cross-session knowledge persistence via vectors, graphs, and logs.

## Core Principles

1. **Searchable** — find past decisions by query, not just browsing
2. **Structured** — not just raw text, but categorized knowledge
3. **Linked** — connect related decisions and context
4. **Efficient** — store only what matters, prune what doesn't
5. **Accessible** — easy to query and update

## Memory Types

| Type | Content | Retention | Use Case |
|------|---------|-----------|----------|
| **Decisions** | Architecture choices, trade-offs | Forever | "Why did we choose X?" |
| **Patterns** | Code patterns that work | Until deprecated | "How did we solve Y?" |
| **Bugs** | Root causes and fixes | Forever | "We saw this before" |
| **Context** | Project-specific knowledge | Until project ends | "This project uses Z" |
| **Lessons** | What worked/didn't work | Forever | "Next time, do W" |

## Storage Approaches

### 1. File-Based (Simple)

```markdown
# docs/decisions/ADR-001-choose-react.md

## Decision
Use React for frontend

## Date
2026-01-15

## Context
Need interactive dashboard with real-time updates.

## Options Considered
- **React**: Large ecosystem, team knows it
- **Vue**: Simpler, but smaller ecosystem
- **Svelte**: Best performance, but team doesn't know it

## Decision Factors
1. Team expertise (React: 3 years)
2. Ecosystem for charts (Recharts, D3 bindings)
3. Hiring market availability

## Status
Accepted

## Related
- ADR-002-choose-redux (state management)
- PRD: docs/prds/2026-01-15_1200-dashboard.prd.md
```

### 2. Vector-Based (Searchable)

```typescript
// Using a vector store for semantic search
interface MemoryEntry {
  id: string;
  content: string;
  embedding: number[];
  metadata: {
    type: 'decision' | 'pattern' | 'bug' | 'context' | 'lesson';
    date: string;
    tags: string[];
    relatedIds: string[];
  };
}

// Store
await vectorStore.upsert({
  content: "We chose React because team has 3 years experience",
  metadata: { type: 'decision', tags: ['frontend', 'react'] }
});

// Query
const results = await vectorStore.search("frontend framework choice", {
  limit: 5,
  filter: { type: 'decision' }
});
```

### 3. Knowledge Graph (Linked)

```markdown
# docs/knowledge/graph.md

## Nodes
- React (framework)
- Dashboard (feature)
- Real-time (requirement)
- Team-expertise (factor)

## Edges
- Dashboard → USES → React
- Dashboard → REQUIRES → Real-time
- React → CHOSEN-BECAUSE → Team-expertise
```

## Memory Structure

### Decision Log

```markdown
# docs/decisions/YYYY-MM-DD-topic.md

## Decision
[What was decided]

## Date
[When]

## Context
[Why this decision was needed]

## Options
| Option | Pros | Cons |
|--------|------|------|
| A | ... | ... |
| B | ... | ... |

## Decision Factors
1. [Factor 1]
2. [Factor 2]

## Status
Accepted | Rejected | Superseded-by-ADR-XXX

## Related
- ADR-XXX
- PRD: docs/prds/...
```

### Bug Registry

```markdown
# docs/bugs/YYYY-MM-DD-slug.md

## Symptom
[What was observed]

## Root Cause
[What actually caused it]

## Fix
[How it was fixed]

## Prevention
[How to avoid it in the future]

## Files
- src/auth/login.ts (fixed)
- tests/auth.test.ts (test added)

## Date
2026-01-15
```

## Query Patterns

### By Topic

```bash
# Search decisions about authentication
grep -r "auth" docs/decisions/ | head -10

# Search bugs by file
grep -r "src/payment/" docs/bugs/
```

### By Date

```bash
# Decisions from last month
find docs/decisions/ -name "2026-01-*" | sort

# Recent bugs
find docs/bugs/ -mtime -30 | sort
```

### By Relationship

```bash
# Find related ADRs
grep -r "ADR-001" docs/decisions/

# Find all decisions for a feature
grep -r "Dashboard" docs/decisions/
```

## Integration with Pack

The pack ships a working, bounded implementation; use it instead of inventing a
new store:

```bash
node .opencode/bin/instinct.js add --trigger "..." --action "..." \
  --confidence 0.7 --category coding --type lesson --source auto-session
node .opencode/bin/instinct.js use <id>       # mark as applied (hits++)
node .opencode/bin/instinct.js search "query" # find before adding
node .opencode/bin/instinct.js digest         # top ~400 tokens -> docs/memory/DIGEST.md
node .opencode/bin/instinct.js prune          # cap 30/50 + 90-day decay
```

- `/session-start` refreshes and reads `docs/memory/DIGEST.md`.
- `/session-end` adds 1-3 instincts, prunes and refreshes the digest.
- `docs/memory/README.md` documents the layers and limits.
- Global promotion: `instinct.js promote <id>` moves a project instinct to
  `~/.config/opencode/instincts/`.

## Best Practices

1. **Write decisions when made** — not after, not "later"
2. **Link related items** — ADRs, PRDs, bugs, code
3. **Use consistent format** — same structure for all entries
4. **Tag for search** — add relevant tags to each entry
5. **Prune regularly** — remove obsolete entries quarterly
6. **Review on onboarding** — new team members read decisions

## Tools

| Tool | Purpose | Setup |
|------|---------|-------|
| **Markdown files** | Simple, git-friendly | Just write |
| **Vectra** | Vector search | npm install vectra |
| **Knowledge Graph** | Linked memory | Custom or Neo4j |
| **Obsidian** | Visual graph | Use .md files |

## When to Use

- After making a significant decision
- When solving a tricky bug
- When discovering a pattern that works
- During architecture reviews
- When onboarding new team members

## See Also

- `skill: session-memory` — built-in session snapshots
- `skill: pack-reference` — memory layers documentation
- `skill: contextual-commits` — capture WHY in git
- `skill: documentation-lookup` — find past decisions
