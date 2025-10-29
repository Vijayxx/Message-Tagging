import { Router } from "express";
import { ObjectId, type Filter } from "mongodb";
import { messagesQuerySchema } from "../schemas";
import { getCollections, type MessageDoc } from "../lib/db";
import { AppError } from "../lib/errors";

interface MessagesRouterOptions {
  fileBaseUrl: string;
}

export function createMessagesRouter({ fileBaseUrl }: MessagesRouterOptions): Router {
  const router = Router();

  router.get("/", async (req, res, next) => {
    try {
      if (!req.user) {
        throw new AppError("Unauthorized", "UNAUTHORIZED", 401);
      }
      const parsed = messagesQuerySchema.parse(req.query);
      const limit = parsed.limit ?? 20;
      const userId = new ObjectId(req.user.userId);
      const filter: Filter<MessageDoc> = {
        userId,
        tag: parsed.tag,
      };
      if (parsed.cursor) {
        filter._id = { $lt: new ObjectId(parsed.cursor) };
      }
      const documents = await getCollections()
        .messages.find(filter)
        .sort({ createdAt: -1 })
        .limit(limit)
        .toArray();
      const items = documents.map((doc) => ({
        id: doc._id.toString(),
        text: doc.text,
        links: doc.links,
        files: doc.files.map((file) => ({
          ...file,
          url:
            file.url && file.url.startsWith("http")
              ? file.url
              : `${fileBaseUrl}/${encodeURIComponent(file.id)}`,
        })),
        tag: doc.tag,
        tags: doc.tags,
        createdAt: doc.createdAt.toISOString(),
      }));
      const nextCursor =
        documents.length === limit ? documents[documents.length - 1]._id.toString() : null;
      res.json({ items, nextCursor });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
