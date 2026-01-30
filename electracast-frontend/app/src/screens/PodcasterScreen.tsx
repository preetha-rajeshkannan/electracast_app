import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useState } from "react";
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { RootStackParamList } from "../../App";
import BottomNavbarPodcaster from "../../components/ui/BottomNavbarPodcaster";
import { API_BASE_URL } from "../config/api";
import { useAudioPlayer } from "../context/AudioPlayerContext";

type Props = NativeStackScreenProps<
  RootStackParamList,
  "PodcasterHome"
>;

export default function PodcasterHomeScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [name, setName] = useState<string>("");
  const [followersCount, setFollowersCount] = useState<number>(0);
  const [episodesCount, setEpisodesCount] = useState<number>(0);
  const [likesCount, setLikesCount] = useState<number>(0);
  const [totalViews, setTotalViews] = useState<number>(0);
  const [totalComments, setTotalComments] = useState<number>(0);
  const [latestComments, setLatestComments] = useState<any[]>([]);
  const [podcasts, setPodcasts] = useState<any[]>([]);
  const { likedPodcastIds, toggleLike, likesVersion } = useAudioPlayer();


  useEffect(() => {
    const loadUser = async () => {
      const storedUser = await AsyncStorage.getItem("user");
      if (storedUser) {
        const user = JSON.parse(storedUser);
        setName(user.name);
      }
    };

    const loadStats = async () => {
      const token = await AsyncStorage.getItem("token");
      const storedUser = await AsyncStorage.getItem("user");
      const user = storedUser ? JSON.parse(storedUser) : null;
      const uId = user?.podcasterId || user?.id;

      if (!uId) return;

      try {
        const statsRes = await fetch(
          `${API_BASE_URL}/api/podcaster/dashboard-stats`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        const statsData = await statsRes.json();
        setFollowersCount(statsData.followersCount || 0);
        setEpisodesCount(statsData.episodesCount || 0);
        setLikesCount(statsData.likesCount || 0);
        setTotalViews(statsData.totalViews || 0);
        setTotalComments(statsData.totalComments || 0);

        // Fetch actual podcasts
        const podcastsRes = await fetch(
          `${API_BASE_URL}/api/podcaster/${uId}/podcasts`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        const podcastsData = await podcastsRes.json();
        setPodcasts(Array.isArray(podcastsData.podcasts) ? podcastsData.podcasts : []);

        // Fetch latest comments
        const commentsRes = await fetch(
          `${API_BASE_URL}/api/comments/podcaster/latest`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        const commentsData = await commentsRes.json();
        if (commentsData.success) {
          setLatestComments(commentsData.data || []);
        }
      } catch (err) {
        console.error("Dashboard load failed", err);
      }
    };

    loadUser();
    loadStats();
  }, [likesVersion]);

  const handleToggleLike = async (pId: number) => {
    try {
      const isCurrentlyLiked = likedPodcastIds.includes(pId);

      // Optimistically update podcasts list
      setPodcasts(prev => prev.map(p => {
        if ((p.podcastId || p.id) === pId) {
          return {
            ...p,
            likesCount: (p.likesCount || 0) + (isCurrentlyLiked ? -1 : 1)
          };
        }
        return p;
      }));

      // Optimistically update total likes
      setLikesCount(prev => prev + (isCurrentlyLiked ? -1 : 1));

      await toggleLike(pId);
    } catch (err) {
      console.error("Dashboard toggle like failed", err);
    }
  };

  const StatBox = ({ label, value }: any) => (
    <View style={styles.statBox}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );




  return (
    <View style={styles.screen}>
      <LinearGradient
        colors={["#0f0f0f", "#1a1a1a", "#2a2a00"]}
        style={styles.container}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 120 }}
        >
          {/* HEADER */}
          <View style={[styles.header, { marginTop: insets.top + 10 }]}>
            <Text style={styles.headerTitle}>Home</Text>
            <Ionicons name="analytics-outline" size={20} color="#fff" />
          </View>

          {/* WELCOME */}
          <Text style={styles.welcome}>
            Welcome Back, {name || "-"}!
          </Text>
          <Text style={styles.subtitle}>
            Here’s What’s Happening With Your Podcasts
          </Text>

          {/* STATS */}
          <View style={styles.statsGrid}>
            <StatBox
              icon="people"
              label="Total Followers"
              value={followersCount.toLocaleString()}
            />
            <StatBox
              icon="heart"
              label="Total Likes"
              value={likesCount.toLocaleString()}
              highlight
            />
            <StatBox
              icon="play-circle"
              label="Episode Views"
              value={totalViews.toLocaleString()}
            />
            <StatBox
              icon="chatbubble-ellipses"
              label="Comments"
              value={totalComments.toLocaleString()}
            />
          </View>

          {/* YOUR PODCASTS */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Your Content</Text>
            <TouchableOpacity
              onPress={() => navigation.navigate("UserInformation")}
              accessibilityLabel="View content details"
              accessibilityRole="button"
            >
              <Text style={styles.seeMoreText}>Details ›</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.podcastsContainer}>
            {podcasts.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Ionicons name="mic-off-outline" size={48} color="#444" />
                <Text style={styles.emptyText}>No podcasts published yet</Text>
              </View>
            ) : (
              <>
                {podcasts.slice(0, 2).map((p) => (
                  <EpisodeRow
                    key={p.podcastId || p.id}
                    title={p.title || p.name}
                    likes={p.likesCount || 0}
                    isLiked={likedPodcastIds.includes(p.podcastId || p.id)}
                    onToggleLike={() => handleToggleLike(p.podcastId || p.id)}
                    description={p.description || "No description"}
                  />
                ))}
                {podcasts.length > 2 && (
                  <TouchableOpacity
                    style={{ alignItems: 'center', marginTop: 10 }}
                    onPress={() => navigation.navigate("UserInformation")}
                    accessibilityLabel={`View all ${podcasts.length} items`}
                    accessibilityRole="button"
                  >
                    <Text style={{ color: '#E6F14A', fontSize: 13, fontWeight: '700' }}>View all {podcasts.length} items ›</Text>
                  </TouchableOpacity>
                )}
              </>
            )}
          </View>

          {/* COMMENTS */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Latest Comments</Text>
          </View>
          <View style={styles.commentsContainerUnified}>
            <ScrollView
              nestedScrollEnabled={true}
              showsVerticalScrollIndicator={true}
              indicatorStyle="white"
            >
              {latestComments.length === 0 ? (
                <View style={[styles.episodeCard, { justifyContent: 'center', alignItems: 'center', paddingVertical: 30, borderWidth: 0, backgroundColor: 'transparent' }]}>
                  <Ionicons name="chatbubbles-outline" size={32} color="#333" />
                  <Text style={[styles.episodeDescription, { marginTop: 8 }]}>No comments yet</Text>
                </View>
              ) : (
                <>
                  {latestComments.map((comment, idx) => (
                    <View key={comment.id || idx} style={[styles.episodeCard, { flexDirection: 'column', alignItems: 'flex-start', marginBottom: 10, borderBottomWidth: 1, borderColor: 'rgba(255,255,255,0.05)', backgroundColor: 'transparent', borderWidth: 0, borderRadius: 0 }]}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8, width: '100%' }}>
                        <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: '#333', marginRight: 10, overflow: 'hidden' }}>
                          {comment.User?.profileImage ? (
                            <Image source={{ uri: `${API_BASE_URL}${comment.User.profileImage}` }} style={{ width: '100%', height: '100%' }} />
                          ) : (
                            <Ionicons name="person" size={20} color="#666" style={{ alignSelf: 'center', marginTop: 4 }} />
                          )}
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={{ color: '#fff', fontSize: 13, fontWeight: '700' }}>{comment.User?.username || "Anonymous"}</Text>
                          <Text style={{ color: '#E6F14A', fontSize: 10, fontWeight: '600' }}>on {comment.Episode?.title || "Episode"}</Text>
                        </View>
                        <Text style={{ color: '#666', fontSize: 10 }}>{new Date(comment.createdAt).toLocaleDateString()}</Text>
                      </View>
                      <Text style={{ color: '#ccc', fontSize: 12, lineHeight: 17 }}>{comment.content}</Text>
                    </View>
                  ))}
                  {latestComments.length >= 3 && (
                    <View style={{ alignItems: 'center', paddingVertical: 10 }}>
                      <Ionicons name="chevron-down" size={16} color="rgba(230, 241, 74, 0.4)" />
                    </View>
                  )}
                </>
              )}
            </ScrollView>
            {latestComments.length >= 3 && (
              <LinearGradient
                colors={['transparent', 'rgba(0,0,0,0.8)']}
                style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 40, borderBottomLeftRadius: 20, borderBottomRightRadius: 20 }}
                pointerEvents="none"
              />
            )}
          </View>

          {/* ACTIONS */}
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={styles.newPostBtn}
              onPress={() => navigation.navigate("CreatePost")}
              activeOpacity={0.8}
              accessibilityLabel="Create new post"
              accessibilityRole="button"
            >
              <Ionicons name="add-circle-outline" size={20} color="#000" style={{ marginRight: 8 }} />
              <Text style={styles.newPostText}>New Post</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.userInfoBtn}
              onPress={() => navigation.navigate("UserInformation")}
              activeOpacity={0.8}
              accessibilityLabel="View profile information"
              accessibilityRole="button"
            >
              <Ionicons name="person-outline" size={20} color="#fff" style={{ marginRight: 8 }} />
              <Text style={[styles.newPostText, { color: '#fff' }]}>Profile info</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>



      </LinearGradient>
      <BottomNavbarPodcaster
        activeTab="Home"
        onTabPress={(tab) => {
          if (tab === "Home") return;
          if (tab === "Create") (navigation as any).navigate("Create");
          if (tab === "Chat") (navigation as any).navigate("Conversations");
          if (tab === "User") (navigation as any).navigate("PodcasterProfile");
        }}
      />
    </View>
  );
}

