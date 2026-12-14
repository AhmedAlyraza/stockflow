
import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useSelector } from "react-redux";

import { teamApi } from "./team.api";

export default function AcceptInvitationPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const token = searchParams.get("token");

  const isAuthenticated = useSelector(
    (state) => state.auth.isAuthenticated
  );

  const requestRef = useRef(null);

  const [status, setStatus] = useState("ready");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!token || !isAuthenticated) {
      return;
    }

    let active = true;

    // Reuse the same request during React Strict Mode effect replay.
    if (requestRef.current?.token !== token) {
      requestRef.current = {
        token,
        promise: teamApi.acceptInvitation(token),
      };
    }

    requestRef.current.promise
      .then((membership) => {
        if (!active) return;

        setStatus("success");
        setMessage("You have joined the organization successfully.");

        const organizationId =
          membership?.organizationId?._id ||
          membership?.organizationId ||
          null;

        navigate("/dashboard", {
          replace: true,
          state: {
            joinedOrganizationId: organizationId,
          },
        });
      })
      .catch((error) => {
        if (!active) return;

        setStatus("error");
        setMessage(
          error.response?.data?.message ||
            "Unable to accept this invitation."
        );
      });

    return () => {
      active = false;
    };
  }, [token, isAuthenticated, navigate]);

  const displayStatus = !token
    ? "error"
    : !isAuthenticated
      ? "login-required"
      : status === "ready"
        ? "loading"
        : status;

  const displayMessage = !token
    ? "The invitation token is missing."
    : !isAuthenticated
      ? "Please sign in with the email address that received this invitation."
      : message;

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 p-6">
      <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
        <h1 className="text-2xl font-semibold text-gray-900">
          Accept invitation
        </h1>

        <p className="mt-3 text-sm text-gray-600">
          {displayMessage}
        </p>

        {displayStatus === "loading" && (
          <p className="mt-5 text-sm text-cyan-700">
            Accepting your invitation...
          </p>
        )}

        {displayStatus === "login-required" && (
          <button
            type="button"
            onClick={() =>
              navigate("/login", {
                state: {
                  from:
                    window.location.pathname +
                    window.location.search,
                },
              })
            }
            className="mt-6 rounded-lg bg-cyan-600 px-5 py-2 text-sm font-medium text-white"
          >
            Sign in
          </button>
        )}

        {displayStatus === "error" && (
          <button
            type="button"
            onClick={() => navigate("/dashboard")}
            className="mt-6 rounded-lg border border-gray-300 px-5 py-2 text-sm"
          >
            Go to dashboard
          </button>
        )}
      </div>
    </div>
  );
}
