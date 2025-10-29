import { Router } from "express";
import { ObjectId } from "mongodb";
import { getCollections } from "../lib/db";
import { AppError } from "../lib/errors";

export function createTagsRouter(): Router {
  const router = Router();

  router.get("/", async (req, res, next) => {
    try {
      if (!req.user) {
        throw new AppError("Unauthorized", "UNAUTHORIZED", 401);
      }
      const userId = new ObjectId(req.user.userId);
      const pipeline = [
        { $match: { userId, tag: { $ne: "" } } },
        { $group: { _id: "$tag", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ];
      const results = await getCollections().messages.aggregate(pipeline).toArray();
      res.json({
        tags: results.map((result) => ({ tag: result._id as string, count: result.count as number })),
      });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
