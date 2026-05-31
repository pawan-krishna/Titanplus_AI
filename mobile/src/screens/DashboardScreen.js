import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { Svg, Circle, Defs, LinearGradient as SvgGradient, Stop } from "react-native-svg";
import { api } from "../api/client";
import MetricCard from "../components/MetricCard";
import SectionHeader from "../components/SectionHeader";
import DateNavigator from "../components/DateNavigator";
import { useAuth } from "../context/AuthContext";
import { colors, commonStyles, spacing } from "../theme";
import { formatDate, formatTime, todayISO, toISO } from "../utils/date";

function percent(value, goal) {
  if (!goal) return 0;
  return Math.min(Math.round((value / goal) * 100), 999);
}

function StatusTag({ label, tone }) {
  return (
    <View style={[styles.statusTag, { backgroundColor: tone + "15", borderColor: tone + "40" }]}>
      <View style={[styles.statusDot, { backgroundColor: tone }]} />
      <Text style={[styles.statusText, { color: tone }]}>{label}</Text>
    </View>
  );
}

function QuickAction({ icon, label, onPress, color }) {
  return (
    <Pressable style={styles.quickAction} onPress={onPress}>
      <View style={[styles.quickIconBox, { backgroundColor: color + "15" }]}>
        <Ionicons name={icon} size={24} color={color} />
      </View>
      <Text style={[styles.quickLabel, { color }]}>{label}</Text>
    </Pressable>
  );
}

function CircularProgress({ value, goal, size = 200, strokeWidth = 14 }) {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const progress = Math.min(value / goal, 1.2); // Allow slight overfill visual
  const strokeDashoffset = circumference - Math.min(progress, 1) * circumference;
  
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Svg width={size} height={size} style={{ transform: [{ rotate: "-90deg" }] }}>
        <Defs>
          <SvgGradient id="grad" x1="0%" y1="0%" x2="100%" y2="0%">
            <Stop offset="0%" stopColor={colors.primary} />
            <Stop offset="100%" stopColor={colors.secondary} />
          </SvgGradient>
        </Defs>
        {/* Background Circle */}
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.surfaceAlt}
          strokeWidth={strokeWidth}
          fill="transparent"
          opacity={0.5}
        />
        {/* Progress Circle */}
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="url(#grad)"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          fill="transparent"
        />
      </Svg>
      <View style={[styles.circularContent, { position: "absolute" }]}>
        <Text style={styles.circularValue}>{Math.round(value)}</Text>
        <Text style={styles.circularLabel}>KCAL CONSUMED</Text>
        <Text style={styles.circularSub}>GOAL: {goal}</Text>
      </View>
    </View>
  );
}

