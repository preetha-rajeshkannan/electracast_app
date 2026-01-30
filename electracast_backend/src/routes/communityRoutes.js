const express = require("express");
const router = express.Router();
const auth = require("../middlewares/auth.middleware");
const communityController = require("../controllers/communityController");

// Create a community (Podcaster only)
router.post("/create", auth, communityController.createCommunity);

// Join a community (Listener)
router.post("/join/:communityId", auth, communityController.joinCommunity);

// Leave a community (Listener)
router.post("/leave/:communityId", auth, communityController.leaveCommunity);

// Send message to community (Creator Podcaster only)
router.post("/message", auth, communityController.sendMessage);

// Get my communities (Created for Podcasters, Joined for Listeners)
router.get("/my-communities", auth, communityController.getMyCommunities);

// Get all communities
router.get("/all", auth, communityController.getAllCommunities);

// Get joined communities
router.get("/joined", auth, communityController.getJoinedCommunities);

// Get community messages
router.get("/:communityId/messages", auth, communityController.getCommunityMessages);

// Get communities by creator ID
router.get("/by-creator/:creatorId", auth, communityController.getCommunityByCreator);

// Check membership status
router.get("/status/:communityId", auth, communityController.checkMembership);

// Delete a community (Creator only)
router.delete("/:communityId", auth, communityController.deleteCommunity);

module.exports = router;
