import * as SecureStore from "expo-secure-store";
import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { api, setAuthToken } from "../api/client";

const TOKEN_KEY = "titanpulse_token";
const USER_KEY = "titanpulse_user";
const AuthContext = createContext(null);

async function persistSession(data, setToken, setUser) {
  setAuthToken(data.token);
  setToken(data.token);
  setUser(data.user);
  await SecureStore.setItemAsync(TOKEN_KEY, data.token);
  // We no longer save the full user object to SecureStore to avoid the 2048 byte limit
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [bootstrapping, setBootstrapping] = useState(true);

  useEffect(() => {
    async function restore() {
      try {
        const savedToken = await SecureStore.getItemAsync(TOKEN_KEY);

        if (savedToken) {
          setAuthToken(savedToken);
          setToken(savedToken);
          
          // Fetch fresh user profile from backend
          try {
            const userData = await api("/auth/me");
            setUser(userData.user);
            console.log("👤 User: Session restored and profile synced.");
          } catch (apiError) {
            console.error("👤 User: Failed to sync profile, logging out.", apiError.message);
            await SecureStore.deleteItemAsync(TOKEN_KEY);
            setAuthToken(null);
            setToken(null);
            setUser(null);
          }
        } else {
          console.log("👤 User: No active session.");
        }
      } catch (error) {
        console.error("🔐 Auth Restore Error:", error.message);
      } finally {
        setBootstrapping(false);
      }
    }
    restore();
  }, []);

  const value = useMemo(
    () => ({
      token,
      user,
      bootstrapping,
      async login(email, password) {
        const data = await api("/auth/login", {
          method: "POST",
          body: { email, password }
        });
        await persistSession(data, setToken, setUser);
      },
      async register(payload) {
        const data = await api("/auth/register", {
          method: "POST",
          body: payload
        });
        await persistSession(data, setToken, setUser);
      },
      async updateProfile(payload) {
        const data = await api("/auth/me", {
          method: "PUT",
          body: payload
        });
        setUser(data.user);
      },
      async logout() {
        await SecureStore.deleteItemAsync(TOKEN_KEY);
        setAuthToken(null);
        setToken(null);
        setUser(null);
      },
      async refreshProfile() {
        const userData = await api("/auth/me");
        setUser(userData.user);
      },
      async googleLogin(idToken) {
        const data = await api("/auth/google", {
          method: "POST",
          body: { idToken }
        });
        await persistSession(data, setToken, setUser);
      }
    }),
    [bootstrapping, token, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
