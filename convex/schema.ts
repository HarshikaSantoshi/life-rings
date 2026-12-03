import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  // One space per sync code. Devices that share a code share rings and logs.
  spaces: defineTable({
    code: v.string(),
    createdAt: v.number(),
  }).index("by_code", ["code"]),

  rings: defineTable({
    spaceCode: v.string(),
    id: v.string(),
    name: v.string(),
    unit: v.string(),
    target: v.number(),
    period: v.union(v.literal("day"), v.literal("week")),
    color: v.string(),
    order: v.number(),
    archived: v.boolean(),
    updatedAt: v.number(),
  })
    .index("by_space", ["spaceCode"])
    .index("by_space_ring", ["spaceCode", "id"]),

  logs: defineTable({
    spaceCode: v.string(),
    id: v.string(),
    ringId: v.string(),
    amount: v.number(),
    at: v.number(),
    deleted: v.boolean(),
    updatedAt: v.number(),
  })
    .index("by_space_log", ["spaceCode", "id"])
    .index("by_space_at", ["spaceCode", "at"]),
});
