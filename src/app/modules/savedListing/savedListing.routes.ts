import { Router } from "express";
import { SavedListingController } from "./savedListing.controller";
import auth from "../../middlewares/auth";

const router = Router();

router.get("/", auth(), SavedListingController.getMySavedListings);
router.post("/:listingId/toggle", auth(), SavedListingController.toggleSave);
router.get("/:listingId/check", auth(), SavedListingController.checkIfSaved);

export const SavedListingRouter = router;
