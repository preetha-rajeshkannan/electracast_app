const express = require("express");
const router = express.Router();
const followController = require("../controllers/followController");
const auth = require("../middlewares/auth.middleware");

router.post("/follow", auth, followController.followPodcaster);
router.delete("/unfollow", auth, followController.unfollowPodcaster);
router.get("/follow-status", auth, followController.checkFollowStatus);
router.get(
  "/followed-podcasters",
  auth,
  followController.getFollowedPodcasters
);

router.get("/followers", auth, followController.getMyFollowers);

module.exports = router;
