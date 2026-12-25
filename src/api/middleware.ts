import type { NextFunction, Request, Response } from "express";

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
