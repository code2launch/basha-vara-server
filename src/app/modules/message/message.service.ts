import httpStatus from "http-status";
import { prisma } from "../../shared/prisma";
import ApiError from "../../errors/ApiError";
import { paginationHelper, IOptions } from "../../helper/paginationHelper";

/**
 * Get or create a conversation between a user and a listing owner.
 * Enforces: one conversation per listing per user.
 */
const getOrCreateConversation = async (
  userId: string,
  listingId: string
) => {
  const listing = await prisma.listing.findFirst({
    where: { id: listingId, isDeleted: false },
    include: { owner: { select: { id: true, name: true } } },
  });
  if (!listing) throw new ApiError(httpStatus.NOT_FOUND, "Listing not found.");

  // Owner cannot chat with themselves
  if (listing.ownerId === userId) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "You cannot start a conversation on your own listing."
    );
  }

  // Find existing conversation between this user and this listing
  const existing = await prisma.conversation.findFirst({
    where: {
      listingId,
      users: { some: { id: userId } },
    },
    include: {
      listing: {
        select: { id: true, title: true, rent: true, images: true, status: true },
      },
      users: {
        select: { id: true, name: true, avatar: true, phone: true },
      },
      messages: {
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
  });

  if (existing) return existing;

  // Create new conversation — connect both the inquiring user and the owner
  const conversation = await prisma.conversation.create({
    data: {
      listingId,
      users: {
        connect: [{ id: userId }, { id: listing.ownerId }],
      },
    },
    include: {
      listing: {
        select: { id: true, title: true, rent: true, images: true, status: true },
      },
      users: {
        select: { id: true, name: true, avatar: true, phone: true },
      },
      messages: true,
    },
  });

  return conversation;
};

/**
 * Get all conversations for the current user (inbox)
 */
const getMyConversations = async (userId: string, options: IOptions) => {
  const { skip, limit, page } = paginationHelper.calculatePagination(options);

  const [data, total] = await prisma.$transaction([
    prisma.conversation.findMany({
      where: { users: { some: { id: userId } } },
      skip,
      take: limit,
      orderBy: { updatedAt: "desc" },
      include: {
        listing: {
          select: {
            id: true,
            title: true,
            rent: true,
            images: true,
            status: true,
          },
        },
        users: {
          select: { id: true, name: true, avatar: true },
        },
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: {
            id: true,
            text: true,
            isRead: true,
            senderId: true,
            createdAt: true,
          },
        },
      },
    }),
    prisma.conversation.count({
      where: { users: { some: { id: userId } } },
    }),
  ]);

  // Attach unread count per conversation
  const withUnread = await Promise.all(
    data.map(async (conv) => {
      const unreadCount = await prisma.message.count({
        where: {
          conversationId: conv.id,
          isRead: false,
          senderId: { not: userId },
        },
      });
      return { ...conv, unreadCount };
    })
  );

  return { data: withUnread, meta: { page, limit, total } };
};

/**
 * Get messages in a conversation (with pagination for performance)
 */
const getMessages = async (
  conversationId: string,
  userId: string,
  options: IOptions
) => {
  const conversation = await prisma.conversation.findFirst({
    where: {
      id: conversationId,
      users: { some: { id: userId } },
    },
  });
  if (!conversation)
    throw new ApiError(
      httpStatus.NOT_FOUND,
      "Conversation not found or access denied."
    );

  const { skip, limit, page } = paginationHelper.calculatePagination({
    ...options,
    limit: options.limit ?? 30,
    sortOrder: "desc",
  });

  const [messages, total] = await prisma.$transaction([
    prisma.message.findMany({
      where: { conversationId },
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        sender: { select: { id: true, name: true, avatar: true } },
      },
    }),
    prisma.message.count({ where: { conversationId } }),
  ]);

  // Mark unread messages as read
  await prisma.message.updateMany({
    where: {
      conversationId,
      senderId: { not: userId },
      isRead: false,
    },
    data: { isRead: true },
  });

  return {
    data: messages.reverse(), // return chronological order
    meta: { page, limit, total },
  };
};

/**
 * Send a message in a conversation (used by REST fallback)
 * Real-time delivery is handled via Socket.IO in server.ts
 */
const sendMessage = async (
  conversationId: string,
  senderId: string,
  text: string
) => {
  const conversation = await prisma.conversation.findFirst({
    where: {
      id: conversationId,
      users: { some: { id: senderId } },
    },
  });
  if (!conversation)
    throw new ApiError(
      httpStatus.NOT_FOUND,
      "Conversation not found or access denied."
    );

  if (!text?.trim())
    throw new ApiError(httpStatus.BAD_REQUEST, "Message text cannot be empty.");

  const message = await prisma.message.create({
    data: {
      conversationId,
      senderId,
      text: text.trim(),
    },
    include: {
      sender: { select: { id: true, name: true, avatar: true } },
    },
  });

  // Bump conversation's updatedAt for inbox ordering
  await prisma.conversation.update({
    where: { id: conversationId },
    data: { updatedAt: new Date() },
  });

  return message;
};

/**
 * Get total unread message count for the current user (for notification badge)
 */
const getUnreadCount = async (userId: string) => {
  const count = await prisma.message.count({
    where: {
      senderId: { not: userId },
      isRead: false,
      conversation: { users: { some: { id: userId } } },
    },
  });
  return { unreadCount: count };
};

/**
 * Admin: get all conversations with optional filters
 */
const adminGetAllConversations = async (options: IOptions) => {
  const { skip, limit, page } = paginationHelper.calculatePagination(options);

  const [data, total] = await prisma.$transaction([
    prisma.conversation.findMany({
      skip,
      take: limit,
      orderBy: { updatedAt: "desc" },
      include: {
        listing: { select: { id: true, title: true } },
        users: { select: { id: true, name: true, phone: true } },
        _count: { select: { messages: true } },
      },
    }),
    prisma.conversation.count(),
  ]);

  return { data, meta: { page, limit, total } };
};

export const MessageService = {
  getOrCreateConversation,
  getMyConversations,
  getMessages,
  sendMessage,
  getUnreadCount,
  adminGetAllConversations,
};
