import express, { type Request } from "express";
import jwt from "jsonwebtoken";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { BadRequestError, UnauthorizedError } from "./api/errors.js";
import {
  checkPasswordHash,
  extractBearerToken,
  getAPIKey,
  getBearerToken,
  hashPassword,
  makeAccessToken,
  makeJWT,
  makeRefreshToken,
  validateJWT,
} from "./auth.js";

describe("Bearer token extraction", () => {
  it.each([
    "Bearer AbC.def_123.X-Y",
    "  Bearer   AbC.def_123.X-Y  ",
    "\tbEaReR\tAbC.def_123.X-Y\t",
  ])("extracts the token without changing its case from %j", (header) => {
    expect(extractBearerToken(header)).toBe("AbC.def_123.X-Y");
  });

  it.each([
    undefined,
    "",
    "   ",
    "Basic token",
    "Bearer",
    "Bearer   ",
    "Bearertoken",
    "Bearer first second",
  ])("rejects an invalid Authorization header %j", (header) => {
    expect(() => extractBearerToken(header)).toThrow(BadRequestError);
  });
});

describe("Bearer tokens on Express requests", () => {
  it("reads the token from the Authorization header", () => {
    const req: Request = Object.create(express.request);
    req.headers = { authorization: "Bearer AbC.def_123.X-Y" };
    expect(getBearerToken(req)).toBe("AbC.def_123.X-Y");
  });

  it.each([undefined, "Basic token", "Bearer "])(
    "treats %j as an unauthorized request",
    (authorization) => {
      const req: Request = Object.create(express.request);
      req.headers = { authorization };
      expect(() => getBearerToken(req)).toThrow(UnauthorizedError);
    },
  );
});

describe("API keys on Express requests", () => {
  it.each(["ApiKey TestKey-123", "  ApiKey   TestKey-123  ", "apikey\tTestKey-123"])(
    "extracts the case-sensitive key from %j",
    (authorization) => {
      const req: Request = Object.create(express.request);
      req.headers = { authorization };
      expect(getAPIKey(req)).toBe("TestKey-123");
    },
  );

  it.each([
    undefined,
    "",
    "Bearer TestKey-123",
    "ApiKey",
    "ApiKey   ",
    "ApiKeyTestKey-123",
    "ApiKey first second",
  ])("rejects an invalid API key header %j", (authorization) => {
    const req: Request = Object.create(express.request);
    req.headers = { authorization };
    expect(() => getAPIKey(req)).toThrow(UnauthorizedError);
  });
});

describe("Refresh tokens", () => {
  it("generates a fresh 32-byte hex string on each call", () => {
    const token = makeRefreshToken();
    expect(token).toMatch(/^[0-9a-f]{64}$/);
    expect(makeRefreshToken()).not.toBe(token);
  });

  it("cannot be used as an access token", () => {
    const token = makeRefreshToken();
    expect(() => validateJWT(token, "test-only-secret")).toThrow(UnauthorizedError);
  });
});

describe("JWTs", () => {
  const secret = "test-only-signing-secret";
  const userID = "test-user";
  const issuedAt = 1_750_000_000;
  const lifetime = 60;
  let token: string;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(issuedAt * 1000 + 750);
    token = makeJWT(userID, lifetime, secret);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("signs the Chirpy issuer, user ID and timestamps in seconds", () => {
    expect(jwt.verify(token, secret)).toEqual({
      iss: "chirpy",
      sub: userID,
      iat: issuedAt,
      exp: issuedAt + lifetime,
      jti: expect.any(String),
    });
  });

  it("issues distinct one-hour access tokens even within the same second", () => {
    const first = makeAccessToken(userID, secret);
    const second = makeAccessToken(userID, secret);
    expect(second).not.toBe(first);
    expect(validateJWT(second, secret)).toBe(userID);
    expect(jwt.verify(second, secret)).toMatchObject({
      iat: issuedAt,
      exp: issuedAt + 3600,
    });
  });

  it("returns the user ID for a valid token", () => {
    expect(validateJWT(token, secret)).toBe(userID);
  });

  it("rejects the token as soon as it expires", () => {
    vi.setSystemTime((issuedAt + lifetime) * 1000);
    expect(() => validateJWT(token, secret)).toThrow(UnauthorizedError);
  });

  it("rejects a token signed with another secret", () => {
    const otherToken = makeJWT(userID, lifetime, "different-test-secret");
    expect(() => validateJWT(otherToken, secret)).toThrow(UnauthorizedError);
  });

  it("rejects malformed tokens", () => {
    expect(() => validateJWT("invalid", secret)).toThrow(UnauthorizedError);
  });

  it("rejects tokens from a different issuer", () => {
    const other = jwt.sign({ iss: "other", sub: userID }, secret, {
      expiresIn: lifetime,
    });
    expect(() => validateJWT(other, secret)).toThrow(UnauthorizedError);
  });

  it("rejects tokens without a subject", () => {
    const noUser = jwt.sign({ iss: "chirpy" }, secret, { expiresIn: lifetime });
    expect(() => validateJWT(noUser, secret)).toThrow(UnauthorizedError);
  });

  it("rejects tokens without an expiration", () => {
    const noExpiry = jwt.sign({ iss: "chirpy", sub: userID }, secret);
    expect(() => validateJWT(noExpiry, secret)).toThrow(UnauthorizedError);
  });
});

describe("Password hashing", () => {
  const password = "test password";
  let hash: string;

  beforeAll(async () => {
    hash = await hashPassword(password);
  });

  it("accepts the correct password", async () => {
    expect(await checkPasswordHash(password, hash)).toBe(true);
  });

  it("rejects a different password", async () => {
    expect(await checkPasswordHash("another password", hash)).toBe(false);
  });
});
