import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { getUserId } from "./notes";

const MARATHON_DISTANCE_KM = 42.195;
const NINE_WEEKS_MS = 9 * 7 * 24 * 60 * 60 * 1000;
const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;

const toKm = (m: number) => m / 1000;
const tandaPredictionFromEffort = (distanceKm: number, timeSeconds: number) =>
  timeSeconds * Math.pow(MARATHON_DISTANCE_KM / distanceKm, 1.06);

export const upsertOnboarding = mutation({
  args: {
    goalMarathonDate: v.optional(v.string()),
    currentWeeklyMileage: v.optional(v.number()),
    bestRecentRaceDistanceKm: v.optional(v.number()),
    bestRecentRaceTimeSeconds: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const userId = await getUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const existing = await ctx.db
      .query("runnerProfiles")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, { ...args, onboardingCompletedAt: Date.now() });
      return existing._id;
    }

    return await ctx.db.insert("runnerProfiles", {
      userId,
      ...args,
      onboardingCompletedAt: Date.now(),
    });
  },
});

export const saveStravaActivities = mutation({
  args: {
    activities: v.array(
      v.object({
        stravaActivityId: v.string(),
        name: v.string(),
        startDate: v.string(),
        distanceMeters: v.number(),
        movingTimeSeconds: v.number(),
      }),
    ),
    syncMode: v.union(v.literal("initial_56_days"), v.literal("full_history")),
  },
  handler: async (ctx, { activities, syncMode }) => {
    const userId = await getUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    for (const activity of activities) {
      const existing = await ctx.db
        .query("stravaActivities")
        .withIndex("by_userId_stravaActivityId", (q) =>
          q.eq("userId", userId).eq("stravaActivityId", activity.stravaActivityId),
        )
        .first();

      const averagePaceSecondsPerKm = activity.movingTimeSeconds / toKm(activity.distanceMeters);

      if (existing) {
        await ctx.db.patch(existing._id, { ...activity, averagePaceSecondsPerKm });
      } else {
        await ctx.db.insert("stravaActivities", {
          userId,
          ...activity,
          averagePaceSecondsPerKm,
        });
      }
    }

    const syncState = await ctx.db
      .query("activitySyncState")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .first();

    if (syncState) {
      await ctx.db.patch(syncState._id, { status: "idle", syncMode, lastSyncAt: Date.now(), errorMessage: undefined });
    } else {
      await ctx.db.insert("activitySyncState", { userId, status: "idle", syncMode, lastSyncAt: Date.now() });
    }

    return { saved: activities.length };
  },
});

export const dashboard = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getUserId(ctx);
    if (!userId) return null;

    const activities = await ctx.db
      .query("stravaActivities")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .collect();

    const now = Date.now();
    const startBoundary = now - NINE_WEEKS_MS;
    const weeklyTotals = Array.from({ length: 9 }).map((_, idx) => {
      const from = startBoundary + idx * ONE_WEEK_MS;
      const to = from + ONE_WEEK_MS;
      const weekActivities = activities.filter((a) => {
        const t = new Date(a.startDate).getTime();
        return t >= from && t < to;
      });
      const distanceKm = weekActivities.reduce((acc, a) => acc + toKm(a.distanceMeters), 0);
      const movingTimeSeconds = weekActivities.reduce((acc, a) => acc + a.movingTimeSeconds, 0);
      return {
        weekStart: new Date(from).toISOString(),
        distanceKm,
        averagePaceSecondsPerKm: distanceKm > 0 ? movingTimeSeconds / distanceKm : 0,
      };
    });

    const closestMarathonLike = activities
      .filter((a) => Math.abs(toKm(a.distanceMeters) - MARATHON_DISTANCE_KM) / MARATHON_DISTANCE_KM <= 0.01)
      .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());

    const latestEffort = activities
      .slice()
      .sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime())[0];

    const todayPredictionSeconds = latestEffort
      ? tandaPredictionFromEffort(toKm(latestEffort.distanceMeters), latestEffort.movingTimeSeconds)
      : null;

    const historicalPrediction = closestMarathonLike.map((a) => ({
      atDate: a.startDate,
      predictionSeconds: tandaPredictionFromEffort(toKm(a.distanceMeters), a.movingTimeSeconds),
    }));

    return { weeklyTotals, todayPredictionSeconds, historicalPrediction, totalActivities: activities.length };
  },
});
