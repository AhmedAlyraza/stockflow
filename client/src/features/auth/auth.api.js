import { api, publicApi } from "../../lib/api/axios";

export const authApi = {
  async register(payload) {
    const response = await publicApi.post("/auth/register", payload);
    return response.data?.data || response.data;
  },

  async login(payload) {
    const response = await publicApi.post("/auth/login", payload);
    return response.data?.data || response.data;
  },

  async refresh() {
    const response = await publicApi.post("/auth/refresh", {});
    return response.data?.data || response.data;
  },

  async getMe() {
    const response = await api.get("/auth/me");
    return response.data?.data || response.data;
  },

  async logout() {
    const response = await api.post("/auth/logout");
    return response.data;
  },

  async logoutAll() {
    const response = await api.post("/auth/logout-all");
    return response.data;
  },

  async forgotPassword(payload) {
    const response = await publicApi.post(
      "/auth/forgot-password",
      payload
    );
    return response.data;
  },

  async resetPassword(payload) {
    const response = await publicApi.post(
      "/auth/reset-password",
      payload
    );
    return response.data;
  },

  async changePassword(payload) {
    const response = await api.post(
      "/auth/change-password",
      payload
    );
    return response.data;
  },

  async resendVerification() {
    const response = await api.post("/auth/resend-verification");
    return response.data;
  },

  async verifyEmail(payload) {
    const response = await publicApi.post(
      "/auth/verify-email",
      payload
    );
    return response.data;
  },

  async getSessions() {
    const response = await api.get("/auth/sessions");
    return response.data?.data || response.data;
  },

  async revokeSession(sessionId) {
    const response = await api.delete(
      `/auth/sessions/${sessionId}`
    );
    return response.data;
  },
};
