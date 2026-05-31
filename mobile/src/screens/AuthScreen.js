import React, { useEffect, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View, Pressable } from "react-native";
import * as WebBrowser from "expo-web-browser";
import * as Google from "expo-auth-session/providers/google";
import Field from "../components/Field";
import PrimaryButton from "../components/PrimaryButton";
import SectionHeader from "../components/SectionHeader";
import { useAuth } from "../context/AuthContext";
import { colors } from "../theme";

WebBrowser.maybeCompleteAuthSession();

export default function AuthScreen() {
  const { login, register, googleLogin } = useAuth();
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    heightCm: "",
    weightKg: "",
    targetWeightKg: "",
    dailyCalorieGoal: "2000",
    dailyProteinGoal: "120",
    dailyCarbGoal: "220",
    dailyFatGoal: "65",
    dailyWaterGoalMl: "3000"
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  /*
  const [request, response, promptAsync] = Google.useAuthRequest({
    androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID,
    iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
    webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
  });

  useEffect(() => {
    if (response?.type === "success") {
      const { id_token } = response.params;
      handleGoogleLogin(id_token);
    }
  }, [response]);

  async function handleGoogleLogin(idToken) {
    setLoading(true);
    setError("");
    try {
      await googleLogin(idToken);
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  }
  */

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function numberOrUndefined(value) {
    const numberValue = Number(value);
    return Number.isFinite(numberValue) && value !== "" ? numberValue : undefined;
  }

  async function submit() {
    setLoading(true);
    setError("");

    try {
      if (mode === "login") {
        await login(form.email.trim().toLowerCase(), form.password);
      } else {
        await register({
          name: form.name.trim(),
          email: form.email.trim().toLowerCase(),
          password: form.password,
          heightCm: numberOrUndefined(form.heightCm),
          weightKg: numberOrUndefined(form.weightKg),
          targetWeightKg: numberOrUndefined(form.targetWeightKg),
          dailyCalorieGoal: numberOrUndefined(form.dailyCalorieGoal),
          dailyProteinGoal: numberOrUndefined(form.dailyProteinGoal),
          dailyCarbGoal: numberOrUndefined(form.dailyCarbGoal),
          dailyFatGoal: numberOrUndefined(form.dailyFatGoal),
          dailyWaterGoalMl: numberOrUndefined(form.dailyWaterGoalMl)
        });
      }
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setLoading(false);
    }
  }

  const isRegistering = mode === "register";

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={styles.safe}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          {isRegistering && (
            <Pressable onPress={() => setMode("login")} style={styles.backBtn}>
              <Ionicons name="chevron-back" size={24} color={colors.ink} />
            </Pressable>
          )}
          <View style={{ flex: 1 }} />
        </View>

        <View style={styles.brandMark}>
          <View style={styles.pulseInner}>
            <Text style={styles.brandInitial}>T</Text>
          </View>
        </View>
        <Text style={styles.title}>TitanPulse AI</Text>
        <Text style={styles.subtitle}>Elite AI intelligence for macros, training, and physique architecture.</Text>

        {!isRegistering ? (
          <View style={styles.loginForm}>
            <Field
              label="EMAIL UPLINK"
              value={form.email}
              onChangeText={(value) => update("email", value)}
              placeholder="commander@titanpulse.ai"
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <Field
              label="SECURITY ACCESS KEY"
              value={form.password}
              onChangeText={(value) => update("password", value)}
              placeholder="Minimum 6 characters"
              secureTextEntry
            />

            {!!error && <Text style={styles.error}>{error}</Text>}
            
            <PrimaryButton
              icon="log-in-outline"
              loading={loading}
              disabled={loading}
              onPress={submit}
              style={styles.submit}
            >
              INITIALIZE SESSION
            </PrimaryButton>

            {/* 
            <View style={styles.divider}>
              <View style={styles.line} />
              <Text style={styles.dividerText}>OR UPLINK VIA</Text>
              <View style={styles.line} />
            </View>

            <Pressable 
              style={styles.googleBtn} 
              onPress={() => promptAsync()}
              disabled={!request || loading}
            >
              <Ionicons name="logo-google" size={20} color={colors.ink} />
              <Text style={styles.googleBtnText}>GOOGLE ACCOUNT</Text>
            </Pressable>
            */}

            <Pressable style={styles.switchLink} onPress={() => setMode("register")}>
              <Text style={styles.switchText}>New Commander? <Text style={styles.switchHighlight}>Request Access</Text></Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.registerForm}>
            <SectionHeader title="IDENTIFICATION" />
            <Field
              label="FULL NAME"
              value={form.name}
              onChangeText={(value) => update("name", value)}
              placeholder="Enter name"
              autoCapitalize="words"
            />
            <Field
              label="EMAIL ADDRESS"
              value={form.email}
              onChangeText={(value) => update("email", value)}
              placeholder="you@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <Field
              label="ACCESS KEY"
              value={form.password}
              onChangeText={(value) => update("password", value)}
              placeholder="Minimum 6 characters"
              secureTextEntry
            />

            <SectionHeader title="BIOMETRIC BASELINE" />
            <View style={styles.twoCol}>
              <Field
                label="HEIGHT (CM)"
                value={form.heightCm}
                onChangeText={(value) => update("heightCm", value)}
                keyboardType="numeric"
                style={styles.col}
              />
              <Field
                label="WEIGHT (KG)"
                value={form.weightKg}
                onChangeText={(value) => update("weightKg", value)}
                keyboardType="numeric"
                style={styles.col}
              />
            </View>
            <Field
              label="TARGET MASS (KG)"
              value={form.targetWeightKg}
              onChangeText={(value) => update("targetWeightKg", value)}
              keyboardType="numeric"
            />

            {!!error && <Text style={styles.error}>{error}</Text>}
            
            <PrimaryButton
              icon="person-add-outline"
              loading={loading}
              disabled={loading}
              onPress={submit}
              style={styles.submit}
            >
              CREATE COMMANDER PROFILE
            </PrimaryButton>

            <Pressable style={styles.switchLink} onPress={() => setMode("login")}>
              <Text style={styles.switchText}>Already registered? <Text style={styles.switchHighlight}>Return to Login</Text></Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background
  },
  content: {
    flexGrow: 1,
    padding: 24,
    paddingBottom: 60
  },
  header: {
    flexDirection: "row",
    height: 40,
    alignItems: "center",
    marginBottom: 20
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border
  },
  brandMark: {
    alignItems: "center",
    alignSelf: "center",
    backgroundColor: colors.surface,
    borderRadius: 20,
    height: 72,
    justifyContent: "center",
    marginBottom: 20,
    width: 72,
    borderWidth: 1.5,
    borderColor: colors.primary,
    shadowColor: colors.primary,
    shadowOpacity: 0.5,
    shadowRadius: 15,
    elevation: 10
  },
  pulseInner: {
    width: 50,
    height: 50,
    borderRadius: 15,
    backgroundColor: colors.primary + "15",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.primary + "30"
  },
  brandInitial: {
    color: colors.primary,
    fontSize: 32,
    fontWeight: "900",
    textShadowColor: colors.primary,
    textShadowRadius: 8
  },
  title: {
    color: colors.ink,
    fontSize: 40,
    fontWeight: "900",
    textAlign: "center"
  },
  subtitle: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 40,
    marginTop: 8,
    textAlign: "center",
    fontWeight: "600"
  },
  loginForm: {
    gap: 16
  },
  registerForm: {
    gap: 12
  },
  twoCol: {
    flexDirection: "row",
    gap: 12
  },
  col: {
    flex: 1
  },
  submit: {
    marginTop: 20,
    height: 56
  },
  error: {
    color: colors.danger,
    fontWeight: "700",
    marginTop: 10,
    textAlign: "center"
  },
  switchLink: {
    marginTop: 32,
    alignItems: "center"
  },
  switchText: {
    color: colors.muted,
    fontSize: 14,
    fontWeight: "600"
  },
  switchHighlight: {
    color: colors.primary,
    fontWeight: "800"
  },
  divider: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 24,
    gap: 12
  },
  line: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border
  },
  dividerText: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1.5
  },
  googleBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    height: 56,
    borderRadius: 16,
    gap: 12
  },
  googleBtnText: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: "800",
    letterSpacing: 0.5
  }
});
