import { configureStore } from "@reduxjs/toolkit";
import authReducer, { clearAuth } from "../../features/auth/auth.slice";
import organizationReducer from "../../features/organizations/organization.slice";
import { catalogApi } from "../../features/catalog/catalogApi.js";
import { inventoryApi } from "../../features/inventory/inventoryApi.js";
import { warehouseInventoryApi } from "../../features/inventory/warehouseInventoryApi.js";
import { partiesApi } from "../../features/parties/partiesApi.js";

import {
  setAuthenticationFailureHandler,
  setAccessToken,
} from "../../lib/api/axios";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    organization: organizationReducer,
    [catalogApi.reducerPath]: catalogApi.reducer,
    [inventoryApi.reducerPath]: inventoryApi.reducer,
    [warehouseInventoryApi.reducerPath]: warehouseInventoryApi.reducer,
    [partiesApi.reducerPath]: partiesApi.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(
      catalogApi.middleware,
      inventoryApi.middleware,
      warehouseInventoryApi.middleware,
      partiesApi.middleware
    ),
});

setAuthenticationFailureHandler(() => {
  setAccessToken(null);
  store.dispatch(clearAuth());
});
