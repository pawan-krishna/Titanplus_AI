import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as ImagePicker from "expo-image-picker";
import React, { useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View, ActivityIndicator } from "react-native";
import { api } from "../api/client";
import Field from "../components/Field";
import PrimaryButton from "../components/PrimaryButton";
import SectionHeader from "../components/SectionHeader";
import { useAuth } from "../context/AuthContext";
import { colors, spacing } from "../theme";

const goalOptions = [
  { key: "auto", label: "Auto" },
  { key: "lose_weight", label: "Cut" },
  { key: "improve_fitness", label: "Recomp" },
  { key: "gain_muscle", label: "Bulk" }
];
const experienceOptions = [
  { key: "beginner", label: "Beginner" },
  { key: "intermediate", label: "Intermediate" },
  { key: "advanced", label: "Advanced" }
];
const dietOptions = [
  { key: "veg", label: "Veg" },
  { key: "non-veg", label: "Non-Veg" },
  { key: "vegan", label: "Vegan" },
  { key: "anything", label: "Anything" }
];
const splitOptions = [
  { key: "auto", label: "Auto" },
  { key: "ppl", label: "PPL" },
  { key: "upper_lower", label: "U/L" },
  { key: "full_body", label: "Full" },
  { key: "arnold", label: "Arnold" },
  { key: "bro_split", label: "Bro" }
];

function pickerOptions() {
  return {
    mediaTypes: ['images'],
    allowsEditing: true,
    quality: 0.65,
    base64: true
  };
}

