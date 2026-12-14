import { useCallback, useEffect, useState } from "react";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useSelector } from "react-redux";

import { authApi } from "../auth.api";
import FormField from "../components/FormField";
import FormMessage from "../components/FormMessage";

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password."),
    newPassword: z.string().min(8).max(72),
    confirmPassword: z.string().min(8).max(72),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: "Choose a different password.",
    path: ["newPassword"],
  });

export default function AccountSecurityPage() {
  const user = useSelector((state) => state.auth.user);
  const currentSessionId = useSelector((state) => state.auth.currentSessionId);

  const [sessions, setSessions] = useState([]);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [sessionError, setSessionError] = useState("");
  const [sessionMessage, setSessionMessage] = useState("");

  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordLoading, setPasswordLoading] = useState(false);

  const [verificationMessage, setVerificationMessage] = useState("");
  const [verificationError, setVerificationError] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const fetchSessions = useCallback(async () => {
    const response = await authApi.getSessions();
    return Array.isArray(response) ? response : response?.sessions || [];
  }, []);

  useEffect(() => {
    let ignore = false;

    fetchSessions()
      .then((sessionList) => {
        if (!ignore) {
          setSessions(sessionList);
          setSessionError("");
        }
      })
      .catch((error) => {
        if (!ignore) {
          setSessionError(
            error.response?.data?.message || "Unable to load sessions.",
          );
        }
      })
      .finally(() => {
        if (!ignore) {
          setLoadingSessions(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, [fetchSessions]);

  const loadSessions = async () => {
    setLoadingSessions(true);
    setSessionError("");
    try {
      const sessionList = await fetchSessions();
      setSessions(sessionList);
    } catch (error) {
      setSessionError(
        error.response?.data?.message || "Unable to load sessions.",
      );
    } finally {
      setLoadingSessions(false);
    }
  };

  const handleRefreshSessions = async () => {
    setLoadingSessions(true);
    setSessionError("");
    await loadSessions();
  };

  const onChangePassword = async (values) => {
    setPasswordLoading(true);
    setPasswordError("");
    setPasswordMessage("");

    try {
      const response = await authApi.changePassword(values);

      setPasswordMessage(response.message || "Password changed successfully.");

      reset();
      await loadSessions();
    } catch (error) {
      setPasswordError(
        error.response?.data?.message || "Unable to change password.",
      );
    } finally {
      setPasswordLoading(false);
    }
  };

  const revokeSession = async (sessionId) => {
    setSessionError("");
    setSessionMessage("");

    try {
      await authApi.revokeSession(sessionId);
      setSessionMessage("Session revoked successfully.");
      await loadSessions();
    } catch (error) {
      setSessionError(
        error.response?.data?.message || "Unable to revoke session.",
      );
    }
  };

  const resendVerification = async () => {
    setVerificationError("");
    setVerificationMessage("");

    try {
      const response = await authApi.resendVerification();

      setVerificationMessage(
        response.message || "If verification is needed, an email will be sent.",
      );
    } catch (error) {
      setVerificationError(
        error.response?.data?.message ||
          "Unable to request verification email.",
      );
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8 p-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Account security</h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage your password, email verification and login sessions.
        </p>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-slate-900">Email address</h2>

        <p className="mt-2 text-sm text-slate-600">{user?.email}</p>

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <span
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              user?.isEmailVerified
                ? "bg-green-100 text-green-700"
                : "bg-amber-100 text-amber-700"
            }`}
          >
            {user?.isEmailVerified ? "Verified" : "Not verified"}
          </span>

          {!user?.isEmailVerified && (
            <button
              type="button"
              onClick={resendVerification}
              className="text-sm font-semibold text-cyan-700 hover:text-cyan-800"
            >
              Resend verification email
            </button>
          )}
        </div>

        <div className="mt-4 space-y-2">
          <FormMessage>{verificationError}</FormMessage>
          <FormMessage type="success">{verificationMessage}</FormMessage>
        </div>
      </section>
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-slate-900">
          Change password
        </h2>

        <form
          onSubmit={handleSubmit(onChangePassword)}
          className="mt-5 max-w-lg space-y-4"
        >
          <FormField
            label="Current password"
            type="password"
            autoComplete="current-password"
            registration={register("currentPassword")}
            error={errors.currentPassword}
          />

          <FormField
            label="New password"
            type="password"
            autoComplete="new-password"
            registration={register("newPassword")}
            error={errors.newPassword}
          />

          <FormField
            label="Confirm new password"
            type="password"
            autoComplete="new-password"
            registration={register("confirmPassword")}
            error={errors.confirmPassword}
          />

          <FormMessage>{passwordError}</FormMessage>
          <FormMessage type="success">{passwordMessage}</FormMessage>

          <button
            type="submit"
            disabled={passwordLoading}
            className="rounded-lg bg-cyan-600 px-5 py-3 text-sm font-semibold text-white hover:bg-cyan-700 disabled:opacity-60"
          >
            {passwordLoading ? "Updating..." : "Update password"}
          </button>
        </form>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Active sessions
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Review devices that are signed in to your account.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRefreshSessions}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Refresh
          </button>
        </div>

        <div className="mt-4 space-y-2">
          <FormMessage>{sessionError}</FormMessage>
          <FormMessage type="success">{sessionMessage}</FormMessage>
        </div>

        {loadingSessions ? (
          <p className="mt-4 text-sm text-slate-500">Loading sessions...</p>
        ) : sessions.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">
            No active sessions found.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-200">
            {sessions.map((session) => {
              const isCurrent = session._id === currentSessionId;
              return (
                <li
                  key={session._id}
                  className="flex flex-wrap items-center justify-between gap-4 py-4"
                >
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      {session.deviceInfo || "Unknown device"}
                      {isCurrent && (
                        <span className="ml-2 rounded-full bg-cyan-100 px-2.5 py-0.5 text-xs font-medium text-cyan-800">
                          Current session
                        </span>
                      )}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      IP: {session.ipAddress || "Unknown"} • Last active:{" "}
                      {new Date(session.lastUsedAt).toLocaleString()}
                    </p>
                  </div>

                  {!isCurrent && (
                    <button
                      type="button"
                      onClick={() => revokeSession(session._id)}
                      className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                    >
                      Revoke
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
