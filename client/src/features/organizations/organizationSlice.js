import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  currentOrganization: null,
  memberships: [],
};

const organizationSlice = createSlice({
  name: "organization",
  initialState,
  reducers: {
    setCurrentOrganization: (state, action) => {
      state.currentOrganization = action.payload;
    },

    setMemberships: (state, action) => {
      state.memberships = action.payload;
    },

    clearOrganization: (state) => {
      state.currentOrganization = null;
      state.memberships = [];
    },
  },
});

export const {
  setCurrentOrganization,
  setMemberships,
  clearOrganization,
} = organizationSlice.actions;

export default organizationSlice.reducer;
