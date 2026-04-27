import { Request, Response } from "express";
import httpStatus from "http-status";
import catchAsync from "../../shared/catchAsync";
import sendResponse from "../../shared/sendResponse";
import { MessageService } from "./message.service";
import pick from "../../shared/pick";
import { PAGINATION_FIELDS } from "../../constants";

const getOrCreateConversation = catchAsync(
  async (req: Request, res: Response) => {
    const result = await MessageService.getOrCreateConversation(
      req.user!.id,
      req.params.listingId
    );
    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Conversation ready.",
      data: result,
    });
  }
);

const getMyConversations = catchAsync(async (req: Request, res: Response) => {
  const options = pick(req.query, PAGINATION_FIELDS);
  const result = await MessageService.getMyConversations(req.user!.id, options);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Conversations retrieved.",
    meta: result.meta,
    data: result.data,
  });
});

const getMessages = catchAsync(async (req: Request, res: Response) => {
  const options = pick(req.query, PAGINATION_FIELDS);
  const result = await MessageService.getMessages(
    req.params.conversationId,
    req.user!.id,
    options
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Messages retrieved.",
    meta: result.meta,
    data: result.data,
  });
});

const sendMessage = catchAsync(async (req: Request, res: Response) => {
  const result = await MessageService.sendMessage(
    req.params.conversationId,
    req.user!.id,
    req.body.text
  );
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Message sent.",
    data: result,
  });
});

const getUnreadCount = catchAsync(async (req: Request, res: Response) => {
  const result = await MessageService.getUnreadCount(req.user!.id);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Unread count retrieved.",
    data: result,
  });
});

const adminGetAllConversations = catchAsync(
  async (req: Request, res: Response) => {
    const options = pick(req.query, PAGINATION_FIELDS);
    const result = await MessageService.adminGetAllConversations(options);
    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "All conversations retrieved.",
      meta: result.meta,
      data: result.data,
    });
  }
);

export const MessageController = {
  getOrCreateConversation,
  getMyConversations,
  getMessages,
  sendMessage,
  getUnreadCount,
  adminGetAllConversations,
};
