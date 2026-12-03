import { useEffect, useState } from "react";
import { InstallHint } from "./components/InstallHint";
import { RingEditor } from "./components/RingEditor";
import { RingRow } from "./components/RingRow";
import { RingStack } from "./components/RingStack";
import { SyncPanel } from "./components/SyncPanel";
import { WeekStrip } from "./components/WeekStrip";
import { store, useAppState } from "./store";
import { startSync } from "./sync";
import { currentTotal, streak } from "./time";

const REPO_URL = "https://github.com/HarshikaSantoshi/life-rings";

export default function App() {
  const state = useAppState();
  const [now, setNow] = useState(() => Date.now());
  // First visit starts in the editor and stays there until you tap Done.
  const [editing, setEditing] = useState(() => store.activeRings().length === 0);

  // Keep "today" correct past midnight, and refresh the moment you log something.
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => setNow(Date.now()), [state.logs]);
  useEffect(() => startSync(), []);

  // Joining from a new device: once the synced rings arrive, leave the first-run editor.
  const [autoEditing, setAutoEditing] = useState(editing);
  useEffect(() => {
    if (autoEditing && state.syncCode && store.activeRings().length > 0) {
      setEditing(false);
      setAutoEditing(false);
    }
  }, [autoEditing, state.syncCode, state.rings]);

  const rings = store.activeRings();
  const totals = rings.map((r) => currentTotal(r, state.logs, now));
  const closed = rings.filter((r, i) => totals[i] >= r.target).length;
  const today = new Date(now).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
  const showEditor = editing || rings.length === 0;

  return (
    <main className="app">
      <header className="top">
        <h1>
          <span className="date">{today}</span>
        </h1>
        {rings.length > 0 && !showEditor && (
          <button type="button" className="quiet" onClick={() => setEditing(true)}>
            Edit rings
          </button>
        )}
      </header>

      {rings.length > 0 && (
        <div className="hero">
          <RingStack
            size={248}
            stroke={22}
            gap={4}
            title={`${closed} of ${rings.length} rings closed`}
            rings={rings.map((r, i) => ({ id: r.id, color: r.color, label: r.name, progress: totals[i] / r.target }))}
          />
          <p className="closed-count">
            {closed === rings.length ? "All rings closed" : `${closed} of ${rings.length} closed`}
          </p>
        </div>
      )}

      {showEditor ? (
        <RingEditor rings={rings} onDone={rings.length > 0 ? () => setEditing(false) : undefined} />
      ) : (
        <ul className="rows">
          {rings.map((ring, i) => (
            <RingRow
              key={ring.id}
              ring={ring}
              total={totals[i]}
              streak={streak(ring, state.logs, now)}
              canUndo={store.canUndo(ring)}
            />
          ))}
        </ul>
      )}

      {rings.length > 0 && !showEditor && <WeekStrip rings={rings} logs={state.logs} now={now} />}

      <SyncPanel state={state} />
      <InstallHint />

      <footer className="foot">
        Life Rings saves everything on this device. Sync runs on Convex. <a href={REPO_URL}>Source on GitHub</a>.
      </footer>
    </main>
  );
}
