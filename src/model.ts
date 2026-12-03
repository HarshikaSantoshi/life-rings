export type Period = "day" | "week";

export const COLORS = ["magenta", "teal", "gold", "ultramarine"] as const;
export type ColorKey = (typeof COLORS)[number];

export type Ring = {
  id: string;
  name: string;
  unit: string;
  target: number;
  period: Period;
  color: ColorKey;
  order: number;
  archived: boolean;
  updatedAt: number;
};

export type Log = {
  id: string;
  ringId: string;
  amount: number;
  at: number;
  deleted: boolean;
  updatedAt: number;
};

export type RingInput = Pick<Ring, "name" | "unit" | "target" | "period">;

export const MAX_RINGS = 4;

export const SUGGESTIONS: RingInput[] = [
  { name: "Reading", unit: "pages", target: 20, period: "day" },
  { name: "Job applications", unit: "applications", target: 10, period: "week" },
  { name: "Deep work", unit: "hours", target: 3, period: "day" },
  { name: "Water", unit: "glasses", target: 8, period: "day" },
  { name: "Steps", unit: "steps", target: 8000, period: "day" },
  { name: "Coffee chats", unit: "chats", target: 2, period: "week" },
  { name: "Practice", unit: "minutes", target: 30, period: "day" },
  { name: "Posts published", unit: "posts", target: 1, period: "day" },
];

export function uid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

const STEPS = [1, 2, 5, 10, 15, 20, 25, 50, 100, 250, 500, 1000, 2500, 5000];

/** A sensible one-tap amount: roughly a tenth of the goal, rounded to a friendly number. */
export function stepFor(target: number): number {
  const wanted = Math.max(1, target / 10);
  return STEPS.find((s) => s >= wanted) ?? STEPS[STEPS.length - 1];
}

export function formatAmount(n: number): string {
  return Number.isInteger(n) ? n.toLocaleString() : n.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

/** "1 posts" reads wrong, so drop a trailing s for a goal of exactly one. */

/** Match the unit to the number: "1 post", "2 posts", whichever form was typed. */
export function unitFor(amount: number, unit: string): string {
  if (amount === 1) {
    if (/(ss|x|ch|sh)es$/i.test(unit)) return unit.slice(0, -2); // glasses -> glass
    return /[^s]s$/i.test(unit) ? unit.slice(0, -1) : unit; // posts -> post
  }
  // Add an "s" to plain words ("post" -> "posts"), but leave short units like km, kg, ml alone.
  return /^[a-z]{4,}$/i.test(unit) && !/s$/i.test(unit) ? `${unit}s` : unit;
}

export function validateRing(input: RingInput): string | null {
  if (!input.name.trim()) return "Give the ring a name.";
  if (input.name.trim().length > 40) return "Keep the name under 40 characters.";
  if (input.unit.trim().length > 20) return "Keep the unit under 20 characters.";
  if (!Number.isFinite(input.target) || input.target <= 0) return "Set a goal above zero.";
  if (input.target > 1_000_000) return "Set a goal under 1,000,000.";
  return null;
}
