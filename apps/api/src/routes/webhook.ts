import { Router } from "express";
import axios from "axios";
import Twilio from "twilio";
import { getCollections, upsertUser, type MessageDoc } from "../lib/db";
import { extractLinks, extractTags, isTagOnlyMessage, normalizeWhatsAppNumber } from "../lib/parse";
import type { StorageAdapter } from "../lib/storage";
import { AppError } from "../lib/errors";
import { callOpenRouter } from "../lib/openrouter";

const MAX_PDF_SIZE = 15 * 1024 * 1024;

interface WebhookRouterOptions {
  storage: StorageAdapter;
  twilioAccountSid: string;
  twilioAuthToken: string;
}

export function createWebhookRouter({
  storage,
  twilioAccountSid,
  twilioAuthToken,
}: WebhookRouterOptions): Router {
  const router = Router();

  router.post("/", async (req, res, next) => {
    try {
      const { From = "", Body = "", NumMedia = "0" } = req.body as Record<string, string>;
      const phone = normalizeWhatsAppNumber(From);
      if (!phone) {
        throw new AppError("Missing sender", "INVALID_PAYLOAD", 400);
      }

      const user = await upsertUser(phone);
      const numMedia = Number.parseInt(NumMedia, 10) || 0;
      const tags = extractTags(Body ?? "");
      const links = extractLinks(Body ?? "");

      const { pendingTags, messages } = getCollections();
      const hasHistory = (await messages.countDocuments({ userId: user._id }, { limit: 1 })) > 0;

      const normalizedBody = (Body ?? "").trim().toLowerCase();
      const lookupCommand = normalizedBody.replace(/#[^\s]+/g, "").replace(/\s+/g, " ").trim();
      const isLookupCommand =
        tags.length > 0 &&
        (normalizedBody.startsWith("?") ||
          /^(show|list|find|lookup|search|see|view)\b/.test(normalizedBody) ||
          ["?", "show", "show me", "list", "find", "lookup"].includes(lookupCommand));

      if (isLookupCommand) {
        const primaryTag = tags[0];
        const noteCursor = messages
          .find({ userId: user._id, tag: primaryTag })
          .sort({ createdAt: -1 })
          .limit(5);
        const noteDocs = await noteCursor.toArray();

        let aiLookup: string | null = null;
        const openRouterKey = process.env.OPENROUTER_API_KEY;
        const openRouterModel = process.env.OPENROUTER_MODEL ?? "openai/gpt-4o-mini";

        if (noteDocs.length > 0 && openRouterKey) {
          const context = noteDocs
            .map((note) => {
              const lines = [`- ${note.text || "(no text)"}`];
              if (note.links.length) {
                lines.push(`  Links: ${note.links.join(", ")}`);
              }
              if (note.files.length) {
                lines.push(`  Files: ${note.files.map((file) => file.filename).join(", ")}`);
              }
              lines.push(`  Stored at: ${note.createdAt.toISOString()}`);
              return lines.join("\n");
            })
            .join("\n");

          aiLookup = await callOpenRouter({
            apiKey: openRouterKey,
            model: openRouterModel,
            messages: [
              {
                role: "system",
                content:
                  "You are TagVault. Summarise the key takeaway from these notes for the student in one sentence.",
              },
              {
                role: "user",
                content: [`Retrieve tag: ${primaryTag}`, context ? `Notes:\n${context}` : "No notes provided"].join("\n"),
              },
            ],
          });
        }

        const listFormatter = new Intl.DateTimeFormat("en-IN", {
          dateStyle: "medium",
          timeStyle: "short",
        });

        const summaries = noteDocs.map((note) => {
          const snippetRaw = note.text?.trim() ?? "(no text)";
          const snippet = snippetRaw.length > 80 ? `${snippetRaw.slice(0, 80)}…` : snippetRaw;
          const time = listFormatter.format(note.createdAt);
          const linkBadge = note.links.length ? " 🔗" : "";
          const fileBadge = note.files.length ? ` 📄${note.files.length}` : "";
          const lines = [`• ${time} — ${snippet}${linkBadge}${fileBadge}`];
          if (note.files.length) {
            for (const file of note.files.slice(0, 2)) {
              const baseUrl = (process.env.API_URL ?? "").replace(/\/$/, "");
              const fileUrl = baseUrl ? `${baseUrl}/files/${encodeURIComponent(file.id)}` : `files/${encodeURIComponent(file.id)}`;
              lines.push(`   📎 ${file.filename}: ${fileUrl}`);
            }
            if (note.files.length > 2) {
              lines.push(`   …and ${note.files.length - 2} more file(s)`);
            }
          }
          return lines.join("\n");
        });

        const twiml = new Twilio.twiml.MessagingResponse();
        if (noteDocs.length === 0) {
          twiml.message(
            [
              `TagVault 📂 I don't have anything tagged ${primaryTag} yet.`,
              "Send a note with that tag to start tracking it!",
            ].join("\n")
          );
        } else {
          twiml.message(
            [
              `TagVault 📚 Recent notes for ${primaryTag}:`,
              "",
              summaries.join("\n") || "(No text captured)",
              aiLookup ? `\n✨ TagVault AI: ${aiLookup}` : undefined,
            ]
              .filter(Boolean)
              .join("\n")
          );
        }
        res.type("text/xml").send(twiml.toString());
        return;
      }
      const pendingRecord = await pendingTags.findOne(
        { userId: user._id, expiresAt: { $gt: new Date() } },
        { sort: { createdAt: -1 } }
      );

      if (pendingRecord && tags.length > 0 && isTagOnlyMessage(Body ?? "") && numMedia === 0) {
        const primaryTag = tags[0];
        const additionalTags = tags.slice(1);
        const result = await messages.updateOne(
          { _id: pendingRecord.messageId },
          { $set: { tag: primaryTag, tags: tags.slice(1), updatedAt: new Date() } }
        );
        if (result.modifiedCount === 0) {
          throw new AppError("Pending message no longer available", "PENDING_NOT_FOUND", 404);
        }
        await pendingTags.deleteOne({ _id: pendingRecord._id });

        const twiml = new Twilio.twiml.MessagingResponse();
        twiml.message(
          [
            "TagVault ✅ Message tagged!",
            `Primary tag: ${primaryTag}`,
            additionalTags.length ? `Extra tags: ${additionalTags.join(", ")}` : undefined,
          ]
            .filter(Boolean)
            .join("\n")
        );
        res.type("text/xml").send(twiml.toString());
        return;
      }

      const files = [] as Array<Awaited<ReturnType<typeof storage.saveFile>>>;
      for (let index = 0; index < numMedia; index += 1) {
        const mediaUrl = req.body[`MediaUrl${index}`];
        const contentType = req.body[`MediaContentType${index}`] ?? "";
        const originalName = req.body[`MediaFilename${index}`] ?? `attachment-${Date.now()}.pdf`;
        if (!mediaUrl) {
          continue;
        }
        if (!contentType.includes("pdf")) {
          throw new AppError("Only PDF attachments are allowed", "INVALID_MEDIA_TYPE", 415);
        }
        const buffer = await downloadMedia(mediaUrl, twilioAccountSid, twilioAuthToken);
        if (buffer.byteLength > MAX_PDF_SIZE) {
          throw new AppError("PDF must be <= 15MB", "FILE_TOO_LARGE", 413);
        }
        const stored = await storage.saveFile({
          buffer,
          mimetype: contentType,
          originalName,
        });
        files.push(stored);
      }

      const now = new Date();
      const primaryTag = tags[0] ?? "";
      const additionalTags = primaryTag ? tags.slice(1) : [];
      const messageDoc: Omit<MessageDoc, "_id"> = {
        userId: user._id,
        text: Body ?? "",
        links,
        files,
        tag: primaryTag,
        tags: additionalTags,
        createdAt: now,
      };

      const result = await messages.insertOne(messageDoc);

      let aiSummary: string | null = null;
      const openRouterKey = process.env.OPENROUTER_API_KEY;
      const openRouterModel = process.env.OPENROUTER_MODEL ?? "openai/gpt-4o-mini";

      if (primaryTag && openRouterKey) {
        const recentNotes = await messages
          .find({ userId: user._id, tag: primaryTag })
          .sort({ createdAt: -1 })
          .limit(5)
          .toArray();

        const context = recentNotes
          .map((note) => {
            const lines = [`- ${note.text}`];
            if (note.links.length) {
              lines.push(`  Links: ${note.links.join(", ")}`);
            }
            if (note.files.length) {
              lines.push(`  Files: ${note.files.map((file) => file.filename).join(", ")}`);
            }
            lines.push(`  Stored at: ${note.createdAt.toISOString()}`);
            return lines.join("\n");
          })
          .join("\n");

        aiSummary = await callOpenRouter({
          apiKey: openRouterKey,
          model: openRouterModel,
          messages: [
            {
              role: "system",
              content:
                "You are TagVault, a concise study assistant. Summarise the new note for the student in one short sentence. Only reference the notes provided.",
            },
            {
              role: "user",
              content: [
                `Primary tag: ${primaryTag}`,
                `New message: ${Body ?? "(no text)"}`,
                files.length ? `Attached files: ${files.map((file) => file.filename).join(", ")}` : undefined,
                context ? `Recent notes:\n${context}` : undefined,
              ]
                .filter(Boolean)
                .join("\n"),
            },
          ],
        });
      }

      let responseMessage = [
        "TagVault ✅ Message stored!",
        primaryTag ? `Primary tag: ${primaryTag}` : undefined,
        primaryTag && additionalTags.length ? `Extra tags: ${additionalTags.join(", ")}` : undefined,
      ]
        .filter(Boolean)
        .join("\n");

      if (!primaryTag) {
        const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
        await pendingTags.insertOne({
          userId: user._id,
          messageId: result.insertedId,
          createdAt: now,
          expiresAt,
        });
        responseMessage = [
          "TagVault 📌 I didn't spot a tag.",
          "Reply with #tagname within 10 minutes and I'll file it.",
          "Need to add multiple? Separate them with spaces like #math #algebra.",
        ].join("\n");
      }

      const aiDecoratedResponse = aiSummary
        ? [responseMessage, "", `✨ TagVault AI: ${aiSummary}`].join("\n")
        : responseMessage;

      const twiml = new Twilio.twiml.MessagingResponse();
      if (!hasHistory) {
        twiml.message(
          [
            "👋 Welcome to TagVault!",
            "Tag your study notes with #hashtags and I'll organize everything for you.",
            "",
            aiDecoratedResponse,
          ].join("\n")
        );
        res.type("text/xml").send(twiml.toString());
        return;
      }
      twiml.message(aiDecoratedResponse);
      res.type("text/xml").send(twiml.toString());
    } catch (error) {
      if (error instanceof AppError) {
        const twiml = new Twilio.twiml.MessagingResponse();
        twiml.message(`TagVault ⚠️ ${error.message}`);
        res.type("text/xml").status(200).send(twiml.toString());
        return;
      }
      next(error);
    }
  });

  return router;
}

async function downloadMedia(url: string, accountSid: string, authToken: string): Promise<Buffer> {
  const response = await axios.get<ArrayBuffer>(url, {
    responseType: "arraybuffer",
    auth: {
      username: accountSid,
      password: authToken,
    },
    validateStatus: (status) => status >= 200 && status < 300,
    maxContentLength: MAX_PDF_SIZE,
  });
  return Buffer.from(response.data);
}
