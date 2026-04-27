import httpStatus from "http-status";
import { Prisma } from "@prisma/client";
import { prisma } from "../../shared/prisma";
import ApiError from "../../errors/ApiError";
import { paginationHelper, IOptions } from "../../helper/paginationHelper";
import config from "../../config";

// ─── Helpers ──────────────────────────────────────────────────────
const getExpiryDate = (): Date => {
  const d = new Date();
  d.setDate(d.getDate() + config.listing.expiry_days);
  return d;
};

type ListingFilters = {
  search?: string;
  area_name?: string;
  city?: string;
  propertyType?: string;
  propertyFor?: string;
  minRent?: number;
  maxRent?: number;
  bedrooms?: number;
  bathrooms?: number;
  isFurnished?: string;
  hasWifi?: string;
  hasGas?: string;
  hasLift?: string;
  hasParking?: string;
  hasGenerator?: string;
  status?: string;
};

// ─── Public Services ──────────────────────────────────────────────

/**
 * Get paginated listings with rich filtering (public — only AVAILABLE, active, non-deleted)
 */
const getAllListings = async (filters: ListingFilters, options: IOptions) => {
  const { skip, limit, page, sortBy, sortOrder } =
    paginationHelper.calculatePagination(options);

  const where: Prisma.ListingWhereInput = {
    isDeleted: false,
    isActive: true,
    status: (filters.status as any) ?? "AVAILABLE",
  };

  if (filters.search) {
    where.OR = [
      { title: { contains: filters.search, mode: "insensitive" } },
      { description: { contains: filters.search, mode: "insensitive" } },
      { area_name: { contains: filters.search, mode: "insensitive" } },
      { location: { contains: filters.search, mode: "insensitive" } },
    ];
  }
  if (filters.area_name)
    where.area_name = { contains: filters.area_name, mode: "insensitive" };
  if (filters.city)
    where.city = { contains: filters.city, mode: "insensitive" };
  if (filters.propertyType) where.propertyType = filters.propertyType as any;
  if (filters.propertyFor) where.propertyFor = filters.propertyFor as any;
  if (filters.bedrooms) where.bedrooms = Number(filters.bedrooms);
  if (filters.bathrooms) where.bathrooms = Number(filters.bathrooms);
  if (filters.isFurnished !== undefined)
    where.isFurnished = filters.isFurnished === "true";
  if (filters.hasWifi === "true") where.hasWifi = true;
  if (filters.hasGas === "true") where.hasGas = true;
  if (filters.hasLift === "true") where.hasLift = true;
  if (filters.hasParking === "true") where.hasParking = true;
  if (filters.hasGenerator === "true") where.hasGenerator = true;
  if (filters.minRent || filters.maxRent) {
    where.rent = {};
    if (filters.minRent) where.rent.gte = Number(filters.minRent);
    if (filters.maxRent) where.rent.lte = Number(filters.maxRent);
  }

  const allowedSortFields = ["rent", "createdAt", "views", "updatedAt"];
  const safeSortBy = allowedSortFields.includes(sortBy) ? sortBy : "createdAt";

  const [data, total] = await prisma.$transaction([
    prisma.listing.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [safeSortBy]: sortOrder },
      select: {
        id: true,
        title: true,
        rent: true,
        propertyType: true,
        propertyFor: true,
        bedrooms: true,
        bathrooms: true,
        area: true,
        location: true,
        area_name: true,
        city: true,
        images: true,
        status: true,
        isVerified: true,
        isFeatured: true,
        views: true,
        createdAt: true,
        owner: { select: { id: true, name: true, phone: true, whatsapp: true } },
      },
    }),
    prisma.listing.count({ where }),
  ]);

  return { data, meta: { page, limit, total } };
};

/**
 * Get a single listing by ID and increment its view count
 */
const getListingById = async (id: string, viewerId?: string) => {
  const listing = await prisma.listing.findFirst({
    where: { id, isDeleted: false, isActive: true },
    include: {
      owner: {
        select: {
          id: true,
          name: true,
          phone: true,
          whatsapp: true,
          avatar: true,
        },
      },
      _count: { select: { savedBy: true } },
    },
  });
  if (!listing) throw new ApiError(httpStatus.NOT_FOUND, "Listing not found.");

  // Increment views (fire-and-forget, don't block response)
  prisma.listing
    .update({ where: { id }, data: { views: { increment: 1 } } })
    .catch(() => {});

  return listing;
};

/**
 * Track a contact/whatsapp click on a listing
 */
