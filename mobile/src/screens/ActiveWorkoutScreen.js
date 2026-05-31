import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import { Alert, Image, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { api } from "../api/client";
import PrimaryButton from "../components/PrimaryButton";
import { colors, commonStyles, spacing } from "../theme";

export default function ActiveWorkoutScreen({ onFinish, initialRoutine }) {
  const [session, setSession] = useState({
    title: initialRoutine?.name || "Active Workout",
    routineId: initialRoutine?._id,
    startTime: new Date(),
    exercises: initialRoutine?.exercises?.map(e => ({
      exerciseId: e.exercise?._id || e.exercise, // Handle both object and ID
      name: e.exercise?.name || e.name || "Exercise",
      sets: e.sets?.map(s => ({ reps: String(s.reps || ""), weightKg: String(s.weightKg || ""), completed: false })) || []
    })) || []
  });

  const [exerciseModalVisible, setExerciseModalVisible] = useState(false);
  const [infoModalVisible, setInfoModalVisible] = useState(false);
  const [activeExInfo, setActiveExInfo] = useState(null);
  const [exercises, setExercises] = useState([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    loadExercises();
  }, [search]);

  async function loadExercises() {
    try {
      const payload = await api(`/workout-tracker/exercises?search=${search}`);
      setExercises(payload.exercises);
    } catch (err) {
      console.error(err);
    }
  }

  async function showInfo(exId) {
    if (!exId) return;

    // 1. Try to find in the already loaded search list
    let ex = exercises.find(e => String(e._id) === String(exId));
    
    if (ex) {
      setActiveExInfo(ex);
      setInfoModalVisible(true);
      return;
    }

    // 2. Fetch specific exercise by ID if not in list
    try {
      // Re-use search endpoint or add a get-by-id endpoint.
      // For now, search for nothing to get all and find it.
      const payload = await api(`/workout-tracker/exercises`);
      const found = payload.exercises.find(e => String(e._id) === String(exId));
      if (found) {
        setActiveExInfo(found);
        setInfoModalVisible(true);
      } else {
        Alert.alert("Notice", "Exercise details could not be found.");
      }
    } catch (err) {
      console.error("Failed to fetch exercise info:", err);
      Alert.alert("Error", "Could not load exercise instructions.");
    }
  }

  function addExercise(ex) {
    setSession(prev => ({
      ...prev,
      exercises: [...prev.exercises, {
        exerciseId: ex._id,
        name: ex.name,
        sets: [{ reps: "", weightKg: "", completed: false }]
      }]
    }));
    setExerciseModalVisible(false);
  }

  function addSet(exIndex) {
    const updated = [...session.exercises];
    const lastSet = updated[exIndex].sets[updated[exIndex].sets.length - 1];
    updated[exIndex].sets.push({ 
      reps: lastSet?.reps || "", 
      weightKg: lastSet?.weightKg || "", 
      completed: false 
    });
    setSession(prev => ({ ...prev, exercises: updated }));
  }

  function removeSet(exIndex, sIndex) {
    const updated = [...session.exercises];
    updated[exIndex].sets.splice(sIndex, 1);
    setSession(prev => ({ ...prev, exercises: updated }));
  }

  function removeExercise(exIndex) {
    const updated = [...session.exercises];
    updated.splice(exIndex, 1);
    setSession(prev => ({ ...prev, exercises: updated }));
  }

  function updateSet(exIndex, setIndex, field, value) {
    const updated = [...session.exercises];
    updated[exIndex].sets[setIndex][field] = value;
    setSession(prev => ({ ...prev, exercises: updated }));
  }

  function toggleSet(exIndex, setIndex) {
    const updated = [...session.exercises];
    updated[exIndex].sets[setIndex].completed = !updated[exIndex].sets[setIndex].completed;
    setSession(prev => ({ ...prev, exercises: updated }));
  }

  const [saveAsRoutine, setSaveAsRoutine] = useState(false);

  async function finish() {
    const completedExercises = session.exercises.filter(ex => ex.sets.some(s => s.completed));
    
    if (completedExercises.length === 0) {
      Alert.alert("Empty Workout", "Log at least one set to finish.");
      return;
    }

    try {
      // 1. Save Workout Log
      await api("/logs/workouts", {
        method: "POST",
        body: {
          title: session.title,
          routine: session.routineId,
          type: "strength",
          startTime: session.startTime,
          endTime: new Date(),
          durationMinutes: Math.max(1, Math.round((new Date() - session.startTime) / 60000)),
          date: new Date(),
          exercises: completedExercises.map(ex => ({
            exercise: ex.exerciseId,
            name: ex.name,
            sets: ex.sets.filter(s => s.completed).map(s => ({
              reps: Number(s.reps) || 0,
              weightKg: Number(s.weightKg) || 0
            }))
          }))
        }
      });

      // 2. Save as Routine if requested
      if (saveAsRoutine) {
        await api("/workout-tracker/routines", {
          method: "POST",
          body: {
            name: session.title,
            exercises: completedExercises.map(ex => ({
              exercise: ex.exerciseId,
              sets: ex.sets.filter(s => s.completed).map(s => ({
                reps: Number(s.reps) || 0,
                weightKg: Number(s.weightKg) || 0
              }))
            }))
          }
        });
      }

      onFinish();
    } catch (err) {
      Alert.alert("Error", err.message);
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <TextInput
            style={styles.titleInput}
            value={session.title}
            onChangeText={t => setSession(p => ({ ...p, title: t }))}
          />
          <Text style={styles.timer}>Active for {Math.round((new Date() - session.startTime) / 60000)}m</Text>
        </View>
        <PrimaryButton style={styles.finishBtn} onPress={finish}>Finish</PrimaryButton>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {(session?.exercises || []).map((ex, exIndex) => (
          <View key={`${ex?.name || exIndex}-${exIndex}`} style={styles.exerciseCard}>
            <View style={styles.exHeaderRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.exerciseName}>{ex?.name || "Exercise"}</Text>
              </View>
              <View style={styles.exHeaderActions}>
                <Pressable onPress={() => showInfo(ex.exerciseId)} style={styles.exHeaderAction}>
                  <Ionicons name="information-circle-outline" size={22} color={colors.primary} />
                </Pressable>
                <Pressable onPress={() => removeExercise(exIndex)} style={styles.exHeaderAction}>
                  <Ionicons name="trash-outline" size={20} color={colors.danger} />
                </Pressable>
              </View>
            </View>
            
            <View style={styles.setRowHeader}>
              <Text style={[styles.setCol, { width: 35 }]}>SET</Text>
              <Text style={[styles.setCol, { flex: 1.5 }]}>KG</Text>
              <Text style={[styles.setCol, { flex: 1.5 }]}>REPS</Text>
              <Text style={[styles.setCol, { width: 45 }]}></Text>
              <Text style={[styles.setCol, { width: 35 }]}></Text>
            </View>

            {(ex?.sets || []).map((set, sIndex) => (
              <View key={sIndex} style={[styles.setRow, set?.completed && styles.setRowCompleted]}>
                <Text style={[styles.setLabel, { width: 35 }]}>{sIndex + 1}</Text>
                <TextInput
                  style={[styles.setInput, { flex: 1.5 }]}
                  keyboardType="numeric"
                  value={String(set?.weightKg ?? "")}
                  onChangeText={v => updateSet(exIndex, sIndex, "weightKg", v)}
                  placeholder="0"
                  placeholderTextColor={colors.muted}
                />
                <TextInput
                  style={[styles.setInput, { flex: 1.5 }]}
                  keyboardType="numeric"
                  value={String(set?.reps ?? "")}
                  onChangeText={v => updateSet(exIndex, sIndex, "reps", v)}
                  placeholder="0"
                  placeholderTextColor={colors.muted}
                />
                <Pressable 
                  style={[styles.checkBtn, { width: 45 }, set?.completed && styles.checkBtnActive]} 
                  onPress={() => toggleSet(exIndex, sIndex)}
                >
                  <Ionicons name="checkmark" size={18} color={set?.completed ? colors.background : colors.muted} />
                </Pressable>
                <Pressable 
                  style={[styles.deleteSetBtn, { width: 35 }]} 
                  onPress={() => removeSet(exIndex, sIndex)}
                >
                  <Ionicons name="close-circle" size={18} color={colors.danger + "80"} />
                </Pressable>
              </View>
            ))}

            <PrimaryButton variant="ghost" style={styles.addSetBtn} onPress={() => addSet(exIndex)}>
              + Add Set
            </PrimaryButton>
          </View>
        ))}

        <PrimaryButton icon="add" variant="ghost" onPress={() => setExerciseModalVisible(true)}>
          Add Exercise
        </PrimaryButton>

        <Pressable 
          style={styles.checkboxRow} 
          onPress={() => setSaveAsRoutine(!saveAsRoutine)}
        >
          <View style={[styles.checkbox, saveAsRoutine && styles.checkboxActive]}>
            {saveAsRoutine && <Ionicons name="checkmark" size={16} color={colors.background} />}
          </View>
          <Text style={styles.checkboxLabel}>Save this workout as a routine</Text>
        </Pressable>
        
        <PrimaryButton variant="danger" style={styles.cancelBtn} onPress={onFinish}>
          Cancel Workout
        </PrimaryButton>
      </ScrollView>

      <Modal visible={exerciseModalVisible} animationType="slide" statusBarTranslucent>
        <View style={[styles.modalContainer, { paddingTop: 60 }]}>
          <View style={styles.modalHeader}>
            <Pressable 
              onPress={() => setExerciseModalVisible(false)} 
              style={({ pressed }) => [styles.modalBackBtn, pressed && { opacity: 0.6 }]}
              hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
            >
              <Ionicons name="chevron-back" size={32} color={colors.primary} />
            </Pressable>
            <View style={styles.modalTitleContainer}>
              <Text style={styles.modalTitle}>Add Exercise</Text>
              <Text style={styles.modalSubtitle}>Search system database</Text>
            </View>
            <View style={{ width: 44 }} />
          </View>
          
          <TextInput
            style={styles.searchInput}
            placeholder="Search exercises..."
            placeholderTextColor={colors.muted}
            value={search}
            onChangeText={setSearch}
          />

          <ScrollView style={styles.exerciseList}>
            {exercises.map(ex => (
              <Pressable key={ex._id} style={styles.exerciseItem} onPress={() => addExercise(ex)}>
                <View>
                  <Text style={styles.exItemName}>{ex.name}</Text>
                  <Text style={styles.exItemMeta}>{ex.muscleGroup} • {ex.equipment}</Text>
                </View>
                <Ionicons name="add-circle" size={24} color={colors.primary} />
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </Modal>

      <Modal visible={infoModalVisible} animationType="fade" transparent>
        <View style={styles.infoModalOverlay}>
          <View style={[styles.infoModalContent, commonStyles.shadow]}>
            <View style={styles.infoModalHeader}>
              <Text style={styles.infoModalTitle}>{activeExInfo?.name}</Text>
              <Pressable onPress={() => setInfoModalVisible(false)}>
                <Ionicons name="close-circle" size={26} color={colors.muted} />
              </Pressable>
            </View>

            <ScrollView>
              {activeExInfo?.imageUrl ? (
                <Image source={{ uri: activeExInfo.imageUrl }} style={styles.exInfoImage} />
              ) : (
                <View style={styles.exInfoImagePlaceholder}>
                  <Ionicons name="image-outline" size={40} color={colors.muted} />
                </View>
              )}

              <Text style={styles.infoSubtitle}>INSTRUCTIONS</Text>
              {(activeExInfo?.instructions || []).length > 0 ? (
                activeExInfo.instructions.map((step, idx) => (
                  <View key={idx} style={styles.instructionStep}>
                    <Text style={styles.stepNumber}>{idx + 1}</Text>
                    <Text style={styles.stepText}>{step}</Text>
                  </View>
                ))
              ) : (
                <Text style={styles.noInfoText}>No instructions available for this exercise yet.</Text>
              )}
            </ScrollView>
            
            <PrimaryButton style={{ marginTop: 20 }} onPress={() => setInfoModalVisible(false)}>
              Got it
            </PrimaryButton>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border
  },
  titleInput: {
    color: colors.ink,
    fontSize: 20,
    fontWeight: "900"
  },
  timer: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: "700",
    marginTop: 2
  },
  finishBtn: {
    minHeight: 40,
    paddingHorizontal: 16
  },
  scrollContent: {
    padding: 16
  },
  exerciseCard: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border
  },
  exHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16
  },
  exHeaderActions: {
    flexDirection: "row",
    gap: 12
  },
  exHeaderAction: {
    padding: 4
  },
  exerciseName: {
    color: colors.ink,
    fontSize: 18,
    fontWeight: "800"
  },
  setRowHeader: {
    flexDirection: "row",
    marginBottom: 8,
    paddingHorizontal: 8
  },
  setCol: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: "900",
    textAlign: "center"
  },
  setRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
    paddingVertical: 8,
    borderRadius: 12
  },
  setRowCompleted: {
    backgroundColor: "rgba(16, 185, 129, 0.05)"
  },
  setLabel: {
    color: colors.ink,
    fontWeight: "800",
    textAlign: "center"
  },
  setInput: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: 8,
    height: 36,
    marginHorizontal: 8,
    textAlign: "center",
    color: colors.ink,
    fontWeight: "700"
  },
  checkBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: colors.surfaceAlt,
    alignItems: "center",
    justifyContent: "center"
  },
  checkBtnActive: {
    backgroundColor: colors.primary
  },
  deleteSetBtn: {
    width: 30,
    alignItems: "center",
    justifyContent: "center"
  },
  addSetBtn: {
    marginTop: 8,
    minHeight: 40
  },
  cancelBtn: {
    marginTop: 20,
    backgroundColor: "transparent",
    borderWidth: 1.5,
    borderColor: colors.danger
  },
  checkboxRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 20,
    padding: 10
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.primary,
    marginRight: 10,
    alignItems: "center",
    justifyContent: "center"
  },
  checkboxActive: {
    backgroundColor: colors.primary
  },
  checkboxLabel: {
    color: colors.ink,
    fontSize: 15,
    fontWeight: "700"
  },
  modalContainer: {
    flex: 1,
    backgroundColor: colors.background,
    padding: 24
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 24,
    gap: 16
  },
  modalBackBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surfaceAlt,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border
  },
  modalTitleContainer: {
    flex: 1
  },
  modalTitle: {
    color: colors.ink,
    fontSize: 22,
    fontWeight: "900"
  },
  modalSubtitle: {
    color: colors.primary,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1,
    textTransform: "uppercase",
    marginTop: 2
  },
  searchInput: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: 14,
    height: 52,
    paddingHorizontal: 16,
    color: colors.ink,
    fontSize: 16,
    marginBottom: 16
  },
  exerciseItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border
  },
  exItemName: {
    color: colors.ink,
    fontSize: 16,
    fontWeight: "700"
  },
  exItemMeta: {
    color: colors.muted,
    fontSize: 13,
    marginTop: 4,
    textTransform: "capitalize"
  },
  infoModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.85)",
    justifyContent: "center",
    padding: 24
  },
  infoModalContent: {
    backgroundColor: colors.surface,
    borderRadius: 32,
    padding: 24,
    maxHeight: "80%",
    borderWidth: 1,
    borderColor: colors.border
  },
  infoModalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 20
  },
  infoModalTitle: {
    color: colors.ink,
    fontSize: 22,
    fontWeight: "900",
    flex: 1,
    marginRight: 10
  },
  infoSubtitle: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 1,
    marginBottom: 12,
    marginTop: 10
  },
  exInfoImage: {
    width: "100%",
    height: 200,
    borderRadius: 20,
    backgroundColor: colors.surfaceAlt,
    marginBottom: 20
  },
  exInfoImagePlaceholder: {
    width: "100%",
    height: 200,
    borderRadius: 20,
    backgroundColor: colors.surfaceAlt,
    marginBottom: 20,
    alignItems: "center",
    justifyContent: "center"
  },
  instructionStep: {
    flexDirection: "row",
    marginBottom: 12,
    gap: 12
  },
  stepNumber: {
    color: colors.primary,
    fontWeight: "900",
    fontSize: 14
  },
  stepText: {
    color: colors.ink,
    fontSize: 14,
    lineHeight: 20,
    flex: 1,
    fontWeight: "600"
  },
  noInfoText: {
    color: colors.muted,
    fontStyle: "italic",
    textAlign: "center",
    marginVertical: 20
  }
});
