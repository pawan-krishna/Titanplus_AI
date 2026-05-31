import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { StatusBar } from "expo-status-bar";
import React, { useState } from "react";
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View, Modal } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { AuthProvider, useAuth } from "./src/context/AuthContext";
import AuthScreen from "./src/screens/AuthScreen";
import OnboardingScreen from "./src/screens/OnboardingScreen";
import CoachScreen from "./src/screens/CoachScreen";
import DashboardScreen from "./src/screens/DashboardScreen";
import FoodScreen from "./src/screens/FoodScreen";
import HealthScreen from "./src/screens/HealthScreen";
import ProfileScreen from "./src/screens/ProfileScreen";
import SquadHubScreen from "./src/screens/SquadHubScreen";
import WorkoutScreen from "./src/screens/WorkoutScreen";
import AssistantScreen from "./src/screens/AssistantScreen";
import WeightTrendScreen from "./src/screens/WeightTrendScreen";
import ExpenditureScreen from "./src/screens/ExpenditureScreen";
import NutritionOverviewScreen from "./src/screens/NutritionOverviewScreen";
import { colors } from "./src/theme";

const tabs = [
  { key: "dashboard", label: "Dashboard", icon: "grid-outline" },
  { key: "food", label: "Food Log", icon: "restaurant-outline" },
  { key: "action", label: "", icon: "add", isAction: true },
  { key: "strategy", label: "Strategy", icon: "rocket-outline" },
  { key: "squad_hub", label: "Squads", icon: "people-outline" }
];

function QuickAddModal({ visible, onClose, onNavigate }) {
  const options = [
    { label: "Log Food", icon: "restaurant", color: colors.secondary, target: "food" },
    { label: "Log Workout", icon: "barbell", color: colors.primary, target: "workout" },
    { label: "Weight", icon: "speedometer", color: "#AF52DE", target: "health" },
    { label: "Water", icon: "water", color: "#64D2FF", target: "health" }
  ];

  return (
    <Modal visible={visible} transparent animationType="fade">
      <Pressable style={styles.modalOverlay} onPress={onClose}>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>Quick Add</Text>
          <View style={styles.modalGrid}>
            {options.map((opt) => (
              <Pressable 
                key={opt.label} 
                style={styles.modalOption} 
                onPress={() => {
                  onClose();
                  onNavigate(opt.target);
                }}
              >
                <View style={[styles.modalIcon, { backgroundColor: opt.color + "20" }]}>
                  <Ionicons name={opt.icon} size={28} color={opt.color} />
                </View>
                <Text style={styles.modalOptionLabel}>{opt.label}</Text>
              </Pressable>
            ))}
          </View>
          <Pressable style={styles.modalClose} onPress={onClose}>
            <Ionicons name="close" size={24} color={colors.ink} />
          </Pressable>
        </View>
      </Pressable>
    </Modal>
  );
}

function ActiveScreen({ tab, setTab }) {
  const onBackToDash = () => setTab("dashboard");
  const onBackToFood = () => setTab("food");
  const onBackToMore = () => setTab("more");

  if (tab === "food") return <FoodScreen onNavigate={setTab} onBack={onBackToDash} />;
  if (tab === "strategy") return <CoachScreen onBack={onBackToDash} />;
  if (tab === "more") return <ProfileScreen onNavigate={setTab} onBack={onBackToDash} />;
  if (tab === "weight_trend") return <WeightTrendScreen onBack={onBackToDash} />;
  if (tab === "expenditure") return <ExpenditureScreen onBack={onBackToDash} />;
  if (tab === "nutrition_overview") return <NutritionOverviewScreen onBack={onBackToFood} />;
  if (tab === "assistant") return <AssistantScreen onBack={onBackToMore} />;
  if (tab === "squad_hub") return <SquadHubScreen onBack={onBackToMore} />;
  if (tab === "workout") return <WorkoutScreen onBack={onBackToDash} />;
  if (tab === "health") return <HealthScreen onBack={onBackToDash} />;
  return <DashboardScreen goTo={setTab} />;
}

