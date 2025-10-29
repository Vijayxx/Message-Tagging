import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import pino from "pino";
import pinoHttp from "pino-http";

import { connectToDatabase, getGridFsBucket } from "./lib/db";
import { createStorageAdapter } from "./lib/storage";
import { initTwilio, validateTwilioSignature } from "./lib/twilio";
import { createWebhookRouter } from "./routes/webhook";
import { createAuthRouter } from "./routes/auth";
import { createAuthMiddleware } from "./middleware/auth";
import { createMessagesRouter } from "./routes/messages";
import { createTagsRouter } from "./routes/tags";
import { createSearchRouter } from "./routes/search";
import { createUploadRouter } from "./routes/upload";
import { createAskRouter } from "./routes/ask";
import { errorHandler, notFoundHandler } from "./middleware/error";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, "../../../.env") });

const logger = pino({ level: process.env.LOG_LEVEL ?? "info" });

function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing environment variable ${key}`);
  }
  return value;
}

async function bootstrap(): Promise<void> {
  const port = Number.parseInt(process.env.PORT ?? "4000", 10);
  const webUrl = requireEnv("WEB_URL");
  const mongoUri = requireEnv("MONGODB_URI");
  const jwtSecret = requireEnv("JWT_SECRET");
  const storageProvider = (process.env.STORAGE_PROVIDER ?? "LOCAL") as "LOCAL" | "GRIDFS";
  const uploadDirInput = process.env.UPLOAD_DIR ?? path.join(process.cwd(), "uploads");
  const uploadDir = path.isAbsolute(uploadDirInput) ? uploadDirInput : path.resolve(process.cwd(), uploadDirInput);
  const apiUrl = (process.env.API_URL ?? `http://localhost:${port}`).replace(/\/$/, "");

  const twilioAccountSid = requireEnv("TWILIO_ACCOUNT_SID");
  const twilioAuthToken = requireEnv("TWILIO_AUTH_TOKEN");
  const twilioVerifyServiceSid = requireEnv("TWILIO_VERIFY_SERVICE_SID");

  await connectToDatabase(mongoUri);
  initTwilio({
    accountSid: twilioAccountSid,
    authToken: twilioAuthToken,
    verifyServiceSid: twilioVerifyServiceSid,
  });

  const storage = createStorageAdapter({
    provider: storageProvider,
    uploadDir,
    bucket: storageProvider === "GRIDFS" ? getGridFsBucket() : undefined,
    publicBasePath: "/files",
  });
  const fileBaseUrl = `${apiUrl}/files`;

  const app = express();
  app.set("trust proxy", 1);

  app.use(
    pinoHttp({
      logger,
      customLogLevel: (res, err) => {
        if (res.statusCode >= 500 || err) return "error";
        if (res.statusCode >= 400) return "warn";
        return "info";
      },
    })
  );

  app.use(helmet());
  app.use(
    cors({
      origin: webUrl,
      credentials: false,
    })
  );
  app.use(express.json({ limit: "1mb" }));

  const authLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 5,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => {
      const body = req.body as Record<string, unknown>;
      const phone = typeof body?.phone === "string" ? body.phone : "";
      return `${req.ip}:${phone}`;
    },
  });

  const webhookLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => {
      const body = req.body as Record<string, unknown>;
      const from = typeof body?.From === "string" ? body.From : "";
      return `${req.ip}:${from}`;
    },
  });

  const jwtMiddleware = createAuthMiddleware(jwtSecret);

  const authRouter = createAuthRouter({ jwtSecret });
  app.use("/auth", authLimiter, authRouter);

  const webhookRouter = createWebhookRouter({
    storage,
    twilioAccountSid,
    twilioAuthToken,
  });

  const twilioSignatureMiddleware = (req: express.Request, res: express.Response, next: express.NextFunction): void => {
    const signature = req.header("x-twilio-signature");
    const url = `${apiUrl}${req.originalUrl}`;
    const isValid = validateTwilioSignature({ signature, url, params: req.body as Record<string, string> });
    if (!isValid) {
      res.status(403).json({ error: "Invalid Twilio signature", code: "TWILIO_SIGNATURE_INVALID" });
      return;
    }
    next();
  };

  app.use(
    "/webhooks/whatsapp",
    express.urlencoded({ extended: false, limit: "5mb" }),
    webhookLimiter,
    twilioSignatureMiddleware,
    webhookRouter
  );

  if (storage.type === "LOCAL" && storage.getLocalPath) {
    app.use("/files", express.static(uploadDir));
  } else {
    app.get("/files/:id", async (req, res, next) => {
      try {
        const stream = await storage.getFileStream(req.params.id);
        res.setHeader("Content-Type", "application/pdf");
        stream.on("error", next);
        stream.pipe(res);
      } catch (error) {
        next(error);
      }
    });
  }

  app.use("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.use("/api/messages", jwtMiddleware, createMessagesRouter({ fileBaseUrl }));
  app.use("/api/tags", jwtMiddleware, createTagsRouter());
  app.use("/api/search", jwtMiddleware, createSearchRouter({ fileBaseUrl }));
  app.use("/api/upload", jwtMiddleware, createUploadRouter({ storage, fileBaseUrl }));
  app.use("/api/ask", jwtMiddleware, createAskRouter());

  app.use(notFoundHandler);
  app.use(errorHandler);

  app.listen(port, () => {
    logger.info(`API listening on port ${port}`);
  });
}

bootstrap().catch((error) => {
  logger.error(error, "Failed to start server");
  process.exit(1);
});
