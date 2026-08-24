/** Analysis pipeline orchestrator — progressive per-item results, then batch insights.
 *
 * Live mode: 1 combined call per item (v2 prompts), then 3 batch calls.
 * Demo mode: deterministic heuristic engine with simulated latency.
 * Any live failure degrades gracefully to the heuristic engine, flagged as `degraded`.
 */
import { callValidated, type LlmConfig } from "./llm";
import { PROVIDERS } from "./types";
import { appCache } from "./cache";
import { emptyMetrics, estimateTokens, finalizeCost, recordCall } from "./metrics";
import { analyzeItemSimulated, batchInsightsSimulated } from "./simulate";
import type {
  AnalysisRun,
  AnalyzedItem,
  BatchInsights,
  FeedbackItem,
  ItemAnalysis,
  ProviderId,
  RunMetrics,
  RunPhase,
} from "./types";

export interface PipelineCallbacks {
  onItem: (index: number, update: Partial<AnalyzedItem>) => void;
  onPhase: (phase: RunPhase) => void;
  onMetrics: (metrics: RunMetrics) => void;
}

export interface RunOptions {
  provider: ProviderId;
  model: string;
  apiKey: string; // only required for providers that need a key
  signal?: AbortSignal;
  /** demo pacing */
  demoSpeed?: number; // multiplier, 1 = normal
}

const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(t);
      reject(new DOMException("Aborted", "AbortError"));
    }, { once: true });
  });

function checkAbort(signal?: AbortSignal): void {
  if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
}

