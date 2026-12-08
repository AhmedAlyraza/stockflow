import { configureStore } from "@reduxjs/toolkit";
import authReducer, { clearAuth } from "../../features/auth/auth.slice";
import organizationReducer from "../../features/organizations/organization.slice";
import {
  setAuthenticationFailureHandler,
  setAccessToken,
} from "../../lib/api/axios";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    organization: organizationReducer,
  },
});

setAuthenticationFailureHandler(() => {
  setAccessToken(null);
  store.dispatch(clearAuth());
});

