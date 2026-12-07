
import { Router } from "express";

import {
  register,
  login,
  refresh,
  logout,
  logoutAll,
  getSessions,
  revokeSession,
} from "./auth.controller.js";

import { authenticate } from "./auth.middleware.js";

import { validate } from "../../middlewares/validate.middleware.js";

import {
  registerSchema,
  loginSchema,
} from "./validators/auth.validator.js";

const router = Router();

// Public authentication routes
router.post("/register", validate(registerSchema), register);

router.post("/login", validate(loginSchema), login);

router.post("/refresh", refresh);

// Protected authentication routes
router.post("/logout", authenticate, logout);

router.post("/logout-all", authenticate, logoutAll);

router.get("/sessions", authenticate, getSessions);

router.delete(
  "/sessions/:sessionId",
  authenticate,
  revokeSession
);

export default router;
