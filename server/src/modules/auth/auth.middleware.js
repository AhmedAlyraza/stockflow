import { verifyAccessToken } from "../../utils/jwt.js";

import User from "../users/user.model.js";
import Session from "./session.model.js";

export const authenticate = async (req, res, next) => {
  try {
    const authorization = req.headers.authorization;

    if (!authorization?.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const accessToken = authorization.split(" ")[1];

    const decoded = verifyAccessToken(accessToken);

    if (decoded.tokenType !== "access" || !decoded.sub || !decoded.jti) {
      return res.status(401).json({
        success: false,
        message: "Invalid access token",
      });
    }

    const session = await Session.findOne({
      _id: decoded.jti,
      userId: decoded.sub,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    });

    if (!session) {
      return res.status(401).json({
        success: false,
        message: "Session is invalid or expired",
      });
    }

    const user = await User.findOne({
      _id: decoded.sub,
      status: "active",
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Account is unavailable",
      });
    }

    req.user = {
      id: user._id,
      _id: user._id,
      name: user.name,
      email: user.email,
      platformRole: user.platformRole,
    };

    req.session = session;

    next();
  } catch (error) {
    if (
      error.name === "TokenExpiredError" ||
      error.name === "JsonWebTokenError" ||
      error.name === "NotBeforeError"
    ) {
      return res.status(401).json({
        success: false,
        message: "Authentication token is invalid or expired.",
      });
    }

    return next(error);
  }
};
