import { Router, type IRouter } from "express";
import healthRouter from "./health";
import domainsRouter from "./domains";
import dnsRecordsRouter from "./dns_records";
import websitesRouter from "./websites";
import summaryRouter from "./summary";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/domains", domainsRouter);
router.use("/dns-records", dnsRecordsRouter);
router.use("/websites", websitesRouter);
router.use(summaryRouter);

export default router;
