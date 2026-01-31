const User = require("../models/User");
// controllers/podcastController.js
const Podcast = require("../models/Podcast");
const Episode = require("../models/Episode");
const Follower = require("../models/follower");
const Like = require("../models/Like");
const Comment = require("../models/Comment");
const axios = require("axios");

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

const getRelativeUrl = (url) => {
  if (!url) return url;
  const match = url.match(/\/uploads\/[^/]+$/);
  if (match) return match[0];
  const simpleMatch = url.match(/uploads\/[^/]+$/);
  return simpleMatch ? "/" + simpleMatch[0] : url;
};

exports.updateProfile = async (req, res) => {
  try {
    const userId = req.user.id; // from auth middleware
    const { username, bio, profileImage, coverImage, logo } = req.body;

    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    await user.update({
      username,
      bio,
      profileImage: getRelativeUrl(profileImage),
      coverImage: getRelativeUrl(coverImage),
      logo: getRelativeUrl(logo),
      profileCompleted: true, // 🔥 IMPORTANT
    });

    res.json({
      success: true,
      user: {
        id: user.id,
        role: user.role,
        profileCompleted: user.profileCompleted,
        themeCompleted: user.themeCompleted,
        metadataCompleted: user.metadataCompleted,
      },
    });
  } catch (err) {
    res.status(500).json({ message: "Profile update failed" });
  }
};


exports.updateTheme = async (req, res) => {
  try {
    const userId = req.user.id;
    const { themeColor, roundedCorners, useGradient } = req.body;

    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    await user.update({
      themeColor,
      roundedCorners,
      useGradient,
      themeCompleted: true, // 🔥 important
    });

    res.json({
      success: true,
      user: {
        role: user.role,
        profileCompleted: user.profileCompleted,
        themeCompleted: user.themeCompleted,
        metadataCompleted: user.metadataCompleted,
      },
    });
  } catch (err) {
    res.status(500).json({ message: "Theme update failed" });
  }
};

exports.getProfile = async (req, res) => {
  const user = await User.findByPk(req.user.id);

  res.json({
    username: user.username,
    bio: user.bio,
    profileImage: getAbsoluteUrl(req, user.profileImage),
    coverImage: getAbsoluteUrl(req, user.coverImage),
    logo: getAbsoluteUrl(req, user.logo),
    themeColor: user.themeColor,
    roundedCorners: user.roundedCorners,
    useGradient: user.useGradient,
    getlateProfileId: user.getlateProfileId,
    socialConnections: user.socialConnections || {},
  });
};

// controllers/PodcasterController.js
exports.updateMetadata = async (req, res) => {
  try {
    const userId = req.user.id;
    const { titleFormat, hashtags, description } = req.body;

    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    await user.update({
      titleFormat,
      hashtags,
      description,
      metadataCompleted: true, // 🔥 FINAL STEP
    });

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ message: "Metadata update failed" });
  }
};

exports.updateCoverImage = async (req, res) => {
  try {
    const relativePath = `/uploads/${req.file.filename}`;
    const fullUrl = `${req.protocol}://${req.get("host")}${relativePath}`;

    await User.update(
      { coverImage: relativePath },
      { where: { id: req.user.id } }
    );

    return res.json({
      success: true,
      image: fullUrl,
    });
  } catch (err) {
    res.status(500).json({ message: "Cover image upload failed" });
  }
};

exports.updateLogoImage = async (req, res) => {
  try {
    const relativePath = `/uploads/${req.file.filename}`;
    const fullUrl = `${req.protocol}://${req.get("host")}${relativePath}`;

    await User.update(
      { logo: relativePath },
      { where: { id: req.user.id } }
    );

    return res.json({
      success: true,
      image: fullUrl,
    });
  } catch (err) {
    res.status(500).json({ message: "Logo upload failed" });
  }
};

exports.updateProfileImage = async (req, res) => {
  try {
    const relativePath = `/uploads/${req.file.filename}`;
    const fullUrl = `${req.protocol}://${req.get("host")}${relativePath}`;

    await User.update(
      { profileImage: relativePath },
      { where: { id: req.user.id } }
    );

    return res.json({
      success: true,
      image: fullUrl,
    });
  } catch (err) {
    res.status(500).json({ message: "Profile image upload failed" });
  }
};

