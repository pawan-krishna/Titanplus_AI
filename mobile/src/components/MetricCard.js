import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, View, Pressable } from "react-native";
import { colors, commonStyles } from "../theme";

export default function MetricCard({ 
  label = "Metric", 
  value = "--", 
  caption = "", 
  icon = "stats-chart", 
  tone = colors.primary, 
  softTone,
  onPress
}) {
  const bg = softTone || (tone + "20");
  return (
    <Pressable 
      onPress={onPress} 
      style={({ pressed }) => [
        styles.card, 
        commonStyles.shadow,
        pressed && { opacity: 0.7, transform: [{ scale: 0.98 }] }
      ]}
    >
      <View style={[styles.iconWrap, { backgroundColor: bg }]}>
        <Ionicons name={icon || "stats-chart"} size={19} color={tone || colors.primary} />
      </View>
      <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>
        {String(value ?? "--")}
      </Text>
      <Text style={styles.label}>{label}</Text>
      {!!caption && <Text style={styles.caption}>{caption}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: 148,
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 12
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12
  },
  value: {
    color: colors.ink,
    fontSize: 26,
    fontWeight: "900"
  },
  label: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: "700",
    marginTop: 2
  },
  caption: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: "800",
    marginTop: 6
  }
});

