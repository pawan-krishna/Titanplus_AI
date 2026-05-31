import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors } from "../theme";
import { getRelativeDateLabel, toISO } from "../utils/date";

export default function DateNavigator({ selectedDate, onDateChange }) {
  const changeDate = (days) => {
    const current = new Date(selectedDate);
    current.setDate(current.getDate() + days);
    onDateChange(toISO(current));
  };

  return (
    <View style={styles.container}>
      <Pressable style={styles.arrow} onPress={() => changeDate(-1)}>
        <Ionicons name="chevron-back" size={20} color={colors.primary} />
      </Pressable>
      
      <View style={styles.labelContainer}>
        <Text style={styles.dateLabel}>{getRelativeDateLabel(selectedDate)}</Text>
      </View>

      <Pressable style={styles.arrow} onPress={() => changeDate(1)}>
        <Ionicons name="chevron-forward" size={20} color={colors.primary} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
    borderRadius: 16,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 24,
  },
  arrow: {
    padding: 8,
  },
  labelContainer: {
    minWidth: 140,
    alignItems: "center",
  },
  dateLabel: {
    color: colors.ink,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1.5,
  },
});
