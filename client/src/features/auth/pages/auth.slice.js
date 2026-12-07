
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
        error.response?.data?.message || "No active session."
      );
    }
  }
);

export const logout = createAsyncThunk(
  "auth/logout",
  async (_, { rejectWithValue }) => {
    try {
      await authApi.logout();
      return true;
    } catch (error) {
      // Local logout should still happen if the server session
      // has already expired or the network is unavailable.
      return rejectWithValue(
        error.response?.data?.message || "Unable to contact server."
      );
    }
  }
);

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setCredentials(state, action) {
      state.user = action.payload.user;
      state.accessToken = action.payload.accessToken;
      state.isAuthenticated = true;
      state.status = "authenticated";
      state.error = null;

      setAccessToken(action.payload.accessToken);
    },

    clearAuth(state) {
      state.user = null;
      state.accessToken = null;
      state.isAuthenticated = false;
      state.status = "unauthenticated";
      state.error = null;

      setAccessToken(null);
    },

    updateCurrentUser(state, action) {
      state.user = action.payload;
    },
  },

  extraReducers: (builder) => {
    builder
      .addCase(login.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.user = action.payload.user;
        state.accessToken = action.payload.accessToken;
        state.isAuthenticated = true;
        state.status = "authenticated";

        setAccessToken(action.payload.accessToken);
      })
      .addCase(login.rejected, (state, action) => {
        state.status = "unauthenticated";
        state.error = action.payload;
      })

      .addCase(register.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(register.fulfilled, (state, action) => {
        state.user = action.payload.user;
        state.accessToken = action.payload.accessToken;
        state.isAuthenticated = true;
        state.status = "authenticated";

        setAccessToken(action.payload.accessToken);
      })
      .addCase(register.rejected, (state, action) => {
        state.status = "unauthenticated";
        state.error = action.payload;
      })

      .addCase(bootstrapAuth.pending, (state) => {
        state.status = "checking";
      })
      .addCase(bootstrapAuth.fulfilled, (state, action) => {
        state.user = action.payload.user;
        state.accessToken = action.payload.accessToken;
        state.isAuthenticated = true;
        state.status = "authenticated";

        setAccessToken(action.payload.accessToken);
      })
      .addCase(bootstrapAuth.rejected, (state) => {
        state.user = null;
        state.accessToken = null;
        state.isAuthenticated = false;
        state.status = "unauthenticated";

        setAccessToken(null);
      })

      .addCase(logout.fulfilled, (state) => {
        state.user = null;
        state.accessToken = null;
        state.isAuthenticated = false;
        state.status = "unauthenticated";

        setAccessToken(null);
      })
      .addCase(logout.rejected, (state) => {
        // Clear local credentials even if the server is unreachable.
        state.user = null;
        state.accessToken = null;
        state.isAuthenticated = false;
        state.status = "unauthenticated";

        setAccessToken(null);
      });
  },
});

export const {
  setCredentials,
  clearAuth,
  updateCurrentUser,
} = authSlice.actions;

export default authSlice.reducer;
