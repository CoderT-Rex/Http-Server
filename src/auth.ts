import { randomBytes, randomUUID } from "node:crypto";
import * as argon2 from "argon2";
import type { Request } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import { BadRequestError, UnauthorizedError } from "./api/errors.js";

const issuer = "chirpy";
const algorithm = "HS256";
const accessTokenLifetimeSeconds = 60 * 60;
type ChirpyPayload = Required<Pick<JwtPayload, "iss" | "sub" | "iat" | "exp">>;

export function hashPassword(password: string): Promise<string> {
  return argon2.hash(password);
}

export function checkPasswordHash(
  password: string,
  hash: string,
): Promise<boolean> {
  return argon2.verify(hash, password);
}

export function extractBearerToken(authorization: string | undefined): string {
  const match = authorization?.trim().match(/^Bearer[ \t]+(\S+)$/i);
  if (!match) {
    throw new BadRequestError("Expected a Bearer token in the Authorization header");
  }
  return match[1];
}

export function getBearerToken(req: Request): string {
  const authorization = req.get("Authorization");
  try {
    return extractBearerToken(authorization);
  } catch (error) {
    if (error instanceof BadRequestError) {
      throw new UnauthorizedError("Missing or invalid bearer token");
    }
    throw error;
  }
}

export function getAPIKey(req: Request): string {
  const match = req.get("Authorization")?.trim().match(/^ApiKey[ \t]+(\S+)$/i);
  if (!match) {
    throw new UnauthorizedError("Missing or invalid API key");
  }
  return match[1];
}

export function makeRefreshToken(): string {
  return randomBytes(32).toString("hex");
}

export function makeJWT(
  userID: string,
  expiresIn: number,
  secret: string,
): string {
  const iat = Math.floor(Date.now() / 1000);
  const payload: ChirpyPayload = {
    iss: issuer,
    sub: userID,
    iat,
    exp: iat + expiresIn,
  };
  return jwt.sign(payload, secret, { algorithm, jwtid: randomUUID() });
}

export function makeAccessToken(userId: string, secret: string): string {
  return makeJWT(userId, accessTokenLifetimeSeconds, secret);
}

export function validateJWT(tokenString: string, secret: string): string {
  let payload: JwtPayload | string;
  try {
    payload = jwt.verify(tokenString, secret, {
      algorithms: [algorithm],
      issuer,
    });
  } catch {
    throw new UnauthorizedError("Invalid or expired token");
  }

  if (
    typeof payload === "string" ||
    typeof payload.sub !== "string" ||
    !payload.sub.trim() ||
    typeof payload.iat !== "number" ||
    typeof payload.exp !== "number"
  ) {
    throw new UnauthorizedError("Invalid token claims");
  }

  return payload.sub;
}
