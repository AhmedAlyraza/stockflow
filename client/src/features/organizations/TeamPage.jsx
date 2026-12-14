import { useCallback, useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";

import { teamApi } from "./team.api";

const formatRole = (role = "") =>
  role.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());

export default function TeamPage() {
  const activeOrganizationId = useSelector(
    (state) => state.organization.activeOrganizationId,
  );

  const currentUserId = useSelector((state) => state.auth.user?._id);

  const requestIdRef = useRef(0);

  const [members, setMembers] = useState([]);
  const [invitations, setInvitations] = useState([]);

  const [email, setEmail] = useState("");
  const [role, setRole] = useState("sales_staff");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadTeam = useCallback(async () => {
    const requestId = ++requestIdRef.current;

    if (!activeOrganizationId) {
      // Defer state changes until after the synchronous effect call.
      await Promise.resolve();

      if (requestId !== requestIdRef.current) return;

      setMembers([]);
      setInvitations([]);
      setLoading(false);
      return;
    }

    try {
      const [memberData, invitationData] = await Promise.all([
        teamApi.getMembers(),
        teamApi.getInvitations(),
      ]);

      if (requestId !== requestIdRef.current) return;

      setMembers(Array.isArray(memberData) ? memberData : []);
      setInvitations(Array.isArray(invitationData) ? invitationData : []);
      setError("");
    } catch (err) {
      if (requestId !== requestIdRef.current) return;

      setError(err.response?.data?.message || "Unable to load team data.");
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [activeOrganizationId]);

  useEffect(() => {
    let cancelled = false;

    Promise.resolve().then(() => {
      if (!cancelled) {
        void loadTeam();
      }
    });

    return () => {
      cancelled = true;
      requestIdRef.current += 1;
    };
  }, [loadTeam]);
  const handleInvite = async (event) => {
    event.preventDefault();

    try {
      setSubmitting(true);
      setError("");
      setMessage("");

      await teamApi.inviteMember({
        email: email.trim().toLowerCase(),
        role,
      });

      setEmail("");
      setMessage("Invitation sent successfully.");

      await loadTeam();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to send invitation.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRoleChange = async (membershipId, nextRole) => {
    try {
      setError("");

      await teamApi.changeRole(membershipId, nextRole);
      await loadTeam();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update member role.");
    }
  };

  const handleStatusChange = async (membershipId, nextStatus) => {
    const action = nextStatus === "suspended" ? "suspend" : "reactivate";

    if (!window.confirm(`Are you sure you want to ${action} this member?`)) {
      return;
    }

    try {
      setError("");

      await teamApi.updateStatus(membershipId, nextStatus);
      await loadTeam();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to update member status.",
      );
    }
  };

  const handleRemove = async (membershipId) => {
    if (!window.confirm("Remove this member from the organization?")) {
      return;
    }

    try {
      setError("");

      await teamApi.removeMember(membershipId);
      await loadTeam();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to remove member.");
    }
  };

  const handleRevokeInvitation = async (invitationId) => {
    if (!window.confirm("Revoke this invitation?")) return;

    try {
      setError("");

      await teamApi.revokeInvitation(invitationId);
      await loadTeam();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to revoke invitation.");
    }
  };

  if (loading) {
    return <div className="p-6 text-sm text-gray-500">Loading team...</div>;
  }

  return (
    <div className="space-y-8 p-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">
          Team Management
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          Invite employees and manage organization access.
        </p>
      </div>

      {!activeOrganizationId && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          Select an organization to manage its team.
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {message && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {message}
        </div>
      )}

      {/* INVITE MEMBER */}

      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="text-lg font-semibold text-gray-900">
          Invite a team member
        </h2>

        <form
          onSubmit={handleInvite}
          className="mt-4 grid gap-4 md:grid-cols-[1fr_220px_auto]"
        >
          <input
            type="email"
            required
            maxLength={254}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="employee@example.com"
            disabled={!activeOrganizationId}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
          />

          <select
            value={role}
            onChange={(event) => setRole(event.target.value)}
            disabled={!activeOrganizationId}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
          >
            <option value="sales_staff">Sales Staff</option>
            <option value="inventory_manager">Inventory Manager</option>
          </select>

          <button
            type="submit"
            disabled={submitting || !activeOrganizationId}
            className="rounded-lg bg-cyan-600 px-5 py-2 text-sm font-medium text-white hover:bg-cyan-700 disabled:opacity-50"
          >
            {submitting ? "Sending..." : "Send invitation"}
          </button>
        </form>
      </section>

      {/* TEAM MEMBERS */}

      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="border-b border-gray-200 p-5">
          <h2 className="text-lg font-semibold text-gray-900">
            Team members ({members.length})
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-500">
              <tr>
                <th className="px-5 py-3">Member</th>
                <th className="px-5 py-3">Role</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {members.map((membership) => {
                const user = membership.userId;

                const isCurrentUser =
                  String(user?._id) === String(currentUserId);

                const isOwner = membership.role === "owner";

                return (
                  <tr key={membership._id}>
                    <td className="px-5 py-4">
                      <div className="font-medium text-gray-900">
                        {user?.name || "Unknown user"}
                        {isCurrentUser && " (You)"}
                      </div>

                      <div className="text-gray-500">{user?.email || ""}</div>
                    </td>

                    <td className="px-5 py-4">
                      {isOwner ? (
                        "Owner"
                      ) : (
                        <select
                          value={membership.role}
                          onChange={(event) =>
                            handleRoleChange(membership._id, event.target.value)
                          }
                          className="rounded-md border border-gray-300 px-2 py-1"
                        >
                          <option value="sales_staff">Sales Staff</option>
                          <option value="inventory_manager">
                            Inventory Manager
                          </option>
                        </select>
                      )}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={
                          membership.status === "active"
                            ? "rounded-full bg-green-50 px-2 py-1 text-xs text-green-700"
                            : "rounded-full bg-yellow-50 px-2 py-1 text-xs text-yellow-700"
                        }
                      >
                        {membership.status}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      {!isOwner && !isCurrentUser && (
                        <div className="flex flex-wrap gap-2">
                          {membership.status === "active" ? (
                            <button
                              type="button"
                              onClick={() =>
                                handleStatusChange(membership._id, "suspended")
                              }
                              className="text-yellow-700 hover:underline"
                            >
                              Suspend
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                handleStatusChange(membership._id, "active")
                              }
                              className="text-green-700 hover:underline"
                            >
                              Reactivate
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleRemove(membership._id)}
                            className="text-red-600 hover:underline"
                          >
                            Remove
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}

              {members.length === 0 && (
                <tr>
                  <td
                    colSpan="4"
                    className="px-5 py-8 text-center text-gray-500"
                  >
                    No team members found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* PENDING INVITATIONS */}

      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="border-b border-gray-200 p-5">
          <h2 className="text-lg font-semibold text-gray-900">
            Pending invitations ({invitations.length})
          </h2>
        </div>

        <div className="divide-y divide-gray-100">
          {invitations.map((invitation) => (
            <div
              key={invitation._id}
              className="flex flex-wrap items-center justify-between gap-3 p-5"
            >
              <div>
                <p className="font-medium text-gray-900">{invitation.email}</p>

                <p className="text-sm text-gray-500">
                  {formatRole(invitation.role)} · Expires{" "}
                  {new Date(invitation.expiresAt).toLocaleDateString()}
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleRevokeInvitation(invitation._id)}
                className="text-sm text-red-600 hover:underline"
              >
                Revoke invitation
              </button>
            </div>
          ))}

          {invitations.length === 0 && (
            <p className="p-6 text-center text-sm text-gray-500">
              No pending invitations.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
