import { Router } from "express";
import multer from "multer";
import { ObjectId } from "mongodb";
import { uploadBodySchema } from "../schemas";
import type { StorageAdapter } from "../lib/storage";
import { getCollections, type MessageDoc } from "../lib/db";
import { AppError } from "../lib/errors";

const MAX_PDF_SIZE = 15 * 1024 * 1024;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_PDF_SIZE },
});

interface UploadRouterOptions {
  storage: StorageAdapter;
  fileBaseUrl: string;
}

export function createUploadRouter({ storage, fileBaseUrl }: UploadRouterOptions): Router {
  const router = Router();

  router.post("/", upload.single("file"), async (req, res, next) => {
    try {
      if (!req.user) {
        throw new AppError("Unauthorized", "UNAUTHORIZED", 401);
      }
      const { tag, text } = uploadBodySchema.parse(req.body);
      const file = req.file;
      if (!file) {
        throw new AppError("PDF file is required", "FILE_REQUIRED", 400);
      }
      if (!file.mimetype.includes("pdf")) {
        throw new AppError("Only PDF uploads are allowed", "INVALID_FILE_TYPE", 415);
      }
      if (file.size > MAX_PDF_SIZE) {
        throw new AppError("PDF must be <= 15MB", "FILE_TOO_LARGE", 413);
      }

      const storedFile = await storage.saveFile({
        originalName: file.originalname ?? "document.pdf",
        buffer: file.buffer,
        mimetype: file.mimetype,
      });

      const now = new Date();
      const userId = new ObjectId(req.user.userId);
      const messageDoc: Omit<MessageDoc, "_id"> = {
        userId,
        text: text ?? "",
        links: [],
        files: [storedFile],
        tag,
        tags: [],
        createdAt: now,
      };

      const result = await getCollections().messages.insertOne(messageDoc);
      res.status(201).json({
        id: result.insertedId.toString(),
        tag,
        createdAt: now.toISOString(),
        file: {
          ...storedFile,
          url:
            storedFile.url && storedFile.url.startsWith("http")
              ? storedFile.url
              : `${fileBaseUrl}/${encodeURIComponent(storedFile.id)}`,
        },
      });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
