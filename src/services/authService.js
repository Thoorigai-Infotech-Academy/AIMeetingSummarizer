import apiClient from "./apiClient";
import { supabase, isSupabaseConfigured } from "./supabaseClient";

export const authService = {
  async login({ email, password }) {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw new Error(error.message);
      if (data.session?.access_token) {
        localStorage.setItem("meetmind_token", data.session.access_token);
      }
      return {
        user: {
          id: data.user.id,
          email: data.user.email,
          name: data.user.user_metadata?.full_name || email.split("@")[0],
        },
      };
    }
    const res = await apiClient.post("/auth/login", { email, password });
    if (res?.access_token) {
      localStorage.setItem("meetmind_token", res.access_token);
    }
    return res;
  },

  async register({ name, email, password }) {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: name } },
      });
      if (error) throw new Error(error.message);
      if (data.session?.access_token) {
        localStorage.setItem("meetmind_token", data.session.access_token);
      }
      return {
        user: data.user
          ? { id: data.user.id, email: data.user.email, name: name || email.split("@")[0] }
          : null,
      };
    }
    const res = await apiClient.post("/auth/register", { name, email, password });
    if (res?.access_token) {
      localStorage.setItem("meetmind_token", res.access_token);
    }
    return res;
  },

  async requestPasswordReset(email) {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/login`,
      });
      if (error) throw new Error(error.message);
      return { ok: true };
    }
    return apiClient.post("/auth/forgot-password", { email });
  },

  async updatePassword(newPassword) {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw new Error(error.message);
      return { ok: true };
    }
    return apiClient.post("/auth/change-password", { new_password: newPassword });
  },

  async getCurrentUser() {
    return apiClient.get("/auth/me");
  },

  async updateProfile(payload) {
    return apiClient.patch("/auth/profile", payload);
  },

  async logout() {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    localStorage.removeItem("meetmind_token");
  },
};