export async function runAnalysis(
  items: FeedbackItem[],
  opts: RunOptions,
  cb: PipelineCallbacks,
): Promise<AnalysisRun> {
  // demo mode only applies to key-required providers without a key —
  // OpenCode Zen free models run live with no key at all.
  const demo = PROVIDERS[opts.provider].needsKey && opts.apiKey.trim().length === 0;
  const mode: "live" | "demo" = demo ? "demo" : "live";
  const model = demo ? "heuristic-v2 (demo)" : opts.model;

  const run: AnalysisRun = {
    id: `run_${Date.now().toString(36)}`,
    createdAt: new Date().toISOString(),
    model,
    mode,
    status: "running",
    phase: "items",
    items: items.map((item) => ({ item, status: "queued" as const })),
    metrics: emptyMetrics(),
    durationMs: 0,
  };

  const start = performance.now();
  const analyses: ItemAnalysis[] = new Array(items.length);

  cb.onPhase("items");

  // ---- Phase 1: per-item analysis (progressive) ----
  const CHUNK = demo ? 6 : 3;
  for (let i = 0; i < items.length; i += CHUNK) {
    checkAbort(opts.signal);
    const chunk = items.slice(i, i + CHUNK).map((item, j) => ({ item, index: i + j }));
    chunk.forEach(({ index }) => cb.onItem(index, { status: "analyzing" }));

    await Promise.all(
      chunk.map(async ({ item, index }) => {
        const t0 = performance.now();
        let analysis: ItemAnalysis;
        if (demo) {
          await sleep(180 + Math.round(320 * (opts.demoSpeed ?? 1)), opts.signal);
          analysis = analyzeItemSimulated(item.content);
          recordCall(run.metrics, { latencyMs: performance.now() - t0, inputTokens: 0, outputTokens: 0 });
        } else {
          const cfg: LlmConfig = { provider: opts.provider, apiKey: opts.apiKey, model: opts.model };
          const cacheKey = appCache.generateKey("itemAnalysis", 2, item.content);
          const t1 = performance.now();
          if (appCache.has(cacheKey)) {
            analysis = appCache.get<ItemAnalysis>(cacheKey)!;
            recordCall(run.metrics, { latencyMs: 0, inputTokens: 0, outputTokens: 0, cacheHit: true });
          } else {
            try {
              const out = await callValidated(cfg, "itemAnalysis", `Feedback: "${item.content}"`, 300);
              analysis = {
                category: out!.category,
                categoryConfidence: out!.confidence,
                sentiment: out!.sentiment,
                sentimentScore: out!.score,
                reason: out!.reason,
                degraded: false,
              };
              const latency = performance.now() - t1;
              const inTok = estimateTokens(item.content);
              const outTok = estimateTokens(JSON.stringify(out));
              recordCall(run.metrics, { latencyMs: latency, inputTokens: inTok, outputTokens: outTok });
              appCache.set(cacheKey, analysis);
            } catch {
              // graceful degradation — heuristic answer, clearly flagged
              analysis = { ...analyzeItemSimulated(item.content), degraded: true };
              recordCall(run.metrics, { latencyMs: performance.now() - t1, inputTokens: 0, outputTokens: 0, degraded: true });
            }
          }
        }
        analyses[index] = analysis;
        run.items[index] = { ...run.items[index], status: "done", analysis };
        cb.onItem(index, { status: "done", analysis });
        cb.onMetrics({ ...run.metrics });
      }),
    );
  }

  // ---- Phase 2: batch insights ----
  const contents = items.map((i) => i.content);
  let insights: BatchInsights;

  if (demo) {
    insights = batchInsightsSimulated(items, analyses);
    for (const phase of ["pain_points", "recommendations", "summary"] as RunPhase[]) {
      checkAbort(opts.signal);
      cb.onPhase(phase);
      await sleep(420, opts.signal);
    }
  } else {
    const cfg: LlmConfig = { provider: opts.provider, apiKey: opts.apiKey, model: opts.model };
    const numbered = contents.map((c, i) => `${i + 1}. "${c}"`).join("\n");

    cb.onPhase("pain_points");
    insights = { summary: "", painPoints: [], recommendations: [] };
    try {
      const t0 = performance.now();
      const pp = await callValidated(cfg, "pain_points", numbered, 700, 45_000);
      insights.painPoints = pp!.pain_points;
      recordCall(run.metrics, { latencyMs: performance.now() - t0, inputTokens: estimateTokens(numbered), outputTokens: estimateTokens(JSON.stringify(pp)) });
    } catch {
      insights.painPoints = batchInsightsSimulated(items, analyses).painPoints;
      run.metrics.degraded++;
    }
    cb.onMetrics({ ...run.metrics });

    cb.onPhase("recommendations");
    try {
      const t0 = performance.now();
      const rec = await callValidated(cfg, "recommendations", numbered, 700, 45_000);
      insights.recommendations = rec!.recommendations;
      recordCall(run.metrics, { latencyMs: performance.now() - t0, inputTokens: estimateTokens(numbered), outputTokens: estimateTokens(JSON.stringify(rec)) });
    } catch {
      insights.recommendations = batchInsightsSimulated(items, analyses).recommendations;
      run.metrics.degraded++;
    }
    cb.onMetrics({ ...run.metrics });

    cb.onPhase("summary");
    try {
      const t0 = performance.now();
      const sum = await callValidated(cfg, "summary", numbered, 300, 30_000);
      insights.summary = sum!.summary;
      recordCall(run.metrics, { latencyMs: performance.now() - t0, inputTokens: estimateTokens(numbered), outputTokens: estimateTokens(JSON.stringify(sum)) });
    } catch {
      insights.summary = batchInsightsSimulated(items, analyses).summary;
      run.metrics.degraded++;
    }
    cb.onMetrics({ ...run.metrics });
  }

  run.insights = insights;
  run.items = run.items.map((it) => ({ ...it, status: it.analysis ? "done" : it.status }));
  finalizeCost(run.metrics, opts.provider, opts.model);
  run.durationMs = performance.now() - start;
  run.status = "completed";
  run.phase = "done";
  cb.onPhase("done");
  cb.onMetrics({ ...run.metrics });

  return run;
}
