import crypto from "node:crypto";
import path from "node:path";

const TAG_REGEX = /#[A-Za-z0-9_-]+/g;
const LINK_REGEX = /(https?:\/\/[\w.-]+(?:\/[\w()@:%+.,~#?&/=!-]*)?)/gi;

export function extractTags(text: string): string[] {
  const matches = text.match(TAG_REGEX) ?? [];
  const seen = new Set<string>();
  for (const tag of matches) {
    seen.add(tag);
  }
  return Array.from(seen);
}

export function extractLinks(text: string): string[] {
  const matches = text.match(LINK_REGEX) ?? [];
  const seen = new Set<string>();
  for (const link of matches) {
    seen.add(link);
  }
  return Array.from(seen);
}

export function normalizeWhatsAppNumber(value: string): string {
  const trimmed = value.trim();
  if (!trimmed.startsWith("whatsapp:")) {
    return trimmed;
  }
  return trimmed.replace(/^whatsapp:/u, "");
}

export function isTagOnlyMessage(text: string): boolean {
  const tags = extractTags(text);
  if (tags.length === 0) {
    return false;
  }
  const stripped = text.replace(TAG_REGEX, "").trim();
  return stripped.length === 0;
}

export function sanitizeFilename(filename: string): string {
  const base = path.basename(filename).replace(/[^A-Za-z0-9._-]/g, "_");
  if (base.length === 0) {
    return `${crypto.randomUUID()}.pdf`;
  }
  return base;
}

export function ensurePdfExtension(filename: string): string {
  if (filename.toLowerCase().endsWith(".pdf")) {
    return filename;
  }
  return `${filename}.pdf`;
}
