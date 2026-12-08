import { configureStore } from "@reduxjs/toolkit";
import authReducer, { clearAuth } from "../../features/auth/auth.slice";
import organizationReducer from "../../features/organizations/organization.slice";
import { catalogApi } from "../../features/catalog/catalogApi.js";

import {
  setAuthenticationFailureHandler,
  setAccessToken,
} from "../../lib/api/axios";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    organization: organizationReducer,
    [catalogApi.reducerPath]: catalogApi.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(catalogApi.middleware),
});

setAuthenticationFailureHandler(() => {
  setAccessToken(null);
  store.dispatch(clearAuth());
});
