import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View, Modal, TextInput } from "react-native";
import { api } from "../api/client";
import Field from "../components/Field";
import PrimaryButton from "../components/PrimaryButton";
import SectionHeader from "../components/SectionHeader";
import { colors, spacing } from "../theme";
import { useAuth } from "../context/AuthContext";
import { todayISO } from "../utils/date";

function SquadCard({ squad, onPress }) {
  return (
    <Pressable style={styles.squadCard} onPress={onPress}>
      <View style={styles.squadIconBox}>
        <Ionicons name="shield-half" size={24} color={colors.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.squadName}>{squad.name}</Text>
        <Text style={styles.squadMeta}>{squad.inviteCode} // {squad.members?.length || 0} OPERATIVES</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={colors.muted} />
    </Pressable>
  );
}

function LeaderboardRow({ member, rank }) {
  const isFirst = rank === 1;
  const isSecond = rank === 2;
  const isThird = rank === 3;

  return (
    <View style={[styles.leaderboardRow, isFirst && styles.leaderboardFirst]}>
      <View style={[
        styles.rankBox, 
        isFirst && styles.rankBoxFirst,
        isSecond && styles.rankBoxSecond,
        isThird && styles.rankBoxThird
      ]}>
        {isFirst ? (
          <Ionicons name="trophy" size={16} color="#FFD700" />
        ) : (
          <Text style={[styles.rankText, isFirst && styles.rankTextFirst]}>{rank}</Text>
        )}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.memberName}>{member.name}</Text>
        <Text style={styles.memberProtocol}>{member.activeProtocol}</Text>
      </View>
      <View style={styles.scoreBox}>
        <Text style={[styles.scoreValue, isFirst && styles.scoreValueFirst]}>{member.commanderScore}</Text>
        <Text style={styles.scoreLabel}>PTS</Text>
      </View>
    </View>
  );
}

