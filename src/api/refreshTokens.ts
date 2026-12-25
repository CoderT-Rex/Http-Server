import type { Request, Response } from "express";
import { getBearerToken, makeAccessToken } from "../auth.js";
import { config } from "../config.js";
import {
  getUserIdForRefreshToken,
  revokeRefreshToken,
} from "../db/queries/refreshTokens.js";
import { UnauthorizedError } from "./errors.js";

export async function handlerRefresh(req: Request, res: Response): Promise<void> {
  const userId = await getUserIdForRefreshToken(getBearerToken(req));
  if (!userId) {
    throw new UnauthorizedError("Invalid or expired refresh token");
  }

  const token = makeAccessToken(userId, config.api.jwtSecret);
  res.status(200).json({ token });
}

export async function handlerRevoke(req: Request, res: Response): Promise<void> {
  await revokeRefreshToken(getBearerToken(req));
  res.status(204).end();
}
