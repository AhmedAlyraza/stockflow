import { configureStore } from "@reduxjs/toolkit";

import authReducer from "../../features/auth/authSlice";
import organizationReducer from "../../features/organizations/organizationSlice";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    organization: organizationReducer,
  },
});
