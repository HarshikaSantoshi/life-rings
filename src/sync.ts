import { ConvexClient } from "convex/browser";
import { anyApi } from "convex/server";
import type { Log, Ring } from "./model";
import { store } from "./store";
import { DAY_MS } from "./time";

/**
 * Optional sync through Convex. Everything is saved on the device first, so the
 * app works offline; when a sync code is set, changes are sent to Convex and a
 * live subscription pulls in changes made on other devices.
 */

const url = import.meta.env.VITE_CONVEX_URL as string | undefined;
export const syncAvailable = Boolean(url);

const PULL_DAYS = 70;
const MAX_LOGS_PER_PUSH = 200;

let client: ConvexClient | null = null;
let unsubscribe: (() => void) | null = null;
let pushTimer: ReturnType<typeof setTimeout> | undefined;
let pushing = false;

function getClient(): ConvexClient | null {
  if (!url) return null;
  client ??= new ConvexClient(url);
  return client;
}

export function newSyncCode(): string {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789"; // no look-alikes (i/l/1, o/0)
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return [...bytes].map((b) => alphabet[b % alphabet.length]).join("");
}

export function normalizeCode(input: string): string {
  return input.toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function formatCode(code: string): string {
  return code.match(/.{1,4}/g)?.join("-") ?? code;
}

function subscribe(code: string) {
  const c = getClient();
  if (!c) return;
  unsubscribe?.();
  const since = Date.now() - PULL_DAYS * DAY_MS;
  const sub = c.onUpdate(
    anyApi.sync.pull,
    { code, since },
    (data: { rings: Ring[]; logs: Log[] } | null) => {
      if (!data) {
        store.setSyncStatus("error", "This sync code isn't recognized anymore.");
        return;
      }
      store.mergeRemote(data);
      if (!store.get().pendingRings.length && !store.get().pendingLogs.length) store.setSyncStatus("synced");
    },
    () => store.setSyncStatus("offline"),
  );
  unsubscribe = () => sub();
}

export function schedulePush(delay = 800) {
  clearTimeout(pushTimer);
  pushTimer = setTimeout(pushNow, delay);
}

async function pushNow() {
  const c = getClient();
  const code = store.get().syncCode;
  if (!c || !code || pushing) return;
  const { rings, logs } = store.pendingItems(MAX_LOGS_PER_PUSH);
  if (!rings.length && !logs.length) {
    store.setSyncStatus("synced");
    return;
  }
  pushing = true;
  try {
    await c.mutation(anyApi.sync.push, { code, rings, logs });
    store.markSent(rings, logs);
    const left = store.get();
    if (left.pendingRings.length || left.pendingLogs.length) schedulePush(300);
    else store.setSyncStatus("synced");
  } catch {
    store.setSyncStatus(navigator.onLine ? "error" : "offline", navigator.onLine ? "Couldn't sync. Retrying shortly." : "");
    schedulePush(15_000);
  } finally {
    pushing = false;
  }
}

export function startSync() {
  const code = store.get().syncCode;
  if (!code || !getClient()) return;
  store.setSyncStatus(navigator.onLine ? "connecting" : "offline");
  subscribe(code);
  schedulePush(0);
}

export async function turnOnSync(): Promise<string> {
  const c = getClient();
  if (!c) throw new Error("Sync isn't set up on this site.");
  const code = newSyncCode();
  await c.mutation(anyApi.sync.claim, { code });
  store.setSyncCode(code);
  store.queueEverything();
  startSync();
  return code;
}

export async function joinSync(input: string): Promise<void> {
  const c = getClient();
  if (!c) throw new Error("Sync isn't set up on this site.");
  const code = normalizeCode(input);
  if (code.length < 12) throw new Error("That code is too short. Check it and try again.");
  const exists = await c.query(anyApi.sync.exists, { code });
  if (!exists) throw new Error("No rings use that code. Check it and try again.");
  store.clearForJoin(code);
  startSync();
}

export function stopSync() {
  unsubscribe?.();
  unsubscribe = null;
  clearTimeout(pushTimer);
  store.setSyncCode(null);
}

// Send changes as they happen, and catch up when the connection returns.
let lastPending = "";
store.subscribe(() => {
  const s = store.get();
  const key = `${s.pendingRings.length}:${s.pendingLogs.length}:${s.syncCode}`;
  if (s.syncCode && key !== lastPending && (s.pendingRings.length || s.pendingLogs.length)) schedulePush();
  lastPending = key;
});

if (typeof window !== "undefined") {
  window.addEventListener("online", () => store.get().syncCode && startSync());
  window.addEventListener("offline", () => store.get().syncCode && store.setSyncStatus("offline"));
}
