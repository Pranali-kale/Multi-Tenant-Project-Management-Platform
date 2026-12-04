
import type { Request, Response, NextFunction } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";

export interface AuthenticatedRequest extends Request {
  user?: {
    userId: string;
    organizationId: string;
    role: string;
  };
}

export function authenticate(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) {
  const authorization = req.headers.authorization;

  if (!authorization?.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      error: {
        code: "UNAUTHORIZED",
        message: "Authentication token is required",
      },
    });
  }

  const token = authorization.slice(7);
  const secret = process.env.JWT_ACCESS_SECRET;

  if (!secret) {
    return res.status(500).json({
      success: false,
      error: {
        code: "SERVER_CONFIGURATION_ERROR",
        message: "Authentication is not configured",
      },
    });
  }

  try {
    const decoded = jwt.verify(token, secret) as JwtPayload;

    if (
      typeof decoded.userId !== "string" ||
      typeof decoded.organizationId !== "string" ||
      typeof decoded.role !== "string"
    ) {
      return res.status(401).json({
        success: false,
        error: {
          code: "INVALID_TOKEN",
          message: "Invalid authentication token",
        },
      });
    }

    req.user = {
      userId: decoded.userId,
      organizationId: decoded.organizationId,
      role: decoded.role,
    };

    next();
  } catch {
    return res.status(401).json({
      success: false,
      error: {
        code: "INVALID_TOKEN",
        message: "Token is invalid or expired",
      },
    });
  }
}
