import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text } from "react-native";
import { colors } from "../theme";

export default function PrimaryButton({
  children,
  icon,
  loading,
  variant = "primary",
  style,
  textStyle,
  ...props
}) {
  const isGhost = variant === "ghost";
  const isDanger = variant === "danger";

  return (
    <Pressable
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        isGhost && styles.ghost,
        isDanger && styles.danger,
        pressed && styles.pressed,
        props.disabled && styles.disabled,
        style
      ]}
      {...props}
    >
      {loading ? (
        <ActivityIndicator color={isGhost ? colors.primary : colors.background} />
      ) : (
        <>
          {!!icon && (
            <Ionicons
              name={icon}
              size={20}
              color={isGhost ? colors.primary : colors.background}
              style={styles.icon}
            />
          )}
          <Text style={[styles.text, isGhost && styles.ghostText, textStyle]}>{children}</Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 56,
    borderRadius: 16,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    paddingHorizontal: 20
  },
  ghost: {
    backgroundColor: "transparent",
    borderWidth: 1.5,
    borderColor: colors.border
  },
  danger: {
    backgroundColor: colors.danger
  },
  pressed: {
    opacity: 0.8
  },
  disabled: {
    opacity: 0.4
  },
  icon: {
    marginRight: 10
  },
  text: {
    color: colors.background,
    fontWeight: "900",
    fontSize: 16,
    letterSpacing: 0.5
  },
  ghostText: {
    color: colors.primary
  }
});

