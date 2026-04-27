import { Router } from "express";
import { MessageController } from "./message.controller";
import auth from "../../middlewares/auth";

const router = Router();

// All routes require auth
router.get("/conversations", auth(), MessageController.getMyConversations);
router.get("/conversations/unread", auth(), MessageController.getUnreadCount);
router.post(
  "/conversations/listing/:listingId",
  auth(),
  MessageController.getOrCreateConversation
);
router.get(
  "/conversations/:conversationId/messages",
  auth(),
  MessageController.getMessages
);
router.post(
  "/conversations/:conversationId/messages",
  auth(),
  MessageController.sendMessage
);

// Admin
router.get(
  "/admin/conversations",
  auth("ADMIN"),
  MessageController.adminGetAllConversations
);

export const MessageRouter = router;
