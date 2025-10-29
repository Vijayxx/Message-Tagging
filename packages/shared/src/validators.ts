import { z } from "zod";

export const phoneSchema = z
  .string()
  .trim()
  .regex(/^\+?[1-9]\d{1,14}$/u, "Invalid E.164 phone number");

export const tagSchema = z
  .string()
  .trim()
  .regex(/^#[A-Za-z0-9_-]+$/u, "Tag must start with # and contain alphanumerics, dashes, or underscores");

export const messageSearchSchema = z.object({
  q: z.string().min(1).max(256),
});

export const paginationSchema = z.object({
  limit: z
    .string()
    .optional()
    .transform((val) => (val ? Number.parseInt(val, 10) : undefined))
    .refine((val) => (val === undefined ? true : val > 0 && val <= 100), {
      message: "limit must be between 1 and 100",
    }),
  cursor: z.string().optional(),
});

export const uploadSchema = z.object({
  tag: tagSchema,
});

export const tagListSchema = z.object({
  tag: tagSchema.optional(),
});

export const webhookSchema = z.object({
  From: phoneSchema,
  WaId: z.string().optional(),
  Body: z.string().optional().default(""),
  NumMedia: z.string().optional().default("0"),
});

export type PhoneInput = z.infer<typeof phoneSchema>;
export type TagInput = z.infer<typeof tagSchema>;
