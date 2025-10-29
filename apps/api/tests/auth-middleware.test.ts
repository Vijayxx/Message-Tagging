import { describe, expect, it } from "vitest";
import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { createAuthMiddleware } from "../src/middleware/auth";

describe("auth middleware", () => {
  it("rejects missing token", () => {
    const middleware = createAuthMiddleware("secret");
    const req = { headers: {} } as unknown as Request;
    const res = {
      statusCode: 0,
      body: null as unknown,
      status(code: number) {
        this.statusCode = code;
        return this;
      },
      json(payload: unknown) {
        this.body = payload;
        return this;
      },
    } as unknown as Response;

    middleware(req, res, (() => {}) as NextFunction);
    expect(res.statusCode).toBe(401);
  });

  it("assigns user when token valid", () => {
    const middleware = createAuthMiddleware("secret");
    const token = jwt.sign({ userId: "123", phone: "+123" }, "secret");
    const req = { headers: { authorization: `Bearer ${token}` } } as unknown as Request;
    const res = {
      status() {
        throw new Error("Should not be called");
      },
      json() {
        throw new Error("Should not be called");
      },
    } as unknown as Response;

    let nextCalled = false;
    middleware(req, res, (() => {
      nextCalled = true;
    }) as NextFunction);

    expect(nextCalled).toBe(true);
    expect(req.user?.userId).toBe("123");
  });
});
