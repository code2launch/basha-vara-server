import { Request, Response } from "express";
import httpStatus from "http-status";
import catchAsync from "../../shared/catchAsync";
import sendResponse from "../../shared/sendResponse";
import { ListingService } from "./listing.service";
import { PAGINATION_FIELDS } from "../../constants";
import pick from "../../shared/pick";

const LISTING_FILTER_FIELDS = [
  "search", "area_name", "city", "propertyType", "propertyFor",
  "minRent", "maxRent", "bedrooms", "bathrooms", "isFurnished",
  "hasWifi", "hasGas", "hasLift", "hasParking", "hasGenerator", "status",
];

const getAllListings = catchAsync(async (req: Request, res: Response) => {
  const filters = pick(req.query, LISTING_FILTER_FIELDS);
  const options = pick(req.query, PAGINATION_FIELDS);
  const result = await ListingService.getAllListings(filters, options);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Listings retrieved.",
    meta: result.meta,
    data: result.data,
  });
});

const getListingById = catchAsync(async (req: Request, res: Response) => {
  const result = await ListingService.getListingById(req.params.id, req.user?.id);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Listing retrieved.",
    data: result,
  });
});

const trackClick = catchAsync(async (req: Request, res: Response) => {
  await ListingService.trackClick(req.params.id, req.body.type ?? "contact");
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Click tracked.",
    data: null,
  });
});

const getNearbyListings = catchAsync(async (req: Request, res: Response) => {
  const { lat, lng, radius } = req.query;
  const result = await ListingService.getNearbyListings(
    Number(lat),
    Number(lng),
    Number(radius) || 5
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Nearby listings retrieved.",
    data: result,
  });
});

const getFeaturedListings = catchAsync(async (req: Request, res: Response) => {
  const result = await ListingService.getFeaturedListings();
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Featured listings retrieved.",
    data: result,
  });
});

const getSimilarListings = catchAsync(async (req: Request, res: Response) => {
  const result = await ListingService.getSimilarListings(req.params.id);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Similar listings retrieved.",
    data: result,
  });
});

const createListing = catchAsync(async (req: Request, res: Response) => {
  const imageUrls = (req.files as Express.Multer.File[]).map(
    (f: any) => f.path
  );
  const result = await ListingService.createListing(req.user!.id, req.body, imageUrls);
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Listing created successfully.",
    data: result,
  });
});

const updateListing = catchAsync(async (req: Request, res: Response) => {
  const newImageUrls = (req.files as Express.Multer.File[])?.map((f: any) => f.path) ?? [];
  const result = await ListingService.updateListing(
    req.params.id,
    req.user!.id,
    req.user!.role,
    req.body,
    newImageUrls
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Listing updated successfully.",
    data: result,
  });
});

const deleteListing = catchAsync(async (req: Request, res: Response) => {
  await ListingService.deleteListing(req.params.id, req.user!.id, req.user!.role);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Listing deleted successfully.",
    data: null,
  });
});

const renewListing = catchAsync(async (req: Request, res: Response) => {
  const result = await ListingService.renewListing(req.params.id, req.user!.id);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Listing renewed successfully.",
    data: result,
  });
});

const getMyListings = catchAsync(async (req: Request, res: Response) => {
  const options = pick(req.query, PAGINATION_FIELDS);
  const result = await ListingService.getMyListings(req.user!.id, options);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Your listings retrieved.",
    meta: result.meta,
    data: result.data,
  });
});

// Admin
const adminGetAllListings = catchAsync(async (req: Request, res: Response) => {
  const filters = pick(req.query, [
    ...LISTING_FILTER_FIELDS,
    "isVerified",
    "isFeatured",
  ]);
  const options = pick(req.query, PAGINATION_FIELDS);
  const result = await ListingService.adminGetAllListings(filters, options);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "All listings retrieved.",
    meta: result.meta,
    data: result.data,
  });
});

const adminUpdateListingStatus = catchAsync(
  async (req: Request, res: Response) => {
    const result = await ListingService.adminUpdateListingStatus(
      req.params.id,
      req.body
    );
    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Listing updated by admin.",
      data: result,
    });
  }
);

const expireOldListings = catchAsync(async (req: Request, res: Response) => {
  const result = await ListingService.expireOldListings();
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: `${result.expired} listing(s) expired.`,
    data: result,
  });
});

export const ListingController = {
  getAllListings,
  getListingById,
  trackClick,
  getNearbyListings,
  getFeaturedListings,
  getSimilarListings,
  createListing,
  updateListing,
  deleteListing,
  renewListing,
  getMyListings,
  adminGetAllListings,
  adminUpdateListingStatus,
  expireOldListings,
};
