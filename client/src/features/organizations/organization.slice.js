import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { api } from "../../lib/api/axios";

export const fetchOrganizations = createAsyncThunk(
  "organizations/fetchOrganizations",
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get("/organizations");
      return response.data.data.organizations;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Unable to load organizations.",
      );
    }
  },
);

export const createOrganization = createAsyncThunk(
  "organizations/createOrganization",
  async (organizationData, { rejectWithValue }) => {
    try {
      const response = await api.post(
        "/organizations",
        organizationData,
      );

      return response.data.data.organization;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Unable to create organization.",
      );
    }
  },
);

const organizationSlice = createSlice({
  name: "organizations",

  initialState: {
    items: [],
    activeOrganizationId: null,
    status: "idle",
    error: null,
  },

  reducers: {
    setActiveOrganization(state, action) {
      state.activeOrganizationId = action.payload;
    },

    clearOrganizations(state) {
      state.items = [];
      state.activeOrganizationId = null;
      state.status = "idle";
      state.error = null;
    },
  },

  extraReducers: (builder) => {
    builder
      .addCase(fetchOrganizations.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchOrganizations.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.items = action.payload;

        const stillExists = state.items.some(
          (item) =>
            String(item.organization._id) ===
            String(state.activeOrganizationId),
        );

        if (!stillExists) {
          state.activeOrganizationId =
            state.items[0]?.organization?._id || null;
        }
      })
      .addCase(fetchOrganizations.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload;
      })
      .addCase(createOrganization.fulfilled, (state, action) => {
        state.items.unshift({
          organization: action.payload,
          membership: {
            role: "owner",
            permissions: [],
          },
        });

        state.activeOrganizationId = action.payload._id;
      })
      .addCase(createOrganization.rejected, (state, action) => {
        state.error = action.payload;
      });
  },
});

export const {
  setActiveOrganization,
  clearOrganizations,
} = organizationSlice.actions;

export default organizationSlice.reducer;
