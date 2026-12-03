import { mutation, query } from "./_generated/server";
import { ConvexError, v } from "convex/values";

/**
 * The sync code is the only key to a space, so it's long and random (16
 * characters from a 31-letter alphabet). Anyone with the code can read and
 * change that space's rings, which is why the app tells people to share it
 * only with their own devices.
 */

const CODE = /^[a-z0-9]{12,32}$/;
const DAY_MS = 86_400_000;
const MAX_RINGS_PER_SPACE = 24; // archived rings count too
const MAX_LOGS_PER_PUSH = 200;

const ringArg = v.object({
  id: v.string(),
  name: v.string(),
  unit: v.string(),
  target: v.number(),
  period: v.union(v.literal("day"), v.literal("week")),
  color: v.string(),
  order: v.number(),
  archived: v.boolean(),
  updatedAt: v.number(),
});

const logArg = v.object({
  id: v.string(),
  ringId: v.string(),
  amount: v.number(),
  at: v.number(),
  deleted: v.boolean(),
  updatedAt: v.number(),
});

function checkCode(code: string) {
  if (!CODE.test(code)) throw new ConvexError("Invalid sync code.");
}

export const claim = mutation({
  args: { code: v.string() },
  handler: async (ctx, { code }) => {
    checkCode(code);
    const existing = await ctx.db
      .query("spaces")
      .withIndex("by_code", (q) => q.eq("code", code))
      .unique();
    if (!existing) await ctx.db.insert("spaces", { code, createdAt: Date.now() });
    return true;
  },
});

export const exists = query({
  args: { code: v.string() },
  handler: async (ctx, { code }) => {
    if (!CODE.test(code)) return false;
    const space = await ctx.db
      .query("spaces")
      .withIndex("by_code", (q) => q.eq("code", code))
      .unique();
    return space !== null;
  },
});

export const push = mutation({
  args: { code: v.string(), rings: v.array(ringArg), logs: v.array(logArg) },
  handler: async (ctx, { code, rings, logs }) => {
    checkCode(code);
    const space = await ctx.db
      .query("spaces")
      .withIndex("by_code", (q) => q.eq("code", code))
      .unique();
    if (!space) throw new ConvexError("Unknown sync code.");
    if (rings.length > MAX_RINGS_PER_SPACE || logs.length > MAX_LOGS_PER_PUSH) {
      throw new ConvexError("Too many changes in one sync.");
    }

    const now = Date.now();
    for (const ring of rings) {
      if (ring.id.length > 64 || ring.name.length > 40 || ring.unit.length > 20 || ring.color.length > 20) continue;
      if (!(ring.target > 0 && ring.target <= 1_000_000)) continue;
      const existing = await ctx.db
        .query("rings")
        .withIndex("by_space_ring", (q) => q.eq("spaceCode", code).eq("id", ring.id))
        .unique();
      if (!existing) {
        const count = (await ctx.db.query("rings").withIndex("by_space", (q) => q.eq("spaceCode", code)).collect()).length;
        if (count >= MAX_RINGS_PER_SPACE) continue;
        await ctx.db.insert("rings", { spaceCode: code, ...ring });
      } else if (ring.updatedAt > existing.updatedAt) {
        await ctx.db.patch(existing._id, { ...ring });
      }
    }

    for (const log of logs) {
      if (log.id.length > 64 || log.ringId.length > 64) continue;
      if (!(Math.abs(log.amount) <= 1_000_000)) continue;
      if (log.at < now - 400 * DAY_MS || log.at > now + DAY_MS) continue;
      const existing = await ctx.db
        .query("logs")
        .withIndex("by_space_log", (q) => q.eq("spaceCode", code).eq("id", log.id))
        .unique();
      if (!existing) await ctx.db.insert("logs", { spaceCode: code, ...log });
      else if (log.updatedAt > existing.updatedAt) await ctx.db.patch(existing._id, { ...log });
    }
    return true;
  },
});

export const pull = query({
  args: { code: v.string(), since: v.number() },
  handler: async (ctx, { code, since }) => {
    if (!CODE.test(code)) return null;
    const space = await ctx.db
      .query("spaces")
      .withIndex("by_code", (q) => q.eq("code", code))
      .unique();
    if (!space) return null;

    const rings = await ctx.db.query("rings").withIndex("by_space", (q) => q.eq("spaceCode", code)).collect();
    const logs = await ctx.db
      .query("logs")
      .withIndex("by_space_at", (q) => q.eq("spaceCode", code).gte("at", since))
      .take(5000);

    return {
      rings: rings.map(({ _id, _creationTime, spaceCode, ...ring }) => ring),
      logs: logs.map(({ _id, _creationTime, spaceCode, ...log }) => log),
    };
  },
});