exports.updateSocialConnections = async (req, res) => {
  try {
    const userId = req.user.id;
    const { getlateProfileId, socialConnections } = req.body;

    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Build update object
    const updateData = {};

    if (getlateProfileId !== undefined) {
      updateData.getlateProfileId = getlateProfileId;
    }

    if (socialConnections !== undefined) {
      // Merge with existing connections or replace entirely
      updateData.socialConnections = socialConnections;
    }

    await user.update(updateData);

    res.json({
      success: true,
      message: "Social connections updated successfully",
      data: {
        getlateProfileId: user.getlateProfileId,
        socialConnections: user.socialConnections || {},
      },
    });
  } catch (err) {
    res.status(500).json({ message: "Failed to update social connections" });
  }
};

exports.disconnectSocialAccount = async (req, res) => {
  try {
    const userId = req.user.id;
    const { platformId, accountId } = req.body;
    const apiKey = process.env.GETLATE_API_KEY;

    if (!platformId || !accountId) {
      return res.status(400).json({ success: false, message: "platformId and accountId are required" });
    }

    if (!apiKey) {
      return res.status(500).json({ success: false, message: "GetLate API key not configured" });
    }

    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    // 1. Delete from GetLate API
    try {
      console.log(`Deleting account ${accountId} from GetLate for user ${userId}...`);
      await axios.delete(`https://getlate.dev/api/v1/accounts/${accountId}`, {
        headers: { Authorization: `Bearer ${apiKey}` }
      });
    } catch (glErr) {
      console.error("GetLate deletion error (continuing with DB sync):", glErr.response?.data || glErr.message);
      // Even if GetLate fails (e.g. account already gone), we proceed to sync DB
    }

    // 2. Update backend database
    const connections = user.socialConnections || {};
    const updatedConnections = { ...connections };

    // Remove the platform (case-insensitive key check)
    const platformKey = Object.keys(updatedConnections).find(
      k => k.toLowerCase() === platformId.toLowerCase()
    );

    if (platformKey) {
      delete updatedConnections[platformKey];
    }

    await user.update({ socialConnections: updatedConnections });

    res.json({
      success: true,
      message: `${platformId} account disconnected successfully`,
      socialConnections: updatedConnections
    });
  } catch (err) {
    console.error("disconnectSocialAccount error:", err);
    res.status(500).json({ success: false, message: "Failed to disconnect account" });
  }
};

exports.createGetLateProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const crypto = require("crypto");

    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    // Check if user already has a GetLate profile
    if (user.getlateProfileId) {
      return res.status(200).json({
        success: true,
        message: "GetLate profile already exists",
        data: {
          getlateProfileId: user.getlateProfileId,
        },
      });
    }

    // Generate new unique GetLate profile ID
    const getlateProfileId = `getlate_${crypto.randomUUID()}`;

    await user.update({ getlateProfileId });

    res.json({
      success: true,
      message: "GetLate profile created successfully",
      data: {
        getlateProfileId: user.getlateProfileId,
      },
    });
  } catch (err) {
    console.error("createGetLateProfile error:", err);
    res.status(500).json({
      success: false,
      message: "Failed to create GetLate profile"
    });
  }
};

