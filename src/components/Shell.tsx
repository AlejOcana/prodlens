import { useApp } from "../core/store";

const TABS = [
  { id: "analyze", label: "Analyze" },
  { id: "insights", label: "Insights" },
  { id: "settings", label: "Settings" },
] as const;

export function Shell({ children }: { children: React.ReactNode }) {
  const { state, setView } = useApp();
  const live = state.settings.apiKey.trim().length > 0;

  return (
    <>
      <div className="app-bg" aria-hidden="true" />
      <header className="topbar">
        <div className="container topbar-inner">
          <div className="logo">
            <svg className="logo-mark" viewBox="0 0 64 64" aria-hidden="true">
              <circle cx="26" cy="32" r="13" fill="none" stroke="#8b5cf6" strokeWidth="5" />
              <circle cx="26" cy="32" r="5" fill="#a78bfa" />
              <path d="M36 42 L50 54" stroke="#22d3ee" strokeWidth="5" strokeLinecap="round" />
            </svg>
            <span>
              Prod<b>Lens</b>
            </span>
            <span className="version">v2.0</span>
          </div>

          <nav className="tabs" aria-label="Sections">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`tab ${state.view === t.id ? "tab--active" : ""}`}
                onClick={() => setView(t.id)}
                aria-current={state.view === t.id ? "page" : undefined}
              >
                {t.label}
              </button>
            ))}
          </nav>

          <span className={`mode-chip ${live ? "mode-chip--live" : "mode-chip--demo"}`}>
            <span className="mode-dot" />
            {live ? "LIVE · OPENAI" : "DEMO MODE"}
          </span>
        </div>
      </header>
      <main className="container" style={{ paddingBlock: "1.75rem 3rem" }}>
        {children}
      </main>
    </>
  );
}
