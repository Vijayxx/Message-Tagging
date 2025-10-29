import { Router } from "express";
import { ObjectId } from "mongodb";
import { askBodySchema } from "../schemas";
import { AppError } from "../lib/errors";
import { getCollections, type MessageDoc } from "../lib/db";
import { callOpenRouter } from "../lib/openrouter";

interface AskRouterOptions {
  defaultLimit?: number;
}

export function createAskRouter({ defaultLimit = 5 }: AskRouterOptions = {}): Router {
  const router = Router();

  router.post("/", async (req, res, next) => {
    try {
      if (!req.user) {
        throw new AppError("Unauthorized", "UNAUTHORIZED", 401);
      }

      const { prompt, tag, limit } = askBodySchema.parse(req.body);

      const openRouterKey = process.env.OPENROUTER_API_KEY;
      const openRouterModel = process.env.OPENROUTER_MODEL ?? "openai/gpt-4o-mini";
      if (!openRouterKey) {
        throw new AppError("AI responses are disabled", "AI_DISABLED", 503);
      }

      const { messages } = getCollections();
      const userId = new ObjectId(req.user.userId);
      const maxResults = limit ?? defaultLimit;

      const filter: Record<string, unknown> = { userId };
      if (tag) {
        filter.tag = tag;
      }

      const projection: Record<string, unknown> = {
        text: 1,
        links: 1,
        files: 1,
        tag: 1,
        tags: 1,
        createdAt: 1,
        updatedAt: 1,
        score: { $meta: "textScore" },
      };

      let docs: MessageDoc[] = [];
      try {
        docs = await messages
          .find({ ...filter, $text: { $search: prompt } }, { projection })
          .sort({ score: { $meta: "textScore" }, createdAt: -1 })
          .limit(maxResults)
          .toArray();
      } catch (error) {
        // Text index might not be available; fall back silently.
      }

      if (docs.length === 0) {
        docs = await messages.find(filter).sort({ createdAt: -1 }).limit(maxResults).toArray();
      }

      if (docs.length === 0) {
        res.json({
          answer: null,
          sources: [],
          message: tag
            ? `No notes found for ${tag}. Try tagging a message first.`
            : "No notes found yet. Send a tagged message to get started.",
        });
        return;
      }

      const context = docs
        .map((note, index) => {
          const lines = [`${index + 1}. ${note.text || "(no text)"}`];
          if (note.links.length) {
            lines.push(`Links: ${note.links.join(", ")}`);
          }
          if (note.files.length) {
            lines.push(`Files: ${note.files.map((file) => file.filename).join(", ")}`);
          }
          lines.push(`CreatedAt: ${note.createdAt.toISOString()}`);
          return lines.join("\n");
        })
        .join("\n\n");

      let answer = await callOpenRouter({
        apiKey: openRouterKey,
        model: openRouterModel,
        messages: [
          {
            role: "system",
            content:
              "You are TagVault, an assistant helping students recall their notes. Provide a concise answer based only on the supplied snippets.",
          },
          {
            role: "user",
            content: [`Question: ${prompt}`, tag ? `Filter tag: ${tag}` : undefined, context].filter(Boolean).join("\n\n"),
          },
        ],
      });

      if (!answer || !answer.trim()) {
        const fallbackLines = docs.slice(0, Math.min(3, docs.length)).map((doc, index) => {
          const label = tag ?? doc.tag ?? `Note ${index + 1}`;
          const headline = doc.text?.trim() ? doc.text.trim() : "(no text provided)";
          const shortHeadline = headline.length > 120 ? `${headline.slice(0, 117)}…` : headline;
          const when = new Date(doc.createdAt).toLocaleString();
          return `${label}: ${shortHeadline} (${when})`;
        });

        answer = fallbackLines.length
          ? `Here's what I found:
${fallbackLines.map((line) => `• ${line}`).join("\n")}`
          : null;
      }

      const baseFileUrl = (process.env.API_URL ?? "").replace(/\/$/, "");

      const sources = docs.map((doc) => ({
        id: doc._id.toString(),
        tag: doc.tag,
        createdAt: doc.createdAt.toISOString(),
        text: doc.text,
        links: doc.links,
        files: doc.files.map((file) => ({
          id: file.id,
          filename: file.filename,
          mimetype: file.mimetype,
          size: file.size,
          url:
            file.url ??
            (baseFileUrl ? `${baseFileUrl}/files/${encodeURIComponent(file.id)}` : `/files/${encodeURIComponent(file.id)}`),
        })),
      }));

      res.json({
        answer,
        sources,
        message: answer ? undefined : "AI could not generate a response right now.",
      });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
