const User = require("./User");
const Podcast = require("./Podcast");
const Episode = require("./Episode");
const Follower = require("./follower");
const Conversation = require("./Conversation");
const Message = require("./Message");
const Like = require("./Like");
const Community = require("./Community");
const CommunityMember = require("./CommunityMember");
const CommunityMessage = require("./CommunityMessage");
const Comment = require("./Comment");
const EpisodeLike = require("./EpisodeLike");
const Bookmark = require("./Bookmark");
const Notification = require("./Notification");


/**
 * USER ↔ PODCAST
 * One user (podcaster) can have many podcasts
 */
User.hasMany(Podcast, { foreignKey: "userId" });
Podcast.belongsTo(User, { foreignKey: "userId" });

// 🔥 Likes system
User.hasMany(Like, { foreignKey: "userId", as: "Likes" });
Like.belongsTo(User, { foreignKey: "userId", as: "User" });

Podcast.hasMany(Like, { foreignKey: "podcastId", as: "Likes" });
Like.belongsTo(Podcast, { foreignKey: "podcastId", as: "Podcast" });

// Many-to-Many association for convenience
User.belongsToMany(Podcast, { through: Like, as: "LikedPodcasts", foreignKey: "userId" });
Podcast.belongsToMany(User, { through: Like, as: "LikedBy", foreignKey: "podcastId" });

// 🔥 Followers system
User.hasMany(Follower, {
  foreignKey: "podcasterId",
  as: "Followers",
});

Follower.belongsTo(User, {
  foreignKey: "podcasterId",
  as: "Podcaster", // ✅ THIS IS THE KEY
});


// 🔥 Listener side of followers
User.hasMany(Follower, {
  foreignKey: "followerId",
  as: "Following",
});

Follower.belongsTo(User, {
  foreignKey: "followerId",
  as: "FollowerUser",
});


Conversation.belongsTo(User, { foreignKey: "podcasterId", as: "Podcaster" });
Conversation.belongsTo(User, { foreignKey: "listenerId", as: "Listener" });
User.hasMany(Conversation, { foreignKey: "podcasterId", as: "PodcasterConversations" });
User.hasMany(Conversation, { foreignKey: "listenerId", as: "ListenerConversations" });

Conversation.hasMany(Message, { foreignKey: "conversationId" });
Message.belongsTo(Conversation, { foreignKey: "conversationId" });

/**
 * PODCAST ↔ EPISODE
 * One podcast can have many episodes
 */
Podcast.hasMany(Episode, { foreignKey: "podcastId" });
Episode.belongsTo(Podcast, { foreignKey: "podcastId" });

// 🔥 Community system
User.hasMany(Community, { foreignKey: "creatorId", as: "CreatedCommunities" });
Community.belongsTo(User, { foreignKey: "creatorId", as: "Creator" });

Community.belongsToMany(User, { through: CommunityMember, as: "Members", foreignKey: "communityId" });
User.belongsToMany(Community, { through: CommunityMember, as: "JoinedCommunities", foreignKey: "userId" });

Community.hasMany(CommunityMessage, { foreignKey: "communityId", as: "Messages" });
CommunityMessage.belongsTo(Community, { foreignKey: "communityId" });

CommunityMessage.belongsTo(User, { foreignKey: "senderId", as: "Sender" });
User.hasMany(CommunityMessage, { foreignKey: "senderId" });

User.hasMany(Comment, { foreignKey: "userId" });
Comment.belongsTo(User, { foreignKey: "userId", as: "User" });

Episode.hasMany(Comment, { foreignKey: "episodeId", as: "Comments" });
Comment.belongsTo(Episode, { foreignKey: "episodeId", as: "Episode" });

// 🔥 Episode Likes & Bookmarks
User.hasMany(EpisodeLike, { foreignKey: "userId", as: "EpisodeLikes" });
EpisodeLike.belongsTo(User, { foreignKey: "userId", as: "User" });

Episode.hasMany(EpisodeLike, { foreignKey: "episodeId", as: "Likes" });
EpisodeLike.belongsTo(Episode, { foreignKey: "episodeId", as: "Episode" });

User.hasMany(Bookmark, { foreignKey: "userId", as: "Bookmarks" });
Bookmark.belongsTo(User, { foreignKey: "userId", as: "User" });

Episode.hasMany(Bookmark, { foreignKey: "episodeId", as: "Bookmarks" });
Bookmark.belongsTo(Episode, { foreignKey: "episodeId", as: "Episode" });

// 🔔 Notification system
User.hasMany(Notification, { foreignKey: "userId", as: "Notifications" });
Notification.belongsTo(User, { foreignKey: "userId", as: "User" });

module.exports = { User, Podcast, Episode, Follower, Conversation, Message, Like, Community, CommunityMember, CommunityMessage, Comment, EpisodeLike, Bookmark, Notification };

