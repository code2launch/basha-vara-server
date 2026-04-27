import httpStatus from "http-status";
import { prisma } from "../../shared/prisma";
import ApiError from "../../errors/ApiError";
import { paginationHelper, IOptions } from "../../helper/paginationHelper";

const toggleSave = async (userId: string, listingId: string) => {
  // Verify listing exists
  const listing = await prisma.listing.findFirst({
    where: { id: listingId, isDeleted: false },
  });
  if (!listing) throw new ApiError(httpStatus.NOT_FOUND, "Listing not found.");

  const existing = await prisma.savedListing.findUnique({
    where: { userId_listingId: { userId, listingId } },
  });

  if (existing) {
    await prisma.savedListing.delete({
      where: { userId_listingId: { userId, listingId } },
    });
    return { saved: false, message: "Listing removed from favorites." };
  } else {
    await prisma.savedListing.create({ data: { userId, listingId } });
    return { saved: true, message: "Listing saved to favorites." };
  }
};

const getMySavedListings = async (userId: string, options: IOptions) => {
  const { skip, limit, page } = paginationHelper.calculatePagination(options);
  const where = { userId };

  const [data, total] = await prisma.$transaction([
    prisma.savedListing.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        listing: {
          select: {
            id: true,
            title: true,
            rent: true,
            propertyType: true,
            propertyFor: true,
            bedrooms: true,
            bathrooms: true,
            location: true,
            area_name: true,
            images: true,
            status: true,
            isVerified: true,
            createdAt: true,
            owner: { select: { id: true, name: true, phone: true } },
          },
        },
      },
    }),
    prisma.savedListing.count({ where }),
  ]);

  return { data, meta: { page, limit, total } };
};

const checkIfSaved = async (userId: string, listingId: string) => {
  const existing = await prisma.savedListing.findUnique({
    where: { userId_listingId: { userId, listingId } },
  });
  return { isSaved: !!existing };
};

export const SavedListingService = {
  toggleSave,
  getMySavedListings,
  checkIfSaved,
};
