import { useState } from "react";
import type { State } from "../store";
import { formatCode, joinSync, stopSync, syncAvailable, turnOnSync } from "../sync";

const STATUS: Record<State["syncStatus"], string> = {
  off: "",
  connecting: "Connecting",
  synced: "Synced",
  offline: "Offline. Changes are saved here and will sync when you're back online.",
  error: "Couldn't sync.",
};

export function SyncPanel({ state }: { state: State }) {
  const [mode, setMode] = useState<"idle" | "join">("idle");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  if (!syncAvailable) return null;

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await action();
      setMode("idle");
      setCode("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't connect. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  if (state.syncCode) {
    return (
      <section className="sync" aria-label="Sync">
        <h2>Sync</h2>
        <p className="sync-status" data-status={state.syncStatus}>
          {STATUS[state.syncStatus]} {state.syncError}
        </p>
        <p>Enter this code on your other devices to see the same rings there.</p>
        <p className="code">{formatCode(state.syncCode)}</p>
        <div className="form-actions">
          <button
            type="button"
            className="quiet"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(formatCode(state.syncCode!));
                setCopied(true);
              } catch {
                setCopied(false);
              }
            }}
          >
            {copied ? "Copied" : "Copy code"}
          </button>
          <button type="button" className="quiet danger" onClick={stopSync}>
            Stop syncing on this device
          </button>
        </div>
        <p className="fine">Anyone with this code can see and change these rings, so keep it to your own devices.</p>
      </section>
    );
  }

  return (
    <section className="sync" aria-label="Sync">
      <h2>Sync</h2>
      <p>Log on your phone and see it on your laptop. Your rings stay on this device until you turn this on.</p>
      {mode === "join" ? (
        <form
          className="form-actions"
          onSubmit={(e) => {
            e.preventDefault();
            void run(() => joinSync(code));
          }}
        >
          <label className="sr-only" htmlFor="sync-code">
            Sync code
          </label>
          <input
            id="sync-code"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="abcd-efgh-jkmn-pqrs"
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          <button type="submit" className="primary" disabled={busy}>
            {busy ? "Joining" : "Join"}
          </button>
          <button type="button" className="quiet" onClick={() => setMode("idle")}>
            Cancel
          </button>
          <p className="fine">Joining replaces the rings on this device with the synced ones.</p>
        </form>
      ) : (
        <div className="form-actions">
          <button type="button" className="primary" disabled={busy} onClick={() => run(turnOnSync)}>
            {busy ? "Turning on" : "Turn on sync"}
          </button>
          <button type="button" className="quiet" onClick={() => setMode("join")}>
            I have a code
          </button>
        </div>
      )}
      {error && <p className="form-error">{error}</p>}
    </section>
  );
}
