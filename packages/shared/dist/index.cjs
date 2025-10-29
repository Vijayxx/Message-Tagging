"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/index.ts
var src_exports = {};
__export(src_exports, {
  messageSearchSchema: () => messageSearchSchema,
  paginationSchema: () => paginationSchema,
  phoneSchema: () => phoneSchema,
  tagListSchema: () => tagListSchema,
  tagSchema: () => tagSchema,
  uploadSchema: () => uploadSchema,
  webhookSchema: () => webhookSchema
});
module.exports = __toCommonJS(src_exports);

// src/validators.ts
var import_zod = require("zod");
var phoneSchema = import_zod.z.string().trim().regex(/^\+?[1-9]\d{1,14}$/u, "Invalid E.164 phone number");
var tagSchema = import_zod.z.string().trim().regex(/^#[A-Za-z0-9_-]+$/u, "Tag must start with # and contain alphanumerics, dashes, or underscores");
var messageSearchSchema = import_zod.z.object({
  q: import_zod.z.string().min(1).max(256)
});
var paginationSchema = import_zod.z.object({
  limit: import_zod.z.string().optional().transform((val) => val ? Number.parseInt(val, 10) : void 0).refine((val) => val === void 0 ? true : val > 0 && val <= 100, {
    message: "limit must be between 1 and 100"
  }),
  cursor: import_zod.z.string().optional()
});
var uploadSchema = import_zod.z.object({
  tag: tagSchema
});
var tagListSchema = import_zod.z.object({
  tag: tagSchema.optional()
});
var webhookSchema = import_zod.z.object({
  From: phoneSchema,
  WaId: import_zod.z.string().optional(),
  Body: import_zod.z.string().optional().default(""),
  NumMedia: import_zod.z.string().optional().default("0")
});
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  messageSearchSchema,
  paginationSchema,
  phoneSchema,
  tagListSchema,
  tagSchema,
  uploadSchema,
  webhookSchema
});
