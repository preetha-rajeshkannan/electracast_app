const { Conversation, Message, User, Follower } = require("../models");
const { Op } = require("sequelize");
const { createNotification } = require("./notificationController");

const getAbsoluteUrl = (req, path) => {
  if (!path) return path;
  if (path.startsWith("http")) return path;

  // Ensure path starts with /uploads/
  let cleanPath = path;
  if (!cleanPath.startsWith("/")) cleanPath = "/" + cleanPath;

  if (cleanPath.startsWith("/uploads/")) {
    return `${req.protocol}://${req.get("host")}${cleanPath}`;
  }
  return path;
};

/**
 * Get all conversations for the logged-in user
 * GET /api/chat/conversations
 */
exports.getConversations = async (req, res) => {
  try {
    const userId = req.user.id;
    const role = req.user.role; // Podcaster or Listener

    let whereClause = {};
    let includeAlias = "";

    if (role === "Podcaster") {
      whereClause = { podcasterId: userId };
      includeAlias = "Listener";
    } else {
      whereClause = { listenerId: userId };
      includeAlias = "Podcaster";
    }

    const conversations = await Conversation.findAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: includeAlias,
          attributes: ["id", "name", "username", "profileImage", "logo", "coverImage"],
        },
        {
          model: Message,
          limit: 1,
          order: [["createdAt", "DESC"]],
        }
      ],
      order: [["updatedAt", "DESC"]],
    });

    // Add unreadCount and fix URLs to each conversation
    const conversationsWithUnread = await Promise.all(
      conversations.map(async (conv) => {
        const unreadCount = await Message.count({
          where: {
            conversationId: conv.id,
            senderId: { [Op.ne]: userId },
            isRead: false
          }
        });

        const convData = conv.toJSON();
        const otherUser = convData[includeAlias];
        if (otherUser) {
          otherUser.profileImage = getAbsoluteUrl(req, otherUser.profileImage);
          otherUser.logo = getAbsoluteUrl(req, otherUser.logo) || otherUser.profileImage;
          otherUser.coverImage = getAbsoluteUrl(req, otherUser.coverImage);
        }

        return {
          ...convData,
          unreadCount
        };
      })
    );

    res.json({ success: true, conversations: conversationsWithUnread });
  } catch (err) {
    console.error("getConversations error:", err);
    res.status(500).json({ message: "Failed to fetch conversations" });
  }
};

/**
 * Send a message within a conversation
 * POST /api/chat/message
 */
exports.sendMessage = async (req, res) => {
  try {
    const { conversationId, message } = req.body;
    const userId = req.user.id;
    const role = req.user.role;

    if (!message || !message.trim()) {
      return res.status(400).json({ message: "Message cannot be empty" });
    }

    // Verify conversation existence and membership
    const conversation = await Conversation.findByPk(conversationId);
    if (!conversation) {
      return res.status(404).json({ message: "Conversation not found" });
    }

    if (conversation.podcasterId !== userId && conversation.listenerId !== userId) {
      return res.status(403).json({ message: "Not authorized to send messages in this conversation" });
    }

    const newMessage = await Message.create({
      conversationId,
      senderId: userId,
      senderRole: role,
      message: message.trim(),
      isRead: false
    });

    // Update conversation timestamp
    await conversation.changed('updatedAt', true);
    await conversation.save();

    // 🔥 Real-time socket emission
    const io = req.app.get("io");
    if (io) {
      // Emit to the specific conversation room
      io.to(`conversation-${conversationId}`).emit("newMessage", newMessage);

      // Notify both parties that a conversation was updated (for list refreshing)
      io.emit(`conversationUpdated-${conversation.podcasterId}`, { conversationId, unreadCountUpdate: true });
      io.emit(`conversationUpdated-${conversation.listenerId}`, { conversationId, unreadCountUpdate: true });
    }

    // 🔔 Create notification for the recipient
    const recipientId = role === "Podcaster" ? conversation.listenerId : conversation.podcasterId;
    const sender = await User.findByPk(userId, { attributes: ["id", "username", "coverImage", "profileImage"] });

    await createNotification({
      userId: recipientId,
      type: "message",
      title: sender?.username || "Someone",
      message: `${sender?.username || "Someone"} sent you a message.`,
      sourceUserId: userId,
      sourceUserName: sender?.username,
      sourceUserImage: sender?.coverImage || sender?.profileImage,
      referenceId: conversationId,
      referenceType: "message",
    });

    res.status(201).json({ success: true, message: newMessage });
  } catch (err) {
    console.error("sendMessage error:", err);
    res.status(500).json({ message: "Failed to send message" });
  }
};

