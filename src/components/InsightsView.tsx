import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { useApp } from "../core/store";
import { formatUsd } from "../core/metrics";
import {
  CATEGORY_COLORS,
  CATEGORY_LABELS,
  SENTIMENT_COLORS,
  SENTIMENT_LABELS,
} from "../core/types";
import type { FeedbackCategory, Sentiment } from "../core/types";
import { CategoryBadge, CategoryDonut, ConfidenceBar, Counter, SectionCard, SentimentBadge } from "./ui";

function EmptyInsights() {
  const { setView } = useApp();
  return (
    <div className="card">
      <div className="empty">
        <svg className="empty-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <path d="M3 3v18h18" strokeLinecap="round" />
          <path d="m7 14 4-4 3 3 5-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <h3>No analysis to show</h3>
        <p>Run an analysis first — insights, pain points and recommendations are generated from real results.</p>
        <button type="button" className="btn btn--primary" onClick={() => setView("analyze")}>
          Go to Analyze
        </button>
      </div>
    </div>
  );
}

export function InsightsView() {
  const { state } = useApp();
  const run = state.run;
  const [catFilter, setCatFilter] = useState<FeedbackCategory | "all">("all");
  const [sentFilter, setSentFilter] = useState<Sentiment | "all">("all");
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);

  const stats = useMemo(() => {
    if (!run) return null;
    const done = run.items.filter((i) => i.analysis);
    const byCategory = new Map<FeedbackCategory, number>();
    const bySentiment = new Map<Sentiment, number>([
      ["positive", 0],
      ["neutral", 0],
      ["negative", 0],
    ]);
    let confidenceSum = 0;
    for (const it of done) {
      const a = it.analysis!;
      byCategory.set(a.category, (byCategory.get(a.category) ?? 0) + 1);
      bySentiment.set(a.sentiment, (bySentiment.get(a.sentiment) ?? 0) + 1);
      confidenceSum += a.categoryConfidence;
    }
    return {
      done,
      categories: [...byCategory.entries()]
        .map(([category, count]) => ({ category, count }))
        .sort((a, b) => b.count - a.count),
      sentiment: bySentiment,
      avgConfidence: done.length ? confidenceSum / done.length : 0,
    };
  }, [run]);

  if (!run || run.status !== "completed" || !stats || stats.done.length === 0) {
    return <EmptyInsights />;
  }

  const maxPain = Math.max(...(run.insights?.painPoints.map((p) => p.frequency) ?? [1]), 1);
  const filtered = stats.done.filter(({ item, analysis }) => {
    if (!analysis) return false;
    if (catFilter !== "all" && analysis.category !== catFilter) return false;
    if (sentFilter !== "all" && analysis.sentiment !== sentFilter) return false;
    if (search && !item.content.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });
  const presentCategories = stats.categories.map((c) => c.category);

  return (
    <div className="insights-stack">
      <div className="page-head" style={{ marginBottom: 0 }}>
        <h1>Insights</h1>
        <p>
          Run {run.id} · {run.mode === "demo" ? "heuristic engine" : `OpenAI ${run.model}`} ·{" "}
          {new Date(run.createdAt).toLocaleString()}
        </p>
      </div>

      {/* Run meta */}
      <div className="meta-strip">
        <div className="meta-cell">
          <div className="meta-label">Items</div>
          <div className="meta-value">{run.items.length}</div>
        </div>
        <div className="meta-cell">
          <div className="meta-label">Est. cost</div>
          <div className="meta-value">
            <Counter value={run.metrics.estimatedCostUsd} format={(n) => formatUsd(n)} />
          </div>
        </div>
        <div className="meta-cell">
          <div className="meta-label">Tokens</div>
          <div className="meta-value">
            <Counter value={run.metrics.totalTokens} />
          </div>
        </div>
        <div className="meta-cell">
          <div className="meta-label">Avg latency</div>
          <div className="meta-value">
            {run.metrics.apiCalls > 0 ? (
              <>
                {Math.round(run.metrics.latencyMs / run.metrics.apiCalls)}
                <small>ms</small>
              </>
            ) : (
              "—"
            )}
          </div>
        </div>
        <div className="meta-cell">
          <div className="meta-label">Cache hits</div>
          <div className="meta-value">
            {run.metrics.cacheHits}
            <small>/{run.metrics.apiCalls + run.metrics.cacheHits}</small>
          </div>
        </div>
        <div className="meta-cell">
          <div className="meta-label">Degraded</div>
          <div className="meta-value" style={{ color: run.metrics.degraded > 0 ? "var(--warn)" : undefined }}>
            {run.metrics.degraded}
          </div>
        </div>
      </div>

      {/* Summary */}
      {run.insights && (
        <SectionCard title="Executive summary" tag="LLM">
          <p style={{ color: "var(--text-mid)", lineHeight: 1.7 }}>{run.insights.summary}</p>
        </SectionCard>
      )}

      {/* Charts */}
      <div className="charts-row">
        <SectionCard title="Categories">
          <CategoryDonut data={stats.categories} />
        </SectionCard>

        <SectionCard title="Sentiment">
          <div className="sentiment-bars">
            {(["positive", "neutral", "negative"] as Sentiment[]).map((s) => {
              const count = stats.sentiment.get(s) ?? 0;
              const pct = stats.done.length ? Math.round((count / stats.done.length) * 100) : 0;
              return (
                <div key={s}>
                  <div className="sbar-label">
                    <span>{SENTIMENT_LABELS[s]}</span>
                    <span className="mono">
                      {count} · {pct}%
                    </span>
                  </div>
                  <div className="sbar-track">
                    <div className="sbar-fill" style={{ width: `${pct}%`, background: SENTIMENT_COLORS[s] }} />
                  </div>
                </div>
              );
            })}
          </div>
        </SectionCard>

        <SectionCard title="Confidence">
          <div className="big-stat">
            <div>
              <div className="big-stat-value">
                <Counter value={Math.round(stats.avgConfidence * 100)} />
                <small>%</small>
              </div>
              <p className="hint" style={{ marginTop: "0.4rem" }}>
                Average category confidence across {stats.done.length} items.
              </p>
            </div>
            <p className="hint">
              Low-confidence items (&lt;60%) are the best candidates for human review.
            </p>
          </div>
        </SectionCard>
      </div>

      {/* Pain points */}
      {run.insights && run.insights.painPoints.length > 0 && (
        <SectionCard title="Pain points" tag={`top ${run.insights.painPoints.length}`}>
          <div>
            {run.insights.painPoints.map((p, i) => (
              <div className="pp-row" key={p.topic}>
                <span className="pp-rank">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <div className="pp-topic">
                    {p.topic}
                    <span className="pp-freq">×{p.frequency}</span>
                  </div>
                  <div className="pp-bar">
                    <motion.div
                      className="pp-bar-fill"
                      initial={{ width: 0 }}
                      animate={{ width: `${(p.frequency / maxPain) * 100}%` }}
                      transition={{ duration: 0.7, delay: i * 0.08, ease: [0.16, 1, 0.3, 1] }}
                    />
                  </div>
                  <p className="pp-evidence">“{p.evidence}”</p>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>
      )}

      {/* Recommendations */}
      {run.insights && run.insights.recommendations.length > 0 && (
        <SectionCard title="Recommendations" tag="prioritized">
          <div className="rec-grid">
            {run.insights.recommendations.map((r) => (
              <div className="rec-card" key={r.action}>
                <span className={`priority priority--${r.priority}`}>{r.priority}</span>
                <p className="rec-action">{r.action}</p>
                <p className="rec-just">{r.justification}</p>
              </div>
            ))}
          </div>
        </SectionCard>
      )}

      {/* Explorer */}
      <SectionCard title="Feedback explorer" tag={`${filtered.length}/${stats.done.length}`}>
        <div className="explorer-filters">
          <button
            type="button"
            className={`chip-filter ${catFilter === "all" ? "chip-filter--on" : ""}`}
            onClick={() => setCatFilter("all")}
          >
            All categories
          </button>
          {presentCategories.map((c) => (
            <button
              key={c}
              type="button"
              className={`chip-filter ${catFilter === c ? "chip-filter--on" : ""}`}
              onClick={() => setCatFilter(catFilter === c ? "all" : c)}
            >
              <span
                style={{
                  display: "inline-block",
                  width: 7,
                  height: 7,
                  borderRadius: 2,
                  background: CATEGORY_COLORS[c],
                  marginRight: 6,
                }}
              />
              {CATEGORY_LABELS[c]}
            </button>
          ))}
          <input
            type="search"
            className="input explorer-search"
            placeholder="Search content…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search feedback content"
            style={{ maxWidth: "14rem" }}
          />
        </div>
        <div className="explorer-filters">
          {(["all", "positive", "neutral", "negative"] as const).map((s) => (
            <button
              key={s}
              type="button"
              className={`chip-filter ${sentFilter === s ? "chip-filter--on" : ""}`}
              onClick={() => setSentFilter(s)}
            >
              {s === "all" ? "All sentiments" : SENTIMENT_LABELS[s]}
            </button>
          ))}
        </div>

        <div className="explorer-list">
          {filtered.map(({ item, analysis }) => (
            <div
              key={item.id}
              className="explorer-item"
              onClick={() => setExpanded(expanded === item.id ? null : item.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setExpanded(expanded === item.id ? null : item.id);
                }
              }}
              role="button"
              tabIndex={0}
              aria-expanded={expanded === item.id}
            >
              <div className="explorer-item-head">
                <span className="item-idx mono">{item.id}</span>
                <span className="badge" style={{ color: "var(--text-low)", borderColor: "var(--line-strong)" }}>
                  {item.source}
                </span>
                {analysis && <CategoryBadge category={analysis.category} />}
                {analysis && <SentimentBadge sentiment={analysis.sentiment} />}
                {analysis && <ConfidenceBar value={analysis.categoryConfidence} />}
              </div>
              <p className="explorer-content">{item.content}</p>
              {expanded && analysis && <div className="explorer-reason">{analysis.reason}</div>}
            </div>
          ))}
          {filtered.length === 0 && (
            <p className="hint" style={{ padding: "1rem 0" }}>
              No items match the current filters.
            </p>
          )}
        </div>
      </SectionCard>
    </div>
  );
}
