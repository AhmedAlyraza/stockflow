import { api } from "../../lib/api/axios";

export const teamApi = {
  getMembers: async () => {
    const response = await api.get("/members");
    return response.data.data.members;
  },

  inviteMember: async (data) => {
    const response = await api.post("/invitations", data);
    return response.data.data.invitation;
  },

  getInvitations: async () => {
    const response = await api.get("/invitations");
    return response.data.data.invitations;
  },

  revokeInvitation: async (invitationId) => {
    const response = await api.delete(
      `/invitations/${invitationId}`,
    );
    return response.data;
  },

  changeRole: async (membershipId, role) => {
    const response = await api.patch(
      `/members/${membershipId}/role`,
      { role },
    );
    return response.data;
  },

  updateStatus: async (membershipId, status) => {
    const response = await api.patch(
      `/members/${membershipId}/status`,
      { status },
    );
    return response.data;
  },

  removeMember: async (membershipId) => {
    const response = await api.delete(
      `/members/${membershipId}`,
    );
    return response.data;
  },

  acceptInvitation: async (token) => {
    const response = await api.post("/invitations/accept", {
      token,
    });
    return response.data.data.membership;
  },
};
