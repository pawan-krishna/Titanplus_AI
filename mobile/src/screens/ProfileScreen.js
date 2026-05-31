import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View, Pressable } from "react-native";
import Field from "../components/Field";
import PrimaryButton from "../components/PrimaryButton";
import SectionHeader from "../components/SectionHeader";
import { useAuth } from "../context/AuthContext";
import { colors, spacing, commonStyles } from "../theme";

function MenuLink({ icon, label, onPress, color = colors.ink }) {
  return (
    <Pressable style={styles.menuLink} onPress={onPress}>
      <View style={styles.menuLeft}>
        <View style={[styles.menuIcon, { backgroundColor: color + "15" }]}>
          <Ionicons name={icon} size={20} color={color} />
        </View>
        <Text style={styles.menuLabel}>{label}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.muted} />
    </Pressable>
  );
}

export default function ProfileScreen({ onNavigate, onBack }) {
  const { logout, updateProfile, user } = useAuth();
  const [form, setForm] = useState({});
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [showEdit, setShowSetup] = useState(false);

  useEffect(() => {
    setForm({
      name: user?.name || "",
      age: String(user?.age || ""),
      sex: user?.sex || "male",
      heightCm: String(user?.heightCm || ""),
      weightKg: String(user?.weightKg || ""),
      targetWeightKg: String(user?.targetWeightKg || ""),
      dailyCalorieGoal: String(user?.dailyCalorieGoal || ""),
      dailyProteinGoal: String(user?.dailyProteinGoal || ""),
      dailyCarbGoal: String(user?.dailyCarbGoal || ""),
      dailyFatGoal: String(user?.dailyFatGoal || ""),
      dailyWaterGoalMl: String(user?.dailyWaterGoalMl || "")
    });
  }, [user]);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function numberOrUndefined(value) {
    const numberValue = Number(value);
    return Number.isFinite(numberValue) && value !== "" ? numberValue : undefined;
  }

  async function save() {
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await updateProfile({
        name: form.name.trim(),
        age: numberOrUndefined(form.age),
        sex: form.sex,
        heightCm: numberOrUndefined(form.heightCm),
        weightKg: numberOrUndefined(form.weightKg),
        targetWeightKg: numberOrUndefined(form.targetWeightKg),
        dailyCalorieGoal: numberOrUndefined(form.dailyCalorieGoal),
        dailyProteinGoal: numberOrUndefined(form.dailyProteinGoal),
        dailyCarbGoal: numberOrUndefined(form.dailyCarbGoal),
        dailyFatGoal: numberOrUndefined(form.dailyFatGoal),
        dailyWaterGoalMl: numberOrUndefined(form.dailyWaterGoalMl)
      });
      setMessage("System parameters updated.");
      setTimeout(() => setShowSetup(false), 1000);
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  if (showEdit) {
    return (
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
           <Pressable onPress={() => setShowSetup(false)} style={styles.backBtn}>
             <Ionicons name="chevron-back" size={24} color={colors.ink} />
           </Pressable>
           <View>
             <Text style={styles.eyebrow}>CALIBRATION</Text>
             <Text style={styles.title}>System Override</Text>
           </View>
        </View>

        <SectionHeader title="BIOMETRIC OVERRIDE" />
        <Field label="NAME" value={form.name} onChangeText={(v) => update("name", v)} />
        <View style={styles.twoCol}>
          <Field label="AGE" value={form.age} onChangeText={(v) => update("age", v)} keyboardType="numeric" style={styles.col} />
          <Field label="SEX" value={form.sex} onChangeText={(v) => update("sex", v.toLowerCase())} autoCapitalize="none" style={styles.col} />
        </View>
        <View style={styles.twoCol}>
          <Field label="HEIGHT (CM)" value={form.heightCm} onChangeText={(v) => update("heightCm", v)} keyboardType="numeric" style={styles.col} />
          <Field label="WEIGHT (KG)" value={form.weightKg} onChangeText={(v) => update("weightKg", v)} keyboardType="numeric" style={styles.col} />
        </View>
        <Field label="TARGET WEIGHT (KG)" value={form.targetWeightKg} onChangeText={(v) => update("targetWeightKg", v)} keyboardType="numeric" />

        <SectionHeader title="GOAL SYNCHRONIZATION" />
        <Field label="DAILY CALORIES" value={form.dailyCalorieGoal} onChangeText={(v) => update("dailyCalorieGoal", v)} keyboardType="numeric" />
        <View style={styles.twoCol}>
          <Field label="PROTEIN (G)" value={form.dailyProteinGoal} onChangeText={(v) => update("dailyProteinGoal", v)} keyboardType="numeric" style={styles.col} />
          <Field label="CARBS (G)" value={form.dailyCarbGoal} onChangeText={(v) => update("dailyCarbGoal", v)} keyboardType="numeric" style={styles.col} />
        </View>
        <Field label="FAT (G)" value={form.dailyFatGoal} onChangeText={(v) => update("dailyFatGoal", v)} keyboardType="numeric" />

        {!!message && <Text style={styles.message}>{message}</Text>}
        {!!error && <Text style={styles.error}>{error}</Text>}

        <PrimaryButton loading={saving} disabled={saving} onPress={save}>Apply Overrides</PrimaryButton>
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Pressable onPress={() => onBack?.()} style={styles.backBtn}>
           <Ionicons name="chevron-back" size={24} color={colors.ink} />
        </Pressable>
        <View style={{ flex: 1, marginLeft: 16 }}>
          <Text style={styles.eyebrow}>COMMANDER PROFILE</Text>
          <Text style={styles.title}>System Control</Text>
        </View>
      </View>

      <View style={styles.profileHeader}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{user?.name?.charAt(0) || "C"}</Text>
        </View>
        <View>
          <Text style={styles.userName}>Commander {user?.name?.split(" ")[0] || "User"}</Text>
          <View style={styles.statusRow}>
             <Ionicons name="checkmark-circle" size={12} color={colors.primary} />
             <Text style={styles.statusLabel}>ELITE STATUS ACTIVE</Text>
          </View>
        </View>
      </View>

      <View style={styles.menuSection}>
        <Text style={styles.menuKicker}>SYSTEM MODULES</Text>
        <MenuLink icon="chatbubble-ellipses" label="Golu AI Neural Interface" color={colors.primary} onPress={() => onNavigate("assistant")} />
        <MenuLink icon="people" label="Tactical Squads" color={colors.primary} onPress={() => onNavigate("squad_hub")} />
        <MenuLink icon="barbell" label="Combat Library" color={colors.secondary} onPress={() => onNavigate("workout")} />
        <MenuLink icon="water" label="System Hydration" color={colors.accent} onPress={() => onNavigate("health")} />
      </View>

      <View style={styles.menuSection}>
        <Text style={styles.menuKicker}>COMMAND PARAMETERS</Text>
        <MenuLink icon="options" label="Calibrate Metrics" onPress={() => setShowSetup(true)} />
        <MenuLink icon="notifications" label="System Alerts" onPress={() => {}} />
        <MenuLink icon="log-out" label="Terminate Session" color={colors.danger} onPress={logout} />
      </View>

      <View style={styles.footer}>
         <Text style={styles.version}>TITANPULSE OS V2.0.0 // ENHANCED</Text>
         <Text style={styles.legal}>Protocol • Terms • Privacy</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 24, paddingBottom: 120, backgroundColor: colors.background },
  header: { flexDirection: "row", alignItems: "center", marginBottom: 32 },
  eyebrow: { color: colors.primary, fontSize: 10, fontWeight: "900", letterSpacing: 2 },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.border },
  title: { color: colors.ink, fontSize: 32, fontWeight: "900" },
  
  profileHeader: { flexDirection: "row", alignItems: "center", gap: 24, marginBottom: 40, marginTop: 10 },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center", borderWidth: 4, borderColor: colors.surfaceAlt },
  avatarText: { color: colors.background, fontSize: 32, fontWeight: "900" },
  userName: { color: colors.ink, fontSize: 26, fontWeight: "900" },
  statusRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 6 },
  statusLabel: { color: colors.primary, fontSize: 10, fontWeight: "900", letterSpacing: 1 },

  menuSection: { marginBottom: 32 },
  menuKicker: { color: colors.muted, fontSize: 10, fontWeight: "900", letterSpacing: 1.5, marginBottom: 16 },
  menuLink: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: colors.surface, padding: 18, borderRadius: 24, marginBottom: 12, borderWidth: 1, borderColor: colors.border },
  menuLeft: { flexDirection: "row", alignItems: "center", gap: 16 },
  menuIcon: { width: 44, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  menuLabel: { color: colors.ink, fontSize: 16, fontWeight: "700" },
  
  twoCol: { flexDirection: "row", gap: 12 },
  col: { flex: 1 },
  message: { color: colors.primary, fontWeight: "800", marginBottom: 16, textAlign: "center" },
  error: { color: colors.danger, fontWeight: "700", marginBottom: 16, textAlign: "center" },
  footer: { alignItems: "center", marginTop: 20 },
  version: { color: colors.muted, fontSize: 10, fontWeight: "800", letterSpacing: 2 },
  legal: { color: colors.muted, fontSize: 11, marginTop: 8, fontWeight: "600" }
});
