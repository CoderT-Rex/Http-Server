import type { Request, Response } from "express";
import { checkPasswordHash, hashPassword, makeJWT } from "../auth.js";
import { config } from "../config.js";
import { createUser, getUserByEmail } from "../db/queries/users.js";
import type { User } from "../db/schema.js";
import { BadRequestError, ConflictError, UnauthorizedError } from "./errors.js";
import { readJsonBody } from "./json.js";

type Credentials = { email: string; password: string };
type UserResponse = Omit<User, "hashedPassword">;

const maxTokenLifetimeSeconds = 60 * 60;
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

function userResponse({ id, email, createdAt, updatedAt }: User): UserResponse {
  return { id, email, createdAt, updatedAt };
}

export async function handlerCreateUser(
  req: Request,
  res: Response,
): Promise<void> {
  const body = await readJsonBody(req);
  if (!hasCredentials(body)) {
    throw new BadRequestError("Email and password are required");
  }
  if (body.email.length > 256 || !/^[^\s@]+@[^\s@]+$/.test(body.email)) {
    throw new BadRequestError("A valid email is required");
  }

  const hashedPassword = await hashPassword(body.password);
  const user = await createUser({ email: body.email, hashedPassword });
  if (!user) {
    throw new ConflictError("Email is already in use");
  }

  res.status(201).json(userResponse(user));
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

  const requestedSeconds =
    "expiresInSeconds" in body ? body.expiresInSeconds : maxTokenLifetimeSeconds;
  if (typeof requestedSeconds !== "number" || !Number.isFinite(requestedSeconds)) {
    throw new BadRequestError("expiresInSeconds must be a number");
  }

  const expiresIn = Math.min(requestedSeconds, maxTokenLifetimeSeconds);
  const token = makeJWT(user.id, expiresIn, config.api.jwtSecret);
  res.status(200).json({ ...userResponse(user), token });
}