const trackClick = async (id: string, type: "contact" | "whatsapp") => {
  const field = type === "whatsapp" ? "whatsappClicks" : "contactClicks";
  await prisma.listing.updateMany({
    where: { id, isDeleted: false },
    data: { [field]: { increment: 1 } },
  });
};

/**
 * Get nearby listings based on lat/lng (simple bounding box query)
 */
const getNearbyListings = async (lat: number, lng: number, radiusKm = 5) => {
  // 1 degree ≈ 111km, rough bounding box
  const delta = radiusKm / 111;
  const listings = await prisma.listing.findMany({
    where: {
      isDeleted: false,
      isActive: true,
      status: "AVAILABLE",
      latitude: { gte: lat - delta, lte: lat + delta },
      longitude: { gte: lng - delta, lte: lng + delta },
    },
    take: 50,
    select: {
      id: true,
      title: true,
      rent: true,
      propertyType: true,
      bedrooms: true,
      location: true,
      area_name: true,
      latitude: true,
      longitude: true,
      images: true,
      isVerified: true,
    },
    orderBy: { createdAt: "desc" },
  });
  return listings;
};

/**
 * Get featured / trending listings for homepage
 */
const getFeaturedListings = async () => {
  const [featured, trending, recent] = await prisma.$transaction([
    prisma.listing.findMany({
      where: { isDeleted: false, isActive: true, status: "AVAILABLE", isFeatured: true },
      take: 6,
      orderBy: { views: "desc" },
      select: {
        id: true, title: true, rent: true, propertyType: true,
        bedrooms: true, bathrooms: true, area: true, location: true,
        area_name: true, images: true, isVerified: true, views: true, createdAt: true,
        owner: { select: { id: true, name: true, phone: true } },
      },
    }),
    prisma.listing.findMany({
      where: { isDeleted: false, isActive: true, status: "AVAILABLE" },
      take: 8,
      orderBy: { views: "desc" },
      select: {
        id: true, title: true, rent: true, propertyType: true,
        bedrooms: true, bathrooms: true, location: true, area_name: true,
        images: true, isVerified: true, views: true, createdAt: true,
        owner: { select: { id: true, name: true, phone: true } },
      },
    }),
    prisma.listing.findMany({
      where: { isDeleted: false, isActive: true, status: "AVAILABLE" },
      take: 8,
      orderBy: { createdAt: "desc" },
      select: {
        id: true, title: true, rent: true, propertyType: true,
        bedrooms: true, bathrooms: true, location: true, area_name: true,
        images: true, isVerified: true, views: true, createdAt: true,
        owner: { select: { id: true, name: true, phone: true } },
      },
    }),
  ]);

  return { featured, trending, recent };
};

/**
 * Get similar listings based on area and property type
 */
const getSimilarListings = async (listingId: string) => {
  const source = await prisma.listing.findUnique({
    where: { id: listingId },
    select: { area_name: true, propertyType: true, rent: true },
  });
  if (!source) return [];

  return prisma.listing.findMany({
    where: {
      id: { not: listingId },
      isDeleted: false,
      isActive: true,
      status: "AVAILABLE",
      area_name: { contains: source.area_name, mode: "insensitive" },
      propertyType: source.propertyType,
    },
    take: 4,
    orderBy: { views: "desc" },
    select: {
      id: true, title: true, rent: true, propertyType: true,
      bedrooms: true, bathrooms: true, location: true, area_name: true,
      images: true, isVerified: true,
    },
  });
};

// ─── Owner Services ───────────────────────────────────────────────

const createListing = async (
  ownerId: string,
  payload: any,
  imageUrls: string[]
) => {
  if (imageUrls.length < 2) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "At least 2 images are required for a listing."
    );
  }

  const expiresAt = getExpiryDate();

  const listing = await prisma.listing.create({
    data: {
      ...payload,
      images: imageUrls,
      ownerId,
      expiresAt,
      availableFrom: payload.availableFrom
        ? new Date(payload.availableFrom)
        : null,
    },
    include: {
      owner: { select: { id: true, name: true, phone: true } },
    },
  });

  return listing;
};

const updateListing = async (
  id: string,
  ownerId: string,
  role: string,
  payload: any,
  newImageUrls?: string[]
) => {
  const listing = await prisma.listing.findFirst({ where: { id, isDeleted: false } });
  if (!listing) throw new ApiError(httpStatus.NOT_FOUND, "Listing not found.");
  if (role !== "ADMIN" && listing.ownerId !== ownerId)
    throw new ApiError(httpStatus.FORBIDDEN, "You can only update your own listings.");

  const data: any = { ...payload };
  if (newImageUrls && newImageUrls.length > 0) {
    data.images = [...listing.images, ...newImageUrls];
  }
  if (payload.availableFrom) {
    data.availableFrom = new Date(payload.availableFrom);
  }

  return prisma.listing.update({
    where: { id },
    data,
    include: { owner: { select: { id: true, name: true, phone: true } } },
  });
};

