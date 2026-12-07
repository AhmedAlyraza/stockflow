
import jwt from "jsonwebtoken";
import config from "../config/index.js";

export const generateAccessToken = ({ userId, sessionId }) => {
  return jwt.sign(
    {
      tokenType: "access",
    },
    config.auth.accessTokenSecret,
    {
      subject: userId.toString(),
      jwtid: sessionId.toString(),
      expiresIn: config.auth.accessTokenExpiresIn,
      algorithm: "HS256",
    }
  );
};

export const verifyAccessToken = (token) => {
  return jwt.verify(
    token,
    config.auth.accessTokenSecret,
    {
      algorithms: ["HS256"],
    }
  );
};
