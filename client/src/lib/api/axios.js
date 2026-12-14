import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

if (!API_BASE_URL) {
  throw new Error("VITE_API_BASE_URL is not configured.");
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

export const publicApi = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

// Access token is intentionally kept in memory only.
let accessToken = null;
let onAuthenticationFailure = null;
let refreshPromise = null;

export const setAccessToken = (token) => {
  accessToken = token || null;
};

export const getAccessToken = () => accessToken;

export const setAuthenticationFailureHandler = (handler) => {
  onAuthenticationFailure = handler;
};

const getCsrfToken = async () => {
  const response = await publicApi.get("/auth/csrf");
  return response.data.csrfToken;
};

export const refreshAccessToken = async () => {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const csrfToken = await getCsrfToken();

      const response = await publicApi.post(
        "/auth/refresh",
        {},
        {
          headers: {
            "X-CSRF-Token": csrfToken,
          },
        }
      );

      // Handles both { data: { accessToken } } and { accessToken }
      const newToken =
        response.data?.data?.accessToken || response.data?.accessToken;

      if (!newToken) {
        throw new Error("Refresh response did not contain an access token.");
      }

      setAccessToken(newToken);

      return newToken;
    })().finally(() => {
      refreshPromise = null;
    });
  }

  return refreshPromise;
};

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (!originalRequest || error.response?.status !== 401) {
      return Promise.reject(error);
    }

    if (
      originalRequest._retry ||
      originalRequest.skipAuthRefresh ||
      originalRequest.url?.includes("/auth/login") ||
      originalRequest.url?.includes("/auth/register") ||
      originalRequest.url?.includes("/auth/refresh") ||
      originalRequest.url?.includes("/auth/forgot-password") ||
      originalRequest.url?.includes("/auth/reset-password")
    ) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      const newToken = await refreshAccessToken();

      originalRequest.headers.Authorization = `Bearer ${newToken}`;

      return api(originalRequest);
    } catch (refreshError) {
      setAccessToken(null);
      onAuthenticationFailure?.();

      return Promise.reject(refreshError);
    }
  }
);
