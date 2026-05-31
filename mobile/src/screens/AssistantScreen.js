import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import React, { useState, useRef, useEffect } from "react";
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View, KeyboardAvoidingView, Platform } from "react-native";
import { api } from "../api/client";
import { colors, spacing } from "../theme";

export default function AssistantScreen({ onBack }) {
  const [messages, setMessages] = useState([
    { role: "assistant", content: "Hello, I am Golu AI. I provide tactical advice on nutrition, training, and physique architecture. How can I assist, Commander?" }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [photo, setPhoto] = useState(null);
  const scrollRef = useRef();
  const inactivityTimer = useRef(null);

  // Auto-delete context/history after 10 mins of silence to save local AI RAM
  function startInactivityTimer() {
    if (inactivityTimer.current) clearTimeout(inactivityTimer.current);
    inactivityTimer.current = setTimeout(() => {
      resetChat();
      console.log("🕒 Golu AI: Context cleared due to inactivity.");
    }, 600000); // 10 minutes
  }

  function resetChat() {
    setMessages([{ role: "assistant", content: "Session refreshed. Golu AI is ready for new tactical input." }]);
    setPhoto(null);
    setInput("");
  }

  useEffect(() => {
    return () => {
      if (inactivityTimer.current) clearTimeout(inactivityTimer.current);
    };
  }, []);

  async function choosePhoto() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.7,
      base64: true
    });
    if (!result.canceled) {
      setPhoto(result.assets[0]);
    }
  }

  async function sendMessage() {
    if (!input.trim() && !photo) return;
    
    startInactivityTimer(); // Reset the auto-delete timer

    const userMsg = { role: "user", content: input, image: photo?.uri };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    
    const currentInput = input;
    const currentPhoto = photo;
    
    setInput("");
    setPhoto(null);
    setLoading(true);

    try {
      const payload = await api("/ai/assistant", {
        method: "POST",
        body: {
          messages: newMessages,
          imageBase64: currentPhoto?.base64
        }
      });
      
      const fullReply = payload.reply;
      let currentDisplay = "";
      const aiMsgIndex = newMessages.length;
      
      setMessages(prev => [...prev, { role: "assistant", content: "" }]);
      
      for (let i = 0; i < fullReply.length; i++) {
        currentDisplay += fullReply[i];
        await new Promise(r => setTimeout(r, 15)); 
        
        setMessages(prev => {
          const updated = [...prev];
          updated[aiMsgIndex] = { role: "assistant", content: currentDisplay };
          return updated;
        });
      }
    } catch (e) {
      setMessages(prev => [...prev, { role: "assistant", content: "⚠️ Sorry, I encountered an error: " + e.message }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === "ios" ? "padding" : undefined} 
        keyboardVerticalOffset={Platform.OS === "ios" ? 100 : 0}
        style={{ flex: 1 }}
      >
        <View style={styles.header}>
          <Pressable onPress={onBack} style={styles.backBtn}>
             <Ionicons name="chevron-back" size={24} color={colors.ink} />
          </Pressable>
          <View>
            <Text style={styles.brand}>TITANPULSE NEURAL</Text>
            <Text style={styles.title}>Golu AI</Text>
          </View>
          <Pressable style={styles.resetBtn} onPress={resetChat}>
            <Ionicons name="trash-outline" size={18} color={colors.danger} />
            <Text style={styles.resetText}>End</Text>
          </Pressable>
        </View>

        <ScrollView 
          style={styles.chatArea} 
          ref={scrollRef}
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
        >
          {messages.map((m, i) => (
            <View key={i} style={[styles.msgRow, m.role === "user" ? styles.userRow : styles.aiRow]}>
              <View style={[styles.bubble, m.role === "user" ? styles.userBubble : styles.aiBubble]}>
                {m.image && <Image source={{ uri: m.image }} style={styles.chatImg} />}
                <Text style={[styles.msgText, m.role === "user" ? styles.userText : styles.aiText]}>{m.content}</Text>
              </View>
            </View>
          ))}
          {loading && (
            <View style={styles.loadingRow}>
              <ActivityIndicator color={colors.primary} size="small" />
              <Text style={styles.loadingText}>Golu AI is analyzing...</Text>
            </View>
          )}

          {!loading && messages.length === 1 && (
            <View style={styles.suggestions}>
              <Text style={styles.sugKicker}>CLARIFY YOUR DOUBTS</Text>
              {[
                "How much protein do I need?",
                "Analyze my squat posture",
                "Is white rice good for bulk?",
                "Give me a workout for my abs"
              ].map((sug, i) => (
                <Pressable key={i} style={styles.sugBtn} onPress={() => { setInput(sug); }}>
                  <Text style={styles.sugText}>{sug}</Text>
                </Pressable>
              ))}
            </View>
          )}
        </ScrollView>

        <View style={styles.inputContainer}>
          {photo && (
            <View style={styles.previewThumb}>
              <Image source={{ uri: photo.uri }} style={styles.thumbImg} />
              <Pressable style={styles.closeThumb} onPress={() => setPhoto(null)}>
                <Ionicons name="close-circle" size={20} color={colors.danger} />
              </Pressable>
            </View>
          )}
          <View style={styles.inputRow}>
            <Pressable style={styles.iconBtn} onPress={choosePhoto}>
              <Ionicons name="images-outline" size={24} color={colors.primary} />
            </Pressable>
            <TextInput
              style={styles.input}
              placeholder="Message Golu AI..."
              placeholderTextColor={colors.muted}
              value={input}
              onChangeText={setInput}
              multiline
            />
            <Pressable style={styles.sendBtn} onPress={sendMessage} disabled={loading}>
              <Ionicons name="send" size={24} color={loading ? colors.muted : colors.primary} />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { 
    padding: 24, 
    paddingTop: 10,
    paddingBottom: 16, 
    backgroundColor: colors.surface, 
    borderBottomWidth: 1, 
    borderBottomColor: colors.border,
    flexDirection: "row",
    alignItems: "center",
    gap: 16
  },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surfaceAlt, alignItems: "center", justifyContent: "center" },
  resetBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: colors.surfaceAlt,
    borderRadius: 12,
    marginBottom: 4,
    borderWidth: 1,
    borderColor: colors.border
  },
  resetText: {
    color: colors.danger,
    fontSize: 12,
    fontWeight: "800"
  },
  brand: { color: colors.primary, fontSize: 10, fontWeight: "900", letterSpacing: 2 },
  title: { color: colors.ink, fontSize: 32, fontWeight: "900" },
  
  chatArea: { flex: 1, padding: 20 },
  msgRow: { marginBottom: 20, flexDirection: "row" },
  userRow: { justifyContent: "flex-end" },
  aiRow: { justifyContent: "flex-start" },
  
  bubble: { maxWidth: "85%", borderRadius: 20, padding: 16 },
  userBubble: { backgroundColor: colors.primary, borderBottomRightRadius: 4 },
  aiBubble: { backgroundColor: colors.surface, borderBottomLeftRadius: 4, borderWidth: 1, borderColor: colors.border },
  
  chatImg: { width: 220, height: 220, borderRadius: 12, marginBottom: 12 },
  msgText: { fontSize: 16, lineHeight: 22 },
  userText: { color: colors.background, fontWeight: "700" },
  aiText: { color: colors.ink, fontWeight: "600" },
  
  loadingRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingBottom: 20 },
  loadingText: { color: colors.primary, fontWeight: "800", fontSize: 12 },
  
  suggestions: { marginTop: 20 },
  sugKicker: { color: colors.primary, fontSize: 10, fontWeight: "900", letterSpacing: 1.5, marginBottom: 12 },
  sugBtn: { backgroundColor: colors.surfaceAlt, borderRadius: 12, padding: 14, marginBottom: 8, borderWidth: 1, borderColor: colors.border },
  sugText: { color: colors.ink, fontSize: 14, fontWeight: "600" },
  
  inputContainer: { backgroundColor: colors.surface, padding: 16, borderTopWidth: 1, borderTopColor: colors.border },
  previewThumb: { width: 60, height: 60, marginBottom: 12 },
  thumbImg: { width: "100%", height: "100%", borderRadius: 10 },
  closeThumb: { position: "absolute", top: -8, right: -8 },
  
  inputRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  iconBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center", backgroundColor: colors.surfaceAlt, borderRadius: 12 },
  input: { flex: 1, backgroundColor: colors.surfaceAlt, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 10, color: colors.ink, maxHeight: 100 },
  sendBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" }
});
