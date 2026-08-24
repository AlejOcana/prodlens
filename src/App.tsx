import { AppProvider, useApp } from "./core/store";
import { Shell } from "./components/Shell";
import { AnalyzerView } from "./components/AnalyzerView";
import { InsightsView } from "./components/InsightsView";
import { SettingsView } from "./components/SettingsView";
import "./styles/global.css";
import "./app.css";

function Views() {
  const { state } = useApp();
  if (state.view === "insights") return <InsightsView />;
  if (state.view === "settings") return <SettingsView />;
  return <AnalyzerView />;
}

export default function App() {
  return (
    <AppProvider>
      <Shell>
        <Views />
      </Shell>
    </AppProvider>
  );
}
