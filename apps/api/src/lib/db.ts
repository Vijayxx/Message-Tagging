import { MongoClient, type Db, type Collection, ObjectId, type WithId, GridFSBucket } from "mongodb";
import type { StorageProvider } from "@tagvault/shared";

export interface UserDoc {
  _id: ObjectId;
  phone: string;
  createdAt: Date;
}

export interface MessageFileDoc {
  id: string;
  filename: string;
  mimetype: string;
  size: number;
  storage: StorageProvider;
  url?: string;
}

export interface MessageDoc {
  _id: ObjectId;
  userId: ObjectId;
  text: string;
  links: string[];
  files: MessageFileDoc[];
  tag: string;
  tags: string[];
  createdAt: Date;
  updatedAt?: Date;
}

export interface PendingTagDoc {
  _id: ObjectId;
  userId: ObjectId;
  messageId: ObjectId;
  createdAt: Date;
  expiresAt: Date;
}

interface Collections {
  users: Collection<UserDoc>;
  messages: Collection<MessageDoc>;
  pendingTags: Collection<PendingTagDoc>;
  gridFsBucket?: GridFSBucket;
}

let client: MongoClient | null = null;
let db: Db | null = null;
let collections: Collections | null = null;

export async function connectToDatabase(uri: string): Promise<Collections> {
  if (collections) {
    return collections;
  }

  client = new MongoClient(uri);
  await client.connect();
  db = client.db();

  const users = db.collection<UserDoc>("users");
  const messages = db.collection<MessageDoc>("messages");
  const pendingTags = db.collection<PendingTagDoc>("pendingTags");

  await Promise.all([
    users.createIndex({ phone: 1 }, { unique: true }),
    messages.createIndex({ tag: 1, createdAt: -1 }),
    messages.createIndex({ createdAt: -1 }),
    messages.createIndex({ text: "text" }),
    pendingTags.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
  ]);

  collections = { users, messages, pendingTags };
  return collections;
}

export function getDb(): Db {
  if (!db) {
    throw new Error("Database not initialised");
  }
  return db;
}

export function getCollections(): Collections {
  if (!collections) {
    throw new Error("Collections not initialised");
  }
  return collections;
}

export function getGridFsBucket(): GridFSBucket {
  if (!db) {
    throw new Error("Database not initialised");
  }
  return new GridFSBucket(db, { bucketName: "files" });
}

export function toObjectId(id: string): ObjectId {
  return new ObjectId(id);
}

export async function closeDatabase(): Promise<void> {
  if (client) {
    await client.close();
    client = null;
    db = null;
    collections = null;
  }
}

export async function upsertUser(phone: string): Promise<WithId<UserDoc>> {
  const { users } = getCollections();
  const existing = await users.findOne({ phone });
  if (existing) {
    return existing;
  }
  const now = new Date();
  const result = await users.insertOne({
    phone,
    createdAt: now,
  } as UserDoc);
  return {
    _id: result.insertedId,
    phone,
    createdAt: now,
  };
}