// 🔥 NEW: Get or create user's GetLate profile
exports.getGetLateProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const apiKey = process.env.GETLATE_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        success: false,
        message: "GetLate API key not configured"
      });
    }

    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    let profileId = user.getlateProfileId;

    // If user has a profile ID, verify it exists in GetLate
    if (profileId) {
      try {
        console.log(`User ${userId} has stored profile ID: ${profileId}, verifying...`);

        // Fetch all profiles from GetLate to verify this one exists
        const profilesRes = await axios.get(
          "https://getlate.dev/api/v1/profiles",
          { headers: { Authorization: `Bearer ${apiKey}` } }
        );

        const profiles = Array.isArray(profilesRes.data)
          ? profilesRes.data
          : (profilesRes.data.profiles || []);

        const profileExists = profiles.some(p =>
          (p.id === profileId || p._id === profileId || p.profileId === profileId)
        );

        if (profileExists) {
          console.log(`✅ Profile ${profileId} exists in GetLate, using it`);
          return res.json({
            success: true,
            data: {
              profileId: profileId,
              username: user.username,
            }
          });
        } else {
          console.log(`⚠️ Stored profile ${profileId} not found in GetLate, will create new one`);
          profileId = null; // Reset so we create a new one
        }
      } catch (err) {
        console.error("Error verifying profile:", err.response?.data || err.message);
        // Continue to create new profile if verification fails
        profileId = null;
      }
    }

    // If user doesn't have a profile ID (or it was invalid), create one in GetLate
    if (!profileId) {
      try {
        // First, check if a profile already exists for this user
        console.log(`Checking for existing profiles for user ${userId}...`);

        const profilesRes = await axios.get(
          "https://getlate.dev/api/v1/profiles",
          { headers: { Authorization: `Bearer ${apiKey}` } }
        );

        const profiles = Array.isArray(profilesRes.data)
          ? profilesRes.data
          : (profilesRes.data.profiles || []);

        console.log(`Found ${profiles.length} total profiles in GetLate`);

        // Create unique profile name using user ID to avoid duplicates
        const profileName = user.username
          ? `${user.username}_${userId}`
          : `ElectraCast_User_${userId}`;

        // Check if this profile name already exists
        const existingProfile = profiles.find(p => p.name === profileName);

        if (existingProfile) {
          console.log(`✅ Found existing profile with name "${profileName}"`);
          profileId = existingProfile.id || existingProfile._id || existingProfile.profileId;
          console.log(`Using existing profile ID: ${profileId}`);

          // Store in database
          await user.update({ getlateProfileId: profileId });
        } else {
          // Create new profile
          console.log(`Creating new GetLate profile: ${profileName}`);

          const createResponse = await axios.post(
            "https://getlate.dev/api/v1/profiles",
            {
              name: profileName,
              description: `ElectraCast profile for ${user.username || user.name || 'User'}`
            },
            {
              headers: { Authorization: `Bearer ${apiKey}` }
            }
          );

          console.log("GetLate profile creation response:", JSON.stringify(createResponse.data, null, 2));

          // Extract profile ID from response - try multiple possible fields
          const createdProfile = createResponse.data;
          profileId = createdProfile.id
            || createdProfile._id
            || createdProfile.profileId
            || createdProfile.profile?.id
            || createdProfile.data?.id;

          if (!profileId) {
            console.error("Could not extract profile ID from response:", createdProfile);

            // Fallback: Try to fetch all profiles and find the one we just created
            const profilesRes = await axios.get(
              "https://getlate.dev/api/v1/profiles",
              { headers: { Authorization: `Bearer ${apiKey}` } }
            );

            const profiles = Array.isArray(profilesRes.data)
              ? profilesRes.data
              : (profilesRes.data.profiles || []);

            // Find profile by name
            const matchingProfile = profiles.find(p => p.name === profileName);
            if (matchingProfile) {
              profileId = matchingProfile.id || matchingProfile._id || matchingProfile.profileId;
            }

            if (!profileId) {
              throw new Error("Failed to get profile ID from GetLate response");
            }
          }

          console.log(`✅ Successfully created GetLate profile with ID: ${profileId}`);

          // Store in database
          await user.update({ getlateProfileId: profileId });
        }
      } catch (err) {
        console.error("Failed to create GetLate profile:", err.response?.data || err.message);

        // If profile already exists error, try to fetch it
        if (err.response?.data?.error?.includes('already exists')) {
          try {
            console.log("Profile already exists, fetching existing profiles...");

            const profilesRes = await axios.get(
              "https://getlate.dev/api/v1/profiles",
              { headers: { Authorization: `Bearer ${apiKey}` } }
            );

            const profiles = Array.isArray(profilesRes.data)
              ? profilesRes.data
              : (profilesRes.data.profiles || []);

            console.log(`Found ${profiles.length} existing profiles`);

            // Try to find a profile that matches this user
            const profileName = user.username
              ? `${user.username}_${userId}`
              : `ElectraCast_User_${userId}`;

            let matchingProfile = profiles.find(p => p.name === profileName);

            // If no exact match, use the first available profile
            if (!matchingProfile && profiles.length > 0) {
              matchingProfile = profiles[0];
              console.log(`No exact match found, using first profile: ${matchingProfile.name}`);
            }

            if (matchingProfile) {
              profileId = matchingProfile.id || matchingProfile._id || matchingProfile.profileId;
              console.log(`Using existing profile ID: ${profileId}`);

              // Store in database
              await user.update({ getlateProfileId: profileId });
            } else {
              throw new Error("No profiles found in GetLate account");
            }
          } catch (fetchErr) {
            console.error("Failed to fetch existing profiles:", fetchErr.response?.data || fetchErr.message);
            return res.status(500).json({
              success: false,
              message: "Failed to create or fetch GetLate profile",
              error: err.response?.data || err.message
            });
          }
        } else {
          return res.status(500).json({
            success: false,
            message: "Failed to create GetLate profile",
            error: err.response?.data || err.message
          });
        }
      }
    }

    res.json({
      success: true,
      data: {
        profileId: profileId,
        username: user.username,
      }
    });
  } catch (err) {
    console.error("getGetLateProfile error:", err);
    res.status(500).json({
      success: false,
      message: "Failed to get GetLate profile"
    });
  }
};

