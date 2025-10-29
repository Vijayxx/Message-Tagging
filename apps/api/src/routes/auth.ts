import { Router } from "express";
import jwt from "jsonwebtoken";
import { authStartSchema, authVerifySchema } from "../schemas";
import { startVerification, verifyCode } from "../lib/twilio";
import { AppError } from "../lib/errors";
import { upsertUser } from "../lib/db";

interface AuthRouterOptions {
  jwtSecret: string;
}

export function createAuthRouter({ jwtSecret }: AuthRouterOptions): Router {
  const router = Router();

  router.post("/start", async (req, res, next) => {
    try {
      const { phone, channel } = authStartSchema.parse(req.body);
      await startVerification(phone, channel);
      res.json({ success: true });
    } catch (error) {
      next(error);
    }
  });

  router.post("/verify", async (req, res, next) => {
    try {
      const { phone, code, channel } = authVerifySchema.parse(req.body);
      const channelGuess = channel ?? (phone.startsWith("whatsapp:") ? "whatsapp" : "sms");
      const verified = await verifyCode(phone, code, channelGuess);
      if (!verified) {
        throw new AppError("Invalid or expired OTP", "OTP_INVALID", 400);
      }
      const user = await upsertUser(phone);
      const token = jwt.sign(
        {
          userId: user._id.toString(),
          phone: user.phone,
        },
        jwtSecret,
        { expiresIn: "15m" }
      );
      res.json({
        token,
        user: {
          id: user._id.toString(),
          phone: user.phone,
        },
        expiresIn: 900,
      });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
