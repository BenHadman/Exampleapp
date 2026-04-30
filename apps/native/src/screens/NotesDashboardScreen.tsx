import React, { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, TextInput } from "react-native";
import { useMutation, useQuery } from "convex/react";
import { api } from "@packages/backend/convex/_generated/api";

const formatDuration = (seconds: number | null) => {
  if (!seconds) return "--";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  return `${h}h ${m}m ${s}s`;
};

export default function NotesDashboardScreen() {
  const [goalMarathonDate, setGoalMarathonDate] = useState("");
  const [weeklyMileage, setWeeklyMileage] = useState("");
  const [raceDistance, setRaceDistance] = useState("");
  const [raceTime, setRaceTime] = useState("");

  const marathonApi = (api as any).marathon;
  const upsertOnboarding = useMutation(marathonApi.upsertOnboarding);
    const saveStravaActivities = useMutation(marathonApi.saveStravaActivities);
    const dashboard = useQuery(marathonApi.dashboard);

  useEffect(() => {
    // TODO: replace with true Strava API ingestion using Clerk token exchange.
    void saveStravaActivities({
      syncMode: "initial_56_days",
      activities: [
        { stravaActivityId: "a1", name: "Long run", startDate: new Date().toISOString(), distanceMeters: 30000, movingTimeSeconds: 9300 },
        { stravaActivityId: "a2", name: "Tempo", startDate: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString(), distanceMeters: 12000, movingTimeSeconds: 2900 },
      ],
    });
  }, [saveStravaActivities]);

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20, gap: 16 }}>
      <Text style={styles.title}>Marathon Time Prediction</Text>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Onboarding Questionnaire</Text>
        <TextInput placeholder="Goal marathon date (YYYY-MM-DD)" value={goalMarathonDate} onChangeText={setGoalMarathonDate} style={styles.input} />
        <TextInput placeholder="Current weekly mileage (km)" value={weeklyMileage} onChangeText={setWeeklyMileage} style={styles.input} keyboardType="numeric" />
        <TextInput placeholder="Best recent race distance (km)" value={raceDistance} onChangeText={setRaceDistance} style={styles.input} keyboardType="numeric" />
        <TextInput placeholder="Best recent race time (seconds)" value={raceTime} onChangeText={setRaceTime} style={styles.input} keyboardType="numeric" />
        <TouchableOpacity
          style={styles.button}
          onPress={() =>
            upsertOnboarding({
              goalMarathonDate,
              currentWeeklyMileage: Number(weeklyMileage) || undefined,
              bestRecentRaceDistanceKm: Number(raceDistance) || undefined,
              bestRecentRaceTimeSeconds: Number(raceTime) || undefined,
            })
          }
        >
          <Text style={styles.buttonText}>Save onboarding</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Prediction</Text>
        <Text>Current-day Tanda prediction: {formatDuration(dashboard?.todayPredictionSeconds ?? null)}</Text>
        <Text>Historic near-marathon efforts: {dashboard?.historicalPrediction.length ?? 0}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Last 9 Weeks Totals</Text>
        {(dashboard?.weeklyTotals ?? []).map((w: any) => (
          <Text key={w.weekStart}>
            {w.weekStart.slice(0, 10)} — {w.distanceKm.toFixed(1)} km @ {w.averagePaceSecondsPerKm.toFixed(0)} sec/km
          </Text>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f9fafb" },
  title: { fontSize: 24, fontWeight: "700" },
  card: { backgroundColor: "white", borderRadius: 12, padding: 14, gap: 10 },
  cardTitle: { fontSize: 18, fontWeight: "600" },
  input: { borderWidth: 1, borderColor: "#d1d5db", borderRadius: 8, padding: 10 },
  button: { backgroundColor: "#2563eb", borderRadius: 8, padding: 12 },
  buttonText: { color: "white", textAlign: "center", fontWeight: "600" },
});