// 🔥 NEW: Get user's connected social accounts from GetLate
exports.getGetLateAccounts = async (req, res) => {
  try {
    const userId = req.user.id;
    const apiKey = process.env.GETLATE_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        success: false,
        message: "GetLate API key not configured"
      });
    }

    const user = await User.findByPk(userId);
    if (!user || !user.getlateProfileId) {
      return res.status(404).json({
        success: false,
        message: "User does not have a GetLate profile"
      });
    }

    console.log(`Fetching accounts for user ${userId}, profile ID: ${user.getlateProfileId}`);

    // Fetch accounts from GetLate API (without profileId filter - we'll filter client-side)
    const accountsResponse = await axios.get(
      "https://getlate.dev/api/v1/accounts",
      {
        headers: { Authorization: `Bearer ${apiKey}` }
      }
    );

    console.log("GetLate accounts response:", JSON.stringify(accountsResponse.data, null, 2));

    const accounts = Array.isArray(accountsResponse.data)
      ? accountsResponse.data
      : (accountsResponse.data.accounts || accountsResponse.data.data || []);

    console.log(`Total accounts fetched: ${accounts.length}`);

    // Filter accounts for this user's profile - check multiple possible field names
    const userAccounts = accounts.filter(acc => {
      const accProfileId = acc.profileId?._id || acc.profileId?.id || acc.profileId || acc.profile_id || acc.profile?.id || acc.profile;
      const matches = accProfileId === user.getlateProfileId;

      if (matches) {
        console.log(`✓ Account ${acc.platform} matches profile ${user.getlateProfileId}`);
      }

      return matches;
    });

    console.log(`Filtered accounts for user: ${userAccounts.length}`);

    // If no accounts match the profile ID, log all accounts for debugging
    if (userAccounts.length === 0 && accounts.length > 0) {
      console.log("⚠️ No accounts matched profile ID. All accounts:");
      accounts.forEach(acc => {
        const profileIdValue = acc.profileId?._id || acc.profileId?.id || acc.profileId || 'none';
        const accountId = acc.id || acc._id || 'undefined';
        console.log(`  - Platform: ${acc.platform}, ProfileID: ${profileIdValue}, ID: ${accountId}`);
      });
      console.log("❌ Not using fallback - only showing accounts that match this user's profile");
    }

    // Format response
    const connections = {};
    userAccounts.forEach(acc => {
      const platform = acc.platform.toLowerCase();
      connections[platform] = {
        connected: true,
        accountId: acc.id || acc._id || acc.accountId,
        username: acc.username || acc.displayName || acc.name,
        platform: acc.platform
      };
    });

    console.log("Formatted connections:", JSON.stringify(connections, null, 2));

    res.json({
      success: true,
      data: {
        connections,
        accounts: userAccounts
      }
    });
  } catch (err) {
    console.error("getGetLateAccounts error:", err.response?.data || err.message);
    res.status(500).json({
      success: false,
      message: "Failed to fetch GetLate accounts",
      error: err.response?.data || err.message
    });
  }
};


