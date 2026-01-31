const express = require("express");
const router = express.Router();
const auth = require("../middlewares/auth.middleware");
const chatController = require("../controllers/chatController");

// List all conversations
router.get("/conversations", auth, chatController.getConversations);

// Send message
router.post("/message", auth, chatController.sendMessage);

// Get/Start conversation with podcaster (Listener only)
router.get("/podcaster/:podcasterId", auth, chatController.getConversationWithPodcaster);

// Get conversation with listener (Podcaster only)
router.get("/listener/:listenerId", auth, chatController.getConversationWithListener);

// Mark as read
router.put("/read/:conversationId", auth, chatController.markAsRead);

// Clear conversation
router.delete("/clear/:conversationId", auth, chatController.clearChat);

module.exports = router;
