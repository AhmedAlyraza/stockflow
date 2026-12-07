
import { useState } from "react";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import { authApi } from "../auth.api";
import AuthPageLayout from "../components/AuthPageLayout";
import FormField from "../components/FormField";
import FormMessage from "../components/FormMessage";

const schema = z
  .object({
    password: z.string().min(8, "Use at least 8 characters.").max(72),
    confirmPassword: z.string().min(8),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get("token");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      password: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async (values) => {
    if (!token) {
      setError("Password reset token is missing.");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const response = await authApi.resetPassword({
        token,
        newPassword: values.password,
        confirmPassword: values.confirmPassword,
      });

      setSuccess(response.message || "Your password has been reset.");

      window.setTimeout(() => {
        navigate("/login", { replace: true });
      }, 1500);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "This reset link is invalid or expired."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthPageLayout
      title="Set a new password"
      description="Choose a strong password for your StockFlow account."
      footer={
        <Link to="/login" className="font-semibold text-cyan-700">
          Back to sign in
        </Link>
      }
    >
      {!token ? (
        <FormMessage>
          The password reset link is missing. Request a new link.
        </FormMessage>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <FormField
            label="New password"
            type="password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            registration={register("password")}
            error={errors.password}
          />

          <FormField
            label="Confirm new password"
            type="password"
            autoComplete="new-password"
            placeholder="Enter password again"
            registration={register("confirmPassword")}
            error={errors.confirmPassword}
          />

          <FormMessage>{error}</FormMessage>
          <FormMessage type="success">{success}</FormMessage>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-cyan-600 px-4 py-3 font-semibold text-white hover:bg-cyan-700 disabled:opacity-60"
          >
            {loading ? "Updating password..." : "Reset password"}
          </button>
        </form>
      )}
    </AuthPageLayout>
  );
}
