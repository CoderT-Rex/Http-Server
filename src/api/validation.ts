import type { Request } from "express";
import { getBearerToken, validateJWT } from "../auth.js";
import { config } from "../config.js";
import { UnauthorizedError } from "./errors.js";

export const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function getAuthenticatedUserId(req: Request): string {
  const userId = validateJWT(getBearerToken(req), config.api.jwtSecret);
  if (!uuidPattern.test(userId)) {
    throw new UnauthorizedError("Invalid token subject");
  }
  return userId;
}