function AppShell() {
  const { bootstrapping, token, user } = useAuth();
  const [activeTab, setActiveTab] = useState("dashboard");
  const [showQuickAdd, setShowQuickAdd] = useState(false);

  if (bootstrapping) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.primary} />
        <Text style={styles.loadingText}>Initializing TitanPulse AI</Text>
      </View>
    );
  }

  if (!token) {
    return <AuthScreen />;
  }

  // Mandatory Onboarding if no weight is set (proxy for new user)
  if (!user?.weightKg) {
    return <OnboardingScreen />;
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <StatusBar style="light" />
      <View style={styles.content}>
        <ActiveScreen tab={activeTab} setTab={setActiveTab} />
      </View>

      {activeTab !== "assistant" && (
        <Pressable 
          style={styles.floatingGolu} 
          onPress={() => setActiveTab("assistant")}
        >
          <Ionicons name="chatbubbles" size={28} color={colors.primary} />
        </Pressable>
      )}
      
      <QuickAddModal visible={showQuickAdd} onClose={() => setShowQuickAdd(false)} onNavigate={setActiveTab} />

      {activeTab !== "assistant" && (
        <View style={styles.tabShell}>
          <View style={styles.tabBar}>
            {tabs.map((tab) => {
              const isActive = tab.key === activeTab;
              
              if (tab.isAction) {
                return (
                  <Pressable
                    key={tab.key}
                    onPress={() => setShowQuickAdd(true)}
                    style={styles.actionButtonContainer}
                  >
                    <View style={styles.actionButton}>
                      <Ionicons name="add" size={32} color={colors.ink} />
                    </View>
                  </Pressable>
                );
              }

              return (
                <Pressable
                  key={tab.key}
                  onPress={() => setActiveTab(tab.key)}
                  style={styles.tabButton}
                >
                  <Ionicons 
                    name={isActive ? tab.icon.replace("-outline", "") : tab.icon} 
                    size={24} 
                    color={isActive ? colors.primary : colors.muted} 
                  />
                  <Text style={[styles.tabLabel, isActive && styles.tabLabelActive]}>{tab.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.background
  },
  loadingText: {
    color: colors.muted,
    marginTop: 10
  },
  content: {
    flex: 1
  },
  tabShell: {
    backgroundColor: "transparent",
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingBottom: Platform.OS === "ios" ? 34 : 12,
    paddingHorizontal: 20
  },
  floatingGolu: {
    position: "absolute",
    bottom: Platform.OS === "ios" ? 110 : 90,
    left: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.surfaceAlt,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.ink,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
    zIndex: 100
  },
  tabBar: {
    flexDirection: "row",
    backgroundColor: "rgba(28, 28, 30, 0.95)",
    borderRadius: 35,
    height: 70,
    alignItems: "center",
    justifyContent: "space-around",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
    paddingHorizontal: 10
  },
  tabButton: {
    alignItems: "center",
    justifyContent: "center",
    flex: 1
  },
  tabLabel: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: "500",
    marginTop: 4
  },
  tabLabelActive: {
    color: colors.primary,
    fontWeight: "700"
  },
  actionButtonContainer: {
    marginTop: -40,
    alignItems: "center",
    justifyContent: "center"
  },
  actionButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 10,
    borderWidth: 4,
    borderColor: colors.background
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.8)",
    justifyContent: "flex-end"
  },
  modalContent: {
    backgroundColor: colors.surfaceAlt,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    padding: 30,
    paddingBottom: 50
  },
  modalTitle: {
    color: colors.ink,
    fontSize: 24,
    fontWeight: "800",
    marginBottom: 24,
    textAlign: "center"
  },
  modalGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between"
  },
  modalOption: {
    width: "48%",
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 20,
    alignItems: "center",
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border
  },
  modalIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12
  },
  modalOptionLabel: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: "600"
  },
  modalClose: {
    alignSelf: "center",
    marginTop: 20,
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border
  }
});
