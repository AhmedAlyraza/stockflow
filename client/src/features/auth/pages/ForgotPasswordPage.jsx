
import { useState } from "react";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";

import { authApi } from "../auth.api";
import AuthPageLayout from "../components/AuthPageLayout";
import FormField from "../components/FormField";
import FormMessage from "../components/FormMessage";

const schema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
});

export default function ForgotPasswordPage() {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { email: "" },
  });

  const onSubmit = async (values) => {
    setLoading(true);
    setError("");
    setMessage("");

    try {
      const response = await authApi.forgotPassword(values);
      setMessage(
        response.message ||
          "If an account exists with this email, instructions will be sent."
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to process your request. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthPageLayout
      title="Forgot your password?"
      description="Enter your account email address and we'll send password reset instructions."
      footer={
        <Link to="/login" className="font-semibold text-cyan-700">
          Back to sign in
        </Link>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <FormField
          label="Email address"
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          registration={register("email")}
          error={errors.email}
        />

        <FormMessage>{error}</FormMessage>
        <FormMessage type="success">{message}</FormMessage>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-cyan-600 px-4 py-3 font-semibold text-white hover:bg-cyan-700 disabled:opacity-60"
        >
          {loading ? "Sending..." : "Send reset instructions"}
        </button>
      </form>
    </AuthPageLayout>
  );
}