export default function SquadHubScreen({ onBack }) {
  const { user, refreshProfile } = useAuth();
  const [squads, setSquads] = useState([]);
  const [activeSquad, setActiveSquad] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [inviteCode, setInviteCode] = useState("");
  const [newSquadName, setNewSquadName] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const listPayload = await api("/squads");
      const list = listPayload.squads || [];
      setSquads(list);

      if (list.length > 0) {
        // Find existing active squad in new list or pick first
        const currentId = activeSquad?.id || activeSquad?._id;
        const toLoad = currentId ? list.find(s => s._id === currentId || s.id === currentId) : list[0];
        
        const details = await api(`/squads/${toLoad._id || toLoad.id}?date=${todayISO()}`);
        setActiveSquad(details);
      } else {
        setActiveSquad(null);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleJoin() {
    const cleanedCode = inviteCode.trim().toUpperCase();
    if (!cleanedCode) return;
    setRefreshing(true);
    try {
      await api("/squads/join", { method: "POST", body: { inviteCode: cleanedCode } });
      setShowJoinModal(false);
      setInviteCode("");
      await refreshProfile();
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setRefreshing(false);
    }
  }

  async function handleCreate() {
    if (!newSquadName) return;
    setRefreshing(true);
    try {
      await api("/squads/create", { method: "POST", body: { name: newSquadName } });
      setShowCreateModal(false);
      setNewSquadName("");
      await refreshProfile();
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setRefreshing(false);
    }
  }

  if (loading && !refreshing) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.primary} />
        <Text style={styles.loadingText}>INITIALIZING TACTICAL NET...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          {onBack && (
            <Pressable onPress={onBack} style={styles.backBtn}>
              <Ionicons name="chevron-back" size={24} color={colors.ink} />
            </Pressable>
          )}
          <View>
            <Text style={styles.eyebrow}>TACTICAL COMMAND</Text>
            <Text style={styles.title}>Squad Hub</Text>
          </View>
        </View>

        <View style={styles.actionSection}>
          <PrimaryButton variant="ghost" icon="add" style={styles.actionBtn} onPress={() => setShowJoinModal(true)}>
            Join Squad
          </PrimaryButton>
          <PrimaryButton icon="rocket" style={styles.actionBtn} onPress={() => setShowCreateModal(true)}>
            Commission Squad
          </PrimaryButton>
        </View>

        {activeSquad ? (
          <>
            <View style={[styles.activeSquadHeader, { marginTop: 32 }]}>
              <View style={{ flex: 1 }}>
                <Text style={styles.activeSquadName}>{activeSquad.name}</Text>
                <Text style={styles.activeSquadCode}>INVITE CODE: {activeSquad.inviteCode}</Text>
              </View>
              <Pressable style={styles.switchSquadBtn} onPress={() => { setActiveSquad(null); load(); }}>
                <Text style={styles.switchSquadText}>DISCONNECT</Text>
              </Pressable>
            </View>

            <SectionHeader title="SQUAD LEADERBOARD" />
            <View style={styles.leaderboardBox}>
              {activeSquad.members?.map((member, idx) => (
                <LeaderboardRow key={member.id} member={member} rank={idx + 1} />
              ))}
            </View>

            <SectionHeader title="TACTICAL TELEMETRY" />
            {activeSquad.members?.map((member) => (
              <View key={member.id} style={styles.telemetryCard}>
                <View style={styles.telemetryHeader}>
                  <Text style={styles.telemetryName}>{member.name}</Text>
                  <View style={styles.uplinkStatus}>
                    <View style={styles.uplinkDot} />
                    <Text style={styles.uplinkText}>UPLINK: ACTIVE</Text>
                  </View>
                </View>
                <View style={styles.telemetryGrid}>
                  <View style={styles.telemetryItem}>
                    <Text style={styles.telemetryVal}>{member.telemetry.calories}</Text>
                    <Text style={styles.telemetryLab}>KCAL</Text>
                  </View>
                  <View style={styles.telemetryItem}>
                    <Text style={styles.telemetryVal}>{member.telemetry.workoutMinutes}m</Text>
                    <Text style={styles.telemetryLab}>ACTIVE</Text>
                  </View>
                  <View style={styles.telemetryItem}>
                    <Text style={styles.telemetryVal}>{Math.round((member.telemetry.waterMl / (member.telemetry.waterGoalMl || 3000)) * 100)}%</Text>
                    <Text style={styles.telemetryLab}>HYDRATE</Text>
                  </View>
                </View>
                <Text style={styles.protocolTag}>PROTOCOL: {member.activeProtocol}</Text>
              </View>
            ))}
          </>
        ) : (
          <>
            {squads.length > 0 ? (
              <>
                <SectionHeader title="YOUR TACTICAL UNITS" />
                {squads.map(s => (
                  <SquadCard key={s._id || s.id} squad={s} onPress={() => setActiveSquad(s)} />
                ))}
              </>
            ) : (
              <View style={styles.emptyBox}>
                <Ionicons name="people-outline" size={48} color={colors.muted} />
                <Text style={styles.emptyText}>No squads detected in system. Join an existing unit or commission a new one.</Text>
              </View>
            )}
          </>
        )}

        {!!error && <Text style={styles.error}>{error}</Text>}
      </ScrollView>

      {/* Join Modal */}
      <Modal visible={showJoinModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>JOIN TACTICAL UNIT</Text>
            <Field label="INVITE CODE" value={inviteCode} onChangeText={v => setInviteCode(v.toUpperCase())} placeholder="XXXXXX" />
            <PrimaryButton loading={refreshing} onPress={handleJoin} style={styles.modalBtn}>INITIALIZE LINK</PrimaryButton>
            <Pressable onPress={() => setShowJoinModal(false)} style={styles.modalClose}>
              <Text style={styles.modalCloseText}>CANCEL MISSION</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Create Modal */}
      <Modal visible={showCreateModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>COMMISSION NEW SQUAD</Text>
            <Field label="SQUAD DESIGNATION" value={newSquadName} onChangeText={setNewSquadName} placeholder="e.g. ALPHA TEAM" />
            <PrimaryButton loading={refreshing} onPress={handleCreate} style={styles.modalBtn}>ESTABLISH COMMAND</PrimaryButton>
            <Pressable onPress={() => setShowCreateModal(false)} style={styles.modalClose}>
              <Text style={styles.modalCloseText}>CANCEL MISSION</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 24, paddingBottom: 100 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background },
  loadingText: { color: colors.primary, fontSize: 10, fontWeight: "900", letterSpacing: 2, marginTop: 16 },
  header: { flexDirection: "row", alignItems: "center", marginBottom: 32 },
  eyebrow: { color: colors.primary, fontSize: 10, fontWeight: "900", letterSpacing: 2 },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.border },
  title: { color: colors.ink, fontSize: 32, fontWeight: "900", marginLeft: 16 },

  activeSquadHeader: { backgroundColor: colors.surface, borderRadius: 24, padding: 20, marginBottom: 32, borderWidth: 1, borderColor: colors.primary + "40", flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  activeSquadName: { color: colors.ink, fontSize: 20, fontWeight: "900" },
  activeSquadCode: { color: colors.primary, fontSize: 10, fontWeight: "900", marginTop: 4, letterSpacing: 1 },
  switchSquadBtn: { padding: 8, backgroundColor: colors.surfaceAlt, borderRadius: 8, borderWidth: 1, borderColor: colors.border },
  switchSquadText: { color: colors.muted, fontSize: 8, fontWeight: "900" },

  squadCard: { flexDirection: "row", alignItems: "center", backgroundColor: colors.surface, padding: 20, borderRadius: 24, marginBottom: 12, borderWidth: 1, borderColor: colors.border },
  squadIconBox: { width: 48, height: 48, borderRadius: 16, backgroundColor: colors.primary + "15", alignItems: "center", justifyContent: "center", marginRight: 16 },
  squadName: { color: colors.ink, fontSize: 18, fontWeight: "800" },
  squadMeta: { color: colors.muted, fontSize: 10, fontWeight: "900", marginTop: 4, letterSpacing: 1 },

  leaderboardBox: { backgroundColor: colors.surface, borderRadius: 32, padding: 8, marginBottom: 32, borderWidth: 1, borderColor: colors.border },
  leaderboardRow: { flexDirection: "row", alignItems: "center", padding: 16, gap: 16 },
  leaderboardFirst: { backgroundColor: "rgba(255, 215, 0, 0.05)", borderRadius: 24, borderWidth: 1, borderColor: "rgba(255, 215, 0, 0.2)" },
  rankBox: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.surfaceAlt, alignItems: "center", justifyContent: "center" },
  rankBoxFirst: { backgroundColor: "rgba(255, 215, 0, 0.2)", borderWidth: 1, borderColor: "#FFD700" },
  rankBoxSecond: { backgroundColor: "rgba(192, 192, 192, 0.2)", borderWidth: 1, borderColor: "#C0C0C0" },
  rankBoxThird: { backgroundColor: "rgba(205, 127, 50, 0.2)", borderWidth: 1, borderColor: "#CD7F32" },
  rankText: { color: colors.muted, fontSize: 12, fontWeight: "900" },
  rankTextFirst: { color: "#FFD700" },
  memberName: { color: colors.ink, fontSize: 16, fontWeight: "800" },
  memberProtocol: { color: colors.primary, fontSize: 9, fontWeight: "900", marginTop: 2, letterSpacing: 0.5 },
  scoreBox: { alignItems: "flex-end" },
  scoreValue: { color: colors.primary, fontSize: 18, fontWeight: "900" },
  scoreValueFirst: { color: "#FFD700" },
  scoreLabel: { color: colors.muted, fontSize: 8, fontWeight: "900" },

  telemetryCard: { backgroundColor: colors.surface, borderRadius: 32, padding: 24, marginBottom: 16, borderWidth: 1, borderColor: colors.border },
  telemetryHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
  telemetryName: { color: colors.ink, fontSize: 18, fontWeight: "900" },
  uplinkStatus: { flexDirection: "row", alignItems: "center", gap: 6 },
  uplinkDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.success || "#10B981" },
  uplinkText: { color: colors.success || "#10B981", fontSize: 8, fontWeight: "900", letterSpacing: 1 },
  telemetryGrid: { flexDirection: "row", justifyContent: "space-between", marginBottom: 20 },
  telemetryItem: { alignItems: "center" },
  telemetryVal: { color: colors.ink, fontSize: 20, fontWeight: "900" },
  telemetryLab: { color: colors.muted, fontSize: 8, fontWeight: "900", marginTop: 4 },
  protocolTag: { color: colors.primary, fontSize: 10, fontWeight: "900", letterSpacing: 1, textAlign: "center", padding: 10, backgroundColor: colors.surfaceAlt, borderRadius: 12 },

  actionSection: { gap: 12, marginTop: 20 },
  actionBtn: { height: 60 },
  emptyBox: { padding: 60, alignItems: "center", gap: 16 },
  emptyText: { color: colors.muted, textAlign: "center", fontSize: 14, fontWeight: "600", lineHeight: 22 },
  error: { color: colors.danger, textAlign: "center", marginTop: 20, fontWeight: "700" },

  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.9)", justifyContent: "center", padding: 24 },
  modalContent: { backgroundColor: colors.surface, borderRadius: 32, padding: 32, borderWidth: 1, borderColor: colors.primary },
  modalTitle: { color: colors.ink, fontSize: 18, fontWeight: "900", letterSpacing: 2, marginBottom: 24, textAlign: "center" },
  modalBtn: { marginTop: 12, height: 60 },
  modalClose: { marginTop: 20, alignItems: "center" },
  modalCloseText: { color: colors.muted, fontSize: 10, fontWeight: "900", letterSpacing: 1 }
});
