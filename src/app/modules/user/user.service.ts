import httpStatus from "http-status";
import { prisma } from "../../shared/prisma";
import ApiError from "../../errors/ApiError";
import { paginationHelper, IOptions } from "../../helper/paginationHelper";

const getAllUsers = async (
  filters: { search?: string; role?: string; isActive?: string },
  options: IOptions
) => {
  const { skip, limit, page, sortBy, sortOrder } =
    paginationHelper.calculatePagination(options);

  const where: any = { isDeleted: false };
  if (filters.role) where.role = filters.role;
  if (filters.isActive !== undefined)
    where.isActive = filters.isActive === "true";
  if (filters.search) {
    where.OR = [
      { name: { contains: filters.search, mode: "insensitive" } },
      { phone: { contains: filters.search } },
      { email: { contains: filters.search, mode: "insensitive" } },
    ];
  }

  const allowedSort = ["name", "createdAt", "phone"];
  const safeSortBy = allowedSort.includes(sortBy) ? sortBy : "createdAt";

  const [data, total] = await prisma.$transaction([
    prisma.user.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [safeSortBy]: sortOrder },
      select: {
        id: true,
        name: true,
        phone: true,
        email: true,
        whatsapp: true,
        role: true,
        avatar: true,
        isActive: true,
        createdAt: true,
        _count: {
          select: {
            listings: { where: { isDeleted: false } },
            savedListings: true,
          },
        },
      },
    }),
    prisma.user.count({ where }),
  ]);

  return { data, meta: { page, limit, total } };
};

const getUserById = async (id: string) => {
  const user = await prisma.user.findFirst({
    where: { id, isDeleted: false },
    select: {
      id: true,
      name: true,
      phone: true,
      email: true,
      whatsapp: true,
      role: true,
      avatar: true,
      isActive: true,
      createdAt: true,
      listings: {
        where: { isDeleted: false },
        select: {
          id: true, title: true, rent: true, status: true,
          views: true, createdAt: true,
        },
        orderBy: { createdAt: "desc" },
        take: 10,
      },
      _count: {
        select: {
          listings: { where: { isDeleted: false } },
          savedListings: true,
        },
      },
    },
  });
  if (!user) throw new ApiError(httpStatus.NOT_FOUND, "User not found.");
  return user;
};

const toggleUserStatus = async (id: string) => {
  const user = await prisma.user.findFirst({ where: { id, isDeleted: false } });
  if (!user) throw new ApiError(httpStatus.NOT_FOUND, "User not found.");
  if (user.role === "ADMIN")
    throw new ApiError(httpStatus.FORBIDDEN, "Cannot deactivate an admin.");

  return prisma.user.update({
    where: { id },
    data: { isActive: !user.isActive },
    select: { id: true, isActive: true },
  });
};

const deleteUser = async (id: string) => {
  const user = await prisma.user.findFirst({ where: { id, isDeleted: false } });
  if (!user) throw new ApiError(httpStatus.NOT_FOUND, "User not found.");
  if (user.role === "ADMIN")
    throw new ApiError(httpStatus.FORBIDDEN, "Cannot delete an admin.");

  return prisma.user.update({
    where: { id },
    data: { isDeleted: true, isActive: false },
  });
};

export const UserService = {
  getAllUsers,
  getUserById,
  toggleUserStatus,
  deleteUser,
};
