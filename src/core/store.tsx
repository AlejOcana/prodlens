/** App store: settings, input, current run, history — with localStorage persistence. */
import { createContext, useContext, useEffect, useMemo, useReducer, useRef } from "react";
import type { ReactNode } from "react";
import { runAnalysis } from "./pipeline";
import type { AnalysisRun, AnalyzedItem, RunMetrics, RunPhase, Settings } from "./types";
export type View = "analyze" | "insights" | "settings";

export interface HistoryEntry {
  id: string;
  createdAt: string;
  model: string;
  mode: "live" | "demo";
  itemCount: number;
  costUsd: number;
  durationMs: number;
  degraded: number;
  topPainPoint?: string;
}

interface State {
  view: View;
  settings: Settings;
  input: string;
  run: AnalysisRun | null;
  history: HistoryEntry[];
  error: string | null;
}

type Action =
  | { type: "SET_VIEW"; view: View }
  | { type: "SET_SETTINGS"; settings: Settings }
  | { type: "SET_INPUT"; input: string }
  | { type: "RUN_START"; run: AnalysisRun }
  | { type: "RUN_ITEM"; index: number; update: Partial<AnalyzedItem> }
  | { type: "RUN_PHASE"; phase: RunPhase }
  | { type: "RUN_METRICS"; metrics: RunMetrics }
  | { type: "RUN_COMPLETE"; run: AnalysisRun; entry: HistoryEntry }
  | { type: "RUN_FAIL"; error: string }
  | { type: "HYDRATE"; settings: Settings; run: AnalysisRun | null; history: HistoryEntry[] }
  | { type: "CLEAR_DATA" };

const DEFAULT_SETTINGS: Settings = { provider: "opencode-zen", apiKey: "", model: "big-pickle" };

/** Migrate persisted settings from older versions (adds provider, validates model). */
function normalizeSettings(raw: Partial<Settings> | null | undefined): Settings {
  const provider = raw?.provider === "openai" ? "openai" : "opencode-zen";
  let model = typeof raw?.model === "string" && raw.model ? raw.model : DEFAULT_SETTINGS.model;
  // settings persisted before the Zen provider existed may carry an OpenAI model
  if (provider === "opencode-zen" && /^gpt-/.test(model)) model = DEFAULT_SETTINGS.model;
  const apiKey = typeof raw?.apiKey === "string" ? raw.apiKey : "";
  return { provider, apiKey, model };
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "SET_VIEW":
      return { ...state, view: action.view };
    case "SET_SETTINGS":
      return { ...state, settings: action.settings };
    case "SET_INPUT":
      return { ...state, input: action.input };
    case "RUN_START":
      return { ...state, run: action.run, error: null };
    case "RUN_ITEM": {
      if (!state.run) return state;
      const items = state.run.items.map((it, i) => (i === action.index ? { ...it, ...action.update } : it));
      return { ...state, run: { ...state.run, items } };
    }
    case "RUN_PHASE":
      return state.run ? { ...state, run: { ...state.run, phase: action.phase } } : state;
    case "RUN_METRICS":
      return state.run ? { ...state, run: { ...state.run, metrics: action.metrics } } : state;
    case "RUN_COMPLETE":
      return {
        ...state,
        run: action.run,
        history: [action.entry, ...state.history].slice(0, 8),
      };
    case "RUN_FAIL":
      return {
        ...state,
        error: action.error,
        run: state.run
          ? { ...state.run, status: "failed", phase: "done" }
          : null,
      };
    case "HYDRATE":
      return { ...state, settings: action.settings, run: action.run, history: action.history };
    case "CLEAR_DATA":
      return { ...state, run: null, history: [], input: "", error: null };
    default:
      return state;
  }
}

const LS_SETTINGS = "prodlens.settings.v2";
const LS_RUN = "prodlens.lastrun.v2";
const LS_HISTORY = "prodlens.history.v2";

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function saveJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or unavailable */
  }
}

function toEntry(run: AnalysisRun): HistoryEntry {
  return {
    id: run.id,
    createdAt: run.createdAt,
    model: run.model,
    mode: run.mode,
    itemCount: run.items.length,
    costUsd: run.metrics.estimatedCostUsd,
    durationMs: run.durationMs,
    degraded: run.metrics.degraded,
    topPainPoint: run.insights?.painPoints[0]?.topic,
  };
}

interface AppContextValue {
  state: State;
  setView: (view: View) => void;
  setSettings: (settings: Settings) => void;
  setInput: (input: string) => void;
  startRun: (items: Parameters<typeof runAnalysis>[0]) => Promise<void>;
  cancelRun: () => void;
  clearData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, {
    view: "analyze",
    settings: DEFAULT_SETTINGS,
    input: "",
    run: null,
    history: [],
    error: null,
  });
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    dispatch({
      type: "HYDRATE",
      settings: normalizeSettings(loadJson<Partial<Settings>>(LS_SETTINGS, {})),
      run: loadJson<AnalysisRun | null>(LS_RUN, null),
      history: loadJson<HistoryEntry[]>(LS_HISTORY, []),
    });
  }, []);

  useEffect(() => {
    saveJson(LS_SETTINGS, state.settings);
  }, [state.settings]);

  useEffect(() => {
    if (state.run?.status === "completed") {
      saveJson(LS_RUN, state.run);
      saveJson(LS_HISTORY, state.history);
    }
  }, [state.run, state.history]);

  const value = useMemo<AppContextValue>(
    () => ({
      state,
      setView: (view) => dispatch({ type: "SET_VIEW", view }),
      setSettings: (settings) => dispatch({ type: "SET_SETTINGS", settings }),
      setInput: (input) => dispatch({ type: "SET_INPUT", input }),
      startRun: async (items) => {
        abortRef.current?.abort();
        const controller = new AbortController();
        abortRef.current = controller;
        const id = `run_${Date.now().toString(36)}`;
        const demo = state.settings.provider === "openai" && !state.settings.apiKey;
        dispatch({
          type: "RUN_START",
          run: {
            id,
            createdAt: new Date().toISOString(),
            model: demo ? "heuristic-v2 (demo)" : state.settings.model,
            mode: demo ? "demo" : "live",
            status: "running",
            phase: "items",
            items: items.map((item) => ({ item, status: "queued" as const })),
            metrics: {
              apiCalls: 0,
              cacheHits: 0,
              inputTokens: 0,
              outputTokens: 0,
              totalTokens: 0,
              latencyMs: 0,
              degraded: 0,
              estimatedCostUsd: 0,
            },
            durationMs: 0,
          },
        });
        try {
          const run = await runAnalysis(
            items,
            {
              provider: state.settings.provider,
              model: state.settings.model,
              apiKey: state.settings.apiKey,
              signal: controller.signal,
            },
            {
              onItem: (index, update) => dispatch({ type: "RUN_ITEM", index, update }),
              onPhase: (phase) => dispatch({ type: "RUN_PHASE", phase }),
              onMetrics: (metrics) => dispatch({ type: "RUN_METRICS", metrics }),
            },
          );
          dispatch({ type: "RUN_COMPLETE", run, entry: toEntry(run) });
        } catch (err) {
          if (!(err instanceof DOMException && err.name === "AbortError")) {
            dispatch({ type: "RUN_FAIL", error: err instanceof Error ? err.message : "Unknown error" });
          }
        }
      },
      cancelRun: () => abortRef.current?.abort(),
      clearData: () => {
        abortRef.current?.abort();
        localStorage.removeItem(LS_RUN);
        localStorage.removeItem(LS_HISTORY);
        dispatch({ type: "CLEAR_DATA" });
      },
    }),
    [state],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
