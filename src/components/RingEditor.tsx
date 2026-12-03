import { useState } from "react";
import { MAX_RINGS, SUGGESTIONS, unitFor, validateRing, type Period, type Ring, type RingInput } from "../model";
import { store } from "../store";

const empty: RingInput = { name: "", unit: "", target: 1, period: "day" };

function RingForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial: RingInput;
  submitLabel: string;
  onSubmit: (input: RingInput) => void;
  onCancel?: () => void;
}) {
  const [name, setName] = useState(initial.name);
  const [unit, setUnit] = useState(initial.unit);
  const [target, setTarget] = useState(String(initial.target));
  const [period, setPeriod] = useState<Period>(initial.period);
  const [error, setError] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const input = { name, unit, target: Number(target), period };
    const problem = validateRing(input);
    if (problem) {
      setError(problem);
      return;
    }
    onSubmit(input);
  }

  return (
    <form className="ring-form" onSubmit={submit}>
      <label>
        Name
        <input value={name} maxLength={40} placeholder="Reading" onChange={(e) => setName(e.target.value)} />
      </label>
      <div className="goal-line">
        <label>
          Goal
          <input type="number" inputMode="decimal" min="0" step="any" value={target} onChange={(e) => setTarget(e.target.value)} />
        </label>
        <label>
          Unit
          <input value={unit} maxLength={20} placeholder="pages" onChange={(e) => setUnit(e.target.value)} />
        </label>
        <label>
          Every
          <select value={period} onChange={(e) => setPeriod(e.target.value as Period)}>
            <option value="day">day</option>
            <option value="week">week</option>
          </select>
        </label>
      </div>
      {error && <p className="form-error">{error}</p>}
      <div className="form-actions">
        <button type="submit" className="primary">
          {submitLabel}
        </button>
        {onCancel && (
          <button type="button" className="quiet" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

export function RingEditor({ rings, onDone }: { rings: Ring[]; onDone?: () => void }) {
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<RingInput | null>(null);
  const full = rings.length >= MAX_RINGS;
  const usedNames = new Set(rings.map((r) => r.name.toLowerCase()));

  return (
    <section className="editor" aria-label="Your rings">
      {rings.length > 0 && (
        <ul className="edit-list">
          {rings.map((ring) =>
            editing === ring.id ? (
              <li key={ring.id}>
                <RingForm
                  initial={ring}
                  submitLabel="Save ring"
                  onSubmit={(input) => {
                    store.updateRing(ring.id, input);
                    setEditing(null);
                  }}
                  onCancel={() => setEditing(null)}
                />
              </li>
            ) : (
              <li key={ring.id} className="edit-item" style={{ "--c": `var(--ring-${ring.color})` } as React.CSSProperties}>
                <span className="swatch" aria-hidden="true" />
                <span className="edit-name">
                  {ring.name}
                  <span className="edit-goal">
                    {ring.target.toLocaleString()} {unitFor(ring.target, ring.unit)} a {ring.period}
                  </span>
                </span>
                <button type="button" className="quiet" onClick={() => setEditing(ring.id)}>
                  Edit
                </button>
                <button type="button" className="quiet danger" onClick={() => store.removeRing(ring.id)}>
                  Remove
                </button>
              </li>
            ),
          )}
        </ul>
      )}

      {!full && (
        <div className="add-ring">
          {rings.length === 0 && (
            <p className="intro">
              Rings for the goals you actually have. Pick one to start, change the numbers to fit you, or make your own.
            </p>
          )}
          <h2>{rings.length === 0 ? "Pick up to four things to close" : "Add a ring"}</h2>
          {draft ? (
            <RingForm
              key={draft.name + draft.unit}
              initial={draft}
              submitLabel="Add ring"
              onSubmit={(input) => {
                store.addRing(input);
                setDraft(null);
              }}
              onCancel={() => setDraft(null)}
            />
          ) : (
            <>
              <div className="suggestions">
                {SUGGESTIONS.filter((s) => !usedNames.has(s.name.toLowerCase())).map((s) => (
                  <button key={s.name} type="button" className="chip" onClick={() => setDraft(s)}>
                    {s.name}
                    <span>
                      {s.target.toLocaleString()} {unitFor(s.target, s.unit)} a {s.period}
                    </span>
                  </button>
                ))}
              </div>
              <button type="button" className="quiet" onClick={() => setDraft(empty)}>
                Make your own
              </button>
            </>
          )}
        </div>
      )}

      {onDone && rings.length > 0 && (
        <button type="button" className="primary done" onClick={onDone}>
          Done
        </button>
      )}
    </section>
  );
}
