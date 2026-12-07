import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

import { authApi } from "./auth.api";
import {
  refreshAccessToken,
  setAccessToken,
} from "../../lib/api/axios";

const initialState = {
  user: null,
  accessToken: null,
  status: "idle",
  isAuthenticated: false,
  error: null,
};

export const login = createAsyncThunk(
  "auth/login",
  async (credentials, { rejectWithValue }) => {
    try {
      const response = await authApi.login(credentials);

      if (!response.accessToken || !response.user) {
        throw new Error("Invalid login response from server.");
      }

      setAccessToken(response.accessToken);
      return response;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message
      );
    }
  }
);

export const register = createAsyncThunk(
  "auth/register",
  async (payload, { rejectWithValue }) => {
    try {
      const response = await authApi.register(payload);

      if (!response.accessToken || !response.user) {
        throw new Error("Invalid registration response from server.");
      }

      setAccessToken(response.accessToken);
      return response;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message
      );
    }
  }
);

export const bootstrapAuth = createAsyncThunk(
  "auth/bootstrap",
  async (_, { rejectWithValue }) => {
    try {
      const token = await refreshAccessToken();
      const response = await authApi.getMe();

      return {
        accessToken: token,
        user: response.user,
      };
    } catch (error) {
      setAccessToken(null);
      return rejectWithValue(
        error.response?.data?.message || error.message
      );
    }
  }
);

export const logout = createAsyncThunk(
  "auth/logout",
  async (_, { rejectWithValue }) => {
    try {
      await authApi.logout();
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message
      );
    } finally {
      setAccessToken(null);
    }
  }
);

export const logoutAll = createAsyncThunk(
  "auth/logoutAll",
  async (_, { rejectWithValue }) => {
    try {
      await authApi.logoutAll();
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message
      );
    } finally {
      setAccessToken(null);
    }
  }
);

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    clearAuth(state) {
      state.user = null;
      state.accessToken = null;
      state.isAuthenticated = false;
      state.status = "unauthenticated";
      state.error = null;
      setAccessToken(null);
    },
    clearAuthError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Login
      .addCase(login.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.status = "authenticated";
        state.isAuthenticated = true;
        state.user = action.payload.user;
        state.accessToken = action.payload.accessToken;
        state.error = null;
      })
      .addCase(login.rejected, (state, action) => {
        state.status = "unauthenticated";
        state.isAuthenticated = false;
        state.error = action.payload || "Login failed";
      })
      // Register
      .addCase(register.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(register.fulfilled, (state, action) => {
        state.status = "authenticated";
        state.isAuthenticated = true;
        state.user = action.payload.user;
        state.accessToken = action.payload.accessToken;
        state.error = null;
      })
      .addCase(register.rejected, (state, action) => {
        state.status = "unauthenticated";
        state.isAuthenticated = false;
        state.error = action.payload || "Registration failed";
      })
      // Bootstrap (Page reload session restore)
      .addCase(bootstrapAuth.pending, (state) => {
        state.status = "loading";
      })
      .addCase(bootstrapAuth.fulfilled, (state, action) => {
        state.status = "authenticated";
        state.isAuthenticated = true;
        state.user = action.payload.user;
        state.accessToken = action.payload.accessToken;
        state.error = null;
      })
      .addCase(bootstrapAuth.rejected, (state) => {
        state.status = "unauthenticated";
        state.isAuthenticated = false;
        state.user = null;
        state.accessToken = null;
      })
      // Logout & Logout All
      .addCase(logout.fulfilled, (state) => {
        state.status = "unauthenticated";
        state.isAuthenticated = false;
        state.user = null;
        state.accessToken = null;
        state.error = null;
      })
      .addCase(logout.rejected, (state) => {
        state.status = "unauthenticated";
        state.isAuthenticated = false;
        state.user = null;
        state.accessToken = null;
      })
      .addCase(logoutAll.fulfilled, (state) => {
        state.status = "unauthenticated";
        state.isAuthenticated = false;
        state.user = null;
        state.accessToken = null;
        state.error = null;
      })
      .addCase(logoutAll.rejected, (state) => {
        state.status = "unauthenticated";
        state.isAuthenticated = false;
        state.user = null;
        state.accessToken = null;
      });
  },
});

export const { clearAuth, clearAuthError } = authSlice.actions;
export default authSlice.reducer;

