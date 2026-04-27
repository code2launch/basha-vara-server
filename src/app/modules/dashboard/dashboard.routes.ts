import { Router } from "express";
import { DashboardController } from "./dashboard.controller";
import auth from "../../middlewares/auth";

const router = Router();

router.get("/admin", auth("ADMIN"), DashboardController.getAdminStats);
router.get("/owner", auth("OWNER", "ADMIN"), DashboardController.getOwnerStats);

export const DashboardRouter = router;
