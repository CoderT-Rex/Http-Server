import type { Request, Response } from "express";
import { config } from "../config.js";
import { deleteAllUsers } from "../db/queries/users.js";
import { ForbiddenError } from "./errors.js";

export async function handlerReset(_req: Request, res: Response): Promise<void> {
  if (config.api.platform !== "dev") {
    throw new ForbiddenError("Reset is only available in development");
  }

  await deleteAllUsers();
  config.api.fileServerHits = 0;
  res.status(200).end();
}