export default function DashboardScreen({ goTo }) {
  const { user } = useAuth();
  const [selectedDate, setSelectedDate] = useState(todayISO());
  const [dashboard, setDashboard] = useState({
    totals: { calories: 0, protein: 0, carbs: 0, fat: 0, workoutMinutes: 0, caloriesBurned: 0, waterMl: 0 },
    goals: { calories: 2000, protein: 120, carbs: 220, fat: 65, waterMl: 3000 },
    recent: { foods: [], workouts: [] }
  });
  const [insight, setInsight] = useState("Initializing system diagnostics...");
  const [loading, setLoading] = useState(true);
  const [loadingInsight, setLoadingInsight] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  async function load(date = selectedDate, force = false) {
    setError("");
    const payload = await api(`/dashboard?date=${date}`, { useCache: !force });
    setDashboard(payload);
    loadInsight(date, force);
  }

  async function loadInsight(date = selectedDate, force = false) {
    setLoadingInsight(true);
    try {
      const payload = await api(`/dashboard/ai-insight?date=${date}`, { useCache: !force });
      setInsight(payload.insight);
    } catch (err) {
      console.error(err);
      setInsight("Unable to reach coach interface. System offline.");
    } finally {
      setLoadingInsight(false);
    }
  }

  useEffect(() => {
    load()
      .catch((loadError) => setError(loadError.message))
      .finally(() => setLoading(false));
  }, [selectedDate]);

  async function refresh() {
    setRefreshing(true);
    try {
      await load(selectedDate, true);
    } catch (refreshError) {
      setError(refreshError.message);
    } finally {
      setRefreshing(false);
    }
  }

  if (loading && !refreshing) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.primary} />
        <Text style={styles.loadingText}>BOOTING CORE OS...</Text>
      </View>
    );
  }

  const goals = (selectedDate === todayISO() && user) ? {
    calories: user.dailyCalorieGoal,
    protein: user.dailyProteinGoal,
    carbs: user.dailyCarbGoal,
    fat: user.dailyFatGoal,
    waterMl: user.dailyWaterGoalMl,
    targetWeightKg: user.targetWeightKg
  } : (dashboard?.goals || {});

  const totals = dashboard?.totals || {};
  const remainingCalories = Math.max((goals.calories || 0) - (totals.calories || 0), 0);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />}
    >
      <LinearGradient
        colors={[colors.surfaceAlt, "transparent"]}
        style={styles.headerGradient}
      />
      
      <View style={styles.topBar}>
        <View>
          <Text style={styles.dateText}>{formatDate(new Date()).toUpperCase()} // {formatTime(new Date())}</Text>
          <Text style={styles.welcomeText}>Commander {user?.name?.split(" ")[0] || "User"}</Text>
        </View>
        <Pressable style={styles.profileCircle} onPress={() => goTo("more")}>
          <Ionicons name="finger-print" size={24} color={colors.primary} />
        </Pressable>
      </View>

      <DateNavigator selectedDate={selectedDate} onDateChange={setSelectedDate} />

      <View style={styles.systemStatus}>
        <StatusTag label="SYSTEM OPERATIONAL" tone={colors.success || "#10B981"} />
        <StatusTag label={`UPLINK: ${dashboard?.totals?.caloriesBurned ? 'ACTIVE' : 'IDLE'}`} tone={colors.primary} />
      </View>

      <View style={styles.heroSection}>
        <View style={styles.mainProgress}>
          <CircularProgress value={totals.calories} goal={goals.calories} />
          <View style={styles.macroPills}>
            <View style={styles.pillItem}>
               <Text style={styles.pillValue}>{totals.protein}g</Text>
               <Text style={styles.pillLabel}>PRO</Text>
            </View>
            <View style={styles.pillItem}>
               <Text style={styles.pillValue}>{totals.carbs}g</Text>
               <Text style={styles.pillLabel}>CARB</Text>
            </View>
            <View style={styles.pillItem}>
               <Text style={styles.pillValue}>{totals.fat}g</Text>
               <Text style={styles.pillLabel}>FAT</Text>
            </View>
          </View>
        </View>

        <View style={styles.performanceCard}>
           <View style={styles.perfHeader}>
             <Ionicons name="analytics" size={16} color={colors.primary} />
             <Text style={styles.perfTitle}>NEURAL INSIGHT</Text>
           </View>
           <Text style={styles.perfText}>{insight}</Text>
           <View style={styles.perfFooter}>
              <Text style={styles.perfFooterText}>REMAINING ALLOTMENT: {remainingCalories} KCAL</Text>
           </View>
        </View>
      </View>

      <View style={styles.commandCenter}>
        <SectionHeader title="MISSION COMMAND" />
        <View style={styles.commandGrid}>
          <QuickAction icon="rocket" label="Strategy" color={colors.primary} onPress={() => goTo("strategy")} />
          <QuickAction icon="flask" label="Fuel" color={colors.primary} onPress={() => goTo("food")} />
          <QuickAction icon="barbell" label="Combat" color={colors.secondary} onPress={() => goTo("workout")} />
          <QuickAction icon="shield" label="Metrics" color={colors.accent} onPress={() => goTo("health")} />
        </View>
      </View>

      <View style={styles.gridSection}>
        <MetricCard
          icon="water"
          label="Hydration"
          value={`${Math.round((totals.waterMl || 0) / 1000 * 10) / 10}L`}
          caption={`${percent(totals.waterMl || 0, goals.waterMl)}% TARGET`}
          tone={colors.accent}
          softTone={colors.accent + "15"}
          onPress={() => goTo("health")}
        />
        <MetricCard
          icon="barbell"
          label="Training"
          value={`${totals.workoutMinutes || 0}m`}
          caption="ACTIVE SESSION"
          tone={colors.secondary}
          softTone={colors.secondary + "15"}
          onPress={() => goTo("workout")}
        />
        <MetricCard
          icon="scale"
          label="Physique"
          value={dashboard?.weight?.currentKg ? `${dashboard.weight.currentKg}kg` : "--"}
          caption={dashboard?.weight?.currentKg ? `SYNCED: ${formatDate(new Date())}` : "PENDING INITIAL SCAN"}
          tone={colors.primary}
          softTone={colors.primary + "15"}
          onPress={() => goTo("weight_trend")}
        />
        <MetricCard
          icon="pulse"
          label="Metabolism"
          value={dashboard?.totals?.caloriesBurned || "0"}
          caption="KCAL OXIDIZED"
          tone={colors.success || "#10B981"}
          softTone={(colors.success || "#10B981") + "15"}
          onPress={() => goTo("expenditure")}
        />
      </View>

      <View style={styles.trendsSection}>
        <SectionHeader title="DATA TELEMETRY" />
        <View style={styles.trendsGrid}>
          <Pressable style={styles.trendCard} onPress={() => goTo("weight_trend")}>
            <View style={styles.trendHeader}>
              <View style={[styles.trendIconWrap, { backgroundColor: colors.primary + "15" }]}>
                <Ionicons name="trending-down" size={14} color={colors.primary} />
              </View>
              <Text style={styles.trendTitle}>WEIGHT TREND</Text>
            </View>
            <View style={styles.trendMain}>
               <Text style={styles.trendValue}>{dashboard?.weight?.currentKg || "--"} <Text style={styles.trendUnit}>KG</Text></Text>
               <Ionicons name="chevron-forward" size={16} color={colors.muted} />
            </View>
          </Pressable>
          <Pressable style={[styles.trendCard, { borderColor: colors.secondary + "40" }]} onPress={() => goTo("expenditure")}>
            <View style={styles.trendHeader}>
              <View style={[styles.trendIconWrap, { backgroundColor: colors.secondary + "15" }]}>
                <Ionicons name="flame" size={14} color={colors.secondary} />
              </View>
              <Text style={[styles.trendTitle, { color: colors.secondary }]}>ENERGY FLUX</Text>
            </View>
            <View style={styles.trendMain}>
               <Text style={[styles.trendValue, { color: colors.secondary }]}>{dashboard?.totals?.caloriesBurned || "0"} <Text style={styles.trendUnit}>KCAL</Text></Text>
               <Ionicons name="chevron-forward" size={16} color={colors.muted} />
            </View>
          </Pressable>
        </View>
      </View>

      {user?.activeCoachPlan && (
        <Pressable style={styles.activePlan} onPress={() => goTo("strategy")}>
          <View style={styles.activePlanInfo}>
            <Text style={styles.activePlanLabel}>ACTIVE PROTOCOL INITIALIZED</Text>
            <Text style={styles.activePlanName}>{user.activeCoachPlan.recommendationLabel}</Text>
            <Text style={styles.activePlanBrief} numberOfLines={2}>{user.activeCoachPlan.physiqueSummary}</Text>
          </View>
          <View style={styles.planStatusIcon}>
             <Ionicons name="shield-checkmark" size={24} color={colors.primary} />
          </View>
        </Pressable>
      )}

      <SectionHeader title="RECENT TELEMETRY" />
      <View style={styles.recentLogs}>
        {(dashboard?.recent?.foods || []).length === 0 && (dashboard?.recent?.workouts || []).length === 0 && (
          <Text style={styles.noLogs}>No recent telemetry detected.</Text>
        )}
        {[...(dashboard?.recent?.foods || []), ...(dashboard?.recent?.workouts || [])]
          .sort((a, b) => new Date(b.date) - new Date(a.date))
          .slice(0, 5)
          .map((item, idx) => (
            <View key={idx} style={styles.telemetryRow}>
              <View style={styles.telemetryIcon}>
                <Ionicons name={item.calories ? "flask-outline" : "barbell-outline"} size={16} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.telemetryTitle}>{item.name || item.title}</Text>
                <Text style={styles.telemetryTime}>{formatTime(item.date)}</Text>
              </View>
              <Text style={styles.telemetryValue}>{item.calories || item.durationMinutes} {item.calories ? "KCAL" : "MIN"}</Text>
            </View>
          ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 24, paddingBottom: 100 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background },
  loadingText: { color: colors.primary, fontSize: 10, fontWeight: "900", letterSpacing: 2, marginTop: 16 },
  headerGradient: { position: "absolute", top: 0, left: 0, right: 0, height: 400 },
  topBar: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  dateText: { color: colors.primary, fontSize: 9, fontWeight: "900", letterSpacing: 1.5 },
  welcomeText: { color: colors.ink, fontSize: 32, fontWeight: "900", marginTop: 4 },
  profileCircle: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.surfaceAlt, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.border },
  
  systemStatus: { flexDirection: "row", gap: 8, marginBottom: 32 },
  statusTag: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, borderWidth: 1 },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 8, fontWeight: "900", letterSpacing: 1 },

  heroSection: { marginBottom: 32 },
  mainProgress: { flexDirection: "row", alignItems: "center", gap: 24, marginBottom: 24 },
  
  circularBase: { position: "absolute", borderColor: colors.surfaceAlt, opacity: 0.2 },
  circularFillGradient: { position: "absolute", borderWidth: 1, borderColor: "rgba(255,255,255,0.1)" },
  circularContent: { alignItems: "center" },
  circularValue: { color: colors.ink, fontSize: 52, fontWeight: "900" },
  circularLabel: { color: colors.muted, fontSize: 8, fontWeight: "900", letterSpacing: 2, marginTop: 4 },
  circularSub: { color: colors.primary, fontSize: 9, fontWeight: "800", marginTop: 6 },

  macroPills: { flex: 1, gap: 10 },
  pillItem: { backgroundColor: colors.surface, padding: 14, borderRadius: 16, borderWidth: 1, borderColor: colors.border, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  pillValue: { color: colors.ink, fontSize: 16, fontWeight: "800" },
  pillLabel: { color: colors.muted, fontSize: 8, fontWeight: "900" },

  performanceCard: { backgroundColor: "rgba(28, 28, 30, 0.7)", borderRadius: 24, padding: 20, borderWidth: 1, borderColor: colors.primary + "30" },
  perfHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 12 },
  perfTitle: { color: colors.primary, fontSize: 10, fontWeight: "900", letterSpacing: 1.5 },
  perfText: { color: colors.ink, fontSize: 15, fontWeight: "600", lineHeight: 22 },
  perfFooter: { marginTop: 16, paddingTop: 12, borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.05)" },
  perfFooterText: { color: colors.muted, fontSize: 9, fontWeight: "900", letterSpacing: 1 },

  gridSection: { flexDirection: "row", flexWrap: "wrap", gap: 16, marginBottom: 32 },
  commandCenter: { marginBottom: 32 },
  commandGrid: { flexDirection: "row", gap: 12 },
  quickAction: { flex: 1, alignItems: "center", gap: 10 },
  quickIconBox: { width: 56, height: 56, borderRadius: 18, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "rgba(255,255,255,0.05)" },
  quickLabel: { fontSize: 10, fontWeight: "900", letterSpacing: 0.5, textTransform: "uppercase" },

  trendsSection: { marginBottom: 32 },
  trendsGrid: { flexDirection: "row", gap: 16 },
  trendCard: { flex: 1, backgroundColor: colors.surface, borderRadius: 24, padding: 18, borderWidth: 1, borderColor: colors.primary + "30" },
  trendHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 14 },
  trendIconWrap: { width: 28, height: 28, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  trendTitle: { color: colors.primary, fontSize: 9, fontWeight: "900", letterSpacing: 1 },
  trendMain: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  trendValue: { color: colors.ink, fontSize: 20, fontWeight: "900" },
  trendUnit: { fontSize: 10, color: colors.muted, fontWeight: "800" },
  trendCaption: { color: colors.muted, fontSize: 8, fontWeight: "900", marginTop: 4, letterSpacing: 0.5 },

  activePlan: { flexDirection: "row", alignItems: "center", backgroundColor: colors.surface, padding: 24, borderRadius: 32, marginBottom: 32, borderWidth: 1, borderColor: colors.primary + "40" },
  activePlanInfo: { flex: 1 },
  activePlanLabel: { color: colors.primary, fontSize: 9, fontWeight: "900", letterSpacing: 2 },
  activePlanName: { color: colors.ink, fontSize: 22, fontWeight: "900", marginTop: 6 },
  activePlanBrief: { color: colors.muted, fontSize: 13, fontWeight: "600", marginTop: 8, lineHeight: 18 },
  planStatusIcon: { marginLeft: 16, width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primary + "15", alignItems: "center", justifyContent: "center" },

  recentLogs: { backgroundColor: colors.surface, borderRadius: 24, padding: 8, borderWidth: 1, borderColor: colors.border },
  telemetryRow: { flexDirection: "row", alignItems: "center", padding: 16, gap: 16 },
  telemetryIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.surfaceAlt, alignItems: "center", justifyContent: "center" },
  telemetryTitle: { color: colors.ink, fontSize: 15, fontWeight: "700" },
  telemetryTime: { color: colors.muted, fontSize: 12, fontWeight: "600", marginTop: 2 },
  telemetryValue: { color: colors.primary, fontSize: 14, fontWeight: "900" },
  noLogs: { color: colors.muted, textAlign: "center", padding: 32, fontWeight: "600" }
});