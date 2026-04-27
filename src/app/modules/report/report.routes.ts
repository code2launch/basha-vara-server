import { Router } from "express";
import { ReportController } from "./report.controller";
import auth from "../../middlewares/auth";

const router = Router();

router.post("/:listingId", auth(), ReportController.createReport);

// Admin
router.get("/admin/all", auth("ADMIN"), ReportController.getAllReports);
router.patch(
  "/admin/:reportId/status",
  auth("ADMIN"),
  ReportController.updateReportStatus
);

export const ReportRouter = router;
