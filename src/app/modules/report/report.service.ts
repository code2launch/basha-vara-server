import httpStatus from "http-status";
import { prisma } from "../../shared/prisma";
import ApiError from "../../errors/ApiError";
import { paginationHelper, IOptions } from "../../helper/paginationHelper";

const createReport = async (
  reporterId: string,
  listingId: string,
  payload: { reason: string; details?: string }
) => {
  const listing = await prisma.listing.findFirst({
    where: { id: listingId, isDeleted: false },
  });
  if (!listing) throw new ApiError(httpStatus.NOT_FOUND, "Listing not found.");

  // Prevent reporting own listing
  if (listing.ownerId === reporterId) {
    throw new ApiError(httpStatus.BAD_REQUEST, "You cannot report your own listing.");
  }

  // Prevent duplicate reports from same user on same listing
  const existing = await prisma.report.findFirst({
    where: { listingId, reporterId, status: "PENDING" },
  });
  if (existing) {
    throw new ApiError(
      httpStatus.CONFLICT,
      "You have already submitted a report for this listing."
    );
  }

  return prisma.report.create({
    data: {
      listingId,
      reporterId,
      reason: payload.reason as any,
      details: payload.details,
    },
    include: {
      listing: { select: { id: true, title: true } },
    },
  });
};

// Admin services
const getAllReports = async (
  filters: { status?: string; reason?: string },
  options: IOptions
) => {
  const { skip, limit, page, sortBy, sortOrder } =
    paginationHelper.calculatePagination(options);

  const where: any = {};
  if (filters.status) where.status = filters.status;
  if (filters.reason) where.reason = filters.reason;

  const [data, total] = await prisma.$transaction([
    prisma.report.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      include: {
        listing: {
          select: { id: true, title: true, area_name: true, status: true },
        },
        reporter: { select: { id: true, name: true, phone: true } },
      },
    }),
    prisma.report.count({ where }),
  ]);

  return { data, meta: { page, limit, total } };
};

const updateReportStatus = async (
  reportId: string,
  status: string,
  adminAction?: { deactivateListing?: boolean }
) => {
  const report = await prisma.report.findUnique({ where: { id: reportId } });
  if (!report) throw new ApiError(httpStatus.NOT_FOUND, "Report not found.");

  const updated = await prisma.report.update({
    where: { id: reportId },
    data: { status: status as any },
  });

  // Optional: deactivate the listing as part of resolution
  if (adminAction?.deactivateListing && report.listingId) {
    await prisma.listing.update({
      where: { id: report.listingId },
      data: { isActive: false },
    });
  }

  return updated;
};

export const ReportService = {
  createReport,
  getAllReports,
  updateReportStatus,
};
