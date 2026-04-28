import { Request, Response } from "express";
import httpStatus from "http-status";
import catchAsync from "../../shared/catchAsync";
import sendResponse from "../../shared/sendResponse";
import { UserService } from "./user.service";
import pick from "../../shared/pick";
import { PAGINATION_FIELDS } from "../../constants";

const getAllUsers = catchAsync(async (req: Request, res: Response) => {
  const filters = pick(req.query, ["search", "role", "isActive"]) as {
    search?: string;
    role?: string;
    isActive?: string;
  };
  const options = pick(req.query, PAGINATION_FIELDS);
  const result = await UserService.getAllUsers(filters, options);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Users retrieved.",
    meta: result.meta,
    data: result.data,
  });
});

const getUserById = catchAsync(async (req: Request, res: Response) => {
  const result = await UserService.getUserById(req.params.id);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "User retrieved.",
    data: result,
  });
});

const toggleUserStatus = catchAsync(async (req: Request, res: Response) => {
  const result = await UserService.toggleUserStatus(req.params.id);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: `User ${result.isActive ? "activated" : "deactivated"}.`,
    data: result,
  });
});

const deleteUser = catchAsync(async (req: Request, res: Response) => {
  await UserService.deleteUser(req.params.id);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "User deleted.",
    data: null,
  });
});

export const UserController = {
  getAllUsers,
  getUserById,
  toggleUserStatus,
  deleteUser,
};
