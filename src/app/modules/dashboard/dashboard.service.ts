import { prisma } from "../../shared/prisma";

// ─── Admin Dashboard ──────────────────────────────────────────────
const getAdminStats = async () => {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);

  // groupBy has a known TypeScript circular-reference issue inside $transaction —
  // run counts/findMany in the transaction, groupBy calls separately with Promise.all
  const [
    totalListings,
    activeListings,
    expiredListings,
    rentedListings,
    listingsThisMonth,
    listingsLastMonth,
    totalUsers,
    totalOwners,
    totalTenants,
    pendingReports,
    totalConversations,
    recentListings,
  ] = await prisma.$transaction([
    prisma.listing.count({ where: { isDeleted: false } }),
    prisma.listing.count({
      where: { isDeleted: false, isActive: true, status: "AVAILABLE" },
    }),
    prisma.listing.count({ where: { isDeleted: false, status: "EXPIRED" } }),
    prisma.listing.count({ where: { isDeleted: false, status: "RENTED" } }),
    prisma.listing.count({
      where: { isDeleted: false, createdAt: { gte: startOfMonth } },
    }),
    prisma.listing.count({
      where: {
        isDeleted: false,
        createdAt: { gte: startOfLastMonth, lte: endOfLastMonth },
      },
    }),
    prisma.user.count({ where: { isDeleted: false } }),
    prisma.user.count({ where: { isDeleted: false, role: "OWNER" } }),
    prisma.user.count({ where: { isDeleted: false, role: "TENANT" } }),
    prisma.report.count({ where: { status: "PENDING" } }),
    prisma.conversation.count(),
    prisma.listing.findMany({
      where: { isDeleted: false },
      orderBy: { createdAt: "desc" },
      take: 8,
      select: {
        id: true,
        title: true,
        rent: true,
        propertyType: true,
        status: true,
        isVerified: true,
        area_name: true,
        views: true,
        createdAt: true,
        owner: { select: { id: true, name: true, phone: true } },
      },
    }),
  ]);

  // groupBy runs outside $transaction to avoid the TS circular-reference compiler bug
  const [topAreas, listingsByType, listingsByStatus] = await Promise.all([
    prisma.listing.groupBy({
      by: ["area_name"],
      where: { isDeleted: false, isActive: true },
      _count: { area_name: true },
      orderBy: { _count: { area_name: "desc" } },
      take: 8,
    }),
    prisma.listing.groupBy({
      by: ["propertyType"],
      where: { isDeleted: false },
      _count: { propertyType: true },
    }),
    prisma.listing.groupBy({
      by: ["status"],
      where: { isDeleted: false },
      _count: { status: true },
    }),
  ]);

  const monthlyTrend = await getMonthlyTrend();

  return {
    summary: {
      totalListings,
      activeListings,
      expiredListings,
      rentedListings,
      listingsThisMonth,
      listingsGrowth: calcGrowth(listingsThisMonth, listingsLastMonth),
      totalUsers,
      totalOwners,
      totalTenants,
      pendingReports,
      totalConversations,
    },
    topAreas: topAreas.map((a) => ({
      area: a.area_name,
      count: a._count.area_name,
    })),
    listingsByType: listingsByType.map((t) => ({
      type: t.propertyType,
      count: t._count.propertyType,
    })),
    listingsByStatus: listingsByStatus.map((s) => ({
      status: s.status,
      count: s._count.status,
    })),
    recentListings,
    monthlyTrend,
  };
};

// ─── Owner Dashboard ──────────────────────────────────────────────
const getOwnerStats = async (ownerId: string) => {
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const [
    totalListings,
    activeListings,
    rentedListings,
    pendingListings,
    expiredListings,
    totalViews,
    totalContacts,
    totalWhatsapp,
    myListings,
    unreadMessages,
  ] = await prisma.$transaction([
    prisma.listing.count({ where: { ownerId, isDeleted: false } }),
    prisma.listing.count({
      where: { ownerId, isDeleted: false, status: "AVAILABLE" },
    }),
    prisma.listing.count({
      where: { ownerId, isDeleted: false, status: "RENTED" },
    }),
    prisma.listing.count({
      where: { ownerId, isDeleted: false, status: "PENDING" },
    }),
    prisma.listing.count({
      where: { ownerId, isDeleted: false, status: "EXPIRED" },
    }),

    // Aggregate views
    prisma.listing.aggregate({
      where: { ownerId, isDeleted: false },
      _sum: { views: true },
    }),
    prisma.listing.aggregate({
      where: { ownerId, isDeleted: false },
      _sum: { contactClicks: true },
    }),
    prisma.listing.aggregate({
      where: { ownerId, isDeleted: false },
      _sum: { whatsappClicks: true },
    }),

    // Top performing listings
    prisma.listing.findMany({
      where: { ownerId, isDeleted: false },
      orderBy: { views: "desc" },
      take: 5,
      select: {
        id: true,
        title: true,
        rent: true,
        status: true,
        views: true,
        contactClicks: true,
        whatsappClicks: true,
        area_name: true,
        images: true,
        createdAt: true,
        expiresAt: true,
      },
    }),

    // Unread messages
    prisma.message.count({
      where: {
        senderId: { not: ownerId },
        isRead: false,
        conversation: { users: { some: { id: ownerId } } },
      },
    }),
  ]);

  const viewsTrend = await getOwnerViewsTrend(ownerId, sevenDaysAgo);

  return {
    summary: {
      totalListings,
      activeListings,
      rentedListings,
      pendingListings,
      expiredListings,
      totalViews: totalViews._sum.views ?? 0,
      totalContacts: totalContacts._sum.contactClicks ?? 0,
      totalWhatsapp: totalWhatsapp._sum.whatsappClicks ?? 0,
      unreadMessages,
    },
    topListings: myListings,
    viewsTrend,
  };
};

// ─── Helpers ──────────────────────────────────────────────────────
const getMonthlyTrend = async () => {
  const months: { month: string; listings: number }[] = [];

  for (let i = 5; i >= 0; i--) {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 0);

    const count = await prisma.listing.count({
      where: { isDeleted: false, createdAt: { gte: start, lte: end } },
    });

    months.push({
      month: start.toLocaleString("default", {
        month: "short",
        year: "2-digit",
      }),
      listings: count,
    });
  }

  return months;
};

const getOwnerViewsTrend = async (ownerId: string, since: Date) => {
  // Return daily view snapshots for the last 7 days
  // Since Prisma doesn't support date_trunc natively, we return the top listings instead
  return prisma.listing.findMany({
    where: { ownerId, isDeleted: false },
    select: {
      id: true,
      title: true,
      views: true,
      contactClicks: true,
      whatsappClicks: true,
      createdAt: true,
    },
    orderBy: { views: "desc" },
    take: 10,
  });
};

const calcGrowth = (current: number, previous: number): number => {
  if (previous === 0) return current > 0 ? 100 : 0;
  return Math.round(((current - previous) / previous) * 100);
};

export const DashboardService = { getAdminStats, getOwnerStats };
