import { Router } from "express";
import { eq, and, gte, count, sql } from "drizzle-orm";
import { db, domainsTable, dnsRecordsTable, websitesTable, activityTable } from "@workspace/db";

const router = Router();

router.get("/summary", async (req, res) => {
  const thirtyDaysFromNow = new Date();
  thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);

  const [totalDomains] = await db.select({ count: count() }).from(domainsTable);
  const [activeDomains] = await db
    .select({ count: count() })
    .from(domainsTable)
    .where(eq(domainsTable.status, "active"));
  const [expiringDomains] = await db
    .select({ count: count() })
    .from(domainsTable)
    .where(
      and(
        gte(domainsTable.expiresAt, new Date()),
        sql`${domainsTable.expiresAt} <= ${thirtyDaysFromNow}`
      )
    );
  const [totalDnsRecords] = await db.select({ count: count() }).from(dnsRecordsTable);
  const [totalWebsites] = await db.select({ count: count() }).from(websitesTable);
  const [onlineWebsites] = await db
    .select({ count: count() })
    .from(websitesTable)
    .where(eq(websitesTable.status, "online"));
  const [sslActiveCount] = await db
    .select({ count: count() })
    .from(websitesTable)
    .where(eq(websitesTable.sslStatus, "active"));

  res.json({
    totalDomains: Number(totalDomains.count),
    activeDomains: Number(activeDomains.count),
    expiringDomains: Number(expiringDomains.count),
    totalDnsRecords: Number(totalDnsRecords.count),
    totalWebsites: Number(totalWebsites.count),
    onlineWebsites: Number(onlineWebsites.count),
    sslActiveCount: Number(sslActiveCount.count),
  });
});

router.get("/activity", async (req, res) => {
  const activity = await db
    .select()
    .from(activityTable)
    .orderBy(sql`${activityTable.createdAt} desc`)
    .limit(20);

  res.json(
    activity.map((a) => ({
      ...a,
      createdAt: a.createdAt.toISOString(),
    }))
  );
});

export default router;
