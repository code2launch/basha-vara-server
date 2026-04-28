import { Router } from "express";
import { ListingController } from "./listing.controller";
import auth from "../../middlewares/auth";
import { uploadListingImages } from "../../config/cloudinary";
import validateRequest from "../../middlewares/validateRequest";
import { ListingValidation } from "./listing.validation";

const router = Router();

// ── Public ──────────────────────────────────────────────
router.get(
  "/",
  validateRequest(ListingValidation.getAll),
  ListingController.getAllListings,
);
router.get("/featured", ListingController.getFeaturedListings);
router.get("/nearby", ListingController.getNearbyListings);
router.get("/:id", ListingController.getListingById);
router.get("/:id/similar", ListingController.getSimilarListings);
router.post("/:id/click", ListingController.trackClick);

// ── Authenticated (owner/tenant) ─────────────────────────
router.get(
  "/my/listings",
  auth("OWNER", "ADMIN"),
  ListingController.getMyListings,
);
router.post(
  "/",
  auth("OWNER", "ADMIN"),
  uploadListingImages.array("images", 10), // multer runs first — populates req.body from multipart
  validateRequest(ListingValidation.create), // zod coerces strings → correct types, writes back to req.body
  ListingController.createListing,
);
router.patch(
  "/:id",
  auth("OWNER", "ADMIN"),
  uploadListingImages.array("images", 10),
  validateRequest(ListingValidation.update),
  ListingController.updateListing,
);
router.delete("/:id", auth("OWNER", "ADMIN"), ListingController.deleteListing);
router.patch("/:id/renew", auth("OWNER"), ListingController.renewListing);

// ── Admin only ───────────────────────────────────────────
router.get("/admin/all", auth("ADMIN"), ListingController.adminGetAllListings);
router.patch(
  "/admin/:id/status",
  auth("ADMIN"),
  ListingController.adminUpdateListingStatus,
);
router.post(
  "/admin/expire",
  auth("ADMIN"),
  ListingController.expireOldListings,
);

export const ListingRouter = router;
