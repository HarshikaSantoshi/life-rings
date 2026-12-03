import { useSyncExternalStore } from "react";
import { COLORS, MAX_RINGS, uid, type Log, type Ring, type RingInput } from "./model";
import { periodStart } from "./time";

export type SyncStatus = "off" | "connecting" | "synced" | "offline" | "error";

type Persisted = {
  version: 1;
  rings: Ring[];
  logs: Log[];
  syncCode: string | null;
  pendingRings: string[]; // changed here, not yet sent to sync
  pendingLogs: string[];
};

export type State = Persisted & { syncStatus: SyncStatus; syncError: string };

const KEY = "life-rings:v1";
const KEEP_LOGS_DAYS = 400;

function load(): Persisted {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Persisted;
      if (parsed.version === 1) return parsed;
    }
  } catch {
    // storage unavailable or corrupted: start fresh
  }
  return { version: 1, rings: [], logs: [], syncCode: null, pendingRings: [], pendingLogs: [] };
}

let state: State = { ...load(), syncStatus: "off", syncError: "" };
const listeners = new Set<() => void>();

function persist() {
  const { syncStatus: _s, syncError: _e, ...rest } = state;
  try {
    localStorage.setItem(KEY, JSON.stringify(rest));
  } catch {
    // full or unavailable storage; the in-memory state still works this session
  }
}

function set(next: Partial<State>, save = true) {
  state = { ...state, ...next };
  if (save) persist();
  listeners.forEach((l) => l());
}

const addTo = (list: string[], id: string) => (list.includes(id) ? list : [...list, id]);

export const store = {
  get: () => state,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  activeRings(): Ring[] {
    return state.rings.filter((r) => !r.archived).sort((a, b) => a.order - b.order);
  },

  addRing(input: RingInput) {
    const active = store.activeRings();
    if (active.length >= MAX_RINGS) return;
    const used = new Set(active.map((r) => r.color));
    const ring: Ring = {
      id: uid(),
      name: input.name.trim(),
      unit: input.unit.trim(),
      target: input.target,
      period: input.period,
      color: COLORS.find((c) => !used.has(c)) ?? COLORS[0],
      order: Math.max(0, ...state.rings.map((r) => r.order)) + 1,
      archived: false,
      updatedAt: Date.now(),
    };
    set({ rings: [...state.rings, ring], pendingRings: addTo(state.pendingRings, ring.id) });
  },

  updateRing(id: string, input: RingInput) {
    set({
      rings: state.rings.map((r) =>
        r.id === id
          ? { ...r, name: input.name.trim(), unit: input.unit.trim(), target: input.target, period: input.period, updatedAt: Date.now() }
          : r,
      ),
      pendingRings: addTo(state.pendingRings, id),
    });
  },

  removeRing(id: string) {
    set({
      rings: state.rings.map((r) => (r.id === id ? { ...r, archived: true, updatedAt: Date.now() } : r)),
      pendingRings: addTo(state.pendingRings, id),
    });
  },

  log(ringId: string, amount: number) {
    if (!Number.isFinite(amount) || amount === 0) return;
    const now = Date.now();
    const log: Log = { id: uid(), ringId, amount, at: now, deleted: false, updatedAt: now };
    const cutoff = now - KEEP_LOGS_DAYS * 86_400_000;
    set({
      logs: [...state.logs.filter((l) => l.at >= cutoff), log],
      pendingLogs: addTo(state.pendingLogs, log.id),
    });
  },

  /** Undo the most recent log for this ring in its current day or week. */
  undo(ring: Ring) {
    const start = periodStart(ring.period, Date.now());
    // Newest first; for logs with the same timestamp, the one added last wins.
    const candidates = state.logs.filter((l) => l.ringId === ring.id && !l.deleted && l.at >= start);
    const last = candidates.reduce<(typeof candidates)[number] | undefined>(
      (latest, l) => (!latest || l.at >= latest.at ? l : latest),
      undefined,
    );
    if (!last) return;
    set({
      logs: state.logs.map((l) => (l.id === last.id ? { ...l, deleted: true, updatedAt: Date.now() } : l)),
      pendingLogs: addTo(state.pendingLogs, last.id),
    });
  },

  canUndo(ring: Ring): boolean {
    const start = periodStart(ring.period, Date.now());
    return state.logs.some((l) => l.ringId === ring.id && !l.deleted && l.at >= start);
  },

  // ---- sync support ----

  /** Newer copy wins, item by item. Remote changes are never re-queued for sending. */
  mergeRemote(remote: { rings: Ring[]; logs: Log[] }) {
    const rings = new Map(state.rings.map((r) => [r.id, r]));
    let changed = false;
    for (const r of remote.rings) {
      const local = rings.get(r.id);
      if (!local || r.updatedAt > local.updatedAt) {
        rings.set(r.id, r);
        changed = true;
      }
    }
    const logs = new Map(state.logs.map((l) => [l.id, l]));
    for (const l of remote.logs) {
      const local = logs.get(l.id);
      if (!local || l.updatedAt > local.updatedAt) {
        logs.set(l.id, l);
        changed = true;
      }
    }
    if (changed) set({ rings: [...rings.values()], logs: [...logs.values()] });
  },

  pendingItems(maxLogs: number) {
    const ringIds = new Set(state.pendingRings);
    const logIds = new Set(state.pendingLogs);
    return {
      rings: state.rings.filter((r) => ringIds.has(r.id)),
      logs: state.logs.filter((l) => logIds.has(l.id)).slice(0, maxLogs),
    };
  },

  /** Drop sent items from the queue, unless they changed again while sending. */
  markSent(rings: Ring[], logs: Log[]) {
    const sentRings = new Map(rings.map((r) => [r.id, r.updatedAt]));
    const sentLogs = new Map(logs.map((l) => [l.id, l.updatedAt]));
    const current = (id: string, list: { id: string; updatedAt: number }[]) => list.find((x) => x.id === id)?.updatedAt;
    set({
      pendingRings: state.pendingRings.filter((id) => sentRings.get(id) !== current(id, state.rings)),
      pendingLogs: state.pendingLogs.filter((id) => sentLogs.get(id) !== current(id, state.logs)),
    });
  },

  queueEverything() {
    set({ pendingRings: state.rings.map((r) => r.id), pendingLogs: state.logs.map((l) => l.id) });
  },

  setSyncCode(code: string | null) {
    set({ syncCode: code, syncStatus: code ? "connecting" : "off", syncError: "" });
  },

  /** Joining another device's rings: this device's own rings are replaced, not mixed in. */
  clearForJoin(code: string) {
    set({ rings: [], logs: [], pendingRings: [], pendingLogs: [], syncCode: code, syncStatus: "connecting", syncError: "" });
  },

  setSyncStatus(syncStatus: SyncStatus, syncError = "") {
    set({ syncStatus, syncError }, false);
  },
};

export function useAppState(): State {
  return useSyncExternalStore(store.subscribe, store.get);
}
