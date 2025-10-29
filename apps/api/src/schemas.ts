import { z } from "zod";
import { paginationSchema, phoneSchema, tagSchema } from "@tagvault/shared";

export const authStartSchema = z.object({
  phone: phoneSchema,
  channel: z.enum(["sms", "whatsapp"]),
});

export const authVerifySchema = z.object({
  phone: phoneSchema,
  code: z.string().trim().min(4).max(10),
  channel: z.enum(["sms", "whatsapp"]).optional(),
});

export const messagesQuerySchema = paginationSchema.extend({
  tag: tagSchema,
});

export const tagsQuerySchema = z.object({});

export const searchQuerySchema = z.object({
  q: z.string().trim().min(1).max(256),
});

export const uploadBodySchema = z.object({
  tag: tagSchema,
  text: z.string().trim().max(5000).optional().default(""),
});

export const askBodySchema = z.object({
  prompt: z.string().trim().min(3).max(500),
  tag: tagSchema.optional(),
  limit: z.number().int().min(1).max(10).optional(),
});

export type AuthStartInput = z.infer<typeof authStartSchema>;
export type AuthVerifyInput = z.infer<typeof authVerifySchema>;
export type MessagesQueryInput = z.infer<typeof messagesQuerySchema>;
export type SearchQueryInput = z.infer<typeof searchQuerySchema>;
export type UploadBodyInput = z.infer<typeof uploadBodySchema>;
export type AskBodyInput = z.infer<typeof askBodySchema>;
