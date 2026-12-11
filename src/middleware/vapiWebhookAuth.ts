
import type { Request, Response, NextFunction } from "express";
import { timingSafeEqual } from "node:crypto";
import { env } from "../config/environment.js";

export function vapiWebhookAuth(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const expectedSecret = env.vapiWebhookSecret;
  const receivedSecret = req.header("x-vapi-secret");

  if (!expectedSecret) {
    return res.status(500).json({
      success: false,
      message: "Vapi webhook security is not configured",
    });
  }

  if (!receivedSecret) {
    return res.status(401).json({
      success: false,
      message: "Vapi webhook secret is required",
    });
  }

  const expected = Buffer.from(expectedSecret);
  const received = Buffer.from(receivedSecret);

  if (
    expected.length !== received.length ||
    !timingSafeEqual(expected, received)
  ) {
    return res.status(403).json({
      success: false,
      message: "Invalid Vapi webhook secret",
    });
  }

  next();
}
