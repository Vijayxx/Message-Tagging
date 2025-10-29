export type StorageProvider = "LOCAL" | "GRIDFS" | "S3" | "FIREBASE";

export interface User {
  _id: string;
  phone: string;
  createdAt: string;
}

export interface MessageFile {
  id: string;
  filename: string;
  mimetype: string;
  size: number;
  url?: string;
}

export interface Message {
  _id: string;
  userId: string;
  text: string;
  links: string[];
  files: MessageFile[];
  tag: string;
  tags: string[];
  createdAt: string;
}

export interface PendingTag {
  _id: string;
  userId: string;
  messageId: string;
  createdAt: string;
  expiresAt: string;
}

export interface TagCount {
  tag: string;
  count: number;
}
