const { Community, CommunityMember, CommunityMessage, User } = require("../models");
const { Op } = require("sequelize");

const getAbsoluteUrl = (req, path) => {
    if (!path) return path;
    if (path.startsWith("http")) return path;
    let cleanPath = path;
    if (!cleanPath.startsWith("/")) cleanPath = "/" + cleanPath;
    if (cleanPath.startsWith("/uploads/")) {
        return `${req.protocol}://${req.get("host")}${cleanPath}`;
    }
    return path;
};

/**
 * Create a new community
 * POST /api/community/create
 */
exports.createCommunity = async (req, res) => {
    try {
        const creatorId = req.user.id;
        const { name, description } = req.body;

        if (req.user.role !== "Podcaster") {
            return res.status(403).json({ success: false, message: "Only podcasters can create communities" });
        }

        if (!name) {
            return res.status(400).json({ success: false, message: "Community name is required" });
        }

        // Get podcaster's cover image
        const podcaster = await User.findByPk(creatorId);

        const community = await Community.create({
            name,
            description,
            creatorId,
            coverImage: podcaster.coverImage,
        });

        res.status(201).json({ success: true, community });
    } catch (err) {
        console.error("createCommunity error:", err);
        res.status(500).json({ success: false, message: "Failed to create community" });
    }
};

/**
 * Join a community
 * POST /api/community/join/:communityId
 */
exports.joinCommunity = async (req, res) => {
    try {
        const userId = req.user.id;
        const { communityId } = req.params;

        const community = await Community.findByPk(communityId);
        if (!community) {
            return res.status(404).json({ success: false, message: "Community not found" });
        }

        // Check if already a member
        const existingMember = await CommunityMember.findOne({
            where: { communityId, userId }
        });

        if (existingMember) {
            return res.status(400).json({ success: false, message: "You are already a member of this community" });
        }

        await CommunityMember.create({ communityId, userId });

        res.json({ success: true, message: "Joined community successfully" });
    } catch (err) {
        console.error("joinCommunity error:", err);
        res.status(500).json({ success: false, message: "Failed to join community" });
    }
};

/**
 * Send a message to the community
 * POST /api/community/message
 */
exports.sendMessage = async (req, res) => {
    try {
        const senderId = req.user.id;
        const { communityId, message } = req.body;

        if (!message || !message.trim()) {
            return res.status(400).json({ success: false, message: "Message cannot be empty" });
        }

        const community = await Community.findByPk(communityId);
        if (!community) {
            return res.status(404).json({ success: false, message: "Community not found" });
        }

        // Only the creator can send messages
        if (community.creatorId !== senderId) {
            return res.status(403).json({ success: false, message: "Only the podcaster can send messages in this community" });
        }

        const newMessage = await CommunityMessage.create({
            communityId,
            senderId,
            message: message.trim(),
        });

        // Real-time socket emission
        const io = req.app.get("io");
        if (io) {
            io.to(`community-${communityId}`).emit("newCommunityMessage", newMessage);
        }

        res.status(201).json({ success: true, message: newMessage });
    } catch (err) {
        console.error("sendCommunityMessage error:", err);
        res.status(500).json({ success: false, message: "Failed to send message" });
    }
};

/**
 * Get communities for the user
 * GET /api/community/my-communities
 */
exports.getMyCommunities = async (req, res) => {
    try {
        const userId = req.user.id;
        const role = req.user.role;

        let communities;
        if (role === "Podcaster") {
            communities = await Community.findAll({
                where: { creatorId: userId },
                include: [{ model: User, as: "Creator", attributes: ["name", "username", "profileImage"] }]
            });
        } else {
            communities = await Community.findAll({
                include: [
                    {
                        model: User,
                        as: "Members",
                        where: { id: userId },
                        attributes: []
                    },
                    { model: User, as: "Creator", attributes: ["name", "username", "profileImage"] }
                ]
            });
        }

        const communalWithUrls = communities.map(c => {
            const data = c.toJSON();
            data.coverImage = getAbsoluteUrl(req, data.coverImage);
            if (data.Creator) {
                data.Creator.profileImage = getAbsoluteUrl(req, data.Creator.profileImage);
            }
            return data;
        });

        res.json({ success: true, communities: communalWithUrls });
    } catch (err) {
        console.error("getMyCommunities error:", err);
        res.status(500).json({ success: false, message: "Failed to fetch communities" });
    }
};

/**
 * Get all available communities to join
 * GET /api/community/all
 */
exports.getAllCommunities = async (req, res) => {
    try {
        const communities = await Community.findAll({
            include: [{ model: User, as: "Creator", attributes: ["name", "username", "profileImage"] }]
        });

        const communalWithUrls = communities.map(c => {
            const data = c.toJSON();
            data.coverImage = getAbsoluteUrl(req, data.coverImage);
            if (data.Creator) {
                data.Creator.profileImage = getAbsoluteUrl(req, data.Creator.profileImage);
            }
            return data;
        });

        res.json({ success: true, communities: communalWithUrls });
    } catch (err) {
        console.error("getAllCommunities error:", err);
        res.status(500).json({ success: false, message: "Failed to fetch communities" });
    }
};