/**
 * Get or Create conversation with a Podcaster (For Listeners)
 * GET /api/chat/podcaster/:podcasterId
 */
exports.getConversationWithPodcaster = async (req, res) => {
  try {
    const listenerId = req.user.id;
    const { podcasterId } = req.params;

    // Ensure user is a listener
    if (req.user.role !== "Listener") {
      return res.status(403).json({ message: "Only listeners can initiate chat with podcasters" });
    }

    // Check if listener follows podcaster
    const isFollowing = await Follower.findOne({
      where: { followerId: listenerId, podcasterId },
    });

    if (!isFollowing) {
      return res.status(403).json({ message: "You must follow the podcaster to chat with them" });
    }

    let conversation = await Conversation.findOne({
      where: { listenerId, podcasterId },
      include: [{ model: User, as: "Podcaster", attributes: ["id", "name", "username", "profileImage", "logo", "coverImage"] }]
    });

    if (conversation) {
      const convData = conversation.toJSON();
      convData.Podcaster.profileImage = getAbsoluteUrl(req, convData.Podcaster.profileImage);
      convData.Podcaster.logo = getAbsoluteUrl(req, convData.Podcaster.logo) || convData.Podcaster.profileImage;
      convData.Podcaster.coverImage = getAbsoluteUrl(req, convData.Podcaster.coverImage);
      conversation = convData;
    }

    if (!conversation) {
      conversation = await Conversation.create({ listenerId, podcasterId });
      // Re-fetch to get includes
      conversation = await Conversation.findByPk(conversation.id, {
        include: [{ model: User, as: "Podcaster", attributes: ["id", "name", "username", "profileImage", "logo", "coverImage"] }]
      });
      const convData = conversation.toJSON();
      convData.Podcaster.profileImage = getAbsoluteUrl(req, convData.Podcaster.profileImage);
      convData.Podcaster.logo = getAbsoluteUrl(req, convData.Podcaster.logo) || convData.Podcaster.profileImage;
      convData.Podcaster.coverImage = getAbsoluteUrl(req, convData.Podcaster.coverImage);
      conversation = convData;
    }

    // Mark messages as read
    await Message.update({ isRead: true }, {
      where: {
        conversationId: conversation.id,
        senderId: { [Op.ne]: listenerId },
        isRead: false
      }
    });

    // 🔥 Only fetch messages that haven't been deleted by this user
    const deleteFlag = req.user.role === "Podcaster" ? "deletedByPodcaster" : "deletedByListener";

    const messages = await Message.findAll({
      where: {
        conversationId: conversation.id,
        [deleteFlag]: false
      },
      order: [["createdAt", "ASC"]],
    });

    res.json({ success: true, conversation, messages });
  } catch (err) {
    console.error("getConversationWithPodcaster error:", err);
    res.status(500).json({ message: "Failed to load conversation" });
  }
};

/**
 * Get conversation with a Listener (For Podcasters)
 * GET /api/chat/listener/:listenerId
 */
