import { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useApp } from "../core/store";
import { DEMO_FEEDBACK } from "../data/demoFeedback";
import type { FeedbackItem, FeedbackSource } from "../core/types";
import { CategoryBadge, ConfidenceBar, SentimentBadge } from "./ui";
import { formatUsd } from "../core/metrics";

const PHASE_LABELS: Record<string, string> = {
  idle: "Idle",
  items: "Analyzing feedback",
  pain_points: "Extracting pain points",
  recommendations: "Generating recommendations",
  summary: "Writing executive summary",
  done: "Completed",
};

function parseInput(text: string, source: FeedbackSource): FeedbackItem[] {
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  const now = new Date().toISOString();
  return lines.map((content, i) => ({
    id: `fb_${String(i + 1).padStart(3, "0")}`,
    content,
    source,
    createdAt: now,
  }));
}

export function AnalyzerView() {
  const { state, setInput, startRun, cancelRun, setView } = useApp();
  const [source, setSource] = useState<FeedbackSource>("review");
  const reduced = useReducedMotion();

  const run = state.run;
  const running = run?.status === "running";
  const parsed = useMemo(() => parseInput(state.input, source), [state.input, source]);
  const doneCount = run?.items.filter((i) => i.status === "done").length ?? 0;
  const progress = run && run.items.length > 0 ? (doneCount / run.items.length) * 100 : 0;

  const handleAnalyze = () => {
    if (parsed.length === 0 || running) return;
    void startRun(parsed);
  };

  const loadDemo = () => {
    setInput(DEMO_FEEDBACK.map((f) => f.content).join("\n"));
    setSource("review");
  };

  return (
    <>
      <div className="page-head">
        <h1>Analyze feedback</h1>
        <p>
          Paste raw user feedback — reviews, tickets, NPS comments — one per line. ProdLens classifies,
          scores sentiment and extracts prioritized insights with full cost transparency.
        </p>
      </div>

      {state.error && <div className="error-banner">Run failed: {state.error}</div>}

      <div className="analyzer-grid">
        {/* ---- Input ---- */}
        <section className="card">
          <h2 className="card-title">
            Input <span className="mono-tag">STEP 1</span>
          </h2>
          <label className="field-label" htmlFor="fb-source">
            Source
          </label>
          <select
            id="fb-source"
            className="select"
            value={source}
            onChange={(e) => setSource(e.target.value as FeedbackSource)}
            disabled={running}
          >
            <option value="review">Review</option>
            <option value="ticket">Support ticket</option>
            <option value="nps">NPS survey</option>
            <option value="support">Support comment</option>
            <option value="other">Other</option>
          </select>

          <label className="field-label" htmlFor="fb-input" style={{ marginTop: "1rem" }}>
            Feedback — one item per line
          </label>
          <textarea
            id="fb-input"
            className="textarea"
            placeholder={"The export to CSV stopped working...\nPlease add dark mode to the dashboard...\nThe app takes forever to load on mobile..."}
            value={state.input}
            onChange={(e) => setInput(e.target.value)}
            disabled={running}
            spellCheck={false}
          />
          <div className="input-meta">
            <span>
              {parsed.length} item{parsed.length === 1 ? "" : "s"} detected
            </span>
            <span>{state.input.length} chars</span>
          </div>

          <div className="analyzer-actions">
            <button
              type="button"
              className="btn btn--primary"
              onClick={handleAnalyze}
              disabled={parsed.length === 0 || running}
            >
              {running ? "Analyzing…" : `Analyze ${parsed.length || ""} ${parsed.length === 1 ? "item" : "items"}`.trim()}
            </button>
            <button type="button" className="btn btn--ghost" onClick={loadDemo} disabled={running}>
              Load demo dataset
            </button>
            {running && (
              <button type="button" className="btn btn--danger" onClick={cancelRun}>
                Cancel
              </button>
            )}
          </div>

          <p className="hint" style={{ marginTop: "1rem" }}>
            {state.settings.provider === "opencode-zen" ? (
              state.settings.apiKey ? (
                <>
                  <b>Live mode</b> — analyzing with OpenCode Zen (
                  <b>{state.settings.model}</b>, free tier). Configure the backend in <b>Settings</b>.
                </>
              ) : (
                <>
                  <b>Zen without key</b> — live calls need a free key from{" "}
                  <b>opencode.ai/auth</b>; until then items run through the heuristic engine and show as{" "}
                  <b>degraded</b>.
                </>
              )
            ) : state.settings.apiKey ? (
              <>
                <b>Live mode</b> — calls OpenAI (<b>{state.settings.model}</b>) directly from the browser.
              </>
            ) : (
              <>
                <b>Demo mode</b> — runs the deterministic heuristic engine with simulated latency. Add an
                OpenAI key in <b>Settings</b> for live LLM analysis, or switch to OpenCode Zen (free).
              </>
            )}
          </p>
        </section>

        {/* ---- Run panel ---- */}
        <section className="card">
          <h2 className="card-title">
            Analysis <span className="mono-tag">STEP 2</span>
          </h2>

          {!run && (
            <div className="empty">
              <svg className="empty-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" strokeLinecap="round" />
                <path d="M8.5 11h5M11 8.5v5" strokeLinecap="round" />
              </svg>
              <h3>Nothing analyzed yet</h3>
              <p>
                Paste feedback on the left or load the demo dataset (50 realistic items). Results appear
                here as each item is processed.
              </p>
            </div>
          )}

          {run && (
            <>
              <div className="run-head">
                <span className="run-phase">
                  {running && <span className="spinner" />}
                  {PHASE_LABELS[run.phase] ?? run.phase}
                </span>
                <div className="run-stats">
                  <span>
                    <b>{doneCount}</b>/{run.items.length} items
                  </span>
                  <span>
                    cost <b>{formatUsd(run.metrics.estimatedCostUsd)}</b>
                  </span>
                  {run.metrics.degraded > 0 && (
                    <span style={{ color: "var(--warn)" }}>
                      <b>{run.metrics.degraded}</b> degraded
                    </span>
                  )}
                </div>
              </div>
              <div className="progress" role="progressbar" aria-valuenow={doneCount} aria-valuemin={0} aria-valuemax={run.items.length}>
                <div className="progress-fill" style={{ width: `${progress}%` }} />
              </div>

              <div className="item-list">
                <AnimatePresence initial={false}>
                  {run.items.map((it, i) => (
                    <motion.div
                      layout={!reduced}
                      key={it.item.id}
                      className={`item-card ${it.status === "analyzing" ? "item-card--analyzing" : ""}`}
                      initial={reduced ? false : { opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduced ? undefined : { opacity: 0 }}
                      transition={{ duration: 0.35, delay: reduced ? 0 : Math.min(i * 0.02, 0.3), ease: [0.16, 1, 0.3, 1] }}
                    >
                      <div className="item-top">
                        <span className="item-idx">{String(i + 1).padStart(2, "0")}</span>
                        <span className="badge" style={{ color: "var(--text-low)", borderColor: "var(--line-strong)" }}>
                          {it.item.source}
                        </span>
                        {it.status === "analyzing" && <span className="spinner" aria-label="analyzing" />}
                        {it.status === "queued" && <span className="queued-dots">queued</span>}
                      </div>
                      <p className="item-content">{it.item.content}</p>
                      {it.analysis && (
                        <motion.div
                          className="item-analysis"
                          initial={reduced ? false : { opacity: 0 }}
                          animate={{ opacity: 1 }}
                        >
                          <CategoryBadge category={it.analysis.category} />
                          <SentimentBadge sentiment={it.analysis.sentiment} />
                          {it.analysis.degraded && (
                            <span className="badge" style={{ color: "var(--warn)", borderColor: "rgba(251,191,36,0.4)" }}>
                              degraded
                            </span>
                          )}
                          <ConfidenceBar value={it.analysis.categoryConfidence} />
                        </motion.div>
                      )}
                      {it.analysis && <p className="item-reason">{it.analysis.reason}</p>}
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>

              {run.status === "completed" && (
                <motion.div initial={reduced ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} style={{ marginTop: "1.1rem" }}>
                  <button type="button" className="btn btn--primary" onClick={() => setView("insights")}>
                    View insights →
                  </button>
                </motion.div>
              )}
            </>
          )}
        </section>
      </div>
    </>
  );
}
