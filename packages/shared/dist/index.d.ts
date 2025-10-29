import { z } from 'zod';

type StorageProvider = "LOCAL" | "GRIDFS" | "S3" | "FIREBASE";
interface User {
    _id: string;
    phone: string;
    createdAt: string;
}
interface MessageFile {
    id: string;
    filename: string;
    mimetype: string;
    size: number;
    url?: string;
}
interface Message {
    _id: string;
    userId: string;
    text: string;
    links: string[];
    files: MessageFile[];
    tag: string;
    tags: string[];
    createdAt: string;
}
interface PendingTag {
    _id: string;
    userId: string;
    messageId: string;
    createdAt: string;
    expiresAt: string;
}
interface TagCount {
    tag: string;
    count: number;
}

declare const phoneSchema: z.ZodString;
declare const tagSchema: z.ZodString;
declare const messageSearchSchema: z.ZodObject<{
    q: z.ZodString;
}, "strip", z.ZodTypeAny, {
    q: string;
}, {
    q: string;
}>;
declare const paginationSchema: z.ZodObject<{
    limit: z.ZodEffects<z.ZodEffects<z.ZodOptional<z.ZodString>, number | undefined, string | undefined>, number | undefined, string | undefined>;
    cursor: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    limit?: number | undefined;
    cursor?: string | undefined;
}, {
    limit?: string | undefined;
    cursor?: string | undefined;
}>;
declare const uploadSchema: z.ZodObject<{
    tag: z.ZodString;
}, "strip", z.ZodTypeAny, {
    tag: string;
}, {
    tag: string;
}>;
declare const tagListSchema: z.ZodObject<{
    tag: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    tag?: string | undefined;
}, {
    tag?: string | undefined;
}>;
declare const webhookSchema: z.ZodObject<{
    From: z.ZodString;
    WaId: z.ZodOptional<z.ZodString>;
    Body: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    NumMedia: z.ZodDefault<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    From: string;
    Body: string;
    NumMedia: string;
    WaId?: string | undefined;
}, {
    From: string;
    WaId?: string | undefined;
    Body?: string | undefined;
    NumMedia?: string | undefined;
}>;
type PhoneInput = z.infer<typeof phoneSchema>;
type TagInput = z.infer<typeof tagSchema>;

export { type Message, type MessageFile, type PendingTag, type PhoneInput, type StorageProvider, type TagCount, type TagInput, type User, messageSearchSchema, paginationSchema, phoneSchema, tagListSchema, tagSchema, uploadSchema, webhookSchema };