function Segments({ value, options, onChange }) {
  return (
    <View style={styles.segmentRow}>
      {options.map((option) => {
        const key = option.key;
        const label = option.label;
        const active = key === value;
        return (
          <Pressable key={key} style={[styles.segment, active && styles.segmentActive]} onPress={() => onChange(key)}>
            <Text style={[styles.segmentText, active && styles.segmentTextActive]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function CoachScreen({ onBack }) {
  const { updateProfile, user } = useAuth();
  const [profile, setProfile] = useState({
    age: String(user?.age || ""),
    trainingExperience: user?.trainingExperience || "intermediate",
    primaryGoal: user?.primaryGoal || "improve_fitness",
    dietPreference: user?.dietPreference || "veg",
    splitPreference: user?.splitPreference || "auto",
    availableDays: String(user?.availableDays || "4"),
    notes: ""
  });
  const [photos, setPhotos] = useState({ front: null, side_left: null, side_right: null, back: null, legs: null });
  const [plan, setPlan] = useState(user?.activeCoachPlan || null);
  const [loading, setLoading] = useState(false);
  const [applying, setApplying] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [setupStep, setSetupStep] = useState(1);
  const [showSetup, setShowSetup] = useState(!user?.activeCoachPlan);

  function update(field, value) {
    setProfile((current) => ({ ...current, [field]: value }));
  }

  async function capture(view) {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      setError("Camera permission is required.");
      return;
    }
    const result = await ImagePicker.launchCameraAsync(pickerOptions());
    if (!result.canceled) setPhotos(c => ({ ...c, [view]: result.assets[0] }));
  }

  async function choose(view) {
    const result = await ImagePicker.launchImageLibraryAsync(pickerOptions());
    if (!result.canceled) setPhotos(c => ({ ...c, [view]: result.assets[0] }));
  }

  async function generatePlan() {
    const selectedPhotos = Object.entries(photos)
      .filter(([, asset]) => !!asset?.base64)
      .map(([view, asset]) => ({
        view,
        imageBase64: asset.base64,
        mimeType: asset.mimeType || "image/jpeg"
      }));

    if (!selectedPhotos.length && !plan) {
      setError("AI requires at least one physique photo for initial baseline.");
      return;
    }

    setLoading(true);
    setError("");
    setMessage("");

    try {
      const payload = await api("/ai/body-coach", {
        method: "POST",
        body: {
          photos: selectedPhotos,
          profile: {
            ...profile,
            age: Number(profile.age) || undefined,
            availableDays: Number(profile.availableDays) || undefined,
            goalPreference: profile.primaryGoal
          }
        }
      });
      setPlan(payload.plan);
      setShowSetup(false);
      setSetupStep(1);
    } catch (scanError) {
      setError(scanError.message);
    } finally {
      setLoading(false);
    }
  }

  async function applyMacros() {
    if (!plan) return;
    setApplying(true);
    try {
      await updateProfile({
        dailyCalorieGoal: plan.calorieTarget,
        dailyProteinGoal: plan.proteinGrams,
        dailyCarbGoal: plan.carbsGrams,
        dailyFatGoal: plan.fatGrams,
        dietPreference: profile.dietPreference,
        splitPreference: profile.splitPreference,
        availableDays: Number(profile.availableDays),
        trainingExperience: profile.trainingExperience,
        primaryGoal: profile.primaryGoal,
        activeCoachPlan: plan
      });
      setMessage("Targets deployed to your profile.");
    } catch (e) {
      setError(e.message);
    } finally {
      setApplying(false);
    }
  }

  if (showSetup) {
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.setupHeader}>
           <Pressable onPress={() => plan ? setShowSetup(false) : onBack?.()} style={styles.backBtn}>
             <Ionicons name="chevron-back" size={24} color={colors.ink} />
           </Pressable>
           <View>
             <Text style={styles.setupEyebrow}>SYSTEM OVERRIDE / STEP {setupStep} OF 3</Text>
             <Text style={styles.strategyTitle}>{setupStep === 1 ? "VISUAL SCAN" : setupStep === 2 ? "BIOMETRICS" : "PREFERENCES"}</Text>
           </View>
        </View>

        {setupStep === 1 && (
          <View style={styles.stepCard}>
            <Text style={styles.stepDesc}>Upload physique photos for high-precision body fat estimation and muscle separation analysis.</Text>
            <View style={styles.photoGrid}>
              {["front", "side_left", "side_right", "back", "legs"].map((view) => (
                <View key={view} style={[styles.photoSlot, (view === "legs") && { width: "100%" }]}>
                  <View style={[styles.photoBox, photos[view] && styles.photoBoxActive]}>
                    {photos[view] ? (
                      <Image source={{ uri: photos[view].uri }} style={styles.photoImg} />
                    ) : (
                      <>
                        <Ionicons name="body-outline" size={28} color={colors.muted} />
                        <Text style={styles.photoLabel}>{view.replace('_', ' ').toUpperCase()}</Text>
                      </>
                    )}
                  </View>
                  <View style={styles.photoActionOverlay}>
                    <Pressable style={styles.photoActionButton} onPress={() => capture(view)}>
                      <Ionicons name="camera" size={16} color={colors.primary} />
                    </Pressable>
                    <Pressable style={styles.photoActionButton} onPress={() => choose(view)}>
                      <Ionicons name="image" size={16} color={colors.primary} />
                    </Pressable>
                  </View>
                  {photos[view] && (
                    <Pressable style={styles.photoRemove} onPress={() => setPhotos(c => ({ ...c, [view]: null }))}>
                      <Ionicons name="close-circle" size={20} color={colors.danger} />
                    </Pressable>
                  )}
                </View>
              ))}
            </View>
            <PrimaryButton style={styles.nextBtn} onPress={() => setSetupStep(2)}>Calibrate Metrics</PrimaryButton>
          </View>
        )}

        {setupStep === 2 && (
          <View style={styles.stepCard}>
            <Text style={styles.stepDesc}>Provide your core biometrics to synchronize caloric and macro-nutrient targets.</Text>
            <View style={styles.twoCol}>
              <Field label="AGE" value={profile.age} onChangeText={(v) => update("age", v)} keyboardType="numeric" style={styles.col} />
              <Field label="TRAINING FREQUENCY" value={profile.availableDays} onChangeText={(v) => update("availableDays", v)} keyboardType="numeric" style={styles.col} />
            </View>
            <Text style={styles.inputLabel}>EXPERIENCE LEVEL</Text>
            <Segments value={profile.trainingExperience} options={experienceOptions} onChange={(v) => update("trainingExperience", v)} />
            <View style={styles.buttonRow}>
               <PrimaryButton variant="ghost" style={styles.flexBtn} onPress={() => setSetupStep(1)}>Back</PrimaryButton>
               <PrimaryButton style={styles.flexBtn} onPress={() => setSetupStep(3)}>Next Step</PrimaryButton>
            </View>
          </View>
        )}

        {setupStep === 3 && (
          <View style={styles.stepCard}>
            <Text style={styles.stepDesc}>Finalize your training and dietary constraints for the AI coach architect.</Text>
            
            <Text style={styles.inputLabel}>DIETARY CONSTRAINTS</Text>
            <Segments value={profile.dietPreference} options={dietOptions} onChange={(v) => update("dietPreference", v)} />

            <Text style={styles.inputLabel}>TRAINING SPLIT</Text>
            <Segments value={profile.splitPreference} options={splitOptions} onChange={(v) => update("splitPreference", v)} />

            <Text style={styles.inputLabel}>SYSTEM GOAL</Text>
            <Segments value={profile.primaryGoal} options={goalOptions} onChange={(v) => update("primaryGoal", v)} />
            
            <Field label="OVERRIDE NOTES" value={profile.notes} onChangeText={(v) => update("notes", v)} placeholder="Injuries, medical notes, focus areas..." />
            
            {!!error && <Text style={styles.error}>{error}</Text>}
            
            <View style={styles.buttonRow}>
               <PrimaryButton variant="ghost" style={styles.flexBtn} onPress={() => setSetupStep(2)}>Back</PrimaryButton>
               <PrimaryButton loading={loading} disabled={loading} style={styles.flexBtn} onPress={generatePlan}>
                 Initiate Protocol Build
               </PrimaryButton>
            </View>
          </View>
        )}
      </ScrollView>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Pressable onPress={() => onBack?.()} style={styles.backBtn}>
           <Ionicons name="chevron-back" size={24} color={colors.ink} />
        </Pressable>
        <View style={{ flex: 1, marginLeft: 16 }}>
          <Text style={styles.setupEyebrow}>COMMANDER LOG</Text>
          <Text style={styles.strategyTitle}>PHASE: {plan?.recommendation?.toUpperCase() || "ANALYSIS"}</Text>
        </View>
        <Pressable onPress={() => setShowSetup(true)} style={styles.setupBtn}>
           <Ionicons name="refresh" size={18} color={colors.primary} />
           <Text style={styles.setupBtnText}>RE-SCAN</Text>
        </Pressable>
      </View>

      <View style={styles.activePlanCard}>
        <LinearGradient
          colors={[colors.surfaceAlt, "transparent"]}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.planHeaderRow}>
          <Text style={styles.planBadge}>{plan?.recommendationLabel || "Elite Protocol"}</Text>
          <Text style={styles.planConfidence}>COACH CONFIDENCE: {Math.round((plan?.bodyFat?.confidence || 0.85) * 100)}%</Text>
        </View>
        
        <Text style={styles.physiqueBrief}>{plan?.physiqueSummary}</Text>

        <View style={styles.macroDashboard}>
          <View style={styles.mainMacro}>
            <Text style={styles.mainMacroValue}>{plan?.calorieTarget}</Text>
            <Text style={styles.mainMacroLabel}>TARGET KCAL</Text>
          </View>
          <View style={styles.macroSplit}>
            <View style={styles.splitItem}>
               <Text style={[styles.splitValue, { color: colors.primary }]}>{plan?.proteinGrams}g</Text>
               <Text style={styles.splitLabel}>PRO</Text>
            </View>
            <View style={styles.splitItem}>
               <Text style={[styles.splitValue, { color: colors.secondary }]}>{plan?.carbsGrams}g</Text>
               <Text style={styles.splitLabel}>CARB</Text>
            </View>
            <View style={styles.splitItem}>
               <Text style={[styles.splitValue, { color: colors.accent }]}>{plan?.fatGrams}g</Text>
               <Text style={styles.splitLabel}>FAT</Text>
            </View>
          </View>
        </View>

        <PrimaryButton 
          loading={applying} 
          onPress={applyMacros} 
          style={styles.deployBtn}
          variant="primary"
        >
          SYNC PROTOCOL TO SYSTEM
        </PrimaryButton>
        {!!message && <Text style={styles.message}>MISSION INITIALIZED: {message}</Text>}
      </View>

      <View style={styles.bfAnalysis}>
         <View style={styles.bfInfo}>
            <Text style={styles.bfValue}>{plan?.bodyFat?.lowPercent}%-{plan?.bodyFat?.highPercent}%</Text>
            <Text style={styles.bfLabel}>PRECISION BF% SCAN</Text>
         </View>
         <View style={styles.bfRationaleBox}>
            <Text style={styles.bfRationaleText}>" {plan?.rationale} "</Text>
         </View>
      </View>

      {plan?.dietPlan && (
        <View style={styles.protocolSection}>
          <SectionHeader title="NUTRITION ARCHITECTURE" />
          <View style={styles.protocolCard}>
            <View style={styles.strategyRow}>
               <Ionicons name="shield-checkmark" size={18} color={colors.primary} />
               <Text style={styles.protocolSummary}>{plan.dietPlan.summary}</Text>
            </View>
            <View style={styles.ruleGrid}>
              {plan.dietPlan.mealRules?.map((rule, i) => {
                const ruleText = typeof rule === 'string' ? rule : (rule?.name || JSON.stringify(rule) || "RULE");
                return (
                  <View key={i} style={styles.rulePill}>
                    <Ionicons name="flash" size={12} color={colors.primary} />
                    <Text style={styles.rulePillText}>{String(ruleText).toUpperCase()}</Text>
                  </View>
                );
              })}
            </View>
            
            <Text style={styles.protocolSub}>DAILY FEEDING SCHEDULE</Text>
            {plan.dietPlan.sampleDay?.map((meal, i) => {
              const mealLabel = typeof meal.meal === 'string' ? meal.meal : (meal.meal?.name || JSON.stringify(meal.meal) || "Meal");
              return (
                <View key={i} style={styles.mealRow}>
                  <View style={styles.mealTimeBox}>
                     <Text style={styles.mealTimeText}>{String(mealLabel).split(' ')[1] || '00:00'}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.mealRowTitle}>{typeof meal.foods === 'string' ? meal.foods : JSON.stringify(meal.foods)}</Text>
                    <Text style={styles.mealRowMacros}>{typeof meal.macros === 'string' ? meal.macros : JSON.stringify(meal.macros)}</Text>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      )}

      {plan?.workoutPlan && (
        <View style={styles.protocolSection}>
          <SectionHeader title="COMBAT PARAMETERS" />
          <View style={styles.protocolCard}>
            <View style={styles.splitInfo}>
               <Text style={styles.splitTitle}>{String(plan.workoutPlan.split || "").toUpperCase()}</Text>
               <View style={styles.progressionBadge}>
                  <Text style={styles.progressionText}>{plan.workoutPlan.progression}</Text>
               </View>
            </View>
            
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scheduleScroll}>
              {plan.workoutPlan.weeklySchedule?.map((day, i) => {
                const dayName = typeof day.day === 'string' ? day.day : (day.day?.name || JSON.stringify(day.day) || "Day");
                return (
                  <View key={i} style={styles.scheduleCard}>
                    <Text style={styles.dayName}>{String(dayName).toUpperCase()}</Text>
                    <Text style={styles.dayFocus}>{day.focus}</Text>
                    <View style={styles.exList}>
                      {day.exercises?.map((ex, j) => (
                        <Text key={j} style={styles.exListItem}>▶ {typeof ex === 'string' ? ex : JSON.stringify(ex)}</Text>
                      ))}
                    </View>
                  </View>
                );
              })}
            </ScrollView>

            <View style={styles.cardioInfo}>
               <View style={styles.cardioIconBox}>
                  <Ionicons name="pulse" size={18} color={colors.primary} />
               </View>
               <Text style={styles.cardioText}>{plan.workoutPlan.cardio}</Text>
            </View>
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 24, paddingBottom: 120 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 32 },
  setupHeader: { flexDirection: "row", alignItems: "center", gap: 16, marginBottom: 32 },
  setupEyebrow: { color: colors.primary, fontSize: 10, fontWeight: "900", letterSpacing: 2 },
  strategyTitle: { color: colors.ink, fontSize: 32, fontWeight: "900", marginTop: 4 },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.border },
  
  stepCard: { backgroundColor: colors.surface, borderRadius: 32, padding: 24, borderWidth: 1, borderColor: colors.border },
  stepDesc: { color: colors.muted, fontSize: 15, lineHeight: 22, marginBottom: 24, fontWeight: "600" },
  
  photoGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginBottom: 24 },
  photoSlot: { width: "48%", height: 160, marginBottom: 12 },
  photoBox: { flex: 1, backgroundColor: colors.surfaceAlt, borderRadius: 24, borderStyle: "dashed", borderWidth: 1.5, borderColor: colors.border, alignItems: "center", justifyContent: "center", gap: 8, overflow: "hidden" },
  photoBoxActive: { borderStyle: "solid", borderColor: colors.primary },
  photoImg: { width: "100%", height: "100%" },
  photoLabel: { color: colors.muted, fontSize: 10, fontWeight: "900", letterSpacing: 1 },
  
  photoActionOverlay: { position: "absolute", bottom: -8, left: 12, right: 12, flexDirection: "row", justifyContent: "center", gap: 8 },
  photoActionButton: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.border, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 4, elevation: 4 },
  photoRemove: { position: "absolute", top: -6, right: -6, zIndex: 10 },
  
  nextBtn: { marginTop: 20 },
  buttonRow: { flexDirection: "row", gap: 12, marginTop: 24 },
  flexBtn: { flex: 1 },
  twoCol: { flexDirection: "row", gap: 12 },
  col: { flex: 1 },
  inputLabel: { color: colors.muted, fontSize: 11, fontWeight: "900", marginTop: 16, marginBottom: 12, textTransform: "uppercase", letterSpacing: 1 },

  setupBtn: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: colors.surface, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, borderWidth: 1, borderColor: colors.border },
  setupBtnText: { color: colors.primary, fontSize: 11, fontWeight: "900" },

  activePlanCard: { backgroundColor: colors.surface, borderRadius: 32, padding: 24, marginBottom: 24, borderWidth: 1, borderColor: colors.border, overflow: "hidden" },
  planHeaderRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16, zIndex: 1 },
  planBadge: { backgroundColor: colors.primary + "20", color: colors.primary, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, fontSize: 10, fontWeight: "900", overflow: "hidden" },
  planConfidence: { color: colors.muted, fontSize: 9, fontWeight: "900" },
  physiqueBrief: { color: colors.ink, fontSize: 16, fontWeight: "600", lineHeight: 24, marginBottom: 24, zIndex: 1 },

  macroDashboard: { flexDirection: "row", gap: 24, marginBottom: 24, zIndex: 1 },
  mainMacro: { flex: 1.2, backgroundColor: colors.surfaceAlt, borderRadius: 24, padding: 20, alignItems: "center", justifyContent: "center" },
  mainMacroValue: { color: colors.ink, fontSize: 36, fontWeight: "900" },
  mainMacroLabel: { color: colors.muted, fontSize: 10, fontWeight: "900", marginTop: 4 },
  macroSplit: { flex: 1, gap: 10 },
  splitItem: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", backgroundColor: colors.surfaceAlt, padding: 12, borderRadius: 12 },
  splitValue: { fontSize: 16, fontWeight: "900" },
  splitLabel: { color: colors.muted, fontSize: 9, fontWeight: "900" },
  deployBtn: { minHeight: 56, zIndex: 1 },

  bfAnalysis: { flexDirection: "row", backgroundColor: colors.surfaceAlt, borderRadius: 24, padding: 20, gap: 20, marginBottom: 32 },
  bfInfo: { flex: 1, alignItems: "center", justifyContent: "center", borderRightWidth: 1, borderRightColor: colors.border },
  bfValue: { color: colors.ink, fontSize: 24, fontWeight: "900" },
  bfLabel: { color: colors.muted, fontSize: 8, fontWeight: "900", marginTop: 4, textAlign: "center" },
  bfRationaleBox: { flex: 2, justifyContent: "center" },
  bfRationaleText: { color: colors.muted, fontSize: 13, lineHeight: 18, fontWeight: "600", fontStyle: "italic" },

  protocolSection: { marginBottom: 32 },
  protocolCard: { backgroundColor: colors.surface, borderRadius: 32, padding: 24, borderWidth: 1, borderColor: colors.border },
  strategyRow: { flexDirection: "row", gap: 12, marginBottom: 20, alignItems: "flex-start" },
  protocolSummary: { color: colors.ink, fontSize: 15, fontWeight: "600", lineHeight: 22, flex: 1 },
  ruleGrid: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 24 },
  rulePill: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: colors.surfaceAlt, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
  rulePillText: { color: colors.primary, fontSize: 9, fontWeight: "900" },
  protocolSub: { color: colors.muted, fontSize: 10, fontWeight: "900", letterSpacing: 1.5, marginBottom: 16 },
  
  mealRow: { flexDirection: "row", gap: 16, marginBottom: 20, alignItems: "center" },
  mealTimeBox: { width: 50, height: 32, backgroundColor: colors.surfaceAlt, borderRadius: 8, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.border },
  mealTimeText: { color: colors.ink, fontSize: 12, fontWeight: "800" },
  mealRowTitle: { color: colors.ink, fontSize: 14, fontWeight: "700" },
  mealRowMacros: { color: colors.primary, fontSize: 11, fontWeight: "800", marginTop: 2 },

  splitInfo: { marginBottom: 20 },
  splitTitle: { color: colors.ink, fontSize: 20, fontWeight: "900", letterSpacing: 1 },
  progressionBadge: { alignSelf: "flex-start", backgroundColor: colors.primary + "15", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, marginTop: 8 },
  progressionText: { color: colors.primary, fontSize: 11, fontWeight: "900" },
  
  scheduleScroll: { marginHorizontal: -24, paddingHorizontal: 24, marginBottom: 24 },
  scheduleCard: { width: 220, backgroundColor: colors.surfaceAlt, borderRadius: 24, padding: 20, marginRight: 16, borderWidth: 1, borderColor: colors.border },
  dayName: { color: colors.primary, fontSize: 10, fontWeight: "900", letterSpacing: 1 },
  dayFocus: { color: colors.ink, fontSize: 18, fontWeight: "800", marginVertical: 10 },
  exList: { gap: 6 },
  exListItem: { color: colors.muted, fontSize: 12, fontWeight: "600" },
  
  cardioInfo: { flexDirection: "row", alignItems: "center", gap: 12, paddingTop: 16, borderTopWidth: 1, borderTopColor: colors.border },
  cardioIconBox: { width: 32, height: 32, borderRadius: 8, backgroundColor: colors.primary + "15", alignItems: "center", justifyContent: "center" },
  cardioText: { color: colors.muted, fontSize: 13, fontWeight: "600", flex: 1 },

  segmentRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 12 },
  segment: { paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.border },
  segmentActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  segmentText: { color: colors.muted, fontSize: 12, fontWeight: "700" },
  segmentTextActive: { color: colors.background },

  macroPill: { flex: 1, backgroundColor: colors.surfaceAlt, borderRadius: 16, padding: 12, alignItems: "center", borderWidth: 1, borderColor: colors.border },
  macroValue: { fontSize: 16, fontWeight: "800" },
  macroLabel: { color: colors.muted, fontSize: 9, fontWeight: "900", marginTop: 4 },

  error: { color: colors.danger, fontWeight: "700", marginBottom: 20, textAlign: "center" },
  message: { color: colors.primary, fontWeight: "800", marginTop: 16, textAlign: "center" }
});