const deleteListing = async (id: string, ownerId: string, role: string) => {
  const listing = await prisma.listing.findFirst({ where: { id, isDeleted: false } });
  if (!listing) throw new ApiError(httpStatus.NOT_FOUND, "Listing not found.");
  if (role !== "ADMIN" && listing.ownerId !== ownerId)
    throw new ApiError(httpStatus.FORBIDDEN, "You can only delete your own listings.");

  return prisma.listing.update({ where: { id }, data: { isDeleted: true } });
};

const renewListing = async (id: string, ownerId: string) => {
  const listing = await prisma.listing.findFirst({ where: { id, isDeleted: false } });
  if (!listing) throw new ApiError(httpStatus.NOT_FOUND, "Listing not found.");
  if (listing.ownerId !== ownerId)
    throw new ApiError(httpStatus.FORBIDDEN, "You can only renew your own listings.");

  const expiresAt = getExpiryDate();
  return prisma.listing.update({
    where: { id },
    data: {
      expiresAt,
      renewedAt: new Date(),
      status: "AVAILABLE",
    },
  });
};

const getMyListings = async (ownerId: string, options: IOptions) => {
  const { skip, limit, page } = paginationHelper.calculatePagination(options);
  const where = { ownerId, isDeleted: false };

  const [data, total] = await prisma.$transaction([
    prisma.listing.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      select: {
        id: true, title: true, rent: true, propertyType: true, propertyFor: true,
        bedrooms: true, bathrooms: true, area: true, location: true, area_name: true,
        images: true, status: true, isVerified: true, isFeatured: true,
        views: true, contactClicks: true, whatsappClicks: true,
        expiresAt: true, renewedAt: true, createdAt: true,
      },
    }),
    prisma.listing.count({ where }),
  ]);

  return { data, meta: { page, limit, total } };
};

// ─── Admin Services ───────────────────────────────────────────────

const adminGetAllListings = async (
  filters: ListingFilters & { isVerified?: string; isFeatured?: string },
  options: IOptions
) => {
  const { skip, limit, page, sortBy, sortOrder } =
    paginationHelper.calculatePagination(options);

  const where: Prisma.ListingWhereInput = { isDeleted: false };
  if (filters.status) where.status = filters.status as any;
  if (filters.search) {
    where.OR = [
      { title: { contains: filters.search, mode: "insensitive" } },
      { area_name: { contains: filters.search, mode: "insensitive" } },
      { location: { contains: filters.search, mode: "insensitive" } },
    ];
  }
  if (filters.area_name)
    where.area_name = { contains: filters.area_name, mode: "insensitive" };
  if (filters.propertyType) where.propertyType = filters.propertyType as any;
  if (filters.isVerified !== undefined)
    where.isVerified = filters.isVerified === "true";
  if (filters.isFeatured !== undefined)
    where.isFeatured = filters.isFeatured === "true";

  const allowedSortFields = ["rent", "createdAt", "views", "updatedAt"];
  const safeSortBy = allowedSortFields.includes(sortBy) ? sortBy : "createdAt";

  const [data, total] = await prisma.$transaction([
    prisma.listing.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [safeSortBy]: sortOrder },
      include: {
        owner: { select: { id: true, name: true, phone: true } },
        _count: { select: { reports: true, savedBy: true } },
      },
    }),
    prisma.listing.count({ where }),
  ]);

  return { data, meta: { page, limit, total } };
};

const adminUpdateListingStatus = async (
  id: string,
  data: {
    status?: string;
    isVerified?: boolean;
    isFeatured?: boolean;
    isActive?: boolean;
  }
) => {
  const listing = await prisma.listing.findFirst({ where: { id, isDeleted: false } });
  if (!listing) throw new ApiError(httpStatus.NOT_FOUND, "Listing not found.");

  return prisma.listing.update({ where: { id }, data: data as any });
};

/**
 * Auto-expire listings past their expiresAt date (run via cron or scheduled job)
 */
const expireOldListings = async () => {
  const result = await prisma.listing.updateMany({
    where: {
      isDeleted: false,
      status: "AVAILABLE",
      expiresAt: { lt: new Date() },
    },
    data: { status: "EXPIRED" },
  });
  return { expired: result.count };
};

export const ListingService = {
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
