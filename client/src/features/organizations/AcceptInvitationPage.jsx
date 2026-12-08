import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useSelector } from "react-redux";

import { teamApi } from "./team.api";

export default function AcceptInvitationPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const token = searchParams.get("token");

  const isAuthenticated = useSelector(
    (state) => state.auth.isAuthenticated,
  );

  const requestRef = useRef(null);

  const [status, setStatus] = useState("ready");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMessage("The invitation token is missing.");
      return;
    }

    if (!isAuthenticated) {
      setStatus("login-required");
      setMessage("Please sign in with the email address that received this invitation.");
      return;
    }

    let active = true;

    if (!requestRef.current) {
      requestRef.current = teamApi.acceptInvitation(token);
    }

    setStatus("loading");

    requestRef.current
      .then((membership) => {
        if (!active) return;

        setStatus("success");
        setMessage("You have joined the organization successfully.");

        // Reload organizations so the new membership is available.
        navigate("/organizations", {
          replace: true,
          state: {
            joinedOrganizationId: membership.organizationId,
          },
        });
      })
      .catch((error) => {
        if (!active) return;

        setStatus("error");
        setMessage(
          error.response?.data?.message ||
            "Unable to accept this invitation.",
        );
      });

    return () => {
      active = false;
    };
  }, [token, isAuthenticated, navigate]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 p-6">
      <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
        <h1 className="text-2xl font-semibold text-gray-900">
          Accept invitation
        </h1>

        <p className="mt-3 text-sm text-gray-600">{message}</p>

        {status === "loading" && (
          <p className="mt-5 text-sm text-cyan-700">
            Accepting your invitation...
          </p>
        )}

        {status === "login-required" && (
          <button
            onClick={() =>
              navigate("/login", {
                state: { from: window.location.pathname + window.location.search },
              })
            }
            className="mt-6 rounded-lg bg-cyan-600 px-5 py-2 text-sm font-medium text-white"
          >
            Sign in
          </button>
        )}

        {status === "error" && (
          <button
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
