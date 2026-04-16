import { Router } from "express";
import { eq, sql } from "drizzle-orm";
import { db, domainsTable, dnsRecordsTable, activityTable } from "@workspace/db";
import {
  CreateDomainBody,
  UpdateDomainBody,
  GetDomainParams,
  UpdateDomainParams,
  DeleteDomainParams,
} from "@workspace/api-zod";

const router = Router();

router.get("/", async (req, res) => {
  const domains = await db.select().from(domainsTable).orderBy(domainsTable.createdAt);
  const result = domains.map((d) => ({
    ...d,
    expiresAt: d.expiresAt ? d.expiresAt.toISOString() : null,
    createdAt: d.createdAt.toISOString(),
    updatedAt: d.updatedAt.toISOString(),
  }));
  res.json(result);
});

router.post("/", async (req, res) => {
  const body = CreateDomainBody.parse(req.body);
  const [domain] = await db
    .insert(domainsTable)
    .values({
      name: body.name,
      registrar: body.registrar,
      sslEnabled: body.sslEnabled,
      autoRenew: body.autoRenew,
      nameservers: body.nameservers,
      expiresAt: body.expiresAt ? new Date(body.expiresAt) : undefined,
      status: "active",
    })
    .returning();

  await db.insert(activityTable).values({
    type: "domain_added",
    description: `Domain ${domain.name} was added`,
    entityName: domain.name,
  });

  res.status(201).json({
    ...domain,
    expiresAt: domain.expiresAt ? domain.expiresAt.toISOString() : null,
    createdAt: domain.createdAt.toISOString(),
    updatedAt: domain.updatedAt.toISOString(),
  });
});

router.get("/:id", async (req, res) => {
  const { id } = GetDomainParams.parse({ id: Number(req.params.id) });
  const [domain] = await db.select().from(domainsTable).where(eq(domainsTable.id, id));
  if (!domain) {
    res.status(404).json({ error: "Domain not found" });
    return;
  }
  res.json({
    ...domain,
    expiresAt: domain.expiresAt ? domain.expiresAt.toISOString() : null,
    createdAt: domain.createdAt.toISOString(),
    updatedAt: domain.updatedAt.toISOString(),
  });
});

router.put("/:id", async (req, res) => {
  const { id } = UpdateDomainParams.parse({ id: Number(req.params.id) });
  const body = UpdateDomainBody.parse(req.body);
  const [domain] = await db
    .update(domainsTable)
    .set({
      ...(body.registrar !== undefined && { registrar: body.registrar }),
      ...(body.sslEnabled !== undefined && { sslEnabled: body.sslEnabled }),
      ...(body.autoRenew !== undefined && { autoRenew: body.autoRenew }),
      ...(body.nameservers !== undefined && { nameservers: body.nameservers }),
      ...(body.status !== undefined && { status: body.status }),
      ...(body.expiresAt !== undefined && { expiresAt: body.expiresAt ? new Date(body.expiresAt) : null }),
      updatedAt: new Date(),
    })
    .where(eq(domainsTable.id, id))
    .returning();
  if (!domain) {
    res.status(404).json({ error: "Domain not found" });
    return;
  }
  res.json({
    ...domain,
    expiresAt: domain.expiresAt ? domain.expiresAt.toISOString() : null,
    createdAt: domain.createdAt.toISOString(),
    updatedAt: domain.updatedAt.toISOString(),
  });
});

router.delete("/:id", async (req, res) => {
  const { id } = DeleteDomainParams.parse({ id: Number(req.params.id) });
  const [domain] = await db.select().from(domainsTable).where(eq(domainsTable.id, id));
  if (domain) {
    await db.insert(activityTable).values({
      type: "domain_added",
      description: `Domain ${domain.name} was removed`,
      entityName: domain.name,
    });
  }
  await db.delete(domainsTable).where(eq(domainsTable.id, id));
  res.status(204).send();
});

router.get("/:id/dns-records", async (req, res) => {
  const domainId = Number(req.params.id);
  const records = await db
    .select()
    .from(dnsRecordsTable)
    .where(eq(dnsRecordsTable.domainId, domainId))
    .orderBy(dnsRecordsTable.type, dnsRecordsTable.name);
  res.json(
    records.map((r) => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    }))
  );
});

router.post("/:id/dns-records", async (req, res) => {
  const domainId = Number(req.params.id);
  const [domain] = await db.select().from(domainsTable).where(eq(domainsTable.id, domainId));
  if (!domain) {
    res.status(404).json({ error: "Domain not found" });
    return;
  }
  const body = req.body;
  const [record] = await db
    .insert(dnsRecordsTable)
    .values({
      domainId,
      type: body.type,
      name: body.name,
      value: body.value,
      ttl: body.ttl ?? 3600,
      priority: body.priority ?? null,
    })
    .returning();

  await db.insert(activityTable).values({
    type: "dns_record_added",
    description: `${body.type} record added to ${domain.name}`,
    entityName: domain.name,
  });

  res.status(201).json({
    ...record,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  });
});

export default router;
