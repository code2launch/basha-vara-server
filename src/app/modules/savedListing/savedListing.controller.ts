import { Request, Response } from "express";
import httpStatus from "http-status";
import catchAsync from "../../shared/catchAsync";
import sendResponse from "../../shared/sendResponse";
import { SavedListingService } from "./savedListing.service";
import pick from "../../shared/pick";
import { PAGINATION_FIELDS } from "../../constants";

const toggleSave = catchAsync(async (req: Request, res: Response) => {
  const result = await SavedListingService.toggleSave(
    req.user!.id,
    req.params.listingId
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: result.message,
    data: { saved: result.saved },
  });
});

const getMySavedListings = catchAsync(async (req: Request, res: Response) => {
  const options = pick(req.query, PAGINATION_FIELDS);
  const result = await SavedListingService.getMySavedListings(
    req.user!.id,
    options
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Saved listings retrieved.",
    meta: result.meta,
    data: result.data,
  });
});

const checkIfSaved = catchAsync(async (req: Request, res: Response) => {
  const result = await SavedListingService.checkIfSaved(
    req.user!.id,
    req.params.listingId
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Save status retrieved.",
    data: result,
  });
});

export const SavedListingController = {
  toggleSave,
  getMySavedListings,
  checkIfSaved,
};
