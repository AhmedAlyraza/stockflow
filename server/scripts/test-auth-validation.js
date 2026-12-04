
import {
  registerSchema,
  loginSchema,
  resetPasswordSchema,
} from "../src/modules/auth/validators/auth.validator.js";

const registration = registerSchema.safeParse({
  name: "Ahmed Ali",
  email: "AHMED@example.com",
  password: "StockFlow123!",
  confirmPassword: "StockFlow123!",
});

console.log("Registration valid:", registration.success);
console.log("Normalized email:", registration.data?.email);

const invalidRegistration = registerSchema.safeParse({
  name: "A",
  email: "invalid-email",
  password: "123",
  confirmPassword: "456",
  platformRole: "super_admin",
});

console.log("Invalid registration rejected:", !invalidRegistration.success);

const login = loginSchema.safeParse({
  email: "ahmed@example.com",
  password: "StockFlow123!",
});

console.log("Login valid:", login.success);

const reset = resetPasswordSchema.safeParse({
  token: "sample-token",
  newPassword: "NewPassword123!",
  confirmPassword: "NewPassword123!",
});

console.log("Password reset valid:", reset.success);
