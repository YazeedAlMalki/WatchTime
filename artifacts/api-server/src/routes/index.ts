import { Router, type IRouter } from "express";
import catalogRouter from "./catalog";
import trackingRouter from "./tracking";
import safetyRouter from "./safety";
import miscRouter from "./misc";
import adminRouter from "./admin";
import importsRouter from "./imports";
import devAuthRouter from "./dev-auth";
import startupDiagnosticsRouter from "./startup-diagnostics";
import moodDiscoveryRouter from "./mood-discovery";
import accountRouter from "./account";

const router: IRouter = Router();

router.use(devAuthRouter);
router.use(startupDiagnosticsRouter);
router.use(catalogRouter);
router.use(trackingRouter);
router.use(safetyRouter);
router.use(miscRouter);
router.use(importsRouter);
router.use(moodDiscoveryRouter);
router.use(accountRouter);
router.use("/admin", adminRouter);

export default router;
