import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const USER = "test-account-delete-user";
const OTHER = "test-account-delete-other";
const ADMIN = "test-account-delete-admin";

const deleteClerkUser = vi.fn(async (_id: string) => ({}));

vi.mock("../middlewares/auth", () => ({
  requireAdmin: (_req: any, res: any) => res.status(403).json({ error: "Forbidden" }),
  requireAuth: (req: any, res: any, next: any) => {
    const userId = req.get("x-test-user");
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    req.userId = userId;
    req.isAdmin = req.get("x-test-admin") === "1";
    next();
  },
  optionalAuth: (_req: any, _res: any, next: any) => next(),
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
  clerkClient: { users: { deleteUser: (id: string) => deleteClerkUser(id) } },
}));
vi.mock("../middlewares/clerkProxyMiddleware", () => ({
  CLERK_PROXY_PATH: "/__clerk",
  clerkProxyMiddleware: () => (_req: any, _res: any, next: any) => next(),
  getClerkProxyHost: () => null,
}));

import supertest from "supertest";
import { eq, inArray, sql } from "drizzle-orm";
import app from "../app";
import {
  db,
  usersTable,
  titlesTable,
  watchlistTable,
  watchedTitlesTable,
  moodDiscoveryStateTable,
  feedbackTable,
  reportsTable,
  contributionsTable,
  importsTable,
  importItemsTable,
} from "@workspace/db";

let titleId: number;

const emptyMood = { saved: [], savedContext: {}, dismissed: [], viewed: {}, feedback: {} };

async function seedFor(userId: string) {
  await db.insert(watchlistTable).values({ userId, titleId });
  await db.insert(watchedTitlesTable).values({ userId, titleId });
  await db.insert(moodDiscoveryStateTable).values({ userId, state: emptyMood });
  await db.insert(feedbackTable).values({ userId, category: "general", message: `note from ${userId}` });
  await db.insert(reportsTable).values({ titleId, userId, reason: "wrong", details: `detail ${userId}` });
  await db.insert(contributionsTable).values({ titleId, userId, category: "Language", severity: "mild" });
  const [imp] = await db
    .insert(importsTable)
    .values({ userId, source: "letterboxd", fileName: "x.csv", fingerprint: `fp-${userId}`, rowCount: 1 })
    .returning();
  await db.insert(importItemsTable).values({
    importId: imp.id, rowNumber: 1, kind: "watched", classification: "ready",
    normalized: {} as any,
  });
  await db.execute(
    sql`INSERT INTO rate_limit_hits (key, hits, reset_time) VALUES (${"safety_report:" + userId}, 1, now() + interval '1 hour') ON CONFLICT (key) DO NOTHING`,
  );
}

async function countsFor(userId: string) {
  const c = async (q: Promise<unknown[]>) => (await q).length;
  const [rl] = (await db.execute(sql`SELECT count(*)::int AS n FROM rate_limit_hits WHERE key = ${"safety_report:" + userId}`)).rows as { n: number }[];
  return {
    user: await c(db.select().from(usersTable).where(eq(usersTable.id, userId))),
    watchlist: await c(db.select().from(watchlistTable).where(eq(watchlistTable.userId, userId))),
    watched: await c(db.select().from(watchedTitlesTable).where(eq(watchedTitlesTable.userId, userId))),
    mood: await c(db.select().from(moodDiscoveryStateTable).where(eq(moodDiscoveryStateTable.userId, userId))),
    feedback: await c(db.select().from(feedbackTable).where(eq(feedbackTable.userId, userId))),
    reports: await c(db.select().from(reportsTable).where(eq(reportsTable.userId, userId))),
    contributions: await c(db.select().from(contributionsTable).where(eq(contributionsTable.userId, userId))),
    imports: await c(db.select().from(importsTable).where(eq(importsTable.userId, userId))),
    rateLimit: rl.n,
  };
}

async function cleanup() {
  const ids = [USER, OTHER, ADMIN];
  await db.delete(feedbackTable).where(inArray(feedbackTable.userId, ids));
  await db.delete(reportsTable).where(inArray(reportsTable.userId, ids));
  await db.delete(usersTable).where(inArray(usersTable.id, ids));
  await db.execute(sql`DELETE FROM rate_limit_hits WHERE key LIKE ${"%:test-account-delete-%"}`);
}

