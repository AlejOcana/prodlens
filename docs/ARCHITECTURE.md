# ProdLens — Architecture

A deep dive into how ProdLens works, why it is built this way, and where the extension points are. Written for engineers reviewing the codebase.

---

## 1. System overview

ProdLens is a client-side React application. There is no backend: the browser talks directly to the LLM provider. Everything else — validation, caching, metrics, degradation — happens in a small, dependency-light core layer.

```
┌────────────────────────────── Browser ──────────────────────────────┐
│                                                                     │
│  UI (components/)          core/                     persistence    │
│  ┌──────────────┐   ┌──────────────────────────┐   ┌─────────────┐  │
│  │ AnalyzerView │──▶│ pipeline.ts (orchestrator)│  │ localStorage│  │
│  │ InsightsView │   │  ├── llm.ts (providers)   │   │ settings    │  │
│  │ SettingsView │   │  ├── prompts.ts (Zod)     │   │ last run    │  │
│  └──────────────┘   │  ├── cache.ts (TTL)       │   │ history     │  │
│                     │  ├── metrics.ts (cost)    │   └─────────────┘  │
│                     │  └── simulate.ts (fallback)│                    │
│                     └──────────┬───────────────┘                    │
└────────────────────────────────┼────────────────────────────────────┘
                                 │ HTTPS (fetch + AbortController)
                    ┌────────────▼────────────┐
                    │  OpenCode Zen / OpenAI  │
                    └─────────────────────────┘
```

## 2. Run lifecycle

A run (`AnalysisRun`) is the central aggregate. `pipeline.ts` drives it through phases and reports progress through callbacks, which the store translates into reducer actions:

```
idle → items → pain_points → recommendations → summary → done
```

**Phase 1 — per-item analysis.** Items are processed in chunks (3 live / 6 demo) so results land progressively. Each item makes **one** LLM call (`itemAnalysis` prompt, v2) returning category, confidence, sentiment, score and reason in a single JSON object. Merging classification and sentiment into one call was a deliberate v2 optimization: half the calls, half the cost, one round trip.

**Phase 2 — batch insights.** Three calls over the full set: `pain_points`, `recommendations`, `summary`. Each is independently validated and independently degradable — a failed summary does not discard valid pain points.

Every callback updates the store mid-run, which is what makes the UI show items resolving one by one.

## 3. Provider abstraction

`types.ts` declares a `ProviderInfo` registry; `llm.ts` consumes it:

| Provider | Endpoint | Auth | Models |
|---|---|---|---|
| OpenCode Zen (default) | `opencode.ai/zen/v1/chat/completions` | Free key from `opencode.ai/auth` | Live catalog from `/zen/v1/models`, free tier first |
| OpenAI | `api.openai.com/v1/chat/completions` | User key | `gpt-4o-mini`, `gpt-4o` |

The Zen model selector is populated **live** from the provider's `/models` endpoint, sorted free-first, with a static fallback list for offline/failure cases. This matters: free-model IDs on Zen change over time (grok-code, glm-4.7 and minimax-m2.1 all rotated out), so a hardcoded list would rot.

Adding a provider = one entry in `PROVIDERS` + a model list. No other file changes.

## 4. Validation layer

LLM output is untrusted input. Three defenses, in order:

1. **Extraction** (`extractJson`) — strips markdown fences and pulls the first balanced JSON object, because models wrap JSON in prose or ```json fences regardless of instructions.
2. **Schema validation** — every prompt key has a Zod schema (enums for category/sentiment/priority, bounded numbers for confidence/score, length caps on strings). `safeParse`, never `parse` at the boundary.
3. **Corrective retry** — one retry with an explicit "JSON only" reminder. Empirically catches most formatting failures; a second failure means the model is not usable for the task, so we degrade instead of looping.

## 5. Degradation strategy

The heuristic engine (`simulate.ts`) is a first-class component, not an afterthought:

- **Classification**: keyword scoring per category (weighted phrases > single words), confidence derived from score margin + deterministic jitter (FNV-1a hash — same input, same output, testable).
- **Sentiment**: negation-aware lexicon scoring.
- **Batch insights**: aggregated from the *actual* per-item results — pain points ranked by real frequency, evidence quotes preferring negative-sentiment items, recommendations templated from the top categories with data-citing justifications.

Degradation is **per-item and per-call**, never all-or-nothing: a failed summary keeps valid pain points. Every degraded answer is counted in run metrics and badged in the UI. The design rule: *a wrong-but-flagged answer beats a broken UI, and a flagged heuristic answer beats an unflagged one.*

## 6. Cost model

```
estimatedCostUsd = (inputTokens / 1M) × priceIn + (outputTokens / 1M) × priceOut
inputTokens  ≈ chars / 4          (estimation, not tokenization)
```

Pricing lives in the model registry (`priceIn`/`priceOut` per 1M tokens). Zen free models price at $0 — the panel still shows tokens and latency, because the point is observability, not the dollar amount. Estimation error vs a real tokenizer is acceptable for a cost *estimate*; shipping a tokenizer to the client was rejected as weight without value.

## 7. Caching

`TtlCache`: in-memory `Map` with per-entry expiry (10 min) and hit/miss accounting.

- **Key structure**: `promptKey:v{version}:hash(payload)` — the prompt version is part of the key, so bumping a prompt invalidates stale entries by construction.
- **Hash**: FNV-1a, deterministic across sessions.
- **Swap path**: the interface is Redis-shaped (`get`/`set`/`has`/`stats`); a distributed cache is a one-file replacement.

## 8. State & persistence

One reducer (`store.tsx`), no state library. Persisted to `localStorage`:

| Key | Content |
|---|---|
| `prodlens.settings.v2` | provider, model, API key |
| `prodlens.lastrun.v2` | full last run (items + insights + metrics) |
| `prodlens.history.v2` | last 8 runs as lightweight summaries |

Settings are normalized on hydration (`normalizeSettings`) so older persisted shapes migrate safely — e.g. a pre-Zen `gpt-4o-mini` model is reset when the Zen provider is active.

## 9. Testing strategy

36 Vitest unit tests target the pure core (`cache`, `metrics`, `prompts`, `simulate`) — the modules where regressions are expensive and behavior is deterministic. The heuristic engine's determinism (hash-based, no `Math.random`) is what makes it testable at all. UI components are intentionally untested in v2; the render logic is thin over the tested core.

## 10. Extension points

Deliberate seams for the next iteration:

- **Backend proxy** — move provider calls server-side: protects keys, enables rate limiting and real tokenization. `llm.ts` is the only file that talks HTTP.
- **Distributed cache** — swap `TtlCache` behind its existing interface.
- **Streaming** — the pipeline already reports per-item progress; switching to streamed completions only touches `llm.ts`.
- **CSV import/export** — the input parser (`parseInput`) and run records are already plain data.
- **Auth + multi-user history** — runs are plain JSON records; a `runs` table maps 1:1.
