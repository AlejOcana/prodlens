import { useState } from "react";
import { useApp } from "../core/store";
import { appCache } from "../core/cache";
import { PROMPTS } from "../core/prompts";
import { MODELS } from "../core/types";

export function SettingsView() {
  const { state, setSettings, clearData } = useApp();
  const [keyDraft, setKeyDraft] = useState(state.settings.apiKey);
  const [saved, setSaved] = useState(false);

  const saveKey = () => {
    setSettings({ ...state.settings, apiKey: keyDraft.trim() });
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  };

  return (
    <>
      <div className="page-head">
        <h1>Settings</h1>
        <p>Configure the LLM backend, inspect prompt versions and understand the pipeline.</p>
      </div>

      <div className="settings-grid">
        <section className="card">
          <h2 className="card-title">LLM backend</h2>
          <label className="field-label" htmlFor="api-key">
            OpenAI API key
          </label>
          <div style={{ display: "flex", gap: "0.6rem" }}>
            <input
              id="api-key"
              type="password"
              className="input"
              placeholder="sk-…  (leave empty for demo mode)"
              value={keyDraft}
              onChange={(e) => setKeyDraft(e.target.value)}
              autoComplete="off"
            />
            <button type="button" className="btn btn--primary btn--sm" onClick={saveKey}>
              {saved ? "Saved ✓" : "Save"}
            </button>
          </div>
          <p className="hint" style={{ marginTop: "0.7rem" }}>
            The key stays in your browser (localStorage) and is sent directly to OpenAI — never to any
            other server. This is a client-side case study; a production deployment would proxy requests
            through a backend. Without a key, ProdLens runs the deterministic heuristic engine.
          </p>

          <label className="field-label" htmlFor="model-select" style={{ marginTop: "1.3rem" }}>
            Model
          </label>
          <select
            id="model-select"
            className="select"
            value={state.settings.model}
            onChange={(e) => setSettings({ ...state.settings, model: e.target.value })}
          >
            {MODELS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label} — ${m.priceIn}/1M in · ${m.priceOut}/1M out
              </option>
            ))}
          </select>
        </section>

        <section className="card">
          <h2 className="card-title">
            How the pipeline works <span className="mono-tag">v2</span>
          </h2>
          <div className="pipeline-steps">
            <div className="pipeline-step">
              <span className="step-num">1</span>
              <span className="hint">
                <b>Per-item analysis</b> — one combined call classifies + scores sentiment (v2 merged two
                v1 calls: −50% cost per item).
              </span>
            </div>
            <div className="pipeline-step">
              <span className="step-num">2</span>
              <span className="hint">
                <b>Validation</b> — every output is parsed and checked against a Zod schema; invalid
                output triggers one corrective retry.
              </span>
            </div>
            <div className="pipeline-step">
              <span className="step-num">3</span>
              <span className="hint">
                <b>Batch insights</b> — pain points, recommendations and executive summary from the full
                set.
              </span>
            </div>
            <div className="pipeline-step">
              <span className="step-num">4</span>
              <span className="hint">
                <b>Graceful degradation</b> — on API failure the heuristic engine answers and the item is
                flagged <b>degraded</b>. The product never breaks.
              </span>
            </div>
            <div className="pipeline-step">
              <span className="step-num">5</span>
              <span className="hint">
                <b>Observability</b> — tokens, latency, cache hit rate and estimated cost are tracked per
                run and shown in Insights.
              </span>
            </div>
          </div>
        </section>

        <section className="card">
          <h2 className="card-title">Prompt registry</h2>
          <table className="prompt-table">
            <tbody>
              {Object.entries(PROMPTS).map(([key, spec]) => (
                <tr key={key}>
                  <td className="prompt-key">{key}</td>
                  <td className="prompt-ver">v{spec.version}</td>
                  <td className="hint">{spec.changelog}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="card danger-zone">
          <h2 className="card-title">Data & cache</h2>
          <p className="hint" style={{ marginBottom: "1rem" }}>
            Runs, settings and the TTL cache live in your browser. Cache entries expire after 10 minutes;
            the current cache holds {appCache.stats().size} entr{appCache.stats().size === 1 ? "y" : "ies"}.
          </p>
          <button
            type="button"
            className="btn btn--danger btn--sm"
            onClick={() => {
              appCache.clear();
              clearData();
            }}
          >
            Clear cache & all local data
          </button>
        </section>
      </div>
    </>
  );
}
