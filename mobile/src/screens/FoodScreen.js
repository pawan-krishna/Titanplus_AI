import { Ionicons } from "@expo/vector-icons";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View, KeyboardAvoidingView, Platform } from "react-native";
import { api } from "../api/client";
import Field from "../components/Field";
import PrimaryButton from "../components/PrimaryButton";
import SectionHeader from "../components/SectionHeader";
import DateNavigator from "../components/DateNavigator";
import { colors, spacing } from "../theme";
import { formatTime, todayISO, toISO } from "../utils/date";

const mealTypes = [
  { key: "breakfast", icon: "sunny-outline", label: "Breakfast" },
  { key: "lunch", icon: "restaurant-outline", label: "Lunch" },
  { key: "dinner", icon: "moon-outline", label: "Dinner" },
  { key: "snack", icon: "fast-food-outline", label: "Snack" }
];

const blankFood = {
  mealType: "breakfast",
  name: "",
  serving: "100",
  unit: "g",
  calories: "",
  protein: "",
  carbs: "",
  fat: "",
  multiplier: "1"
};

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

export default function FoodScreen({ onNavigate, onBack }) {
  const [selectedDate, setSelectedDate] = useState(todayISO());
  const [form, setForm] = useState(blankFood);
  const [baseMacros, setBaseMacros] = useState(null);
  const [logs, setLogs] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [frequentFoods, setFrequentFoods] = useState([]);
  const [searching, setSearching] = useState(false);
  const [manualMode, setManualMode] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [barcodeMode, setBarcodeMode] = useState(false);
  const [previewUri, setPreviewUri] = useState("");
  const [permission, requestPermission] = useCameraPermissions();

  async function load(date = selectedDate) {
    try {
      const [logPayload, frequentPayload] = await Promise.all([
        api(`/logs/food?date=${date}`),
        api("/food/frequent")
      ]);
      setLogs(logPayload.logs || []);
      setFrequentFoods(frequentPayload.results || []);
    } catch (e) {
      setError(e.message);
    }
  }

  useEffect(() => {
    load();
  }, [selectedDate]);

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      const q = searchQuery.trim();
      if (q.length > 0) handleSearch(q);
      else setSearchResults([]);
    }, 400);
    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery]);

  async function handleSearch(queryToSearch) {
    setSearching(true);
    setError("");
    try {
      const payload = await api(`/food/search?query=${encodeURIComponent(queryToSearch)}`);
      setSearchResults(Array.isArray(payload.results) ? payload.results : []);
    } catch (searchError) {
      setError(searchError.message);
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  }

  function selectSearchResult(food) {
    const foodData = {
      name: food.name,
      calories: food.calories,
      protein: food.protein,
      carbs: food.carbs,
      fat: food.fat,
      serving: "100"
    };
    setBaseMacros(foodData);
    setForm({
      ...blankFood,
      ...foodData,
      calories: String(foodData.calories),
      protein: String(foodData.protein),
      carbs: String(foodData.carbs),
      fat: String(foodData.fat),
      multiplier: "1"
    });
    setSearchResults([]);
    setSearchQuery("");
    setShowAddForm(true);
    setManualMode(false);
    setEditingId(null);
  }

  function handleEditLog(log) {
    const servingMatch = String(log.serving || "").match(/(\d+(\.\d+)?)g$/);
    const weight = servingMatch ? parseFloat(servingMatch[1]) : 100;
    const mult = weight / 100;
    
    const base = {
      name: log.name,
      calories: Math.round(log.calories / mult),
      protein: Math.round((log.protein / mult) * 10) / 10,
      carbs: Math.round((log.carbs / mult) * 10) / 10,
      fat: Math.round((log.fat / mult) * 10) / 10,
    };

    setBaseMacros(base);
    setForm({
      mealType: log.mealType,
      name: log.name,
      serving: "100",
      calories: String(log.calories),
      protein: String(log.protein),
      carbs: String(log.carbs),
      fat: String(log.fat),
      multiplier: String(mult)
    });
    setEditingId(log._id);
    setShowAddForm(true);
    setManualMode(true);
  }

  function calculateMacros(multiplier, serving) {
    const m = (Number(multiplier) || 0) * ((Number(serving) || 0) / 100);
    setForm(prev => ({ 
      ...prev, 
      multiplier: String(multiplier),
      serving: String(serving),
      calories: baseMacros ? String(Math.round(baseMacros.calories * m)) : prev.calories,
      protein: baseMacros ? String(Math.round(baseMacros.protein * m * 10) / 10) : prev.protein,
      carbs: baseMacros ? String(Math.round(baseMacros.carbs * m * 10) / 10) : prev.carbs,
      fat: baseMacros ? String(Math.round(baseMacros.fat * m * 10) / 10) : prev.fat
    }));
  }

  function update(field, value) {
    if (field === "multiplier") calculateMacros(value, form.serving);
    else if (field === "serving") calculateMacros(form.multiplier, value);
    else setForm(c => ({ ...c, [field]: value }));
  }

  async function scanAsset(asset) {
    if (!asset?.base64) { setError("Image could not be read."); return; }
    setScanning(true);
    setError("");
    try {
      setPreviewUri(asset.uri);
      const payload = await api("/ai/food-scan", {
        method: "POST",
        body: { imageBase64: asset.base64, mimeType: asset.mimeType || "image/jpeg" }
      });
      const estimate = payload.estimate;
      setBaseMacros(estimate);
      setForm({
        mealType: estimate.mealType || "snack",
        name: estimate.name || "",
        serving: "100",
        calories: String(estimate.calories ?? ""),
        protein: String(estimate.protein ?? ""),
        carbs: String(estimate.carbs ?? ""),
        fat: String(estimate.fat ?? ""),
        multiplier: "1"
      });
      setShowAddForm(true);
    } catch (scanError) {
      setError(scanError.message);
    } finally {
      setScanning(false);
    }
  }

  async function handleBarcodeScanned({ data }) {
    if (!barcodeMode) return;
    setBarcodeMode(false);
    setScanning(true);
    setError("");
    try {
      const payload = await api(`/food/barcode/${data}`);
      const food = payload.result;
      const foodData = {
        name: food.name,
        calories: food.calories,
        protein: food.protein,
        carbs: food.carbs,
        fat: food.fat,
        serving: "100"
      };
      setBaseMacros(foodData);
      setForm({
        ...blankFood,
        ...foodData,
        calories: String(foodData.calories),
        protein: String(foodData.protein),
        carbs: String(foodData.carbs),
        fat: String(foodData.fat),
        multiplier: "1"
      });
      setShowAddForm(true);
    } catch (err) {
      setError(`Barcode fail: ${err.message}`);
    } finally {
      setScanning(false);
    }
  }

  async function choosePhoto() {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], base64: true, quality: 0.6 });
    if (!result.canceled) await scanAsset(result.assets[0]);
  }

  async function takePhoto() {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) { setError("Camera permission denied."); return; }
    const result = await ImagePicker.launchCameraAsync({ base64: true, quality: 0.6 });
    if (!result.canceled) await scanAsset(result.assets[0]);
  }

  async function submit() {
    setLoading(true);
    setError("");
    try {
      const body = {
        mealType: form.mealType,
        name: form.name.trim(),
        serving: `${Number(form.serving) * Number(form.multiplier)}g`,
        calories: Number(form.calories),
        protein: Number(form.protein),
        carbs: Number(form.carbs),
        fat: Number(form.fat),
        date: selectedDate === todayISO() ? new Date() : new Date(selectedDate)
      };

      if (editingId) {
        await api(`/logs/food/${editingId}`, { method: "PUT", body });
      } else {
        await api("/logs/food", { method: "POST", body });
      }

      setForm(blankFood);
      setShowAddForm(false);
      setManualMode(false);
      setEditingId(null);
      setPreviewUri("");
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function remove(id) {
    try {
      await api(`/logs/food/${id}`, { method: "DELETE" });
      await load();
    } catch (e) {
      setError(e.message);
    }
  }

  const totals = logs.reduce((acc, item) => ({
    kcal: acc.kcal + (Number(item.calories) || 0),
    p: acc.p + (Number(item.protein) || 0),
    c: acc.c + (Number(item.carbs) || 0),
    f: acc.f + (Number(item.fat) || 0)
  }), { kcal: 0, p: 0, c: 0, f: 0 });

  return (
    <View style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
             <Pressable onPress={() => onBack?.()} style={styles.backBtn}>
               <Ionicons name="chevron-back" size={24} color={colors.ink} />
             </Pressable>
             <View>
               <Text style={styles.eyebrow}>FUEL LOGGING</Text>
               <Text style={styles.title}>Nutrition</Text>
             </View>
          </View>

          <DateNavigator selectedDate={selectedDate} onDateChange={setSelectedDate} />

          <View style={styles.summaryRow}>
             <View style={styles.summaryItem}>
               <Text style={styles.summaryVal}>{totals.kcal}</Text>
               <Text style={styles.summaryLab}>KCAL</Text>
             </View>
             <View style={styles.summaryItem}>
               <Text style={styles.summaryVal}>{totals.p}g</Text>
               <Text style={styles.summaryLab}>PRO</Text>
             </View>
             <View style={styles.summaryItem}>
               <Text style={styles.summaryVal}>{totals.c}g</Text>
               <Text style={styles.summaryLab}>CARB</Text>
             </View>
             <View style={styles.summaryItem}>
               <Text style={styles.summaryVal}>{totals.f}g</Text>
               <Text style={styles.summaryLab}>FAT</Text>
             </View>
          </View>

          {!showAddForm ? (
            <>
              <View style={styles.searchBar}>
                 <Ionicons name="search" size={20} color={colors.primary} />
                 <TextInput 
                   style={styles.searchInput}
                   placeholder="Search global database..."
                   placeholderTextColor={colors.muted}
                   value={searchQuery}
                   onChangeText={setSearchQuery}
                 />
                 {searching && <ActivityIndicator color={colors.primary} size="small" />}
              </View>

              {searchQuery.length === 0 && frequentFoods.length > 0 && (
                <View style={styles.frequentSection}>
                   <Text style={styles.frequentTitle}>FREQUENTLY LOGGED</Text>
                   <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.frequentScroll}>
                      {frequentFoods.map((f, i) => (
                        <Pressable key={i} style={styles.frequentPill} onPress={() => selectSearchResult(f)}>
                           <Ionicons name="refresh-circle" size={16} color={colors.primary} />
                           <Text style={styles.frequentLabel}>{f.name}</Text>
                        </Pressable>
                      ))}
                   </ScrollView>
                </View>
              )}

              <View style={styles.actionGrid}>
                 <Pressable style={styles.actionPill} onPress={takePhoto}>
                   <Ionicons name="camera" size={18} color={colors.primary} />
                   <Text style={styles.actionPillText}>AI VISION</Text>
                 </Pressable>
                 <Pressable style={styles.actionPill} onPress={() => setBarcodeMode(true)}>
                   <Ionicons name="barcode" size={18} color={colors.primary} />
                   <Text style={styles.actionPillText}>BARCODE</Text>
                 </Pressable>
                 <Pressable style={styles.actionPill} onPress={() => { setShowAddForm(true); setManualMode(true); }}>
                   <Ionicons name="pencil" size={18} color={colors.primary} />
                   <Text style={styles.actionPillText}>MANUAL</Text>
                 </Pressable>
              </View>

              {searchResults.length > 0 && (
                <View style={styles.resultsList}>
                  {searchResults.map((f, i) => (
                    <Pressable key={i} style={styles.resultItem} onPress={() => selectSearchResult(f)}>
                      <View style={styles.resultMain}>
                        <View style={styles.nameRow}>
                          <Text style={styles.resultName}>{f.name}</Text>
                          <View style={[styles.sourceTag, { backgroundColor: f.source === "local" ? colors.success + "20" : colors.accent + "20" }]}>
                             <Text style={[styles.sourceTagText, { color: f.source === "local" ? colors.success : colors.accent }]}>
                               {f.source === "local" ? "LOCAL" : f.source === "openfoodfacts" ? "GLOBAL" : "AI"}
                             </Text>
                          </View>
                        </View>
                        <Text style={styles.resultMacros}>{f.calories} KCAL • {f.protein}P • {f.carbs}C • {f.fat}F</Text>
                      </View>
                      <Ionicons name="add-circle" size={24} color={colors.primary} />
                    </Pressable>
                  ))}
                </View>
              )}

              <SectionHeader title="MISSION HISTORY" />
              {logs.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Text style={styles.emptyText}>No fuel logs detected for today.</Text>
                </View>
              ) : (
                logs.map(log => (
                  <Pressable key={log._id} style={styles.logItem} onPress={() => handleEditLog(log)}>
                    <View style={styles.logIconBox}>
                      <Ionicons name={mealTypes.find(m => m.key === log.mealType)?.icon || "restaurant"} size={18} color={colors.primary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.logName}>{log.name}</Text>
                      <Text style={styles.logMeta}>{log.mealType.toUpperCase()} • {formatTime(log.date)}</Text>
                    </View>
                    <View style={styles.logRight}>
                      <Text style={styles.logKcal}>{log.calories}</Text>
                      <Pressable onPress={() => remove(log._id)}>
                        <Ionicons name="trash-outline" size={16} color={colors.danger} />
                      </Pressable>
                    </View>
                  </Pressable>
                ))
              )}
            </>
          ) : (
            <View style={styles.premiumForm}>
              <View style={styles.formHeader}>
                <Text style={styles.formTitle}>{editingId ? "UPDATE LOG" : (manualMode ? "MANUAL OVERRIDE" : "AI ESTIMATE")}</Text>
                <Pressable onPress={() => { setShowAddForm(false); setManualMode(false); setEditingId(null); setPreviewUri(""); }}>
                  <Ionicons name="close-circle" size={28} color={colors.muted} />
                </Pressable>
              </View>

              {previewUri && <Image source={{ uri: previewUri }} style={styles.previewImg} />}

              <Segments value={form.mealType} options={mealTypes.map(m => ({ key: m.key, label: m.label }))} onChange={v => update("mealType", v)} />
              
              <Field label="FOOD NAME" value={form.name} onChangeText={v => update("name", v)} />
              
              <View style={styles.qtyRow}>
                <Field label="UNIT (G)" value={form.serving} onChangeText={v => update("serving", v)} keyboardType="numeric" style={{ flex: 1 }} />
                <Field label="MULTIPLIER" value={form.multiplier} onChangeText={v => update("multiplier", v)} keyboardType="numeric" style={{ flex: 1 }} />
              </View>

              <View style={styles.macroGrid}>
                <Field label="KCAL" value={form.calories} onChangeText={v => update("calories", v)} keyboardType="numeric" style={styles.macroField} />
                <Field label="PRO (G)" value={form.protein} onChangeText={v => update("protein", v)} keyboardType="numeric" style={styles.macroField} />
                <Field label="CARB (G)" value={form.carbs} onChangeText={v => update("carbs", v)} keyboardType="numeric" style={styles.macroField} />
                <Field label="FAT (G)" value={form.fat} onChangeText={v => update("fat", v)} keyboardType="numeric" style={styles.macroField} />
              </View>

              {!!error && <Text style={styles.errorText}>{error}</Text>}
              <PrimaryButton loading={loading} onPress={submit} style={styles.submitBtn}>
                CONFIRM LOG
              </PrimaryButton>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
      {barcodeMode && (
        <View style={styles.scanningOverlay}>
          <CameraView 
            style={StyleSheet.absoluteFill} 
            onBarcodeScanned={handleBarcodeScanned}
            barcodeScannerSettings={{ barcodeTypes: ["ean13", "ean8", "upc_a", "upc_e"] }}
          />
          <View style={styles.scannerHole} />
          <Text style={styles.scanningText}>ALIGN BARCODE WITHIN FRAME</Text>
          <PrimaryButton onPress={() => setBarcodeMode(false)} style={styles.cancelScanBtn}>
            CANCEL
          </PrimaryButton>
        </View>
      )}
      {scanning && (
        <View style={styles.scanningOverlay}>
           <ActivityIndicator size="large" color={colors.primary} />
           <Text style={styles.scanningText}>SYSTEM ANALYZING BIOMASS...</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 24, paddingBottom: 120 },
  header: { flexDirection: "row", alignItems: "center", gap: 16, marginBottom: 32 },
  eyebrow: { color: colors.primary, fontSize: 10, fontWeight: "900", letterSpacing: 2 },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.border },
  title: { color: colors.ink, fontSize: 32, fontWeight: "900" },

  summaryRow: { flexDirection: "row", backgroundColor: colors.surface, borderRadius: 24, padding: 20, marginBottom: 24, borderWidth: 1, borderColor: colors.border },
  summaryItem: { flex: 1, alignItems: "center" },
  summaryVal: { color: colors.ink, fontSize: 18, fontWeight: "900" },
  summaryLab: { color: colors.muted, fontSize: 8, fontWeight: "900", marginTop: 4 },

  frequentSection: { marginBottom: 24 },
  frequentTitle: { color: colors.muted, fontSize: 10, fontWeight: "900", letterSpacing: 1, marginBottom: 12 },
  frequentScroll: { marginHorizontal: -24, paddingHorizontal: 24 },
  frequentPill: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: colors.surfaceAlt, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20, marginRight: 10, borderWidth: 1, borderColor: colors.border },
  frequentLabel: { color: colors.ink, fontSize: 13, fontWeight: "700" },

  searchBar: { flexDirection: "row", alignItems: "center", backgroundColor: colors.surface, borderRadius: 20, paddingHorizontal: 16, height: 56, borderWidth: 1, borderColor: colors.border, marginBottom: 12 },
  searchInput: { flex: 1, marginLeft: 12, color: colors.ink, fontSize: 15, fontWeight: "600" },

  actionGrid: { flexDirection: "row", gap: 10, marginBottom: 32 },
  actionPill: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: colors.surfaceAlt, height: 48, borderRadius: 16, borderWidth: 1, borderColor: colors.primary + "30" },
  actionPillText: { color: colors.primary, fontSize: 10, fontWeight: "900" },

  resultsList: { marginBottom: 32 },
  resultItem: { flexDirection: "row", alignItems: "center", backgroundColor: colors.surface, padding: 16, borderRadius: 20, marginBottom: 10, borderWidth: 1, borderColor: colors.border },
  resultMain: { flex: 1 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 4 },
  resultName: { color: colors.ink, fontSize: 15, fontWeight: "700" },
  sourceTag: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: "rgba(255,255,255,0.05)" },
  sourceTagText: { fontSize: 8, fontWeight: "900", letterSpacing: 0.5 },
  resultMacros: { color: colors.muted, fontSize: 12, fontWeight: "600" },

  emptyBox: { padding: 40, backgroundColor: colors.surface, borderRadius: 24, alignItems: "center", borderStyle: "dashed", borderWidth: 1, borderColor: colors.border },
  emptyText: { color: colors.muted, fontWeight: "700", fontSize: 14 },

  logItem: { flexDirection: "row", alignItems: "center", padding: 16, gap: 16, backgroundColor: colors.surface, borderRadius: 24, marginBottom: 12, borderWidth: 1, borderColor: colors.border },
  logIconBox: { width: 36, height: 36, borderRadius: 10, backgroundColor: colors.primary + "15", alignItems: "center", justifyContent: "center" },
  logName: { color: colors.ink, fontSize: 15, fontWeight: "700" },
  logMeta: { color: colors.muted, fontSize: 11, fontWeight: "900", marginTop: 2 },
  logRight: { alignItems: "flex-end", gap: 8 },
  logKcal: { color: colors.primary, fontSize: 16, fontWeight: "900" },

  premiumForm: { backgroundColor: colors.surface, borderRadius: 32, padding: 24, borderWidth: 1, borderColor: colors.primary },
  formHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 24 },
  formTitle: { color: colors.ink, fontSize: 18, fontWeight: "900", letterSpacing: 1 },
  previewImg: { width: "100%", height: 200, borderRadius: 24, marginBottom: 24 },

  segmentRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 24 },
  segment: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12, backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.border },
  segmentActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  segmentText: { color: colors.muted, fontSize: 12, fontWeight: "700" },
  segmentTextActive: { color: colors.background },

  qtyRow: { flexDirection: "row", gap: 12, marginBottom: 12 },
  macroGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 24 },
  macroField: { width: "48%" },
  submitBtn: { height: 60 },
  errorText: { color: colors.danger, fontWeight: "800", textAlign: "center", marginBottom: 16 },

  scanningOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.8)", alignItems: "center", justifyContent: "center", zIndex: 100 },
  scanningText: { color: colors.primary, fontSize: 16, fontWeight: "900", letterSpacing: 1, marginTop: 20 },
  scannerHole: { width: 250, height: 180, borderRadius: 20, borderWidth: 2, borderColor: colors.primary, backgroundColor: "transparent" },
  cancelScanBtn: { position: "absolute", bottom: 60, left: 24, right: 24 }
});