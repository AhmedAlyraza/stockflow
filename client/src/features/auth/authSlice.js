import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  user: null,
  isAuthenticated: false,
  isCheckingAuth: true,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setCredentials: (state, action) => {
      state.user = action.payload;
      state.isAuthenticated = true;
      state.isCheckingAuth = false;
    },

    clearCredentials: (state) => {
      state.user = null;
      state.isAuthenticated = false;
      state.isCheckingAuth = false;
    },

    finishAuthCheck: (state) => {
      state.isCheckingAuth = false;
    },
  },
});

export const { setCredentials, clearCredentials, finishAuthCheck } =
  authSlice.actions;

export default authSlice.reducer;
