import { useState } from "react";
import { formatAmount, stepFor, unitFor, type Ring } from "../model";
import { store } from "../store";
import { RingStack } from "./RingStack";

type Props = { ring: Ring; total: number; streak: number; canUndo: boolean };

export function RingRow({ ring, total, streak, canUndo }: Props) {
  const [custom, setCustom] = useState(false);
  const [amount, setAmount] = useState("");
  const step = stepFor(ring.target);
  const progress = total / ring.target;
  const closed = progress >= 1;
  const when = ring.period === "day" ? "today" : "this week";
  const streakUnit = ring.period === "day" ? "day" : "week";

  function logCustom(e: React.FormEvent) {
    e.preventDefault();
    const n = Number(amount);
    if (!Number.isFinite(n) || n === 0) return;
    store.log(ring.id, n);
    setAmount("");
    setCustom(false);
  }

  return (
    <li className="ring-row" style={{ "--c": `var(--ring-${ring.color})` } as React.CSSProperties}>
      <RingStack
        rings={[{ id: ring.id, color: ring.color, progress, label: ring.name }]}
        size={44}
        stroke={7}
        gap={0}
      />
      <div className="ring-body">
        <div className="ring-head">
          <h2>{ring.name}</h2>
          <p className="ring-total">
            <strong>{formatAmount(total)}</strong> / {formatAmount(ring.target)} {unitFor(ring.target, ring.unit)} {when}
          </p>
        </div>
        <p className="ring-meta">
          {closed ? "Closed" : `${formatAmount(Math.max(ring.target - total, 0))} to go`}
          {streak > 1 && `, ${streak}-${streakUnit} streak`}
        </p>

        {custom ? (
          <form className="ring-actions" onSubmit={logCustom}>
            <label className="sr-only" htmlFor={`amount-${ring.id}`}>
              Amount of {ring.unit} to log
            </label>
            <input
              id={`amount-${ring.id}`}
              type="number"
              inputMode="decimal"
              step="any"
              autoFocus
              placeholder={ring.unit || "amount"}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
            <button type="submit" className="log">
              Log
            </button>
            <button type="button" className="quiet" onClick={() => setCustom(false)}>
              Cancel
            </button>
          </form>
        ) : (
          <div className="ring-actions">
            <button type="button" className="log" onClick={() => store.log(ring.id, 1)}>
              +1
            </button>
            {step > 1 && (
              <button type="button" className="log" onClick={() => store.log(ring.id, step)}>
                +{formatAmount(step)}
              </button>
            )}
            <button type="button" className="quiet" onClick={() => setCustom(true)}>
              Other amount
            </button>
            {canUndo && (
              <button type="button" className="quiet" onClick={() => store.undo(ring)}>
                Undo
              </button>
            )}
          </div>
        )}
      </div>
    </li>
  );
}
