import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import httpStatus from "http-status";
import { prisma } from "../../shared/prisma";
import ApiError from "../../errors/ApiError";
import config from "../../config";
import { JwtPayload } from "../../types";
import { UserRole } from "@prisma/client";

const register = async (payload: {
  name: string;
  phone: string;
  whatsapp?: string;
  email?: string;
  password: string;
  role?: UserRole;
}) => {
  const existing = await prisma.user.findUnique({
    where: { phone: payload.phone },
  });
  if (existing)
    throw new ApiError(httpStatus.CONFLICT, "Phone number already registered.");

  const hashedPassword = await bcrypt.hash(payload.password, 10);

  const user = await prisma.user.create({
    data: {
      ...payload,
      password: hashedPassword,
      role: payload.role ?? "TENANT",
    },
    select: {
      id: true,
      name: true,
      phone: true,
      whatsapp: true,
      email: true,
      role: true,
      avatar: true,
      createdAt: true,
    },
  });

  return user;
};

const login = async (payload: { phone: string; password: string }) => {
  const user = await prisma.user.findUnique({ where: { phone: payload.phone } });
  if (!user || user.isDeleted)
    throw new ApiError(httpStatus.NOT_FOUND, "User not found.");
  if (!user.isActive)
    throw new ApiError(httpStatus.FORBIDDEN, "Your account is deactivated.");

  const isMatch = await bcrypt.compare(payload.password, user.password);
  if (!isMatch)
    throw new ApiError(httpStatus.UNAUTHORIZED, "Incorrect password.");

  const jwtPayload: JwtPayload = {
    id: user.id,
    phone: user.phone,
    role: user.role,
  };

  const accessToken = jwt.sign(jwtPayload, config.jwt.access_secret, {
    expiresIn: config.jwt.access_expires_in as any,
  });
  const refreshToken = jwt.sign(jwtPayload, config.jwt.refresh_secret, {
    expiresIn: config.jwt.refresh_expires_in as any,
  });

  return {
    accessToken,
    refreshToken,
    user: {
      id: user.id,
      name: user.name,
      phone: user.phone,
      email: user.email,
      role: user.role,
      avatar: user.avatar,
    },
  };
};

const refreshToken = async (token: string) => {
  let decoded: JwtPayload;
  try {
    decoded = jwt.verify(token, config.jwt.refresh_secret) as JwtPayload;
  } catch {
    throw new ApiError(
      httpStatus.UNAUTHORIZED,
      "Invalid or expired refresh token."
    );
  }

  const user = await prisma.user.findUnique({ where: { id: decoded.id } });
  if (!user || !user.isActive || user.isDeleted)
    throw new ApiError(httpStatus.FORBIDDEN, "User is not active.");

  const jwtPayload: JwtPayload = {
    id: user.id,
    phone: user.phone,
    role: user.role,
  };
  const accessToken = jwt.sign(jwtPayload, config.jwt.access_secret, {
    expiresIn: config.jwt.access_expires_in as any,
  });

  return { accessToken };
};

const getMe = async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      phone: true,
      whatsapp: true,
      email: true,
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
  });
  if (!user) throw new ApiError(httpStatus.NOT_FOUND, "User not found.");
  return user;
};

const changePassword = async (
  userId: string,
  payload: { oldPassword: string; newPassword: string }
) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new ApiError(httpStatus.NOT_FOUND, "User not found.");

  const isMatch = await bcrypt.compare(payload.oldPassword, user.password);
  if (!isMatch)
    throw new ApiError(httpStatus.UNAUTHORIZED, "Old password is incorrect.");

  const hashed = await bcrypt.hash(payload.newPassword, 10);
  await prisma.user.update({
    where: { id: userId },
    data: { password: hashed },
  });

  return { message: "Password changed successfully." };
};

const updateProfile = async (
  userId: string,
  payload: { name?: string; email?: string; whatsapp?: string },
  avatarUrl?: string
) => {
  const data: any = { ...payload };
  if (avatarUrl) data.avatar = avatarUrl;

  const user = await prisma.user.update({
    where: { id: userId },
    data,
    select: {
      id: true,
      name: true,
      phone: true,
      whatsapp: true,
      email: true,
      role: true,
      avatar: true,
    },
  });
  return user;
};

export const AuthService = {
  register,
  login,
  refreshToken,
  getMe,
  changePassword,
  updateProfile,
};
