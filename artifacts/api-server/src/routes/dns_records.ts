import { Router } from "express";
import { eq } from "drizzle-orm";
import { db, dnsRecordsTable, domainsTable, activityTable } from "@workspace/db";
import {
  UpdateDnsRecordBody,
  UpdateDnsRecordParams,
  DeleteDnsRecordParams,
} from "@workspace/api-zod";

const router = Router();

router.put("/:id", async (req, res) => {
  const { id } = UpdateDnsRecordParams.parse({ id: Number(req.params.id) });
  const body = UpdateDnsRecordBody.parse(req.body);
  const [existing] = await db.select().from(dnsRecordsTable).where(eq(dnsRecordsTable.id, id));
  if (!existing) {
    res.status(404).json({ error: "DNS record not found" });
    return;
  }
  const [record] = await db
    .update(dnsRecordsTable)
    .set({
      ...(body.type !== undefined && { type: body.type }),
      ...(body.name !== undefined && { name: body.name }),
      ...(body.value !== undefined && { value: body.value }),
      ...(body.ttl !== undefined && { ttl: body.ttl }),
      ...(body.priority !== undefined && { priority: body.priority }),
      updatedAt: new Date(),
    })
    .where(eq(dnsRecordsTable.id, id))
    .returning();

  const [domain] = await db.select().from(domainsTable).where(eq(domainsTable.id, existing.domainId));
  if (domain) {
    await db.insert(activityTable).values({
      type: "dns_record_updated",
      description: `${record.type} record updated on ${domain.name}`,
      entityName: domain.name,
    });
  }

  res.json({
    ...record,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  });
});

router.delete("/:id", async (req, res) => {
  const { id } = DeleteDnsRecordParams.parse({ id: Number(req.params.id) });
  const [existing] = await db.select().from(dnsRecordsTable).where(eq(dnsRecordsTable.id, id));
  if (existing) {
    const [domain] = await db.select().from(domainsTable).where(eq(domainsTable.id, existing.domainId));
    if (domain) {
      await db.insert(activityTable).values({
        type: "dns_record_deleted",
        description: `${existing.type} record deleted from ${domain.name}`,
        entityName: domain.name,
      });
    }
  }
  await db.delete(dnsRecordsTable).where(eq(dnsRecordsTable.id, id));
  res.status(204).send();
});

export default router;
