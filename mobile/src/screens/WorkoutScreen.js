import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View, Modal, ActivityIndicator } from "react-native";
import { api } from "../api/client";
import PrimaryButton from "../components/PrimaryButton";
import SectionHeader from "../components/SectionHeader";
import DateNavigator from "../components/DateNavigator";
import { useAuth } from "../context/AuthContext";
import { colors, spacing } from "../theme";
import { formatTime, todayISO } from "../utils/date";
import ActiveWorkoutScreen from "./ActiveWorkoutScreen";

export default function WorkoutScreen({ onBack }) {
  const { user } = useAuth();
  const [selectedDate, setSelectedDate] = useState(todayISO());
  const [logs, setLogs] = useState([]);
  const [routines, setRoutines] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [activeSession, setActiveSession] = useState(false);
  const [selectedRoutine, setSelectedRoutine] = useState(null);
  const [detailWorkout, setDetailWorkout] = useState(null);

  async function load(date = selectedDate) {
    setLoading(true);
    try {
      const [logPayload, routinePayload] = await Promise.all([
        api(`/logs/workouts?date=${date}&limit=20`),
        api("/workout-tracker/routines")
      ]);
      setLogs(logPayload.logs || []);
      setRoutines(routinePayload.routines || []);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [selectedDate]);

  async function remove(id) {
    try {
      await api(`/logs/workouts/${id}`, { method: "DELETE" });
      await load();
    } catch (deleteError) {
      setError(deleteError.message);
    }
  }

  function startWorkout(routine = null) {
    setSelectedRoutine(routine);
    setActiveSession(true);
  }

  if (activeSession) {
    return (
      <ActiveWorkoutScreen 
        initialRoutine={selectedRoutine} 
        onFinish={() => {
          setActiveSession(false);
          setSelectedRoutine(null);
          load();
        }} 
      />
    );
  }

  const totalMinutes = (logs || []).reduce((sum, item) => sum + (Number(item?.durationMinutes) || 0), 0);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn}>
           <Ionicons name="chevron-back" size={24} color={colors.ink} />
        </Pressable>
        <View>
          <Text style={styles.eyebrow}>PERFORMANCE SYSTEM</Text>
          <Text style={styles.title}>Training</Text>
        </View>
      </View>

      <DateNavigator selectedDate={selectedDate} onDateChange={setSelectedDate} />

      <View style={styles.summaryCard}>
         <View style={styles.summaryInfo}>
           <Text style={styles.summaryValue}>{totalMinutes}</Text>
           <Text style={styles.summaryLabel}>MINUTES TODAY</Text>
         </View>
         <View style={styles.summaryActions}>
           <PrimaryButton icon="play" onPress={() => startWorkout()} style={styles.quickStart}>
             Quick Start
           </PrimaryButton>
         </View>
      </View>

      <PrimaryButton 
        icon="sparkles" 
        variant="ghost" 
        style={styles.aiBtn}
        loading={loading}
        onPress={async () => {
          setLoading(true);
          try {
            await api("/workout-tracker/generate-ai-routine", { 
              method: "POST",
              body: {
                profile: {
                  splitPreference: user?.splitPreference || "auto",
                  availableDays: user?.availableDays || 4,
                  trainingExperience: user?.trainingExperience || "intermediate"
                }
              }
            });
            await load();
          } catch (err) {
            setError(err.message);
          } finally {
            setLoading(false);
          }
        }}
      >
        Sync AI Routine
      </PrimaryButton>

      <SectionHeader title="COMMAND ROUTINES" />
      {routines.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>No combat routines initialized.</Text>
        </View>
      ) : (
        routines.map(routine => (
          <Pressable key={routine._id} style={styles.routineCard} onPress={() => startWorkout(routine)}>
            <View style={styles.routineMain}>
              <Text style={styles.routineName}>{routine.name}</Text>
              <Text style={styles.routineMeta}>{routine.exercises.length} MODULES LOADED</Text>
            </View>
            <View style={styles.routineSide}>
              <Pressable 
                style={styles.deleteRoutineBtn} 
                onPress={async () => {
                  try {
                    await api(`/workout-tracker/routines/${routine._id}`, { method: "DELETE" });
                    await load();
                  } catch (err) {
                    setError(err.message);
                  }
                }}
              >
                <Ionicons name="trash-outline" size={18} color={colors.danger} />
              </Pressable>
              <Ionicons name="chevron-forward" size={20} color={colors.primary} />
            </View>
          </Pressable>
        ))
      )}

      <SectionHeader title="MISSION HISTORY" />
      {logs.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>No telemetry detected for today.</Text>
        </View>
      ) : (
        logs.map((item) => (
          <Pressable key={item._id} style={styles.logItem} onPress={() => setDetailWorkout(item)}>
            <View style={styles.logIcon}>
              <Ionicons name="flash" size={18} color={colors.secondary} />
            </View>
            <View style={styles.logText}>
              <Text style={styles.logTitle}>{item.title}</Text>
              <Text style={styles.logMeta}>{formatTime(item.date)} • {item.durationMinutes}m</Text>
              {!!item.exercises?.length && (
                <Text style={styles.exerciseList} numberOfLines={1}>
                  {item.exercises.filter(ex => !!ex?.name).map(ex => ex.name).join(", ")}
                </Text>
              )}
            </View>
            <Pressable onPress={() => remove(item._id)} style={styles.deleteButton}>
              <Ionicons name="trash-outline" size={18} color={colors.danger + "80"} />
            </Pressable>
          </Pressable>
        ))
      )}

      {/* Detail Modal */}
      <Modal visible={!!detailWorkout} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalEyebrow}>MISSION SUMMARY</Text>
                <Text style={styles.modalTitle}>{detailWorkout?.title}</Text>
              </View>
              <Pressable onPress={() => setDetailWorkout(null)} style={styles.modalCloseBtn}>
                <Ionicons name="close" size={24} color={colors.ink} />
              </Pressable>
            </View>

            <ScrollView style={styles.modalScroll}>
              {(detailWorkout?.exercises || []).map((ex, i) => (
                <View key={i} style={styles.detailExCard}>
                  <Text style={styles.detailExName}>{ex.name}</Text>
                  <View style={styles.detailSetGrid}>
                    <View style={styles.detailSetHeader}>
                      <Text style={styles.detailSetCol}>SET</Text>
                      <Text style={styles.detailSetCol}>KG</Text>
                      <Text style={styles.detailSetCol}>REPS</Text>
                    </View>
                    {ex.sets?.map((set, j) => (
                      <View key={j} style={styles.detailSetRow}>
                        <Text style={styles.detailSetVal}>{j + 1}</Text>
                        <Text style={styles.detailSetVal}>{set.weightKg || "0"}</Text>
                        <Text style={styles.detailSetVal}>{set.reps || "0"}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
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
  subtitle: { color: colors.muted, fontSize: 16, marginBottom: 20 },

  summaryCard: { backgroundColor: colors.surface, borderRadius: 32, padding: 24, flexDirection: "row", alignItems: "center", marginBottom: 20, borderWidth: 1, borderColor: colors.border },
  summaryInfo: { flex: 1 },
  summaryValue: { color: colors.ink, fontSize: 36, fontWeight: "900" },
  summaryLabel: { color: colors.muted, fontSize: 10, fontWeight: "900", letterSpacing: 1, marginTop: 4 },
  summaryActions: { flex: 1.2 },
  quickStart: { height: 50 },

  aiBtn: { marginBottom: 32, borderColor: colors.primary + "40", height: 56 },

  routineCard: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: 20,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12
  },
  routineMain: { flex: 1 },
  routineName: { color: colors.ink, fontSize: 18, fontWeight: "800" },
  routineMeta: { color: colors.primary, fontSize: 10, fontWeight: "900", marginTop: 6, letterSpacing: 1 },
  routineSide: { flexDirection: "row", alignItems: "center", gap: 16 },
  deleteRoutineBtn: { padding: 8, backgroundColor: colors.surfaceAlt, borderRadius: 12 },

  emptyBox: { padding: 40, backgroundColor: colors.surface, borderRadius: 24, alignItems: "center", borderStyle: "dashed", borderWidth: 1, borderColor: colors.border },
  emptyText: { color: colors.muted, fontWeight: "700", fontSize: 14 },

  logItem: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    padding: 16,
    gap: 16
  },
  logIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.secondary + "15", alignItems: "center", justifyContent: "center" },
  logText: { flex: 1 },
  logTitle: { color: colors.ink, fontSize: 16, fontWeight: "800" },
  logMeta: { color: colors.muted, fontSize: 12, fontWeight: "600", marginTop: 2 },
  exerciseList: { color: colors.muted, fontSize: 11, marginTop: 4, fontStyle: "italic" },
  deleteButton: { padding: 8 },

  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.8)", justifyContent: "flex-end" },
  modalContent: { backgroundColor: colors.surface, borderTopLeftRadius: 32, borderTopRightRadius: 32, height: "80%", padding: 24 },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 24 },
  modalEyebrow: { color: colors.primary, fontSize: 10, fontWeight: "900", letterSpacing: 1.5 },
  modalTitle: { color: colors.ink, fontSize: 24, fontWeight: "900", marginTop: 4 },
  modalCloseBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surfaceAlt, alignItems: "center", justifyContent: "center" },
  modalScroll: { flex: 1 },

  detailExCard: { backgroundColor: colors.surfaceAlt, borderRadius: 20, padding: 20, marginBottom: 16, borderWidth: 1, borderColor: colors.border },
  detailExName: { color: colors.ink, fontSize: 18, fontWeight: "800", marginBottom: 16 },
  detailSetGrid: { gap: 8 },
  detailSetHeader: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.05)", paddingBottom: 8 },
  detailSetCol: { flex: 1, color: colors.muted, fontSize: 10, fontWeight: "900", textAlign: "center" },
  detailSetRow: { flexDirection: "row", paddingVertical: 4 },
  detailSetVal: { flex: 1, color: colors.ink, fontSize: 14, fontWeight: "700", textAlign: "center" }
});