// 🔥 NEW: Get user's posts from GetLate
exports.getGetLatePosts = async (req, res) => {
  try {
    const userId = req.user.id;
    const apiKey = process.env.GETLATE_API_KEY;
    const { status } = req.query; // 'published' or 'scheduled'

    if (!apiKey) {
      return res.status(500).json({
        success: false,
        message: "GetLate API key not configured"
      });
    }

    const user = await User.findByPk(userId);
    if (!user || !user.getlateProfileId) {
      return res.status(404).json({
        success: false,
        message: "User does not have a GetLate profile"
      });
    }

    console.log(`Fetching posts for user ${userId}, profile ID: ${user.getlateProfileId}, status: ${status || 'all'}`);

    // Get user's tracked post IDs from database
    const userPostIds = user.getlatePostIds || [];
    console.log(`User has ${userPostIds.length} tracked posts`);

    // If user has no tracked posts, return empty array
    if (userPostIds.length === 0) {
      return res.json({
        success: true,
        data: {
          posts: [],
          total: 0
        }
      });
    }

    try {
      // Fetch posts from GetLate API without profileId filter
      // GetLate API may return Forbidden if profileId is used as query param
      const params = {};
      if (status) {
        params.status = status;
      }

      const postsResponse = await axios.get(
        "https://getlate.dev/api/v1/posts",
        {
          headers: { Authorization: `Bearer ${apiKey}` },
          params
        }
      );

      console.log("GetLate posts response received");

      const allPosts = Array.isArray(postsResponse.data)
        ? postsResponse.data
        : (postsResponse.data.posts || postsResponse.data.data || []);

      console.log(`Total posts fetched from GetLate: ${allPosts.length}`);

      // Filter posts by user's tracked post IDs
      const userPosts = allPosts.filter(post => {
        const postId = post.id || post._id || post.postId;
        return userPostIds.includes(postId);
      });

      console.log(`Filtered posts for user: ${userPosts.length}`);

      // Return only posts that match this user's tracked IDs
      res.json({
        success: true,
        data: {
          posts: userPosts,
          total: userPosts.length
        }
      });
    } catch (apiErr) {
      // If GetLate API returns error, return empty posts instead of failing
      console.error("GetLate API error:", apiErr.response?.data || apiErr.message);

      // Return empty posts array instead of error
      res.json({
        success: true,
        data: {
          posts: [],
          total: 0
        }
      });
    }
  } catch (err) {
    console.error("getGetLatePosts error:", err.response?.data || err.message);
    res.status(500).json({
      success: false,
      message: "Failed to fetch GetLate posts",
      error: err.response?.data || err.message
    });
  }
};

// 🔥 NEW: Track a GetLate post ID for the current user
exports.trackGetLatePost = async (req, res) => {
  try {
    const userId = req.user.id;
    const { postId } = req.body;

    if (!postId) {
      return res.status(400).json({
        success: false,
        message: "Post ID is required"
      });
    }

    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    // Get current post IDs array
    const postIds = user.getlatePostIds || [];
    console.log(`Current tracked posts for user ${userId}:`, postIds);

    // Add new post ID if not already tracked
    if (!postIds.includes(postId)) {
      postIds.push(postId);
      console.log(`Adding post ${postId} to tracked posts. New array:`, postIds);

      user.set('getlatePostIds', postIds);
      user.changed('getlatePostIds', true); // Force Sequelize to detect JSON array change
      const updateResult = await user.save();
      console.log(`Database update result:`, updateResult.getlatePostIds);
      console.log(`✅ Tracked post ${postId} for user ${userId}`);
    } else {
      console.log(`Post ${postId} already tracked for user ${userId}`);
    }

    // Verify the update by fetching fresh data
    const updatedUser = await User.findByPk(userId);
    console.log(`Verification - User now has ${updatedUser.getlatePostIds?.length || 0} tracked posts:`, updatedUser.getlatePostIds);

    res.json({
      success: true,
      message: "Post tracked successfully",
      data: {
        postId,
        totalPosts: updatedUser.getlatePostIds?.length || 0
      }
    });
  } catch (err) {
    console.error("trackGetLatePost error:", err);
    res.status(500).json({
      success: false,
      message: "Failed to track post"
    });
  }
};


// controllers/PodcasterController.js
exports.getProfilePage = async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // ✅ REAL FOLLOWERS COUNT
    const followersCount = await Follower.count({
      where: {
        podcasterId: user.id,
      },
    });

    // ✅ REAL EPISODES COUNT
    const episodesCount = await Episode.count({
      include: [
        {
          model: Podcast,
          where: { userId: user.id },
        },
      ],
    });

    // ✅ REAL LIKES COUNT (Total likes for all podcasts of this user)
    const likesCount = await Like.count({
      include: [
        {
          model: Podcast,
          as: "Podcast",
          where: { userId: user.id },
        },
      ],
    });

    res.json({
      username: user.username,
      bio: user.bio,
      coverImage: getAbsoluteUrl(req, user.coverImage),
      logo: getAbsoluteUrl(req, user.logo),
      followersCount,
      episodesCount,
      likesCount,
      social: user.socialConnections || {},
      getlateProfileId: user.getlateProfileId,
    });
  } catch (err) {
    console.error("getProfilePage error:", err);
    res.status(500).json({ message: "Failed to load profile page" });
  }
};


