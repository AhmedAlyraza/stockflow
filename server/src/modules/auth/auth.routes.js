import { Router } from "express";

import {
  getCsrfToken,
  getMe,
  register,
  login,
  refresh,
  logout,
  logoutAll,
  getSessions,
  revokeSession,
  forgotPassword,
  resetPasswordController,
  changePasswordController,
  resendVerificationEmail,
  verifyEmailController,
} from "./auth.controller.js";

import { authenticate } from "./auth.middleware.js";
import { csrfMiddleware } from "./csrf.js";
import { validate } from "../../middlewares/validate.middleware.js";
import {
  authRateLimiter,
  passwordResetRateLimiter,
  verificationRateLimiter,
} from "../../middlewares/rate-limit.middleware.js";

import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
  verifyEmailSchema,
} from "./validators/auth.validator.js";

const router = Router();

// Public authentication routes
router.get("/csrf", getCsrfToken);

router.post("/register", authRateLimiter, validate(registerSchema), register);

router.post("/login", authRateLimiter, validate(loginSchema), login);

router.post("/refresh", csrfMiddleware, refresh);

router.post(
  "/forgot-password",
  passwordResetRateLimiter,
  validate(forgotPasswordSchema),
  forgotPassword,
);

router.post(
  "/reset-password",
  passwordResetRateLimiter,
  validate(resetPasswordSchema),
  resetPasswordController,
);

router.post(
  "/verify-email",
  verificationRateLimiter,
  validate(verifyEmailSchema),
  verifyEmailController,
);

// Protected authentication routes
router.get("/me", authenticate, getMe);

router.post("/logout", authenticate, logout);

router.post("/logout-all", authenticate, logoutAll);

router.get("/sessions", authenticate, getSessions);

router.delete("/sessions/:sessionId", authenticate, revokeSession);

router.post(
  "/change-password",
  authenticate,
  validate(changePasswordSchema),
  changePasswordController,
);

router.post(
  "/resend-verification",
  verificationRateLimiter,
  authenticate,
  resendVerificationEmail,
);

export default router;
