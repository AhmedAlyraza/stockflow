import env from "../../config/env.js";

const getFrontendUrl = () => env.CLIENT_URL.replace(/\/$/, "");

const logDevelopmentEmail = (type, email, url) => {
  if (env.NODE_ENV !== "development") {
    throw new Error(
      "Email provider is not configured. Configure an email provider before production use.",
    );
  }

  console.info(
    `\n========== DEVELOPMENT ${type.toUpperCase()} EMAIL ==========`,
  );
  console.info(`Recipient: ${email}`);
  console.info(`Link: ${url}`);
  console.info("This link is for local development only.");
  console.info("================================================\n");
};

export const sendPasswordResetEmail = async ({ email, token }) => {
  const url = `${getFrontendUrl()}/reset-password?token=${encodeURIComponent(token)}`;

  logDevelopmentEmail("password reset", email, url);
};

export const sendEmailVerificationEmail = async ({ email, token }) => {
  const url = `${getFrontendUrl()}/verify-email?token=${encodeURIComponent(token)}`;

  logDevelopmentEmail("email verification", email, url);
};

export const sendInvitationEmail = async ({
  email,
  organizationName,
  inviterName,
  invitationUrl,
  expiresAt,
}) => {
  if (env.NODE_ENV !== "development") {
    // Connect your production email provider here.
    // Do not silently pretend an email was sent.
    throw new Error("Production invitation email provider is not configured.");
  }

  console.info("\n========== STOCKFLOW INVITATION ==========");
  console.info("Recipient:", email);
  console.info("Organization:", organizationName);
  console.info("Invited by:", inviterName);
  console.info("Invitation URL:", invitationUrl);
  console.info("Expires:", expiresAt);
  console.info("==========================================\n");
};
