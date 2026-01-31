import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import axios from "axios";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  GestureResponderEvent,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Toast from 'react-native-toast-message';
import { RootStackParamList } from "../../App";
import BottomNavbar from "../../components/ui/BottomNavbar";
import { useAudioPlayer } from "../../src/context/AudioPlayerContext";
import { API_BASE_URL } from "../config/api";


const { width } = Dimensions.get("window");

type Props = NativeStackScreenProps<RootStackParamList, "NowPlaying">;

/* -------- helper -------- */
const formatTime = (seconds = 0) => {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
};

/* -------- fake waveform -------- */
const WAVEFORM = Array.from({ length: 45 }, () =>
  Math.floor(Math.random() * 40) + 10
);

const NowPlayingScreen = ({ navigation }: Props) => {
  const {
    currentTrack,
    isPlaying,
    togglePlay,
    playNext,
    playPrevious,
    position,
    duration,
    likedPodcastIds,
    likedEpisodeIds,
    bookmarkedEpisodeIds,
    toggleLike,
    toggleEpisodeLike,
    toggleBookmark,
    seekTo,
  } = useAudioPlayer();

  const [activeTab, setActiveTab] = React.useState<
    "Home" | "Search" | "Chat" | "Library"
  >("Home");
  const [showComments, setShowComments] = React.useState(false);
  const [comments, setComments] = React.useState<any[]>([]);
  const [newComment, setNewComment] = React.useState("");
  const [commentsLoading, setCommentsLoading] = React.useState(false);
  const trackedId = React.useRef<number | null>(null);

  React.useEffect(() => {
    if (currentTrack?.id && currentTrack.id !== trackedId.current) {
      trackView(currentTrack.id);
      trackedId.current = currentTrack.id;
    }
  }, [currentTrack?.id]);

  const trackView = async (episodeId: number) => {
    try {
      await axios.post(`${API_BASE_URL}/api/podcaster/episode/${episodeId}/view`);
      console.log("View tracked for episode:", episodeId);
    } catch (err) {
      console.error("Failed to track view:", err);
    }
  };

  const fetchComments = async () => {
    if (!currentTrack?.id) return;
    setCommentsLoading(true);
    try {
      const res = await axios.get(`${API_BASE_URL}/api/comments/episode/${currentTrack.id}`);
      if (res.data.success) {
        setComments(res.data.data);
      }
    } catch (err) {
      console.error("Failed to fetch comments", err);
    } finally {
      setCommentsLoading(false);
    }
  };

  const handlePostComment = async () => {
    if (!newComment.trim() || !currentTrack?.id) return;
    try {
      const token = await AsyncStorage.getItem("token");
      const res = await axios.post(
        `${API_BASE_URL}/api/comments`,
        { content: newComment, episodeId: currentTrack.id },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data.success) {
        setComments([res.data.data, ...comments]);
        setNewComment("");
      }
    } catch (err) {
      console.error("Failed to post comment", err);
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Failed to post comment. Please login first.'
      });
    }
  };

  const handleShare = async () => {
    if (!currentTrack) return;
    try {
      const appListenLink = `https://electracast.app/listen?episodeId=${currentTrack.id}`;
      const shareMessage = `Listening to "${currentTrack.title}" on ${currentTrack.podcastName || 'Electracast'}.\n\nListen here: ${appListenLink}`;

      const result = await Share.share({
        message: shareMessage,
        url: appListenLink, // Primary for iOS
        title: currentTrack.title,
      });

      if (result.action === Share.sharedAction) {
        if (result.activityType) {
          // shared with activity type of result.activityType
        } else {
          // shared
        }
      } else if (result.action === Share.dismissedAction) {
        // dismissed
      }
    } catch (error: any) {
      Toast.show({
        type: 'error',
        text1: 'Share Error',
        text2: error.message
      });
    }
  };

  React.useEffect(() => {
    if (showComments) {
      fetchComments();
    }
  }, [showComments, currentTrack?.id]);

  const progress = duration > 0 ? position / duration : 0;
  const activeIndex = Math.floor(progress * WAVEFORM.length);

  if (!currentTrack) {
    return (
      <View style={styles.fallback}>
        <Text style={styles.fallbackText}>Nothing is playing</Text>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          accessibilityLabel="Go back"
          accessibilityRole="button"
        >
          <Text style={styles.fallbackBtn}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <>
      <LinearGradient colors={["#0f0f0f", "#2b2b00"]} style={styles.container}>
        {/* HEADER */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            accessibilityLabel="Go back"
            accessibilityRole="button"
          >
            <Ionicons name="chevron-back" size={28} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Now Playing</Text>
          <View />
        </View>

        {/* COVER */}
        <Image source={{ uri: currentTrack.image }} style={styles.cover} />

        {/* TITLE */}
        <Text style={styles.title}>{currentTrack.title}</Text>
        <Text style={styles.subtitle}>{currentTrack.podcastName}</Text>

        {/* WAVEFORM PROGRESS - Tappable for seeking */}
        <TouchableOpacity
          style={styles.waveformContainer}
          activeOpacity={0.8}
          onPress={(event: GestureResponderEvent) => {
            const { locationX } = event.nativeEvent;
            const containerWidth = width - 40; // paddingHorizontal: 20 on each side
            const seekPosition = (locationX / containerWidth) * duration;
            seekTo(Math.max(0, Math.min(seekPosition, duration)));
          }}
        >
          {WAVEFORM.map((height, index) => (
            <View
              key={index}
              style={[
                styles.waveBar,
                {
                  height,
                  backgroundColor:
                    index <= activeIndex
                      ? "#fff"
                      : "rgba(255,255,255,0.3)",
                },
              ]}
            />
          ))}
        </TouchableOpacity>

        {/* TIME BELOW */}
        <View style={styles.waveTimeRow}>
          <Text style={styles.waveTime}>{formatTime(position)}</Text>
          <Text style={styles.waveTime}>{formatTime(duration)}</Text>
        </View>

        {/* FIXED PLAYER CONTROLS */}
        <View style={styles.fixedControls}>
          <View style={styles.controlRow}>
            <TouchableOpacity
              onPress={() => currentTrack.id && toggleEpisodeLike(currentTrack.id)}
              accessibilityLabel={currentTrack.id && likedEpisodeIds.includes(currentTrack.id) ? "Unlike episode" : "Like episode"}
              accessibilityRole="button"
            >
              <Ionicons
                name={currentTrack.id && likedEpisodeIds.includes(currentTrack.id) ? "heart" : "heart-outline"}
                size={22}
                color={currentTrack.id && likedEpisodeIds.includes(currentTrack.id) ? "#ff4444" : "#fff"}
              />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={playPrevious}
              accessibilityLabel="Previous track"
              accessibilityRole="button"
            >
              <Ionicons name="play-skip-back" size={26} color="#fff" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.playBtn}
              onPress={togglePlay}
              disabled={duration <= 1}
              accessibilityLabel={isPlaying ? "Pause" : "Play"}
              accessibilityRole="button"
            >
              {duration <= 1 ? (
                <ActivityIndicator size="small" color="#000" />
              ) : (
                <Ionicons
                  name={isPlaying ? "pause" : "play"}
                  size={28}
                  color="#000"
                />
              )}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={playNext}
              accessibilityLabel="Next track"
              accessibilityRole="button"
            >
              <Ionicons name="play-skip-forward" size={26} color="#fff" />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => currentTrack.id && toggleBookmark(currentTrack.id)}
              accessibilityLabel={currentTrack.id && bookmarkedEpisodeIds.includes(currentTrack.id) ? "Remove bookmark" : "Bookmark episode"}
              accessibilityRole="button"
            >
              <Ionicons
                name={currentTrack.id && bookmarkedEpisodeIds.includes(currentTrack.id) ? "bookmark" : "bookmark-outline"}
                size={22}
                color={currentTrack.id && bookmarkedEpisodeIds.includes(currentTrack.id) ? "#E6F14A" : "#fff"}
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* SOCIAL ROW */}
        <View style={styles.fixed}>
          <View style={styles.socialRow}>
            <TouchableOpacity
              onPress={handleShare}
              accessibilityLabel="Share episode"
              accessibilityRole="button"
            >
              <Ionicons name="share-social-outline" size={20} color="#fff" />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setShowComments(true)}
              accessibilityLabel="View comments"
              accessibilityRole="button"
            >
              <Ionicons name="chatbubble-outline" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>
      </LinearGradient>

      <BottomNavbar
        activeTab={activeTab}
        onTabPress={(tab) => {
          setActiveTab(tab as any);
          if (tab === "Home") (navigation as any).navigate("ListenerHome", { openSearch: false });
          if (tab === "Search") (navigation as any).navigate("ListenerHome", { openSearch: true });
          if (tab === "Chat") (navigation as any).navigate("Conversations");
          if (tab === "Library") (navigation as any).navigate("Library");
        }}
      />

      <Modal
        visible={showComments}
        transparent
        animationType="slide"
        onRequestClose={() => setShowComments(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalDismiss}
            activeOpacity={1}
            onPress={() => setShowComments(false)}
          />
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={styles.commentSheet}
          >
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Comments ({comments.length})</Text>
              <TouchableOpacity onPress={() => setShowComments(false)}>
                <Ionicons name="close" size={24} color="#fff" />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.commentsList}
              showsVerticalScrollIndicator={false}
            >
              {commentsLoading ? (
                <ActivityIndicator color="#E6F14A" style={{ marginTop: 20 }} />
              ) : comments.length === 0 ? (
                <Text style={styles.noComments}>No comments yet. Be the first!</Text>
              ) : (
                comments.map((item, idx) => (
                  <View key={item.id || idx} style={styles.commentItem}>
                    <View style={styles.commentUserRow}>
                      <View style={styles.commentAvatar}>
                        {item.User?.profileImage ? (
                          <Image
                            source={{ uri: `${API_BASE_URL}${item.User.profileImage}` }}
                            style={{ width: '100%', height: '100%' }}
                          />
                        ) : (
                          <Ionicons name="person" size={20} color="#666" />
                        )}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.commentUsername}>{item.User?.username || "Anonymous"}</Text>
                        <Text style={styles.commentDate}>{new Date(item.createdAt).toLocaleDateString()}</Text>
                      </View>
                      <View style={styles.commentLikes}>
                        <Ionicons name="heart-outline" size={12} color="#ff4444" />
                        <Text style={styles.commentLikesText}>{item.likesCount || 0}</Text>
                      </View>
                    </View>
                    <Text style={styles.commentContent}>{item.content}</Text>
                  </View>
                ))
              )}
            </ScrollView>

            <View style={styles.commentInputContainer}>
              <View style={styles.inputWrapper}>
                <Ionicons name="happy-outline" size={24} color="#aaa" style={{ marginRight: 10 }} />
                <TextInput
                  style={styles.input}
                  placeholder="What are u thinking?"
                  placeholderTextColor="#666"
                  value={newComment}
                  onChangeText={setNewComment}
                  multiline
                />
                <TouchableOpacity
                  onPress={handlePostComment}
                  disabled={!newComment.trim()}
                >
                  <LinearGradient
                    colors={["#E6F14A", "#FACC15"]}
                    style={styles.sendBtn}
                  >
                    <Ionicons name="send" size={18} color="#000" />
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </>
  );
};

