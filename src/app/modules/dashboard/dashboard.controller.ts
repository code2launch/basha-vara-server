import { Request, Response } from "express";
import httpStatus from "http-status";
import catchAsync from "../../shared/catchAsync";
import sendResponse from "../../shared/sendResponse";
import { DashboardService } from "./dashboard.service";

const getAdminStats = catchAsync(async (req: Request, res: Response) => {
  const result = await DashboardService.getAdminStats();
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Admin dashboard stats retrieved.",
    data: result,
  });
});

const getOwnerStats = catchAsync(async (req: Request, res: Response) => {
  const result = await DashboardService.getOwnerStats(req.user!.id);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Owner dashboard stats retrieved.",
    data: result,
  });
});

export const DashboardController = { getAdminStats, getOwnerStats };
