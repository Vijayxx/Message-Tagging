import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

export interface AuthenticatedUser {
  userId: string;
  phone: string;
}

declare global {
  namespace Express {
    // eslint-disable-next-line @typescript-eslint/naming-convention
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

export function createAuthMiddleware(jwtSecret: string) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const header = req.headers.authorization;
    if (!header || !header.startsWith("Bearer ")) {
      res.status(401).json({ error: "Unauthorized", code: "UNAUTHORIZED" });
      return;
    }
    const token = header.slice("Bearer ".length).trim();
    try {
      const payload = jwt.verify(token, jwtSecret) as AuthenticatedUser & { exp: number };
      req.user = { userId: payload.userId, phone: payload.phone };
      next();
    } catch (error) {
      res.status(401).json({ error: "Unauthorized", code: "UNAUTHORIZED" });
    }
  };
}
