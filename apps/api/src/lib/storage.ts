import fs from "node:fs/promises";
import { createReadStream, existsSync } from "node:fs";
import path from "node:path";
import { GridFSBucket, ObjectId } from "mongodb";
import type { Readable } from "node:stream";
import { ensurePdfExtension, sanitizeFilename } from "./parse";
import { AppError } from "./errors";

export type ActiveStorageProvider = "LOCAL" | "GRIDFS";

export interface SaveFileParams {
  originalName: string;
  buffer: Buffer;
  mimetype: string;
}

export interface StoredFileDescriptor {
  id: string;
  filename: string;
  mimetype: string;
  size: number;
  storage: ActiveStorageProvider;
  url?: string;
}

interface StorageOptions {
  provider: ActiveStorageProvider;
  uploadDir: string;
  bucket?: GridFSBucket;
  publicBasePath?: string;
}

export interface StorageAdapter {
  type: ActiveStorageProvider;
  saveFile(params: SaveFileParams): Promise<StoredFileDescriptor>;
  getFileStream(id: string): Promise<Readable>;
  getLocalPath?(id: string): string;
}

async function ensureDir(target: string): Promise<void> {
  await fs.mkdir(target, { recursive: true });
}

export function createStorageAdapter(options: StorageOptions): StorageAdapter {
  if (options.provider === "LOCAL") {
    return createLocalStorage(options.uploadDir, options.publicBasePath ?? "/files");
  }
  if (!options.bucket) {
    throw new Error("GridFS bucket required for GRIDFS storage");
  }
  return createGridFsStorage(options.bucket);
}

function createLocalStorage(uploadDir: string, publicBasePath: string): StorageAdapter {
  return {
    type: "LOCAL",
    async saveFile({ originalName, buffer, mimetype }: SaveFileParams) {
      await ensureDir(uploadDir);
      const sanitized = ensurePdfExtension(sanitizeFilename(originalName));
      const id = `${Date.now()}-${sanitized}`;
      const filePath = path.join(uploadDir, id);
      await fs.writeFile(filePath, buffer, { flag: "w" });
      return {
        id,
        filename: sanitized,
        mimetype,
        size: buffer.byteLength,
        storage: "LOCAL",
        url: `${publicBasePath}/${encodeURIComponent(id)}`,
      };
    },
    async getFileStream(id: string) {
      const filePath = path.join(uploadDir, id);
      if (!existsSync(filePath)) {
        throw new AppError("File not found", "FILE_NOT_FOUND", 404);
      }
      return createReadStream(filePath);
    },
    getLocalPath(id: string) {
      return path.join(uploadDir, id);
    },
  };
}

function createGridFsStorage(bucket: GridFSBucket): StorageAdapter {
  return {
    type: "GRIDFS",
    async saveFile({ originalName, buffer, mimetype }: SaveFileParams) {
      const sanitized = ensurePdfExtension(sanitizeFilename(originalName));
      const uploadStream = bucket.openUploadStream(sanitized, {
        contentType: mimetype,
      });

      uploadStream.end(buffer);

      const file = await new Promise<StoredFileDescriptor>((resolve, reject) => {
        uploadStream.once("finish", () => {
          const id = uploadStream.id as ObjectId | undefined;
          if (!id) {
            reject(new AppError("Failed to store file", "GRIDFS_UPLOAD_FAILED", 500));
            return;
          }
          resolve({
            id: id.toString(),
            filename: sanitized,
            mimetype,
            size: buffer.byteLength,
            storage: "GRIDFS",
          });
        });
        uploadStream.once("error", reject);
      });

      return file;
    },
    async getFileStream(id: string) {
      const objectId = new ObjectId(id);
      return bucket.openDownloadStream(objectId);
    },
  };
}
