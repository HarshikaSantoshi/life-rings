import type { Log, Ring } from "../model";
import { lastNDays, nextPeriodStart, totalBetween } from "../time";
import { RingStack } from "./RingStack";

/** The last seven days, for daily rings. */
export function WeekStrip({ rings, logs, now }: { rings: Ring[]; logs: Log[]; now: number }) {
  const daily = rings.filter((r) => r.period === "day");
  if (daily.length === 0) return null;
  const days = lastNDays(7, now);

  return (
    <section className="week" aria-label="Last seven days">
      <h2>Last 7 days</h2>
      <ol>
        {days.map((day) => {
          const end = nextPeriodStart("day", day);
          const label = new Date(day).toLocaleDateString(undefined, { weekday: "short" });
          const closed = daily.filter((r) => totalBetween(logs, r.id, day, end) >= r.target).length;
          return (
            <li key={day}>
              <RingStack
                size={38}
                stroke={4}
                gap={1.5}
                title={`${label}: ${closed} of ${daily.length} closed`}
                rings={daily.map((r) => ({
                  id: r.id,
                  color: r.color,
                  label: r.name,
                  progress: totalBetween(logs, r.id, day, end) / r.target,
                }))}
              />
              <span>{label}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