export default NowPlayingScreen;

/* ---------------- STYLES ---------------- */

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 220,
  },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerTitle: { color: "#fff", fontSize: 16, fontWeight: "600" },

  cover: {
    width: width * 0.75,
    height: width * 0.75,
    borderRadius: 16,
    alignSelf: "center",
    marginVertical: 24,
  },

  title: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
    textAlign: "center",
  },
  subtitle: { color: "#ccc", textAlign: "center", marginTop: 4 },

  waveformContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 28,
    height: 48,
    paddingBottom: 20,
  },

  waveBar: {
    width: 5,
    borderRadius: 2,
  },

  waveTimeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 8,

  },

  waveTime: {
    color: "#fff",
    fontSize: 12,
    opacity: 0.85,
  },

  fixedControls: {
    position: "absolute",
    bottom: 230,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
  },

  controlRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  playBtn: {
    backgroundColor: "#A5A50A",
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
  },

  socialRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 180,
    paddingHorizontal: 12,
  },

  fallback: {
    flex: 1,
    backgroundColor: "#1E1E1E",
    alignItems: "center",
    justifyContent: "center",
  },
  fallbackText: { color: "#fff", fontSize: 16, marginBottom: 12 },
  fallbackBtn: { color: "#A5A50A", fontSize: 14 },

  fixed: {
    position: "absolute",
    bottom: 130,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalDismiss: {
    flex: 1,
  },
  commentSheet: {
    backgroundColor: '#000',
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    height: '75%',
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  sheetTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '800',
  },
  commentsList: {
    flex: 1,
  },
  noComments: {
    color: '#666',
    textAlign: 'center',
    marginTop: 40,
    fontSize: 14,
  },
  commentItem: {
    marginBottom: 20,
  },
  commentUserRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  commentAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#333',
    marginRight: 10,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  commentUsername: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  commentDate: {
    color: '#666',
    fontSize: 10,
  },
  commentLikes: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  commentLikesText: {
    color: '#666',
    fontSize: 11,
    marginLeft: 4,
  },
  commentContent: {
    color: '#ccc',
    fontSize: 13,
    lineHeight: 18,
    marginLeft: 42,
  },
  commentInputContainer: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
    paddingTop: 15,
    paddingBottom: Platform.OS === 'ios' ? 20 : 0,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#222',
    borderRadius: 25,
    paddingHorizontal: 15,
    height: 50,
  },
  input: {
    flex: 1,
    color: '#fff',
    fontSize: 14,
    paddingVertical: 10,
  },
  sendBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