exports.getPodcastWithEpisodes = async (req, res) => {
  const podcast = await Podcast.findByPk(req.params.id, {
    include: [{ model: Episode, as: "episodes" }],
  });

  if (!podcast) {
    return res.status(404).json({ message: "Podcast not found" });
  }

  res.json(podcast);
};


exports.getDashboardStats = async (req, res) => {
  try {
    const userId = req.user.id;

    const followersCount = await Follower.count({
      where: { podcasterId: userId },
    });

    const episodesCount = await Episode.count({
      include: [
        {
          model: Podcast,
          where: { userId },
        },
      ],
    });

    const likesCount = await Like.count({
      include: [
        {
          model: Podcast,
          as: "Podcast",
          where: { userId },
        },
      ],
    });

    const totalViews = await Episode.sum("views", {
      include: [
        {
          model: Podcast,
          where: { userId },
          attributes: [],
        },
      ],
    });

    const totalComments = await Comment.count({
      include: [
        {
          model: Episode,
          as: "Episode",
          required: true,
          include: [
            {
              model: Podcast,
              where: { userId },
              attributes: [],
            },
          ],
        },
      ],
    });

    res.json({
      followersCount,
      episodesCount,
      likesCount,
      totalViews: totalViews || 0,
      totalComments: totalComments || 0,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to load dashboard stats" });
  }
};

exports.getAllPodcasters = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    const { count, rows } = await User.findAndCountAll({
      where: { role: "Podcaster" },
      attributes: [
        "id",
        "username",
        "bio",
        "profileImage",
        "coverImage",
        "logo",
        "createdAt",
      ],
      include: [
        {
          model: Podcast,
          attributes: ["id"],
          required: false, // ✅ Show all podcasters, even those without podcasts
        },
      ],
      distinct: true,
      order: [["createdAt", "DESC"]],
      limit: limit,
      offset: offset,
    });

    const podcastersWithLikes = await Promise.all(
      rows.map(async (p) => {
        const likesCount = await Like.count({
          include: [{ model: Podcast, as: "Podcast", where: { userId: p.id } }],
        });
        const podData = p.toJSON();
        return {
          ...podData,
          profileImage: getAbsoluteUrl(req, podData.profileImage),
          coverImage: getAbsoluteUrl(req, podData.coverImage),
          logo: getAbsoluteUrl(req, podData.logo),
          likesCount,
        };
      })
    );

    res.json({
      success: true,
      podcasters: podcastersWithLikes,
      pagination: {
        totalItems: count,
        totalPages: Math.ceil(count / limit),
        currentPage: page,
      },
    });
  } catch (err) {
    console.error("getAllPodcasters error:", err);
    res.status(500).json({ message: "Failed to fetch podcasters" });
  }
};

exports.getPodcasterById = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findOne({
      where: { id, role: "Podcaster" },
      attributes: [
        "id",
        "username",
        "bio",
        "profileImage",
        "coverImage",
        "logo",
        "createdAt",
        // Add social links if available in schema
        // "instagram", "linkedin"
      ],
    });

    if (!user) {
      return res.status(404).json({ message: "Podcaster not found" });
    }

    // Get stats
    const followersCount = await Follower.count({
      where: { podcasterId: user.id },
    });

    const episodesCount = await Episode.count({
      include: [{
        model: Podcast,
        where: { userId: user.id },
      }],
    });

    const likesCount = await Like.count({
      include: [{
        model: Podcast,
        as: "Podcast",
        where: { userId: user.id },
      }],
    });

    const podData = user.toJSON();
    res.json({
      success: true,
      podcaster: {
        ...podData,
        profileImage: getAbsoluteUrl(req, podData.profileImage),
        coverImage: getAbsoluteUrl(req, podData.coverImage),
        logo: getAbsoluteUrl(req, podData.logo),
        followersCount,
        episodesCount,
        likesCount,
      },
    });
  } catch (err) {
    console.error("getPodcasterById error:", err);
    res.status(500).json({ message: "Failed to fetch podcaster profile" });
  }
};

