import { Router } from "express";
import { ObjectId } from "mongodb";
import { searchQuerySchema } from "../schemas";
import { getCollections } from "../lib/db";
import { AppError } from "../lib/errors";

interface SearchRouterOptions {
  fileBaseUrl: string;
}

export function createSearchRouter({ fileBaseUrl }: SearchRouterOptions): Router {
  const router = Router();

  router.get("/", async (req, res, next) => {
    try {
      if (!req.user) {
        throw new AppError("Unauthorized", "UNAUTHORIZED", 401);
      }
      const { q } = searchQuerySchema.parse(req.query);
      const userId = new ObjectId(req.user.userId);
      const cursor = getCollections()
        .messages.find(
          {
            $text: { $search: q },
            userId,
            tag: { $ne: "" },
          },
          {
            projection: {
              score: { $meta: "textScore" },
              text: 1,
              tag: 1,
              tags: 1,
              links: 1,
              files: 1,
              createdAt: 1,
            },
          }
        )
        .sort({ score: { $meta: "textScore" }, createdAt: -1 })
        .limit(30);

      const documents = await cursor.toArray();
      const items = documents.map((doc) => ({
        id: doc._id.toString(),
        text: doc.text,
        tag: doc.tag,
        tags: doc.tags,
        links: doc.links,
        files: doc.files.map((file) => ({
          ...file,
          url:
            file.url && file.url.startsWith("http")
              ? file.url
              : `${fileBaseUrl}/${encodeURIComponent(file.id)}`,
        })),
        createdAt: doc.createdAt.toISOString(),
      }));
      res.json({ items });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
