import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, View, Pressable, KeyboardAvoidingView, Platform, ActivityIndicator } from "react-native";
import Field from "../components/Field";
import PrimaryButton from "../components/PrimaryButton";
import { useAuth } from "../context/AuthContext";
import { colors, spacing } from "../theme";

const sexOptions = ["male", "female"];
const activityOptions = [
  { key: "sedentary", label: "SEDENTARY", desc: "Office job, little exercise" },
  { key: "light", label: "LIGHT", desc: "1-3 days/week exercise" },
  { key: "moderate", label: "MODERATE", desc: "3-5 days/week exercise" },
  { key: "active", label: "ACTIVE", desc: "6-7 days/week exercise" }
];
const goalOptions = [
  { key: "lose_weight", label: "CUT", desc: "Prioritize fat loss" },
  { key: "improve_fitness", label: "RECOMP", desc: "Build muscle, lose fat" },
  { key: "gain_muscle", label: "BULK", desc: "Prioritize muscle growth" }
];

export default function OnboardingScreen() {
  const { updateProfile, logout } = useAuth();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    name: "",
    age: "",
    sex: "male",
    heightCm: "",
    weightKg: "",
    activityLevel: "moderate",
    goal: "improve_fitness"
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function update(field, value) {
    setForm(prev => ({ ...prev, [field]: value }));
  }

  function calculateBMI() {
    const w = Number(form.weightKg);
    const h = Number(form.heightCm) / 100;
    if (!w || !h) return "0.0";
    return (w / (h * h)).toFixed(1);
  }

  function calculateBMR() {
    const w = Number(form.weightKg);
    const h = Number(form.heightCm);
    const a = Number(form.age);
    if (!w || !h || !a) return 0;
    if (form.sex === "male") return 10 * w + 6.25 * h - 5 * a + 5;
    return 10 * w + 6.25 * h - 5 * a - 161;
  }

  async function finish() {
    setLoading(true);
    setError("");
    try {
      const bmr = calculateBMR();
      const multipliers = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725 };
      let tdee = Math.round(bmr * multipliers[form.activityLevel]);

      // Strategic scaling based on goal
      if (form.goal === "lose_weight") tdee -= 500;
      else if (form.goal === "gain_muscle") tdee += 300;

      await updateProfile({
        name: form.name.trim(),
        age: Number(form.age),
        sex: form.sex,
        heightCm: Number(form.heightCm),
        weightKg: Number(form.weightKg),
        activityLevel: form.activityLevel,
        primaryGoal: form.goal,
        dailyCalorieGoal: tdee,
        dailyProteinGoal: Math.round(Number(form.weightKg) * 2),
        dailyCarbGoal: Math.round(tdee * 0.4 / 4),
        dailyFatGoal: Math.round(tdee * 0.25 / 9)
      });
    } catch (err) {
      console.error(err);
      setError(err.message || "Uplink failed. Check system status.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <LinearGradient colors={[colors.surfaceAlt, "transparent"]} style={styles.headerGradient} />
      
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.topRow}>
            <Pressable onPress={logout} style={styles.logoutBtn}>
              <Ionicons name="chevron-back" size={20} color={colors.primary} />
              <Text style={styles.logoutText}>GATEWAY</Text>
            </Pressable>
            <View style={styles.progress}>
              {[1, 2, 3, 4].map(i => (
                <View key={i} style={[styles.dot, step >= i && styles.dotActive]} />
              ))}
            </View>
            <View style={{ width: 60 }} />
          </View>

          {step === 1 && (
            <View style={styles.stepBox}>
              <Text style={styles.eyebrow}>IDENTITY INITIALIZATION</Text>
              <Text style={styles.title}>Commander Welcome</Text>
              <Text style={styles.subtitle}>Define your biometric profile for system calibration.</Text>
              
              <Field label="DESIGNATION (NAME)" value={form.name} onChangeText={v => update("name", v)} placeholder="Commander name..." />
              <Field label="CHRONO AGE" value={form.age} onChangeText={v => update("age", v)} keyboardType="numeric" placeholder="Current age..." />
              
              <Text style={styles.inputLabel}>BIOLOGICAL SEX</Text>
              <View style={styles.row}>
                {sexOptions.map(s => (
                  <Pressable 
                    key={s} 
                    style={[styles.option, form.sex === s && styles.optionActive]} 
                    onPress={() => update("sex", s)}
                  >
                    <Text style={[styles.optionText, form.sex === s && styles.optionTextActive]}>{s.toUpperCase()}</Text>
                  </Pressable>
                ))}
              </View>
              
              <PrimaryButton style={styles.nextBtn} onPress={() => setStep(2)} disabled={!form.name || !form.age}>
                CALIBRATE STEP 2
              </PrimaryButton>
            </View>
          )}

          {step === 2 && (
            <View style={styles.stepBox}>
              <Text style={styles.eyebrow}>BIOMETRIC SCAN</Text>
              <Text style={styles.title}>Physical Matrix</Text>
              <Text style={styles.subtitle}>Required for metabolic velocity and mass calculations.</Text>
              
              <Field label="VERTICAL HEIGHT (CM)" value={form.heightCm} onChangeText={v => update("heightCm", v)} keyboardType="numeric" placeholder="e.g. 180" />
              <Field label="CURRENT MASS (KG)" value={form.weightKg} onChangeText={v => update("weightKg", v)} keyboardType="numeric" placeholder="e.g. 75" />
              
              <View style={styles.resultBox}>
                 <Text style={styles.resultLabel}>SYSTEM BMI ESTIMATE</Text>
                 <Text style={styles.resultValue}>{calculateBMI()}</Text>
              </View>

              <View style={styles.buttonRow}>
                <PrimaryButton variant="ghost" style={{ flex: 1 }} onPress={() => setStep(1)}>BACK</PrimaryButton>
                <PrimaryButton style={{ flex: 2 }} onPress={() => setStep(3)} disabled={!form.heightCm || !form.weightKg}>SYNCHRONIZE</PrimaryButton>
              </View>
            </View>
          )}

          {step === 3 && (
            <View style={styles.stepBox}>
              <Text style={styles.eyebrow}>SYSTEM LOAD</Text>
              <Text style={styles.title}>Activity Level</Text>
              <Text style={styles.subtitle}>Define your daily energy flux parameters.</Text>
              
              {activityOptions.map(opt => (
                <Pressable 
                  key={opt.key} 
                  style={[styles.activityBtn, form.activityLevel === opt.key && styles.activityBtnActive]}
                  onPress={() => update("activityLevel", opt.key)}
                >
                  <View style={styles.activityMain}>
                    <Text style={[styles.activityLabel, form.activityLevel === opt.key && styles.activityLabelActive]}>{opt.label}</Text>
                    <Text style={styles.activityDesc}>{opt.desc}</Text>
                  </View>
                  {form.activityLevel === opt.key && <Ionicons name="shield-checkmark" size={24} color={colors.primary} />}
                </Pressable>
              ))}

              <View style={styles.buttonRow}>
                <PrimaryButton variant="ghost" style={{ flex: 1 }} onPress={() => setStep(2)}>BACK</PrimaryButton>
                <PrimaryButton style={{ flex: 2 }} onPress={() => setStep(4)}>NEXT PHASE</PrimaryButton>
              </View>
            </View>
          )}

          {step === 4 && (
            <View style={styles.stepBox}>
              <Text style={styles.eyebrow}>STRATEGIC OBJECTIVE</Text>
              <Text style={styles.title}>Primary Goal</Text>
              <Text style={styles.subtitle}>Calibrates target macros for your mission.</Text>
              
              {goalOptions.map(opt => (
                <Pressable 
                  key={opt.key} 
                  style={[styles.activityBtn, form.goal === opt.key && styles.activityBtnActive]}
                  onPress={() => update("goal", opt.key)}
                >
                  <View style={styles.activityMain}>
                    <Text style={[styles.activityLabel, form.goal === opt.key && styles.activityLabelActive]}>{opt.label}</Text>
                    <Text style={styles.activityDesc}>{opt.desc}</Text>
                  </View>
                  {form.goal === opt.key && <Ionicons name="shield-checkmark" size={24} color={colors.primary} />}
                </Pressable>
              ))}

              {!!error && <Text style={styles.errorText}>{error}</Text>}

              <View style={styles.buttonRow}>
                <PrimaryButton variant="ghost" style={{ flex: 1 }} onPress={() => setStep(3)}>BACK</PrimaryButton>
                <PrimaryButton loading={loading} style={{ flex: 2 }} onPress={finish}>INITIALIZE COMMAND OS</PrimaryButton>
              </View>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  headerGradient: { position: "absolute", top: 0, left: 0, right: 0, height: 300 },
  content: { padding: 24, paddingTop: 40 },
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 40 },
  logoutBtn: { flexDirection: "row", alignItems: "center", gap: 4, width: 80 },
  logoutText: { color: colors.primary, fontSize: 9, fontWeight: "900", letterSpacing: 1 },
  progress: { flexDirection: "row", gap: 6, flex: 1, marginHorizontal: 20 },
  dot: { height: 3, flex: 1, backgroundColor: colors.surfaceAlt, borderRadius: 2 },
  dotActive: { backgroundColor: colors.primary },
  
  stepBox: { flex: 1 },
  eyebrow: { color: colors.primary, fontSize: 9, fontWeight: "900", letterSpacing: 2, marginBottom: 8 },
  title: { color: colors.ink, fontSize: 32, fontWeight: "900", marginBottom: 8 },
  subtitle: { color: colors.muted, fontSize: 14, marginBottom: 32, fontWeight: "600", lineHeight: 20 },
  
  inputLabel: { color: colors.muted, fontSize: 10, fontWeight: "900", textTransform: "uppercase", marginBottom: 12, letterSpacing: 1 },
  row: { flexDirection: "row", gap: 12 },
  option: { flex: 1, padding: 18, borderRadius: 20, borderWidth: 1, borderColor: colors.border, alignItems: "center", backgroundColor: colors.surface },
  optionActive: { borderColor: colors.primary, backgroundColor: colors.primary + "10" },
  optionText: { color: colors.muted, fontWeight: "800", fontSize: 13 },
  optionTextActive: { color: colors.primary },
  
  resultBox: { marginTop: 32, padding: 24, backgroundColor: colors.surface, borderRadius: 32, borderWidth: 1, borderColor: colors.primary + "30", alignItems: "center" },
  resultLabel: { color: colors.muted, fontSize: 9, fontWeight: "900", letterSpacing: 1.5 },
  resultValue: { color: colors.ink, fontSize: 56, fontWeight: "900", marginTop: 8 },
  
  activityBtn: { flexDirection: "row", alignItems: "center", padding: 24, borderRadius: 24, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, marginBottom: 12 },
  activityBtnActive: { borderColor: colors.primary, backgroundColor: colors.primary + "05" },
  activityMain: { flex: 1 },
  activityLabel: { color: colors.ink, fontSize: 16, fontWeight: "800", letterSpacing: 0.5 },
  activityLabelActive: { color: colors.primary },
  activityDesc: { color: colors.muted, fontSize: 12, marginTop: 6, fontWeight: "600" },
  
  buttonRow: { flexDirection: "row", gap: 12, marginTop: 40 },
  nextBtn: { marginTop: 40, height: 60 },
  errorText: { color: colors.danger, fontWeight: "800", fontSize: 12, marginTop: 24, textAlign: "center", letterSpacing: 0.5 }
});
