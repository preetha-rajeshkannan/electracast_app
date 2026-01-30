const { Follower, User } = require("../models");

exports.followPodcaster = async (req, res) => {
  try {
    const followerId = req.user.id;
    const { podcasterId } = req.body;

    // ✅ 1. Validate input
    if (!podcasterId) {
      return res.status(400).json({ error: "podcasterId is required" });
    }

    // ✅ 2. Prevent self-follow
    if (followerId === podcasterId) {
      return res.status(400).json({ error: "You cannot follow yourself" });
    }

    // ✅ 3. Prevent duplicate follow
    const [follow, created] = await Follower.findOrCreate({
      where: { followerId, podcasterId },
    });

    if (!created) {
      return res
        .status(200)
        .json({ success: true, message: "Already following" });
    }

    res.json({ success: true });
  } catch (err) {
    console.error("FOLLOW ERROR:", err); // 🔥 IMPORTANT
    res.status(500).json({ error: err.message });
  }
};

exports.unfollowPodcaster = async (req, res) => {
  try {
    const followerId = req.user.id;
    const { podcasterId } = req.body;

    if (!podcasterId) {
      return res.status(400).json({ error: "podcasterId is required" });
    }

    await Follower.destroy({
      where: { followerId, podcasterId },
    });

    res.json({ success: true });
  } catch (err) {
    console.error("UNFOLLOW ERROR:", err);
    res.status(500).json({ error: err.message });
  }
};


exports.checkFollowStatus = async (req, res) => {
  try {
    const followerId = req.user.id;
    const { podcasterId } = req.query;

    const exists = await Follower.findOne({
      where: { followerId, podcasterId },
    });

    res.json({ isFollowing: !!exists });
  } catch (err) {
    res.status(500).json({ error: "Failed to check follow status" });
  }
};


exports.getFollowedPodcasters = async (req, res) => {
  try {
    const userId = req.user.id;
    const role = req.user.role;

    if (role === "Podcaster") {
      // Return users following this podcaster
      const followers = await Follower.findAll({
        where: { podcasterId: userId },
        include: [
          {
            model: User,
            as: "FollowerUser",
            attributes: ["id", "name", "username", "profileImage"],
          },
        ],
      });

      return res.json(
        followers.map((f) => ({
          id: f.FollowerUser.id,
          name: f.FollowerUser.name,
          username: f.FollowerUser.username,
          avatar: f.FollowerUser.profileImage,
        }))
      );
    } else {
      // Return podcasters followed by this listener
      const follows = await Follower.findAll({
        where: { followerId: userId },
        include: [
          {
            model: User,
            as: "Podcaster",
            attributes: ["id", "name", "username", "profileImage"],
          },
        ],
      });

      return res.json(
        follows.map((f) => ({
          id: f.Podcaster.id,
          name: f.Podcaster.name,
          username: f.Podcaster.username,
          avatar: f.Podcaster.profileImage,
        }))
      );
    }
  } catch (err) {
    console.error("GET FOLLOWED/FOLLOWERS ERROR:", err);
    res.status(500).json({ message: "Failed to load connections" });
  }
};


exports.getMyFollowers = async (req, res) => {
  try {
    const podcasterId = req.user.id;

    const followers = await Follower.findAll({
      where: { podcasterId },
      include: [
        {
          model: User,
          as: "FollowerUser",
          attributes: ["id", "name", "username", "profileImage"],
        },
      ],
    });

    res.json(
      followers.map((f) => ({
        id: f.FollowerUser.id,
        name: f.FollowerUser.name,
        username: f.FollowerUser.username,
        avatar: f.FollowerUser.profileImage,
      }))
    );
  } catch (err) {
    console.error("GET FOLLOWERS ERROR:", err);
    res.status(500).json({ message: "Failed to load followers" });
  }
};