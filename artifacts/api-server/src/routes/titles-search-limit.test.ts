import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const RL_USER = "test-titles-search-limited-user";
const OTHER_USER = "test-titles-search-other-user";

vi.mock("../middlewares/auth", () => ({
  requireAdmin: (_req: any, res: any) => res.status(403).json({ error: "Forbidden" }),
  requireAuth: (req: any, res: any, next: any) => {
    const userId = req.get("x-test-user");
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    req.userId = userId;
    req.isAdmin = req.get("x-test-admin") === "1";
    next();
  },
  optionalAuth: (req: any, _res: any, next: any) => {
    const userId = req.get("x-test-user");
    if (userId) req.userId = userId;
    next();
  },
}));
vi.mock("../lib/logger", () => ({
  logger: {
    info: vi.fn(), error: vi.fn(), warn: vi.fn(), debug: vi.fn(), trace: vi.fn(), fatal: vi.fn(),
    child: () => ({ info: vi.fn(), error: vi.fn(), warn: vi.fn(), debug: vi.fn(), trace: vi.fn(), fatal: vi.fn() }),
  },
}));
vi.mock("pino-http", () => ({ default: () => (req: any, _res: any, next: any) => {
  req.log = { info: vi.fn(), error: vi.fn(), warn: vi.fn(), debug: vi.fn() };
  next();
} }));
vi.mock("@clerk/express", () => ({
  clerkMiddleware: () => (_req: any, _res: any, next: any) => next(),
  clerkClient: { users: { deleteUser: async () => ({}) } },
}));
vi.mock("../middlewares/clerkProxyMiddleware", () => ({
  CLERK_PROXY_PATH: "/__clerk",
  clerkProxyMiddleware: () => (_req: any, _res: any, next: any) => next(),
  getClerkProxyHost: () => null,
}));

import supertest from "supertest";
import { like, sql } from "drizzle-orm";
import app from "../app";
import { db, analyticsEventsTable } from "@workspace/db";

const request = supertest;
const MARKER = "zzq-search-cap-marker";

async function cleanup() {
  await db.delete(analyticsEventsTable).where(like(analyticsEventsTable.name, `%${MARKER}%`));
  await db.execute(sql`DELETE FROM rate_limit_hits WHERE key LIKE ${"titles_search:test-titles-search-%"}`);
}

beforeAll(cleanup);
beforeEach(cleanup);
afterAll(cleanup);

describe("GET /api/titles search text", () => {
  it("rejects search text over 100 characters and repeated q values", async () => {
    const tooLong = await request(app).get("/api/titles").query({ q: "a".repeat(101) }).expect(400);
    expect(tooLong.body.error).toMatch(/100 characters/);
    await request(app).get("/api/titles?q=a&q=b").expect(400);
    await request(app).get("/api/titles").query({ q: "a".repeat(100) }).expect(200);
  });

  it("measures the limit after whitespace is collapsed", async () => {
    await request(app).get("/api/titles").query({ q: ("a" + " ".repeat(50)).repeat(2) }).expect(200);
  });

  it("stores the normalised search text, capped, with no user identity", async () => {
    await request(app)
      .get("/api/titles")
      .set("x-test-user", RL_USER)
      .query({ q: `  ${MARKER}   one  ` })
      .expect(200);
    let rows: { name: string | null; eventType: string; device: string | null; country: string | null }[] = [];
    for (let i = 0; i < 20 && !rows.length; i++) {
      await new Promise((r) => setTimeout(r, 50));
      rows = await db.select().from(analyticsEventsTable).where(like(analyticsEventsTable.name, `%${MARKER}%`));
    }
    expect(rows).toHaveLength(1);
    expect(rows[0].name).toBe(`${MARKER} one`);
    expect(rows[0].name!.length).toBeLessThanOrEqual(100);
    expect(rows[0].eventType).toBe("search");
    expect(Object.keys(rows[0])).not.toContain("userId");
  });
});

describe("GET /api/titles rate limit", () => {
  it("allows 120 requests a minute per user, then returns 429 without affecting others", async () => {
    for (let i = 0; i < 120; i++) {
      const res = await request(app).get("/api/titles?limit=1").set("x-test-user", RL_USER);
      if (res.status !== 200) throw new Error(`request ${i + 1} returned ${res.status}`);
    }
    const blocked = await request(app).get("/api/titles?limit=1").set("x-test-user", RL_USER);
    expect(blocked.status).toBe(429);
    expect(blocked.body.error).toMatch(/Too many/);
    await request(app).get("/api/titles?limit=1").set("x-test-user", OTHER_USER).expect(200);
  }, 60_000);
});
