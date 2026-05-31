import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { LineChart } from "react-native-gifted-charts";
import { api } from "../api/client";
import SectionHeader from "../components/SectionHeader";
import { colors, spacing } from "../theme";

const ranges = ["1W", "1M", "3M", "6M", "1Y", "All"];

export default function ExpenditureScreen({ onBack }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeRange, setActiveRange] = useState("1M");

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const payload = await api("/dashboard/expenditure?days=30");
        setData(payload);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.primary} />
        <Text style={styles.loadingText}>EXTRACTING METABOLIC DATA...</Text>
      </View>
    );
  }

  const chartData = (data?.expenditure || []).map(l => ({ value: l.value, label: "" }));
  const currentFlux = Math.round(chartData[chartData.length - 1]?.value || 0);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={colors.ink} />
        </Pressable>
        <View>
          <Text style={styles.eyebrow}>DATA TELEMETRY</Text>
          <Text style={styles.title}>Energy Flux</Text>
        </View>
        <Ionicons name="flame" size={20} color={colors.secondary} />
      </View>

      <View style={styles.summaryRow}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>AVERAGE FLUX</Text>
          <Text style={[styles.summaryValue, { color: colors.secondary }]}>{currentFlux} <Text style={styles.unit}>KCAL</Text></Text>
        </View>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>DELTA (7D)</Text>
          <View style={styles.deltaRow}>
             <Ionicons name="trending-up" size={18} color={colors.secondary} />
             <Text style={[styles.summaryValue, { color: colors.secondary }]}>+168 <Text style={styles.unit}>KCAL</Text></Text>
          </View>
        </View>
      </View>

      <View style={styles.chartCard}>
        <View style={styles.chartHeader}>
           <Text style={[styles.chartTitle, { color: colors.secondary }]}>METABOLIC VELOCITY</Text>
           <Text style={styles.chartSubtitle}>KCAL OXIDIZED PER DAY</Text>
        </View>
        <View style={styles.chartContainer}>
          <LineChart
            data={chartData}
            areaChart
            height={180}
            noOfSections={4}
            spacing={40}
            initialSpacing={10}
            color={colors.secondary}
            startFillColor={colors.secondary}
            endFillColor="rgba(255, 159, 10, 0.05)"
            startOpacity={0.4}
            endOpacity={0.1}
            thickness={3}
            hideRules
            hideYAxisText
            yAxisColor="transparent"
            xAxisColor="transparent"
            hideDataPoints
            curved
          />
        </View>
      </View>

      <View style={styles.rangeBar}>
        {ranges.map(r => (
          <Pressable 
            key={r} 
            style={[styles.rangeItem, activeRange === r && styles.rangeItemActive]}
            onPress={() => setActiveRange(r)}
          >
            <Text style={[styles.rangeText, activeRange === r && styles.rangeTextActive]}>{r}</Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: colors.secondary }]} />
          <Text style={styles.legendText}>FLUX RANGE</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: colors.muted }]} />
          <Text style={styles.legendText}>SYSTEM UPDATE</Text>
        </View>
      </View>

      <SectionHeader title="INTELLIGENCE REPORT" />
      <View style={styles.insightCard}>
        <View style={styles.insightRow}>
          <Text style={styles.insightLabel}>3-DAY VARIATION</Text>
          <Text style={styles.insightValue}>INCREASE // 31 KCAL</Text>
        </View>
        <View style={styles.insightRow}>
          <Text style={styles.insightLabel}>ADAPTATION STATUS</Text>
          <Text style={[styles.insightValue, { color: colors.secondary }]}>OPTIMIZED // STEADY</Text>
        </View>
        <View style={styles.insightRow}>
          <Text style={styles.insightLabel}>SYSTEM EFFICIENCY</Text>
          <Text style={styles.insightValue}>94.2%</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 24, paddingBottom: 100 },
  centered: { flex: 1, backgroundColor: colors.background, alignItems: "center", justifyContent: "center" },
  loadingText: { color: colors.primary, fontSize: 10, fontWeight: "900", letterSpacing: 2, marginTop: 16 },
  header: { flexDirection: "row", alignItems: "center", gap: 16, marginBottom: 32 },
  eyebrow: { color: colors.primary, fontSize: 10, fontWeight: "900", letterSpacing: 2 },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.border },
  title: { color: colors.ink, fontSize: 24, fontWeight: "900" },

  summaryRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 32, gap: 16 },
  summaryItem: { flex: 1, backgroundColor: colors.surface, padding: 20, borderRadius: 24, borderWidth: 1, borderColor: colors.border },
  summaryLabel: { color: colors.muted, fontSize: 8, fontWeight: "900", letterSpacing: 1, marginBottom: 8 },
  summaryValue: { color: colors.ink, fontSize: 22, fontWeight: "900" },
  deltaRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  unit: { fontSize: 10, color: colors.muted, fontWeight: "800" },

  chartCard: { backgroundColor: colors.surface, borderRadius: 32, padding: 24, borderWidth: 1, borderColor: colors.border, marginBottom: 20 },
  chartHeader: { marginBottom: 20 },
  chartTitle: { color: colors.ink, fontSize: 12, fontWeight: "900", letterSpacing: 1 },
  chartSubtitle: { color: colors.muted, fontSize: 9, fontWeight: "800", marginTop: 4 },
  chartContainer: { marginLeft: -20 },

  rangeBar: { flexDirection: "row", backgroundColor: colors.surface, borderRadius: 20, padding: 4, justifyContent: "space-between", marginBottom: 24, borderWidth: 1, borderColor: colors.border },
  rangeItem: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 16 },
  rangeItemActive: { backgroundColor: colors.primary },
  rangeText: { color: colors.muted, fontSize: 10, fontWeight: "900" },
  rangeTextActive: { color: colors.background },

  legend: { flexDirection: "row", justifyContent: "center", gap: 24, marginBottom: 40 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 8 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  legendText: { color: colors.muted, fontSize: 9, fontWeight: "900", letterSpacing: 1 },

  insightCard: { backgroundColor: colors.surface, borderRadius: 32, padding: 24, borderWidth: 1, borderColor: colors.border },
  insightRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.05)" },
  insightLabel: { color: colors.muted, fontSize: 10, fontWeight: "900" },
  insightValue: { color: colors.ink, fontSize: 13, fontWeight: "800" }
});
