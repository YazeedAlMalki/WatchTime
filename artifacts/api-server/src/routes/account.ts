import { Router, type IRouter } from "express";
import { clerkClient } from "@clerk/express";
import { db, usersTable, feedbackTable, reportsTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { DeleteMeBody } from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";
import { accountDeleteRateLimit } from "../middlewares/rateLimiters";
import { DEV_DEMO_USER_ID } from "./dev-auth";

const router: IRouter = Router();

/**
 * DELETE /api/me — permanently delete the signed-in user and their data.
 *
 * Order matters:
 *  1. Delete app data in one transaction. Watchlist, watch history, imports (and
 *     their items), mood-discovery state and safety contributions are removed by
 *     ON DELETE CASCADE from the users row. Feedback and reports are only
 *     "set null" by the schema, which would leave free text behind, so they are
 *     deleted explicitly. Rate-limit counters keyed by the user id are removed too.
 *  2. Delete the Clerk account. If this fails the app data is already gone; the
 *     request is safe to repeat (every step is idempotent) and we answer 502.
 *     The reverse order would be worse: a Clerk-deleted user could no longer
 *     authenticate to retry a failed data deletion.
 *
 * The administrator cannot delete their own account here: users.is_admin rows are
 * the only thing stopping "first user becomes admin" from firing again, so removing
 * the admin row would hand admin rights to the next person who signs up.
 *
 * Not covered, and disclosed in the privacy policy: analytics_events rows carry no
 * user identifier (event type, search text/page, coarse device and country), so they
 * cannot be linked back to an account and are not deleted.
 */
router.delete("/me", requireAuth, accountDeleteRateLimit, async (req, res): Promise<void> => {
  const parsed = DeleteMeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Send {"confirm":"DELETE"} to delete your account.' });
    return;
  }
  const userId = req.userId!;
  if (req.isAdmin) {
    res.status(409).json({ error: "The administrator account cannot be deleted from the app." });
    return;
  }

  try {
    await db.transaction(async (tx) => {
      await tx.delete(feedbackTable).where(eq(feedbackTable.userId, userId));
      await tx.delete(reportsTable).where(eq(reportsTable.userId, userId));
      // Keys look like "<limiter-namespace>:<userId>"; namespaces contain no colon.
      await tx.execute(
        sql`DELETE FROM rate_limit_hits WHERE substr(key, position(':' in key) + 1) = ${userId}`,
      );
      await tx.delete(usersTable).where(eq(usersTable.id, userId));
    });
  } catch (err) {
    req.log.error({ err }, "account deletion: database cleanup failed");
    res.status(500).json({ error: "Internal error" });
    return;
  }

  // The development demo user has no Clerk account.
  if (userId !== DEV_DEMO_USER_ID) {
    try {
      await clerkClient.users.deleteUser(userId);
    } catch (err) {
      req.log.error({ err }, "account deletion: Clerk user removal failed");
      res.status(502).json({
        error: "Your data was deleted but sign-in account removal did not finish. Please try again.",
      });
      return;
    }
  }

  req.log.info("account deleted");
  res.json({ ok: true });
});

export default router;