beforeAll(async () => {
  await cleanup();
  const [t] = await db
    .insert(titlesTable)
    .values({ type: "movie", name: "Account delete fixture title", year: 2001 })
    .returning();
  titleId = t.id;
});

beforeEach(async () => {
  deleteClerkUser.mockClear();
  deleteClerkUser.mockImplementation(async () => ({}));
  await cleanup();
  await db.insert(usersTable).values([
    { id: USER, email: "del-user@example.test", isAdmin: false },
    { id: OTHER, email: "del-other@example.test", isAdmin: false },
  ]);
  await seedFor(USER);
  await seedFor(OTHER);
  // The limiter counts attempts per user; start every case from zero.
  await db.execute(sql`DELETE FROM rate_limit_hits WHERE key LIKE 'account_delete:%'`);
});

afterAll(async () => {
  await cleanup();
  await db.delete(titlesTable).where(eq(titlesTable.id, titleId));
});

describe("DELETE /api/me", () => {
  it("requires sign-in and an explicit confirmation", async () => {
    expect((await supertest(app).delete("/api/me").send({ confirm: "DELETE" })).status).toBe(401);
    const noBody = await supertest(app).delete("/api/me").set("x-test-user", USER);
    expect(noBody.status).toBe(400);
    const wrong = await supertest(app).delete("/api/me").set("x-test-user", USER).send({ confirm: "yes" });
    expect(wrong.status).toBe(400);
    expect((await countsFor(USER)).user).toBe(1);
    expect(deleteClerkUser).not.toHaveBeenCalled();
  });

  it("deletes the user's data and the Clerk account, and leaves other users alone", async () => {
    const before = await countsFor(USER);
    expect(before).toEqual({
      user: 1, watchlist: 1, watched: 1, mood: 1, feedback: 1, reports: 1,
      contributions: 1, imports: 1, rateLimit: 1,
    });
    const res = await supertest(app).delete("/api/me").set("x-test-user", USER).send({ confirm: "DELETE" });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
    expect(deleteClerkUser).toHaveBeenCalledWith(USER);

    expect(await countsFor(USER)).toEqual({
      user: 0, watchlist: 0, watched: 0, mood: 0, feedback: 0, reports: 0,
      contributions: 0, imports: 0, rateLimit: 0,
    });
    // Import items hang off imports and must be gone too.
    const orphanItems = await db.execute(
      sql`SELECT count(*)::int AS n FROM import_items i LEFT JOIN imports p ON p.id = i.import_id WHERE p.id IS NULL`,
    );
    expect((orphanItems.rows[0] as { n: number }).n).toBe(0);
    expect(await countsFor(OTHER)).toEqual(before);
  });

  it("refuses to delete the administrator", async () => {
    await db.insert(usersTable).values({ id: ADMIN, email: "del-admin@example.test", isAdmin: false });
    const res = await supertest(app)
      .delete("/api/me").set("x-test-user", ADMIN).set("x-test-admin", "1").send({ confirm: "DELETE" });
    expect(res.status).toBe(409);
    expect((await countsFor(ADMIN)).user).toBe(1);
    expect(deleteClerkUser).not.toHaveBeenCalled();
  });

  it("reports a Clerk failure after the data is gone, and a retry succeeds", async () => {
    deleteClerkUser.mockImplementationOnce(async () => { throw new Error("clerk down"); });
    const first = await supertest(app).delete("/api/me").set("x-test-user", USER).send({ confirm: "DELETE" });
    expect(first.status).toBe(502);
    expect((await countsFor(USER)).user).toBe(0);

    const retry = await supertest(app).delete("/api/me").set("x-test-user", USER).send({ confirm: "DELETE" });
    expect(retry.status).toBe(200);
    expect(deleteClerkUser).toHaveBeenCalledTimes(2);
  });

  it("is rate limited per user", async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) {
      statuses.push((await supertest(app).delete("/api/me").set("x-test-user", USER).send({ confirm: "nope" })).status);
    }
    expect(statuses.slice(0, 5)).toEqual([400, 400, 400, 400, 400]);
    expect(statuses[5]).toBe(429);
  });
});
