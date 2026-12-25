import { timingSafeEqual } from "node:crypto";
import type { Request, Response } from "express";
import { getAPIKey } from "../auth.js";
import { config } from "../config.js";
import { upgradeUserToChirpyRed } from "../db/queries/users.js";
import { BadRequestError, NotFoundError, UnauthorizedError } from "./errors.js";
import { readJsonBody } from "./json.js";
import { uuidPattern } from "./validation.js";

export async function handlerPolkaWebhook(
  req: Request,
  res: Response,
): Promise<void> {
  const provided = Buffer.from(getAPIKey(req));
  const expected = Buffer.from(config.api.polkaKey);
  if (provided.length !== expected.length || !timingSafeEqual(provided, expected)) {
    throw new UnauthorizedError("Missing or invalid API key");
  }

  const webhook = await readJsonBody(req);
  if (
    typeof webhook !== "object" ||
    webhook === null ||
    !("event" in webhook) ||
    webhook.event !== "user.upgraded"
  ) {
    res.status(204).end();
    return;
  }

  const data = "data" in webhook ? webhook.data : undefined;
  if (
    typeof data !== "object" ||
    data === null ||
    !("userId" in data) ||
    typeof data.userId !== "string"
  ) {
    throw new BadRequestError("A userId is required for user.upgraded");
  }

  const { userId } = data;
  if (!uuidPattern.test(userId) || !(await upgradeUserToChirpyRed(userId))) {
    throw new NotFoundError("User not found");
  }

  res.status(204).end();
}
