# ProdLens v2 — AI-Powered Product Feedback Analysis

> LLM integration engineered like a production system: structured outputs, validation, cost tracking, caching and graceful degradation — wrapped in a product people would actually use.

**Live:** https://prodlens.alejocana.es

## What it does

Paste raw user feedback (reviews, tickets, NPS comments) and ProdLens:

1. **Classifies + scores sentiment per item** — one combined LLM call per item (v2 merged two v1 calls: −50% cost)
2. **Validates every output** against a Zod schema — invalid JSON triggers a corrective retry, never reaches the UI raw
3. **Extracts pain points** ranked by real frequency, with evidence quotes
4. **Generates prioritized recommendations** justified by the data
5. **Writes an executive summary** — facts only
6. **Tracks everything**: tokens, latency, cache hit rate, estimated cost per run, degraded answers

## What makes it a senior-level case study

| Concern | How ProdLens handles it |
|---|---|
| Structured output | Versioned prompts + Zod validation, JSON extracted from fenced/prose responses |
| Cost awareness | Per-run cost estimation from token counts × model pricing, shown live |
| Redundant calls | TTL cache (10 min) keyed by prompt version + content hash |
| Failure handling | Any live failure degrades to a deterministic heuristic engine, flagged `degraded` in the UI |
| Observability | Metrics strip on every run: items, cost, tokens, avg latency, cache hits, degraded count |
| Demo integrity | No API key? A heuristic engine analyzes the actual data (not canned responses), with simulated latency |

## Stack

- **React 19** + TypeScript (strict)
- **Vite 8**
- **Motion** for progressive, staggered UI updates
- **Zod** for output validation
- **Vitest** — 36 unit tests covering cache, metrics, prompt validation and the heuristic engine
- **OpenCode Zen** (default provider — free models) and OpenAI, switchable in Settings
- Dark + light theme with system detection, no-flash boot and localStorage persistence
- Self-hosted fonts (Manrope, Inter, JetBrains Mono) · zero UI libraries · hand-rolled SVG charts

## Run it

```bash
pnpm install
pnpm dev        # http://localhost:5173
pnpm test       # 35 unit tests
pnpm build      # production build
```

Demo mode works with zero configuration. For live LLM analysis, ProdLens defaults to **OpenCode Zen** (free models — create a free key at [opencode.ai/auth](https://opencode.ai/auth)) or switch to your own OpenAI key in **Settings**. Keys are stored only in your browser's localStorage.

## Architecture

```
src/
├── core/
│   ├── types.ts        # domain model
│   ├── prompts.ts      # versioned prompts + Zod schemas + JSON extraction
│   ├── cache.ts        # TTL cache with hit-rate stats
│   ├── metrics.ts      # token/cost/latency accounting
│   ├── simulate.ts     # deterministic heuristic engine (demo + degradation fallback)
│   ├── llm.ts          # OpenAI client with timeout + corrective retry
│   ├── pipeline.ts     # orchestrator: progressive per-item → batch insights
│   └── store.tsx       # app state + localStorage persistence
├── data/demoFeedback.ts  # 50 realistic feedback items
└── components/           # shell, analyzer, insights, settings, ui primitives
```

## v1 → v2

- Angular 21 → React 19 + Motion (product rebuilt from scratch)
- 3 disconnected pages → one continuous flow: analyze → watch results land live → explore insights
- Hardcoded demo responses → heuristic engine that analyzes the real data
- 2 API calls per item → 1 (classification + sentiment merged, prompts v2)
- Hidden costs → full AI transparency panel on every run
- Filters, search, run persistence, dual-theme-ready token system

## License

MIT
