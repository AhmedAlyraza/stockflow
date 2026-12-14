
import {
  hashPassword,
  comparePassword,
} from "../src/utils/password.js";

import {
  generateRandomToken,
  hashToken,
} from "../src/utils/token.js";

const password = "StockFlowTest123!";

const passwordHash = await hashPassword(password);

const passwordMatches = await comparePassword(
  password,
  passwordHash
);

const randomToken = generateRandomToken();

const tokenHash = hashToken(randomToken);

console.log({
  passwordHashCreated: Boolean(passwordHash),
  passwordMatches,
  randomTokenGenerated: Boolean(randomToken),
  tokenHashLength: tokenHash.length,
});
