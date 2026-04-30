import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  notes: defineTable({
    userId: v.string(),
    title: v.string(),
    content: v.string(),
    summary: v.optional(v.string()),
  }).index("by_userId", ["userId"]),
  runnerProfiles: defineTable({
    userId: v.string(),
    onboardingCompletedAt: v.optional(v.number()),
    goalMarathonDate: v.optional(v.string()),
    currentWeeklyMileage: v.optional(v.number()),
    bestRecentRaceDistanceKm: v.optional(v.number()),
    bestRecentRaceTimeSeconds: v.optional(v.number()),
  }).index("by_userId", ["userId"]),
  stravaActivities: defineTable({
    userId: v.string(),
    stravaActivityId: v.string(),
    name: v.string(),
    startDate: v.string(),
    distanceMeters: v.number(),
    movingTimeSeconds: v.number(),
    averagePaceSecondsPerKm: v.number(),
  })
    .index("by_userId", ["userId"])
    .index("by_userId_startDate", ["userId", "startDate"])
    .index("by_userId_stravaActivityId", ["userId", "stravaActivityId"]),
  activitySyncState: defineTable({
    userId: v.string(),
    lastSyncAt: v.number(),
    syncMode: v.union(v.literal("initial_56_days"), v.literal("full_history")),
    status: v.union(v.literal("idle"), v.literal("running"), v.literal("error")),
    errorMessage: v.optional(v.string()),
  }).index("by_userId", ["userId"]),
});
