import { useEffect, useState } from "react";
import { useApp } from "../core/store";
import { PROVIDERS } from "../core/types";

const TABS = [
  { id: "analyze", label: "Analyze" },
  { id: "insights", label: "Insights" },
  { id: "settings", label: "Settings" },
] as const;

const LS_THEME = "prodlens.theme";

function ThemeToggle() {
  const [theme, setTheme] = useState<"dark" | "light">(() =>
    document.documentElement.dataset.theme === "light" ? "light" : "dark",
  );

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(LS_THEME, theme);
    } catch {
      /* private mode */
    }
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", theme === "light" ? "#f7f8fc" : "#0b0d14");
  }, [theme]);

  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
      aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
      title={theme === "dark" ? "Light mode" : "Dark mode"}
    >
      {theme === "dark" ? (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="4.5" />
          <path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M19.1 4.9l-1.8 1.8M6.7 17.3l-1.8 1.8" />
        </svg>
      ) : (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
        </svg>
      )}
    </button>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const { state, setView } = useApp();
  const { provider, apiKey } = state.settings;
  const hasKey = apiKey.trim().length > 0;
  const live = !PROVIDERS[provider].needsKey || hasKey;
  const chipLabel = !live
    ? provider === "openai"
      ? "DEMO MODE"
      : "ZEN · NO KEY"
    : provider === "opencode-zen"
      ? "LIVE · ZEN"
      : "LIVE · OPENAI";

  return (
    <>
      <div className="app-bg" aria-hidden="true" />
      <header className="topbar">
        <div className="container topbar-inner">
          <div className="logo">
            <svg className="logo-mark" viewBox="0 0 64 64" aria-hidden="true">
              <circle cx="26" cy="32" r="13" fill="none" stroke="var(--ai)" strokeWidth="5" />
              <circle cx="26" cy="32" r="5" fill="var(--ai-soft)" />
              <path d="M36 42 L50 54" stroke="var(--data)" strokeWidth="5" strokeLinecap="round" />
            </svg>
            <span>
              Prod<b>Lens</b>
            </span>
            <span className="version">v2.0</span>
          </div>

          <div className="topbar-right">
            <span className={`mode-chip ${live ? "mode-chip--live" : "mode-chip--demo"}`}>
              <span className="mode-dot" />
              {chipLabel}
            </span>
            <ThemeToggle />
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
        </div>
      </header>
      <main className="container" style={{ paddingBlock: "1.75rem 3rem" }}>
        {children}
      </main>
    </>
  );
}
