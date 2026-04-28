import { Request, Response } from "express";
import httpStatus from "http-status";
import catchAsync from "../../shared/catchAsync";
import sendResponse from "../../shared/sendResponse";
import { ReportService } from "./report.service";
import pick from "../../shared/pick";
import { PAGINATION_FIELDS } from "../../constants";

const createReport = catchAsync(async (req: Request, res: Response) => {
  const result = await ReportService.createReport(
    req.user!.id,
    req.params.listingId,
    req.body,
  );
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Report submitted. Our team will review it shortly.",
    data: result,
  });
});

const getAllReports = catchAsync(async (req: Request, res: Response) => {
  const filters = pick(req.query, ["status", "reason"]) as {
    status?: string;
    reason?: string;
  };
  const options = pick(req.query, PAGINATION_FIELDS);
  const result = await ReportService.getAllReports(filters, options);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Reports retrieved.",
    meta: result.meta,
    data: result.data,
  });
});

const updateReportStatus = catchAsync(async (req: Request, res: Response) => {
  const result = await ReportService.updateReportStatus(
    req.params.reportId,
    req.body.status,
    req.body.adminAction,
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Report status updated.",
    data: result,
  });
});

export const ReportController = {
  createReport,
  getAllReports,
  updateReportStatus,
};