exports.getConversationWithListener = async (req, res) => {
  try {
    const podcasterId = req.user.id;
    const { listenerId } = req.params;

    // Ensure user is a podcaster
    if (req.user.role !== "Podcaster") {
      return res.status(403).json({ message: "Only podcasters can access this endpoint" });
    }

    // Verify that the listener actually follows this podcaster
    const isFollowing = await Follower.findOne({
      where: { followerId: listenerId, podcasterId },
    });

    if (!isFollowing) {
      return res.status(403).json({ message: "You can only chat with your followers" });
    }

    let conversation = await Conversation.findOne({
      where: { podcasterId, listenerId },
      include: [{ model: User, as: "Listener", attributes: ["id", "name", "username", "profileImage", "logo", "coverImage"] }]
    });

    if (conversation) {
      const convData = conversation.toJSON();
      convData.Listener.profileImage = getAbsoluteUrl(req, convData.Listener.profileImage);
      convData.Listener.logo = getAbsoluteUrl(req, convData.Listener.logo);
      convData.Listener.coverImage = getAbsoluteUrl(req, convData.Listener.coverImage);
      conversation = convData;
    }

    if (!conversation) {
      conversation = await Conversation.create({ podcasterId, listenerId });
      // Re-fetch to get includes
      conversation = await Conversation.findByPk(conversation.id, {
        include: [{ model: User, as: "Listener", attributes: ["id", "name", "username", "profileImage", "logo", "coverImage"] }]
      });
      const convData = conversation.toJSON();
      convData.Listener.profileImage = getAbsoluteUrl(req, convData.Listener.profileImage);
      convData.Listener.logo = getAbsoluteUrl(req, convData.Listener.logo);
      convData.Listener.coverImage = getAbsoluteUrl(req, convData.Listener.coverImage);
      conversation = convData;
    }

    // Mark messages as read
    await Message.update({ isRead: true }, {
      where: {
        conversationId: conversation.id,
        senderId: { [Op.ne]: podcasterId },
        isRead: false
      }
    });

    // 🔥 Only fetch messages that haven't been deleted by this user
    const deleteFlag = req.user.role === "Podcaster" ? "deletedByPodcaster" : "deletedByListener";

    const messages = await Message.findAll({
      where: {
        conversationId: conversation.id,
        [deleteFlag]: false
      },
      order: [["createdAt", "ASC"]],
    });

    res.json({ success: true, conversation, messages });
  } catch (err) {
    console.error("getConversationWithListener error:", err);
    res.status(500).json({ message: "Failed to load conversation" });
  }
};

/**
 * Mark all messages in a conversation as read
 * PUT /api/chat/read/:conversationId
 */
exports.markAsRead = async (req, res) => {
  try {
    const userId = req.user.id;
    const { conversationId } = req.params;

    const conversation = await Conversation.findByPk(conversationId);
    if (!conversation) {
      return res.status(404).json({ message: "Conversation not found" });
    }

    if (conversation.podcasterId !== userId && conversation.listenerId !== userId) {
      return res.status(403).json({ message: "Not authorized" });
    }

    await Message.update({ isRead: true }, {
      where: {
        conversationId,
        senderId: { [Op.ne]: userId },
        isRead: false
      }
    });

    res.json({ success: true });
  } catch (err) {
    console.error("markAsRead error:", err);
    res.status(500).json({ message: "Failed to mark as read" });
  }
};

/**
 * Delete all messages in a conversation
 * DELETE /api/chat/clear/:conversationId
 */
exports.clearChat = async (req, res) => {
  try {
    const userId = req.user.id;
    const { conversationId } = req.params;

    const conversation = await Conversation.findByPk(conversationId);
    if (!conversation) {
      return res.status(404).json({ message: "Conversation not found" });
    }

    if (conversation.podcasterId !== userId && conversation.listenerId !== userId) {
      return res.status(403).json({ message: "Not authorized to clear this chat" });
    }

    // 🔥 Mark all messages as deleted BY THIS USER only
    const deleteFlag = req.user.role === "Podcaster" ? "deletedByPodcaster" : "deletedByListener";

    await Message.update(
      { [deleteFlag]: true },
      { where: { conversationId } }
    );

    res.json({ success: true, message: "Chat cleared successfully for you" });
  } catch (err) {
    console.error("clearChat error:", err);
    res.status(500).json({ message: "Failed to clear chat" });
  }
};