/* ---------------- COMPONENTS ---------------- */

const StatBox = ({ label, value, icon, highlight }: any) => (
  <View style={[styles.statBox, highlight && styles.statBoxHighlight]}>
    <View style={styles.statHeader}>
      <Ionicons name={icon} size={16} color={highlight ? "#E6F14A" : "#888"} />
      <Text style={[styles.statLabel, highlight && { color: "#E6F14A" }]}>{label}</Text>
    </View>
    <Text style={[styles.statValue, highlight && { color: "#fff" }]}>{value || "0"}</Text>
  </View>
);

const EpisodeRow = ({ title, likes, isLiked, onToggleLike, description }: any) => (
  <View style={styles.episodeCard}>
    <View style={styles.episodeInfo}>
      <Text style={styles.episodeTitle} numberOfLines={1}>{title}</Text>
      <Text style={styles.episodeDescription} numberOfLines={1}>{description}</Text>
    </View>

    <View style={styles.episodeActions}>
      <TouchableOpacity
        onPress={onToggleLike}
        activeOpacity={0.7}
        style={[styles.likeButton, isLiked && styles.likeButtonActive]}
        accessibilityLabel={isLiked ? `Unlike, ${likes} likes` : `Like, ${likes} likes`}
        accessibilityRole="button"
      >
        <Ionicons
          name={isLiked ? "heart" : "heart-outline"}
          size={16}
          color={isLiked ? "#fff" : "#ff4444"}
          style={{ marginRight: 6 }}
        />
        <Text style={[styles.likesText, isLiked && { color: "#fff" }]}>{likes}</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.moreOptions}
        accessibilityLabel="More options"
        accessibilityRole="button"
      >
        <Ionicons name="ellipsis-vertical" size={18} color="#666" />
      </TouchableOpacity>
    </View>
  </View>
);

