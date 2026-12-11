import type { Response } from "express";

export function sendSuccess(
  res: Response,
  data: unknown,
  message = "Success"
) {
  return res.status(200).json({
    success: true,
    message,
    data,
  });
}

export function sendError(
  res: Response,
  statusCode: number,
  message: string
) {
  return res.status(statusCode).json({
    success: false,
    message,
  });
}