exports.getPodcasterPodcasts = async (req, res) => {
  try {
    const { id } = req.params;

    const podcasts = await Podcast.findAll({
      where: { userId: id },
      include: [
        {
          model: Episode,
          attributes: ["id"], // optimize, just need count usually or minimal info
        },
        {
          model: User,
          attributes: ["id", "username", "profileImage"], // Add podcaster info
        },
      ],
      order: [["createdAt", "DESC"]],
    });

    // Add likesCount to each podcast
    const podcastsWithLikes = await Promise.all(
      podcasts.map(async (p) => {
        const count = await Like.count({ where: { podcastId: p.id } });
        return {
          ...p.toJSON(),
          likesCount: count,
        };
      })
    );

    res.json({
      success: true,
      podcasts: podcastsWithLikes,
    });
  } catch (err) {
    console.error("getPodcasterPodcasts error:", err);
    res.status(500).json({ message: "Failed to fetch podcaster podcasts" });
  }
};

exports.getMyPodcasts = async (req, res) => {
  try {
    const userId = req.user.id;

    const podcasts = await Podcast.findAll({
      where: { userId },
      include: [
        {
          model: Episode,
          as: "Episodes",
        },
      ],
      order: [["createdAt", "DESC"]],
    });

    // Add likes count and episode count to each podcast
    const podcastsWithMetadata = await Promise.all(
      podcasts.map(async (podcast) => {
        const likesCount = await Like.count({ where: { podcastId: podcast.id } });
        const podcastData = podcast.toJSON();

        // Sum views from all episodes
        const totalViews = podcastData.Episodes
          ? podcastData.Episodes.reduce((sum, ep) => sum + (ep.views || 0), 0)
          : 0;

        return {
          ...podcastData,
          coverImage: getAbsoluteUrl(req, podcastData.coverImage),
          episodeCount: podcastData.Episodes ? podcastData.Episodes.length : 0,
          likesCount,
          totalViews,
        };
      })
    );

    res.json({
      success: true,
      podcasts: podcastsWithMetadata,
      total: podcastsWithMetadata.length,
    });
  } catch (err) {
    console.error("getMyPodcasts error:", err);
    res.status(500).json({ message: "Failed to fetch my podcasts" });
  }
};

exports.getMyPodcastsCategorized = async (req, res) => {
  try {
    const userId = req.user.id;
    const now = new Date();

    const podcasts = await Podcast.findAll({
      where: { userId },
      include: [
        {
          model: Episode,
          as: "Episodes",
        },
      ],
    });

    // Fetch likes for each podcast for metadata
    const podcastLikesMap = {};
    await Promise.all(
      podcasts.map(async (p) => {
        const count = await Like.count({ where: { podcastId: p.id } });
        podcastLikesMap[p.id] = count;
      })
    );

    let allEpisodes = [];
    podcasts.forEach((podcast) => {
      if (podcast.Episodes) {
        // Add podcast info to each episode for the UI
        const episodesWithPodcast = podcast.Episodes.map((ep) => ({
          ...ep.toJSON(),
          podcastTitle: podcast.title,
          podcastCover: podcast.coverImage,
          podcastLikesCount: podcastLikesMap[podcast.id],
        }));
        allEpisodes = allEpisodes.concat(episodesWithPodcast);
      }
    });

    // Categorize
    const scheduled = allEpisodes
      .filter((ep) => ep.pubDate && new Date(ep.pubDate) > now)
      .sort((a, b) => new Date(a.pubDate) - new Date(b.pubDate));

    const previous = allEpisodes
      .filter((ep) => !ep.pubDate || new Date(ep.pubDate) <= now)
      .sort((a, b) => new Date(b.pubDate) - new Date(a.pubDate));

    // Upcoming is the next scheduled one (earliest in the future)
    const upcoming = scheduled.length > 0 ? scheduled[0] : null;

    res.json({
      success: true,
      data: {
        upcoming,
        scheduled,
        previous,
      },
    });
  } catch (err) {
    console.error("getMyPodcastsCategorized error:", err);
    res.status(500).json({ message: "Failed to fetch categorized podcasts" });
  }
};

exports.trackEpisodeView = async (req, res) => {
  try {
    const { id } = req.params;
    const episode = await Episode.findByPk(id);

    if (!episode) {
      // For external episodes (trending, etc.), we just return success since we can't track views locally yet
      return res.json({
        success: true,
        message: "External episode playback recognized",
      });
    }

    await episode.increment("views", { by: 1 });

    res.json({
      success: true,
      message: "View tracked successfully",
    });
  } catch (err) {
    console.error("trackEpisodeView error:", err);
    res.status(500).json({ message: "Failed to track view" });
  }
};