/* ---------------- STYLES ---------------- */

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#000" },
  container: { flex: 1 },

  header: {
    paddingHorizontal: 20,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  headerTitle: {
    color: "#fff",
    fontSize: 24,
    fontWeight: "900",
    letterSpacing: -1,
  },

  welcome: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "800",
    paddingHorizontal: 20,
    marginTop: 10,
  },
  subtitle: {
    color: "#888",
    fontSize: 14,
    fontWeight: "600",
    paddingHorizontal: 20,
    marginBottom: 30,
    marginTop: 4,
  },

  /* STATS */
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    paddingHorizontal: 20,
  },
  statBox: {
    width: "48%",
    backgroundColor: "rgba(255,255,255,0.03)",
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
  },
  statBoxHighlight: {
    borderColor: "rgba(230, 241, 74, 0.2)",
    backgroundColor: "rgba(230, 241, 74, 0.05)",
  },
  statHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  statLabel: {
    color: "#888",
    fontSize: 12,
    fontWeight: "800",
    marginLeft: 8,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  statValue: {
    color: "#fff",
    fontWeight: "900",
    fontSize: 28,
    letterSpacing: -1,
  },

  /* SECTION */
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    marginTop: 20,
    marginBottom: 16,
  },
  sectionTitle: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "900",
  },
  seeMoreText: {
    color: "#E6F14A",
    fontSize: 14,
    fontWeight: "700",
  },

  podcastsContainer: {
    paddingHorizontal: 20,
  },
  episodeCard: {
    backgroundColor: "rgba(255,255,255,0.04)",
    borderRadius: 20,
    padding: 18,
    marginBottom: 14,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",

  },
  episodeInfo: {
    flex: 1,
    marginRight: 12,
  },
  episodeTitle: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "800",
    marginBottom: 2,
  },
  episodeDescription: {
    color: "#666",
    fontSize: 13,
    fontWeight: "500",

  },
  episodeActions: {
    flexDirection: "row",
    alignItems: "center",
  },
  likeButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.3)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
  },
  likeButtonActive: {
    backgroundColor: "#ff4444",
    borderColor: "#ff4444",
  },
  likesText: {
    color: "#ff4444",
    fontSize: 14,
    fontWeight: "800",
  },
  moreOptions: {
    marginLeft: 10,
    padding: 4,
  },

  /* ACTIONS */
  actionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    marginTop: 20,
    marginBottom: 40,
  },
  newPostBtn: {
    flex: 1,
    flexDirection: "row",
    height: 54,
    borderRadius: 27,
    backgroundColor: "#E6F14A",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
    shadowColor: "#E6F14A",
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 5,
  },
  newPostText: {
    color: "#000",
    fontWeight: "900",
    fontSize: 15,
  },
  userInfoBtn: {
    flex: 1,
    flexDirection: "row",
    height: 54,
    borderRadius: 27,
    backgroundColor: "rgba(255,255,255,0.08)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },

  emptyContainer: {
    alignItems: "center",
    paddingVertical: 40,
  },
  emptyText: {
    color: "#444",
    marginTop: 12,
    fontWeight: "600",
  },
  commentsContainerUnified: {
    marginHorizontal: 15,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
    padding: 10,
    height: 300,
    overflow: 'hidden',
  },
});
