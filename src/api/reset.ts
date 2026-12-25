import type { Request, Response } from "express";
import { config } from "../config.js";

export function handlerReset(_req: Request, res: Response): void {
  config.api.fileServerHits = 0;
  res.status(200).end();
}
