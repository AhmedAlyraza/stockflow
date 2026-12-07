import { Router } from "express";

import {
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

import { validate } from "../../middlewares/validate.middleware.js";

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
router.post("/register", validate(registerSchema), register);

router.post("/login", validate(loginSchema), login);

router.post("/refresh", refresh);

router.post(
  "/forgot-password",
  validate(forgotPasswordSchema),
  forgotPassword
);

router.post(
  "/reset-password",
  validate(resetPasswordSchema),
  resetPasswordController
);

router.post(
  "/verify-email",
  validate(verifyEmailSchema),
  verifyEmailController
);

// Protected authentication routes
router.post("/logout", authenticate, logout);

router.post("/logout-all", authenticate, logoutAll);

router.get("/sessions", authenticate, getSessions);

router.delete(
  "/sessions/:sessionId",
  authenticate,
  revokeSession
);

router.post(
  "/change-password",
  authenticate,
  validate(changePasswordSchema),
  changePasswordController
);

router.post(
  "/resend-verification",
  authenticate,
  resendVerificationEmail
);

export default router;
