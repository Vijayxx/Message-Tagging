// src/validators.ts
import { z } from "zod";
var phoneSchema = z.string().trim().regex(/^\+?[1-9]\d{1,14}$/u, "Invalid E.164 phone number");
var tagSchema = z.string().trim().regex(/^#[A-Za-z0-9_-]+$/u, "Tag must start with # and contain alphanumerics, dashes, or underscores");
var messageSearchSchema = z.object({
  q: z.string().min(1).max(256)
});
var paginationSchema = z.object({
  limit: z.string().optional().transform((val) => val ? Number.parseInt(val, 10) : void 0).refine((val) => val === void 0 ? true : val > 0 && val <= 100, {
    message: "limit must be between 1 and 100"
  }),
  cursor: z.string().optional()
});
var uploadSchema = z.object({
  tag: tagSchema
});
var tagListSchema = z.object({
  tag: tagSchema.optional()
});
var webhookSchema = z.object({
  From: phoneSchema,
  WaId: z.string().optional(),
  Body: z.string().optional().default(""),
  NumMedia: z.string().optional().default("0")
});
export {
  messageSearchSchema,
  paginationSchema,
  phoneSchema,
  tagListSchema,
  tagSchema,
  uploadSchema,
  webhookSchema
};
