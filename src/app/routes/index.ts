import { Router } from "express";
import { AuthRouter } from "../modules/auth/auth.routes";
import { ListingRouter } from "../modules/listing/listing.routes";
import { SavedListingRouter } from "../modules/savedListing/savedListing.routes";
import { MessageRouter } from "../modules/message/message.routes";
import { ReportRouter } from "../modules/report/report.routes";
import { UserRouter } from "../modules/user/user.routes";
import { DashboardRouter } from "../modules/dashboard/dashboard.routes";

const router = Router();

const moduleRoutes = [
  { path: "/auth", route: AuthRouter },
  { path: "/listings", route: ListingRouter },
  { path: "/saved-listings", route: SavedListingRouter },
  { path: "/messages", route: MessageRouter },
  { path: "/reports", route: ReportRouter },
  { path: "/users", route: UserRouter },
  { path: "/dashboard", route: DashboardRouter },
];

moduleRoutes.forEach(({ path, route }) => router.use(path, route));

export default router;
