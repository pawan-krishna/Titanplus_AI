import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { api } from "../api/client";
import Field from "../components/Field";
import PrimaryButton from "../components/PrimaryButton";
import SectionHeader from "../components/SectionHeader";
import DateNavigator from "../components/DateNavigator";
import { colors, spacing } from "../theme";
import { formatDate, formatTime, todayISO, toISO } from "../utils/date";

const quickWater = [250, 500, 750];

export default function HealthScreen({ onBack }) {
  const [selectedDate, setSelectedDate] = useState(todayISO());
  const [waterAmount, setWaterAmount] = useState("250");
  const [weightKg, setWeightKg] = useState("");
  const [waterLogs, setWaterLogs] = useState([]);
  const [weightLogs, setWeightLogs] = useState([]);
  const [error, setError] = useState("");
  const [loadingWater, setLoadingWater] = useState(false);
  const [loadingWeight, setLoadingWeight] = useState(false);

  async function load(date = selectedDate) {
    const [waterPayload, weightPayload] = await Promise.all([
      api(`/logs/water?date=${date}`),
      api(`/logs/weight?date=${date}&limit=10`)
    ]);
    setWaterLogs(waterPayload.logs || []);
    setWeightLogs(weightPayload.logs || []);
  }

  useEffect(() => {
    load().catch((loadError) => setError(loadError.message));
  }, [selectedDate]);

  async function addWater(amount) {
    const val = Number(amount);
    if (!val || val < 1) {
      setError("Please enter a valid amount in ml.");
      return;
    }

    setLoadingWater(true);
    setError("");

    try {
      await api("/logs/water", {
        method: "POST",
        body: { 
          amountMl: val,
          date: selectedDate === todayISO() ? new Date() : new Date(selectedDate)
        }
      });
      await load();
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setLoadingWater(false);
    }
  }

  async function addWeight() {
    const val = Number(weightKg);
    if (!val || val < 20 || val > 300) {
      setError("Please enter a realistic weight in kg.");
      return;
    }

    setLoadingWeight(true);
    setError("");

    try {
      await api("/logs/weight", {
        method: "POST",
        body: { 
          weightKg: val,
          date: selectedDate === todayISO() ? new Date() : new Date(selectedDate)
        }
      });
      setWeightKg("");
      await load();
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setLoadingWeight(false);
    }
  }

  async function removeWater(id) {
    try {
      await api(`/logs/water/${id}`, { method: "DELETE" });
      await load();
    } catch (e) {
      setError(e.message);
    }
  }

  async function removeWeight(id) {
    try {
      await api(`/logs/weight/${id}`, { method: "DELETE" });
      await load();
    } catch (e) {
      setError(e.message);
    }
  }

  const totalWater = waterLogs.reduce((sum, item) => sum + (item.amountMl || 0), 0);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn}>
           <Ionicons name="chevron-back" size={24} color={colors.ink} />
        </Pressable>
        <View>
          <Text style={styles.eyebrow}>SYSTEM BIOMETRICS</Text>
          <Text style={styles.title}>Health Stats</Text>
        </View>
      </View>

      <DateNavigator selectedDate={selectedDate} onDateChange={setSelectedDate} />

      <View style={styles.summaryHero}>
        <View style={styles.heroItem}>
          <Text style={styles.heroValue}>{totalWater}</Text>
          <Text style={styles.heroLabel}>ML WATER</Text>
        </View>
        <View style={styles.heroDivider} />
        <View style={styles.heroItem}>
          <Text style={styles.heroValue}>{weightLogs[0]?.weightKg || "--"}</Text>
          <Text style={styles.heroLabel}>CURRENT KG</Text>
        </View>
      </View>

      <SectionHeader title="HYDRATION CONTROL" />
      <View style={styles.quickRow}>
        {quickWater.map((amount) => (
          <Pressable key={amount} style={styles.waterButton} onPress={() => addWater(amount)}>
            <Ionicons name="water" size={20} color={colors.blue} />
            <Text style={styles.waterAmount}>{amount}</Text>
            <Text style={styles.waterUnit}>ML</Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.inlineForm}>
        <Field
          label="MANUAL ML"
          value={waterAmount}
          onChangeText={setWaterAmount}
          keyboardType="numeric"
          style={styles.inlineField}
        />
        <PrimaryButton
          loading={loadingWater}
          disabled={loadingWater}
          onPress={() => addWater(waterAmount)}
          style={styles.inlineButton}
        >
          LOG
        </PrimaryButton>
      </View>

      <SectionHeader title="WEIGHT TRACKING" />
      <View style={styles.inlineForm}>
        <Field
          label="CURRENT KG"
          value={weightKg}
          onChangeText={setWeightKg}
          keyboardType="numeric"
          style={styles.inlineField}
        />
        <PrimaryButton
          loading={loadingWeight}
          disabled={loadingWeight}
          onPress={addWeight}
          style={styles.inlineButton}
        >
          SAVE
        </PrimaryButton>
      </View>

      {!!error && <Text style={styles.error}>{error}</Text>}

      <SectionHeader title="RECENT TELEMETRY" />
      <View style={styles.historyBox}>
        {waterLogs.slice(0, 3).map((item) => (
          <View key={item._id} style={styles.logItem}>
            <View style={styles.logIconBox}>
              <Ionicons name="water" size={16} color={colors.blue} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.logTitle}>{item.amountMl} ML Hydration</Text>
              <Text style={styles.logMeta}>{formatTime(item.date)}</Text>
            </View>
            <Pressable onPress={() => removeWater(item._id)} style={styles.deleteBtn}>
              <Ionicons name="trash-outline" size={18} color={colors.danger} />
            </Pressable>
          </View>
        ))}

        {weightLogs.slice(0, 3).map((item) => (
          <View key={item._id} style={styles.logItem}>
            <View style={[styles.logIconBox, { backgroundColor: colors.primary + "15" }]}>
              <Ionicons name="scale" size={16} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.logTitle}>{item.weightKg} KG Bodyweight</Text>
              <Text style={styles.logMeta}>{formatDate(item.date)}</Text>
            </View>
            <Pressable onPress={() => removeWeight(item._id)} style={styles.deleteBtn}>
              <Ionicons name="trash-outline" size={18} color={colors.danger} />
            </Pressable>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 24, paddingBottom: 120 },
  header: { flexDirection: "row", alignItems: "center", gap: 16, marginBottom: 32 },
  eyebrow: { color: colors.primary, fontSize: 10, fontWeight: "900", letterSpacing: 2 },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.border },
  title: { color: colors.ink, fontSize: 32, fontWeight: "900" },
  
  summaryHero: { backgroundColor: colors.surface, borderRadius: 32, padding: 24, flexDirection: "row", alignItems: "center", marginBottom: 32, borderWidth: 1, borderColor: colors.border },
  heroItem: { flex: 1, alignItems: "center" },
  heroValue: { color: colors.ink, fontSize: 32, fontWeight: "900" },
  heroLabel: { color: colors.muted, fontSize: 10, fontWeight: "900", letterSpacing: 1, marginTop: 4 },
  heroDivider: { width: 1, height: 40, backgroundColor: colors.border },

  quickRow: { flexDirection: "row", gap: 12, marginBottom: 20 },
  waterButton: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 24,
    flex: 1,
    justifyContent: "center",
    paddingVertical: 16,
    gap: 8
  },
  waterAmount: { color: colors.ink, fontSize: 20, fontWeight: "900" },
  waterUnit: { color: colors.muted, fontSize: 10, fontWeight: "800" },
  
  inlineForm: { alignItems: "flex-end", flexDirection: "row", gap: 12, marginBottom: 12 },
  inlineField: { flex: 1 },
  inlineButton: { marginBottom: 16, minWidth: 80, height: 54 },
  
  error: { color: colors.danger, fontWeight: "700", marginVertical: 12, textAlign: "center" },
  
  historyBox: { backgroundColor: colors.surface, borderRadius: 32, padding: 8, borderWidth: 1, borderColor: colors.border },
  logItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    gap: 16
  },
  logIconBox: { width: 36, height: 36, borderRadius: 10, backgroundColor: colors.blue + "15", alignItems: "center", justifyContent: "center" },
  logTitle: { color: colors.ink, fontSize: 15, fontWeight: "700" },
  logMeta: { color: colors.muted, fontSize: 12, fontWeight: "600", marginTop: 2 },
  deleteBtn: { padding: 8 }
});

