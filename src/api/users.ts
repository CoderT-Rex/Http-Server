import type { Request, Response } from "express";
import {
  checkPasswordHash,
  hashPassword,
  makeAccessToken,
  makeRefreshToken,
} from "../auth.js";
import { config } from "../config.js";
import { createRefreshToken } from "../db/queries/refreshTokens.js";
import { createUser, getUserByEmail, updateUser } from "../db/queries/users.js";
import type { User } from "../db/schema.js";
import { BadRequestError, ConflictError, UnauthorizedError } from "./errors.js";
import { readJsonBody } from "./json.js";
import { getAuthenticatedUserId } from "./validation.js";

type Credentials = { email: string; password: string };
type UserResponse = Omit<User, "hashedPassword">;

const invalidCredentials = "incorrect email or password";

function hasCredentials(body: unknown): body is Credentials {
  return (
    typeof body === "object" &&
    body !== null &&
    "email" in body &&
    typeof body.email === "string" &&
    body.email.length > 0 &&
    "password" in body &&
    typeof body.password === "string" &&
    body.password.length > 0
  );
}

function userResponse(user: User): UserResponse {
  const { id, email, createdAt, updatedAt, isChirpyRed } = user;
  return { id, email, createdAt, updatedAt, isChirpyRed };
}

async function readUserCredentials(req: Request) {
  const body = await readJsonBody(req);
  if (!hasCredentials(body)) {
    throw new BadRequestError("Email and password are required");
  }
  if (body.email.length > 256 || !/^[^\s@]+@[^\s@]+$/.test(body.email)) {
    throw new BadRequestError("A valid email is required");
  }

  return { email: body.email, hashedPassword: await hashPassword(body.password) };
}

export async function handlerCreateUser(
  req: Request,
  res: Response,
): Promise<void> {
  const credentials = await readUserCredentials(req);
  const user = await createUser(credentials);
  if (!user) {
    throw new ConflictError("Email is already in use");
  }

  res.status(201).json(userResponse(user));
}

export async function handlerUpdateUser(
  req: Request,
  res: Response,
): Promise<void> {
  const userId = getAuthenticatedUserId(req);
  const credentials = await readUserCredentials(req);
  const user = await updateUser(userId, credentials);
  if (!user) {
    throw new UnauthorizedError("Invalid token subject");
  }

  res.status(200).json(userResponse(user));
}

async function authenticate(body: Credentials): Promise<User | undefined> {
  const user = await getUserByEmail(body.email);
  if (!user || user.hashedPassword === "unset") {
    // Do comparable work even when there is no password hash to verify.
    await hashPassword(body.password);
    return undefined;
  }

  const matches = await checkPasswordHash(body.password, user.hashedPassword);
  return matches ? user : undefined;
}

export async function handlerLogin(req: Request, res: Response): Promise<void> {
  const body = await readJsonBody(req);
  if (!hasCredentials(body)) {
    throw new UnauthorizedError(invalidCredentials);
  }

  const user = await authenticate(body).catch(() => undefined);
  if (!user) {
    throw new UnauthorizedError(invalidCredentials);
  }

  const token = makeAccessToken(user.id, config.api.jwtSecret);
  const refreshToken = makeRefreshToken();
  await createRefreshToken({ token: refreshToken, userId: user.id });

  res.status(200).json({ ...userResponse(user), token, refreshToken });
}
