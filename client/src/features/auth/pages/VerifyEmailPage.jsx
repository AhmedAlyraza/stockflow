import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { authApi } from "../auth.api";
import AuthPageLayout from "../components/AuthPageLayout";
import FormMessage from "../components/FormMessage";

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  const [status, setStatus] = useState("checking");
  const [message, setMessage] = useState("");

  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    let active = true;

    const verify = async () => {
      if (!token) {
        setStatus("error");
        setMessage("Verification token is missing.");
        return;
      }

      try {
        const response = await authApi.verifyEmail({ token });

        if (active) {
          setStatus("success");
          setMessage(
            response.message || "Your email address has been verified.",
          );
        }
      } catch (error) {
        if (active) {
          setStatus("error");
          setMessage(
            error.response?.data?.message ||
              "This verification link is invalid or expired.",
          );
        }
      }
    };

    verify();

    return () => {
      active = false;
    };
  }, [token]);

  return (
    <AuthPageLayout
      title="Email verification"
      description="We're checking your email verification link."
      footer={
        <Link to="/login" className="font-semibold text-cyan-700">
          Back to sign in
        </Link>
      }
    >
      {status === "checking" && (
        <p className="text-center text-sm text-slate-500">
          Verifying your email address...
        </p>
      )}

      {status === "success" && (
        <FormMessage type="success">{message}</FormMessage>
      )}

      {status === "error" && <FormMessage>{message}</FormMessage>}
    </AuthPageLayout>
  );
}
