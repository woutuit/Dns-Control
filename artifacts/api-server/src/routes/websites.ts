import { Router } from "express";
import { eq } from "drizzle-orm";
import { db, websitesTable, domainsTable, activityTable } from "@workspace/db";
import {
  CreateWebsiteBody,
  UpdateWebsiteBody,
  GetWebsiteParams,
  UpdateWebsiteParams,
  DeleteWebsiteParams,
} from "@workspace/api-zod";

const router = Router();

router.get("/", async (req, res) => {
  const websites = await db
    .select({
      id: websitesTable.id,
      domainId: websitesTable.domainId,
      domainName: domainsTable.name,
      title: websitesTable.title,
      status: websitesTable.status,
      framework: websitesTable.framework,
      originUrl: websitesTable.originUrl,
      redirectUrl: websitesTable.redirectUrl,
      sslStatus: websitesTable.sslStatus,
      lastDeployedAt: websitesTable.lastDeployedAt,
      createdAt: websitesTable.createdAt,
      updatedAt: websitesTable.updatedAt,
    })
    .from(websitesTable)
    .leftJoin(domainsTable, eq(websitesTable.domainId, domainsTable.id))
    .orderBy(websitesTable.createdAt);

  res.json(
    websites.map((w) => ({
      ...w,
      domainName: w.domainName ?? "",
      lastDeployedAt: w.lastDeployedAt ? w.lastDeployedAt.toISOString() : null,
      createdAt: w.createdAt.toISOString(),
      updatedAt: w.updatedAt.toISOString(),
    }))
  );
});

router.post("/", async (req, res) => {
  const body = CreateWebsiteBody.parse(req.body);
  const [domain] = await db.select().from(domainsTable).where(eq(domainsTable.id, body.domainId));
  if (!domain) {
    res.status(404).json({ error: "Domain not found" });
    return;
  }
  const [website] = await db
    .insert(websitesTable)
    .values({
      domainId: body.domainId,
      title: body.title,
      framework: body.framework,
      originUrl: body.originUrl,
      redirectUrl: body.redirectUrl ?? null,
      status: "online",
      sslStatus: domain.sslEnabled ? "active" : "none",
      lastDeployedAt: new Date(),
    })
    .returning();

  await db.insert(activityTable).values({
    type: "website_deployed",
    description: `Website "${website.title}" deployed`,
    entityName: domain.name,
  });

  res.status(201).json({
    ...website,
    domainName: domain.name,
    lastDeployedAt: website.lastDeployedAt ? website.lastDeployedAt.toISOString() : null,
    createdAt: website.createdAt.toISOString(),
    updatedAt: website.updatedAt.toISOString(),
  });
});

router.get("/:id", async (req, res) => {
  const { id } = GetWebsiteParams.parse({ id: Number(req.params.id) });
  const [website] = await db
    .select({
      id: websitesTable.id,
      domainId: websitesTable.domainId,
      domainName: domainsTable.name,
      title: websitesTable.title,
      status: websitesTable.status,
      framework: websitesTable.framework,
      originUrl: websitesTable.originUrl,
      redirectUrl: websitesTable.redirectUrl,
      sslStatus: websitesTable.sslStatus,
      lastDeployedAt: websitesTable.lastDeployedAt,
      createdAt: websitesTable.createdAt,
      updatedAt: websitesTable.updatedAt,
    })
    .from(websitesTable)
    .leftJoin(domainsTable, eq(websitesTable.domainId, domainsTable.id))
    .where(eq(websitesTable.id, id));

  if (!website) {
    res.status(404).json({ error: "Website not found" });
    return;
  }
  res.json({
    ...website,
    domainName: website.domainName ?? "",
    lastDeployedAt: website.lastDeployedAt ? website.lastDeployedAt.toISOString() : null,
    createdAt: website.createdAt.toISOString(),
    updatedAt: website.updatedAt.toISOString(),
  });
});

router.put("/:id", async (req, res) => {
  const { id } = UpdateWebsiteParams.parse({ id: Number(req.params.id) });
  const body = UpdateWebsiteBody.parse(req.body);
  const [website] = await db
    .update(websitesTable)
    .set({
      ...(body.title !== undefined && { title: body.title }),
      ...(body.framework !== undefined && { framework: body.framework }),
      ...(body.originUrl !== undefined && { originUrl: body.originUrl }),
      ...(body.redirectUrl !== undefined && { redirectUrl: body.redirectUrl }),
      ...(body.status !== undefined && { status: body.status }),
      updatedAt: new Date(),
    })
    .where(eq(websitesTable.id, id))
    .returning();

  if (!website) {
    res.status(404).json({ error: "Website not found" });
    return;
  }

  const [domain] = await db.select().from(domainsTable).where(eq(domainsTable.id, website.domainId));
  res.json({
    ...website,
    domainName: domain?.name ?? "",
    lastDeployedAt: website.lastDeployedAt ? website.lastDeployedAt.toISOString() : null,
    createdAt: website.createdAt.toISOString(),
    updatedAt: website.updatedAt.toISOString(),
  });
});

router.delete("/:id", async (req, res) => {
  const { id } = DeleteWebsiteParams.parse({ id: Number(req.params.id) });
  const [website] = await db.select().from(websitesTable).where(eq(websitesTable.id, id));
  if (website) {
    const [domain] = await db.select().from(domainsTable).where(eq(domainsTable.id, website.domainId));
    if (domain) {
      await db.insert(activityTable).values({
        type: "website_offline",
        description: `Website "${website.title}" was removed`,
        entityName: domain.name,
      });
    }
  }
  await db.delete(websitesTable).where(eq(websitesTable.id, id));
  res.status(204).send();
});

export default router;