/**
 * Get messages for a community
 * GET /api/community/:communityId/messages
 */
exports.getCommunityMessages = async (req, res) => {
    try {
        const { communityId } = req.params;
        const userId = req.user.id;

        // Optional: Check if user is a member or the creator
        const community = await Community.findByPk(communityId);
        if (!community) {
            return res.status(404).json({ success: false, message: "Community not found" });
        }

        const isMember = await CommunityMember.findOne({ where: { communityId, userId } });
        if (!isMember && community.creatorId !== userId) {
            return res.status(403).json({ success: false, message: "You must join the community to view messages" });
        }

        const messages = await CommunityMessage.findAll({
            where: { communityId },
            include: [{ model: User, as: "Sender", attributes: ["name", "username", "profileImage"] }],
            order: [["createdAt", "ASC"]]
        });

        const messagesWithUrls = messages.map(m => {
            const data = m.toJSON();
            if (data.Sender) {
                data.Sender.profileImage = getAbsoluteUrl(req, data.Sender.profileImage);
            }
            return data;
        });

        res.json({ success: true, messages: messagesWithUrls });
    } catch (err) {
        console.error("getCommunityMessages error:", err);
        res.status(500).json({ success: false, message: "Failed to fetch messages" });
    }
};

/**
 * Get communities by creator ID
 * GET /api/community/by-creator/:creatorId
 */
exports.getCommunityByCreator = async (req, res) => {
    try {
        const { creatorId } = req.params;

        const communities = await Community.findAll({
            where: { creatorId },
            include: [{ model: User, as: "Creator", attributes: ["name", "username", "profileImage"] }]
        });

        const communalWithUrls = communities.map(c => {
            const data = c.toJSON();
            data.coverImage = getAbsoluteUrl(req, data.coverImage);
            if (data.Creator) {
                data.Creator.profileImage = getAbsoluteUrl(req, data.Creator.profileImage);
            }
            return data;
        });

        res.json({ success: true, communities: communalWithUrls });
    } catch (err) {
        console.error("getCommunityByCreator error:", err);
        res.status(500).json({ success: false, message: "Failed to fetch communities" });
    }
};

/**
 * Leave a community
 * POST /api/community/leave/:communityId
 */
exports.leaveCommunity = async (req, res) => {
    try {
        const userId = req.user.id;
        const { communityId } = req.params;

        const result = await CommunityMember.destroy({
            where: { communityId, userId }
        });

        if (result === 0) {
            return res.status(404).json({ success: false, message: "Member record not found" });
        }

        res.json({ success: true, message: "Left community successfully" });
    } catch (err) {
        console.error("leaveCommunity error:", err);
        res.status(500).json({ success: false, message: "Failed to leave community" });
    }
};

/**
 * Check if the user is a member of a community
 * GET /api/community/status/:communityId
 */
exports.checkMembership = async (req, res) => {
    try {
        const userId = req.user.id;
        const { communityId } = req.params;

        const member = await CommunityMember.findOne({
            where: { communityId, userId }
        });

        res.json({ success: true, isMember: !!member });
    } catch (err) {
        console.error("checkMembership error:", err);
        res.status(500).json({ success: false, message: "Failed to check membership status" });
    }
};

/**
 * Delete a community
 * DELETE /api/community/:communityId
 */
exports.deleteCommunity = async (req, res) => {
    try {
        const creatorId = req.user.id;
        const { communityId } = req.params;

        const community = await Community.findByPk(communityId);

        if (!community) {
            return res.status(404).json({ success: false, message: "Community not found" });
        }

        // Only the creator can delete the community
        if (community.creatorId !== creatorId) {
            return res.status(403).json({ success: false, message: "Only the creator can delete this community" });
        }

        await community.destroy();

        res.json({ success: true, message: "Community deleted successfully" });
    } catch (err) {
        console.error("deleteCommunity error:", err);
        res.status(500).json({ success: false, message: "Failed to delete community" });
    }
};

/**
 * Get communities joined by the current user (Listener only)
 * GET /api/community/joined
 */
exports.getJoinedCommunities = async (req, res) => {
    try {
        const userId = req.user.id;

        const communities = await Community.findAll({
            include: [
                {
                    model: User,
                    as: "Members",
                    where: { id: userId },
                    attributes: []
                },
                { model: User, as: "Creator", attributes: ["name", "username", "profileImage"] }
            ]
        });

        const communalWithUrls = communities.map(c => {
            const data = c.toJSON();
            data.coverImage = getAbsoluteUrl(req, data.coverImage);
            if (data.Creator) {
                data.Creator.profileImage = getAbsoluteUrl(req, data.Creator.profileImage);
            }
            return data;
        });

        res.json({ success: true, communities: communalWithUrls });
    } catch (err) {
        console.error("getJoinedCommunities error:", err);
        res.status(500).json({ success: false, message: "Failed to fetch joined communities" });
    }
};
