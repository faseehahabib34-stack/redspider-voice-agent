import type { Request, Response, NextFunction } from "express";

export function errorHandler(
  error: Error,
  req: Request,
  res: Response,
  next: NextFunction
) {
  console.error("Backend Error:", error.message);

  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
}