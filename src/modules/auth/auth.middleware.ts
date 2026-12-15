import type { Request, Response, NextFunction } from "express";

export function requireManager(
  req: Request,
  res: Response,
  next: NextFunction
) {
  if (!req.session.adminUserId) {
    return res.status(401).json({
      success: false,
      message: "Manager login required",
    });
  }

  next();
}