import type { NextFunction, Request, Response } from "express";
import { config } from "../config.js";

export function middlewareLogResponse(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const { method, url } = req;

  res.on("finish", () => {
    if (res.statusCode !== 200) {
      console.log(`[NON-OK] ${method} ${url} - Status: ${res.statusCode}`);
    }
  });

  next();
}

export function middlewareMetricsInc(
  _req: Request,
  _res: Response,
  next: NextFunction,
): void {
  config.fileServerHits++;
  next();
}

export function middlewareErrorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  next: NextFunction,
): void {
  console.log(err);

  if (res.headersSent) {
    next(err);
    return;
  }

  res.status(500).json({ error: "Something went wrong on our end" });
}
