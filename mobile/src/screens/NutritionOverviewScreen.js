import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { api } from "../api/client";
import { colors, spacing } from "../theme";

const periods = ["Today", "1 Week", "1 Month", "3 Months", "1 Year"];

function MicroBar({ label, current, target, unit = "g" }) {
  const percent = target > 0 ? Math.min(Math.round((current / target) * 100), 100) : 0;
  const isOver = current > target && target > 0;

  return (
    <View style={styles.microContainer}>
      <View style={styles.microHeader}>
        <Text style={styles.microLabel}>{label}</Text>
        <Text style={styles.microValue}>
          {current} {target > 0 ? `/ ${target} ${unit}` : unit}
        </Text>
        <Text style={styles.microPercent}>{target > 0 ? `${Math.round((current / target) * 100)}%` : "No Target"}</Text>
      </View>
      <View style={styles.barTrack}>
        <View 
          style={[
            styles.barFill, 
            { width: `${target > 0 ? Math.min((current / target) * 100, 100) : 0}%`, backgroundColor: isOver ? colors.danger : colors.secondary }
          ]} 
        />
        {target > 0 && <View style={[styles.targetMarker, { left: "100%" }]} />}
      </View>
    </View>
  );
}

export default function NutritionOverviewScreen({ onBack }) {
  const [loading, setLoading] = useState(false);
  const [activePeriod, setActivePeriod] = useState("Today");

  // Mock data for micros as backend doesn't track all these specifically yet
  const micros = {
    monounsaturated: { current: 6, target: 0 },
    polyunsaturated: { current: 9.4, target: 0 },
    omega3: { current: 0.7, target: 1.4 },
    omega3ALA: { current: 0.1, target: 1.1 },
    omega3DHA: { current: 0.3, target: 0.1 },
    omega3EPA: { current: 0.2, target: 0.1 },
    omega6: { current: 2, target: 12 },
    saturated: { current: 42, target: 0 }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={colors.ink} />
        </Pressable>
        <Text style={styles.title}>Nutrition Overview</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.periodBar}>
        {periods.map(p => (
          <Pressable key={p} onPress={() => setActivePeriod(p)} style={styles.periodItem}>
            <Text style={[styles.periodText, activePeriod === p && styles.periodTextActive]}>{p}</Text>
            {activePeriod === p && <View style={styles.periodUnderline} />}
          </Pressable>
        ))}
      </ScrollView>

      <Text style={styles.sectionTitle}>Fat Breakdown</Text>
      
      <MicroBar label="Monounsaturated" current={micros.monounsaturated.current} target={micros.monounsaturated.target} />
      <MicroBar label="Polyunsaturated" current={micros.polyunsaturated.current} target={micros.polyunsaturated.target} />
      <MicroBar label="Omega-3" current={micros.omega3.current} target={micros.omega3.target} />
      <MicroBar label="Omega-3 ALA" current={micros.omega3ALA.current} target={micros.omega3ALA.target} />
      <MicroBar label="Omega-3 DHA" current={micros.omega3DHA.current} target={micros.omega3DHA.target} />
      <MicroBar label="Omega-3 EPA" current={micros.omega3EPA.current} target={micros.omega3EPA.target} />
      <MicroBar label="Omega-6" current={micros.omega6.current} target={micros.omega6.target} />
      <MicroBar label="Saturated" current={micros.saturated.current} target={micros.saturated.target} />

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background
  },
  content: {
    padding: spacing.screen,
    paddingBottom: 100
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 24
  },
  title: {
    color: colors.ink,
    fontSize: 18,
    fontWeight: "700"
  },
  periodBar: {
    flexDirection: "row",
    marginBottom: 30,
    borderBottomWidth: 1,
    borderBottomColor: colors.border
  },
  periodItem: {
    paddingRight: 24,
    paddingBottom: 12,
    alignItems: "center"
  },
  periodText: {
    color: colors.muted,
    fontSize: 14,
    fontWeight: "600"
  },
  periodTextActive: {
    color: colors.ink
  },
  periodUnderline: {
    position: "absolute",
    bottom: -1,
    height: 2,
    backgroundColor: colors.ink,
    width: "60%"
  },
  sectionTitle: {
    color: colors.ink,
    fontSize: 18,
    fontWeight: "800",
    marginBottom: 20
  },
  microContainer: {
    marginBottom: 24
  },
  microHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8
  },
  microLabel: {
    color: colors.ink,
    fontSize: 15,
    fontWeight: "700",
    flex: 1
  },
  microValue: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: "600",
    marginRight: 12
  },
  microPercent: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: "600",
    width: 60,
    textAlign: "right"
  },
  barTrack: {
    height: 6,
    backgroundColor: colors.surfaceAlt,
    borderRadius: 3,
    overflow: "hidden"
  },
  barFill: {
    height: "100%",
    borderRadius: 3
  }
});
