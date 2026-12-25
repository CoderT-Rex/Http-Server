import type { Request } from "express";
import { BadRequestError } from "./errors.js";

export async function readJsonBody(req: Request): Promise<unknown> {
  let data = "";
  req.setEncoding("utf8");
  for await (const chunk of req) {
    data += chunk;
  }

  try {
    return JSON.parse(data);
  } catch {
    throw new BadRequestError("Invalid JSON");
  }
}
