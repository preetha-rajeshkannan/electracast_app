const express = require("express");
const router = express.Router();
const {
    updateProfile,
    updateTheme,
    getProfile,
    updateMetadata,
    getAllPodcasters,
    getDashboardStats,
    getPodcasterById,
    getProfilePage,
    getPodcasterPodcasts,
    getMyPodcasts,
    getMyPodcastsCategorized,
    updateCoverImage,
    updateLogoImage,
    updateProfileImage,
    updateSocialConnections,
    createGetLateProfile,
    getGetLateProfile,
    getGetLateAccounts,
    getGetLatePosts,
    trackGetLatePost,
    disconnectSocialAccount,
    trackEpisodeView,
} = require("../controllers/PodcasterController");
const auth = require("../middlewares/auth.middleware");
const upload = require("../utils/upload");

// Public routes
router.get("/all", getAllPodcasters);
router.get("/", getAllPodcasters); // Support /api/podcasters directly
// Protected routes (Specific paths first)
router.put("/profile", auth, updateProfile);
router.get("/profile", auth, getProfile);
router.put("/theme", auth, updateTheme);
router.put("/metadata", auth, updateMetadata);
router.get("/profile-page", auth, getProfilePage);
router.get("/dashboard-stats", auth, getDashboardStats);
router.get("/my-podcasts/categorized", auth, getMyPodcastsCategorized);
router.get("/my-podcasts", auth, getMyPodcasts);
router.post("/upload-cover", auth, upload.single("image"), updateCoverImage);
router.post("/upload-logo", auth, upload.single("image"), updateLogoImage);
router.post("/upload-profile", auth, upload.single("image"), updateProfileImage);
router.put("/social-connections", auth, updateSocialConnections);
router.post("/create-getlate-profile", auth, createGetLateProfile);

// 🔥 NEW: GetLate Integration Routes
router.get("/getlate-profile", auth, getGetLateProfile);
router.get("/getlate-accounts", auth, getGetLateAccounts);
router.get("/getlate-posts", auth, getGetLatePosts);
router.post("/track-getlate-post", auth, trackGetLatePost);
router.post("/disconnect-social", auth, disconnectSocialAccount);
router.post("/episode/:id/view", trackEpisodeView); // Public route for tracking views

// Generic / Dynamic routes (Must be last)
router.get("/:id", getPodcasterById);
router.get("/:id/podcasts", getPodcasterPodcasts);



module.exports = router;
