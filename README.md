# ProdLens — AI-Powered Product Feedback Analysis

> LLM integration engineered like a production system: structured outputs, schema validation, cost tracking, caching and graceful degradation — wrapped in a product people would actually use.

**Live:** https://prodlens.alejocana.es · **Docs:** [ARCHITECTURE.md](docs/ARCHITECTURE.md)

---

## The problem

Product and support teams collect feedback everywhere — app reviews, support tickets, NPS surveys, chat transcripts — and decide what to build next by gut feeling. Generic "AI chatbot" demos don't survive contact with this problem: they return unvalidated prose, hide their costs, and break on the first API error.

## The product

Paste raw feedback, one item per line. ProdLens:

1. **Classifies and scores sentiment per item** — one combined LLM call per item (prompts v2 merged two v1 calls: −50% cost per item)
2. **Validates every output** against a Zod schema — invalid JSON triggers a corrective retry before anything reaches the UI
3. **Extracts pain points** ranked by real frequency, each with an evidence quote from the data
4. **Generates prioritized recommendations** justified by frequencies and sentiment
5. **Writes an executive summary** — facts only
6. **Shows its work**: a transparency panel per run with estimated cost, tokens, average latency, cache hit rate and degraded-answer count

Results land progressively as each item is processed, with confidence bars and category/sentiment badges. A filterable explorer lets you drill into any item.

## Engineering under the hood

| Concern | How ProdLens handles it |
|---|---|
| Structured output | Versioned prompts + Zod validation; JSON extracted from fenced or prose-wrapped responses |
| Invalid output | One corrective retry ("JSON only"), then graceful fallback — flagged `degraded`, never silent |
| Cost awareness | Per-run cost estimation from token counts × model pricing, computed live during the run |
| Redundant calls | TTL cache (10 min) keyed by prompt version + content hash — version bump invalidates automatically |
| Provider lock-in | Provider abstraction: **OpenCode Zen** (default — free models, live catalog from `/models`) and **OpenAI**, switchable at runtime |
| Failure handling | Any live failure degrades to a deterministic heuristic engine; the UI flags it honestly |
| Demo integrity | No key? The heuristic engine analyzes the *actual* data — keyword-scored classification, lexicon sentiment, aggregated insights — not canned responses |
| Observability | Tokens, latency, cache hits, degradation count and cost tracked per run and per item |

The heuristic engine deserves a note: it is not a stub. It produces the same shape of results as the LLM pipeline from the same inputs, which is what makes demo mode honest and degradation safe.

## Design decisions & trade-offs

Honest trade-offs, the kind a code review should surface:

- **Client-side API calls.** The key lives in `localStorage` and goes straight to the provider. Real production would proxy through a backend to protect keys and enable rate limiting — out of scope for a case study, and stated plainly in the UI.
- **In-memory TTL cache.** Simple, zero-dependency, per-session. The interface (`generateKey`/`has`/`get`/`set`) is deliberately Redis-shaped so swapping it later is a one-file change.
- **Token estimation (~4 chars/token).** Not a tokenizer — but within the accuracy that a cost *estimate* needs, without shipping a tokenizer to the client.
- **Heuristic engine as fallback.** A wrong-but-flagged answer beats a broken UI. Degraded items are visually marked so nobody mistakes them for model output.
- **No router, no state library.** Three views and one reducer. Dependencies: `react`, `motion`, `zod` — nothing else.

## Pipeline

```
feedback items (N)
      │
      ▼
┌──────────────────────────┐   per item, chunks of 3–6
│  itemAnalysis call (v2)  │ → { category, confidence, sentiment, score, reason }
│  + Zod validation        │   invalid → 1 corrective retry → degrade
│  + TTL cache check       │
└──────────────────────────┘
      │
      ▼
┌──────────────────────────┐   3 batch calls
│  pain_points (v2)        │ → ranked topics + evidence
│  recommendations (v2)    │ → prioritized actions
│  summary (v2)            │ → executive summary
└──────────────────────────┘
      │
      ▼
run record: items + insights + metrics (cost, tokens, latency, cache, degraded)
```

## Testing

36 unit tests (Vitest) covering the parts where bugs would be expensive:

- **Cache** — TTL expiry, hit-rate accounting, deterministic keys, version-aware invalidation
- **Metrics** — token estimation, provider pricing (including $0 Zen free models), cost finalization
- **Prompts** — JSON extraction from fenced/prose output, schema acceptance and rejection cases
- **Heuristic engine** — classification, sentiment, aggregation, determinism

```bash
pnpm test
```

## Stack

React 19 · TypeScript (strict) · Vite 8 · Motion · Zod · Vitest · self-hosted fonts (Manrope, Inter, JetBrains Mono) · zero UI libraries · hand-rolled SVG charts · dark & light theme with no-flash boot

## Project structure

```
src/
├── core/
│   ├── types.ts          # domain model + provider/model registry
│   ├── prompts.ts        # versioned prompts, Zod schemas, JSON extraction
│   ├── cache.ts          # TTL cache with hit-rate stats
│   ├── metrics.ts        # token/cost/latency accounting
│   ├── simulate.ts       # deterministic heuristic engine (demo + fallback)
│   ├── llm.ts            # provider clients + Zen catalog fetch
│   ├── pipeline.ts       # orchestrator: progressive per-item → batch insights
│   └── store.tsx         # app state + localStorage persistence
├── data/demoFeedback.ts  # 50 realistic feedback items
├── components/           # shell, analyzer, insights, settings, ui primitives
└── styles/global.css     # design tokens (dark + light)
```

Deeper dive: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)

## v1 → v2

ProdLens v1 was an Angular 21 app — solid engineering, weak product. v2 is a ground-up rebuild:

| | v1 | v2 |
|---|---|---|
| Stack | Angular 21 | React 19 + Motion |
| Flow | 3 disconnected pages | One continuous flow with live results |
| Demo mode | 3 hardcoded responses | Heuristic engine over the real data |
| API cost | 2 calls per item | 1 combined call per item |
| Providers | OpenAI only | OpenCode Zen (free) + OpenAI |
| Costs | Tracked, hidden in a tab | Transparency panel on every run |
| Tests | Unit + E2E | 36 focused unit tests |

## License

MIT
