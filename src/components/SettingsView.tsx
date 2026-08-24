import { useEffect, useState } from "react";
import { useApp } from "../core/store";
import { appCache } from "../core/cache";
import { PROMPTS } from "../core/prompts";
import { fetchZenModels } from "../core/llm";
import { OPENAI_MODELS, ZEN_FALLBACK_MODELS, PROVIDERS } from "../core/types";
import type { ModelInfo, ProviderId } from "../core/types";

export function SettingsView() {
  const { state, setSettings, clearData } = useApp();
  const { settings } = state;
  const [keyDraft, setKeyDraft] = useState(settings.apiKey);
  const [saved, setSaved] = useState(false);
  const [zenModels, setZenModels] = useState<ModelInfo[]>(ZEN_FALLBACK_MODELS);
  const [zenLoading, setZenLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    fetchZenModels().then((models) => {
      if (!alive) return;
      setZenModels(models);
      setZenLoading(false);
    });
    return () => {
      alive = false;
    };
  }, []);

  const setProvider = (provider: ProviderId) => {
    const model = provider === "opencode-zen" ? "big-pickle" : "gpt-4o-mini";
    setSettings({ ...settings, provider, model });
  };

  const saveKey = () => {
    setSettings({ ...settings, apiKey: keyDraft.trim() });
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  };

  const zenModelList = zenModels.length > 0 ? zenModels : ZEN_FALLBACK_MODELS;

  return (
    <>
      <div className="page-head">
        <h1>Settings</h1>
        <p>Configure the LLM backend, inspect prompt versions and understand the pipeline.</p>
      </div>

      <div className="settings-grid">
        <section className="card">
          <h2 className="card-title">LLM backend</h2>

          <label className="field-label" htmlFor="provider-select">
            Provider
          </label>
          <select
            id="provider-select"
            className="select"
            value={settings.provider}
            onChange={(e) => setProvider(e.target.value as ProviderId)}
          >
            <option value="opencode-zen">OpenCode Zen — free models, no API key</option>
            <option value="openai">OpenAI — your own API key</option>
          </select>
          <p className="hint" style={{ marginTop: "0.6rem" }}>{PROVIDERS[settings.provider].note}</p>

          {settings.provider === "opencode-zen" && (
            <>
              <label className="field-label" htmlFor="zen-model" style={{ marginTop: "1.3rem" }}>
                Model {zenLoading ? "· loading catalog…" : "· free tier"}
              </label>
              <select
                id="zen-model"
                className="select"
                value={settings.model}
                onChange={(e) => setSettings({ ...settings, model: e.target.value })}
              >
                {zenModelList.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
              <p className="hint" style={{ marginTop: "0.7rem" }}>
                Catalog fetched live from <span className="mono">opencode.ai/zen/v1/models</span>. Free
                models cost $0 — the transparency panel still tracks tokens and latency.
              </p>

              <label className="field-label" htmlFor="zen-key" style={{ marginTop: "1.3rem" }}>
                Zen API key — required for live calls
              </label>
              <input
                id="zen-key"
                type="password"
                className="input"
                placeholder="Paste your free Zen key…"
                value={keyDraft}
                onChange={(e) => setKeyDraft(e.target.value)}
                autoComplete="off"
              />
              <div style={{ marginTop: "0.6rem" }}>
                <button type="button" className="btn btn--ghost btn--sm" onClick={saveKey}>
                  {saved ? "Saved ✓" : "Save key"}
                </button>
              </div>
              <p className="hint" style={{ marginTop: "0.7rem" }}>
                Create a free key at{" "}
                <a
                  href="https://opencode.ai/auth"
                  target="_blank"
                  rel="noreferrer"
                  style={{ color: "var(--ai-soft)" }}
                >
                  opencode.ai/auth
                </a>{" "}
                — no billing required. Without it, runs fall back to the heuristic engine and items are
                flagged <b>degraded</b>. The key never leaves your browser.
              </p>
            </>
          )}

          {settings.provider === "openai" && (
            <>
              <label className="field-label" htmlFor="api-key" style={{ marginTop: "1.3rem" }}>
                OpenAI API key
              </label>
              <div style={{ display: "flex", gap: "0.6rem" }}>
                <input
                  id="api-key"
                  type="password"
                  className="input"
                  placeholder="sk-…  (empty = demo mode)"
                  value={keyDraft}
                  onChange={(e) => setKeyDraft(e.target.value)}
                  autoComplete="off"
                />
                <button type="button" className="btn btn--primary btn--sm" onClick={saveKey}>
                  {saved ? "Saved ✓" : "Save"}
                </button>
              </div>
              <p className="hint" style={{ marginTop: "0.7rem" }}>
                The key stays in your browser (localStorage) and is sent directly to OpenAI. Without a
                key, runs use the deterministic heuristic engine in demo mode.
              </p>

              <label className="field-label" htmlFor="openai-model" style={{ marginTop: "1.3rem" }}>
                Model
              </label>
              <select
                id="openai-model"
                className="select"
                value={settings.model}
                onChange={(e) => setSettings({ ...settings, model: e.target.value })}
              >
                {OPENAI_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </>
          )}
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
