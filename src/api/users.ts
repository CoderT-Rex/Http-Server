import type { Request, Response } from "express";
import { createUser } from "../db/queries/users.js";
import { BadRequestError, ConflictError } from "./errors.js";
import { readJsonBody } from "./json.js";

export async function handlerCreateUser(
  req: Request,
  res: Response,
): Promise<void> {
  const body = await readJsonBody(req);
  if (
    typeof body !== "object" ||
    body === null ||
    !("email" in body) ||
    typeof body.email !== "string" ||
    body.email.length > 256 ||
    !/^[^\s@]+@[^\s@]+$/.test(body.email)
  ) {
    throw new BadRequestError("A valid email is required");
  }

  const user = await createUser({ email: body.email });
  if (!user) {
    throw new ConflictError("Email is already in use");
  }

  const { id, email, createdAt, updatedAt } = user;
  res.status(201).json({ id, email, createdAt, updatedAt });
}
