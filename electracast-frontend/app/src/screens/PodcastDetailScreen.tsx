import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import axios from "axios";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useState } from "react";
import {
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { RootStackParamList } from "../../App";
import BottomNavbar from "../../components/ui/BottomNavbar";
import MiniPlayer from "../../components/ui/MiniPlayer";
import { PodcastDetailSkeleton } from "../../components/ui/SkeletonLayouts";
import { useAudioPlayer } from "../../src/context/AudioPlayerContext";
import { API_BASE_URL } from "../config/api";

type Props = NativeStackScreenProps<
  RootStackParamList,
  "PodcastDetail"
>;

type Episode = {
  id: number;
  title: string;
  description: string;
  audioUrl: string;
  duration: string;
  likesCount?: number;
};

type Podcast = {
  id: number;
  title: string;
  coverImage: string;
  podcasterName: string;
  podcasterId: number;
};


export default function PodcastDetailScreen({ route, navigation }: Props) {
  const { podcastId } = route.params;
  const { playTrack } = useAudioPlayer();

  const [podcast, setPodcast] = useState<Podcast | null>(null);
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [loading, setLoading] = useState(true);
  const [showFollowModal, setShowFollowModal] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
  };



  const [activeTab, setActiveTab] =
    useState<"Home" | "Search" | "Chat" | "Library">("Home");


  useEffect(() => {
    loadPodcast();
  }, []);


  const checkFollowStatus = async (podcasterId: number) => {
    try {
      const token = await AsyncStorage.getItem("token");

      const res = await axios.get(
        `${API_BASE_URL}/api/follow-status`,
        {
          params: { podcasterId },
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setIsFollowing(res.data.isFollowing);
    } catch (err) {
      console.error("Check follow status failed", err);
    }
  };

  const loadPodcast = async () => {
    try {
      const res = await fetch(
        `${API_BASE_URL}/api/podcasts/${podcastId}/episodes`
      );
      if (!res.ok) throw new Error("API Request Failed");

      const data = await res.json();

      if (data.length > 0) {
        const podcasterId = data[0].podcasterId;

        setPodcast({
          id: podcastId,
          title: data[0].podcastName,
          coverImage: data[0].image,
          podcasterName: data[0].podcasterName,
          podcasterId,
        });

        await checkFollowStatus(podcasterId);
      }

      setEpisodes(data);
    } catch (err) {
      console.warn("Failed to load podcast (using mock data if applicable)", err);
      // Fallback for Mock IDs from PodcasterProfile
      if (Number(podcastId) === 101 || Number(podcastId) === 102) {
        setPodcast({
          id: Number(podcastId),
          title: Number(podcastId) === 101 ? "Mock Podcast 1" : "Mock Podcast 2",
          coverImage: "https://via.placeholder.com/300",
          podcasterName: "Mock Podcaster",
          podcasterId: 999
        });
        setEpisodes([
          { id: 1, title: "Episode 1: The Beginning", description: "Intro", audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3", duration: "300" },
          { id: 2, title: "Episode 2: Deep Dive", description: "More details", audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3", duration: "420" },
        ]);
      }
    } finally {
      setLoading(false);
    }
  };


  const renderEpisode = ({ item }: { item: Episode }) => (
    <TouchableOpacity
      style={styles.episodeCard}
      onPress={() => {
        playTrack(
          {
            title: item.title,
            image: podcast?.coverImage || "",
            audio: item.audioUrl,
            duration: Number(item.duration) || 0,
            podcastName: podcast?.title || "",
            podcastId: podcast?.id,
            id: item.id,
          },
          episodes.map((ep) => ({
            title: ep.title,
            image: podcast?.coverImage || "",
            audio: ep.audioUrl,
            duration: Number(ep.duration) || 0,
            podcastName: podcast?.title || "",
            podcastId: podcast?.id,
            id: ep.id,
          }))
        );

        navigation.navigate("NowPlaying");
      }}
      accessibilityLabel={`Play episode: ${item.title}`}
      accessibilityRole="button"
    >
      <View style={styles.episodePlayBtn}>
        <Ionicons name="play" size={20} color="#000" />
      </View>
      <View style={{ marginLeft: 16, flex: 1 }}>
        <Text style={styles.episodeTitle} numberOfLines={1}>{item.title}</Text>
        <View style={styles.episodeMeta}>
          <Ionicons name="time-outline" size={12} color="#aaa" />
          <Text style={styles.episodeDuration}>
            {formatDuration(Number(item.duration))}
          </Text>
          <View style={{ marginLeft: 12, flexDirection: 'row', alignItems: 'center' }}>
            <Ionicons name="heart" size={10} color="#ff4444" />
            <Text style={[styles.episodeDuration, { color: '#ff4444', marginLeft: 3 }]}>
              {item.likesCount || 0}
            </Text>
          </View>
        </View>
      </View>
      <Ionicons name="chevron-forward" size={18} color="#444" />
    </TouchableOpacity>
  );


  if (loading) {
    return (
      <LinearGradient colors={["#3D3A00", "#1F1D00"]} style={{ flex: 1 }}>
        <PodcastDetailSkeleton />
      </LinearGradient>
    );
  }


  const handleFollow = async () => {
    try {
      const token = await AsyncStorage.getItem("token");

      if (!podcast) return;
      if (isFollowing) {
        await axios.delete(
          `${API_BASE_URL}/api/unfollow`,
          {
            data: { podcasterId: podcast.podcasterId },
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        setIsFollowing(false);
      } else {
        await axios.post(
          `${API_BASE_URL}/api/follow`,
          { podcasterId: podcast.podcasterId },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setIsFollowing(true);
      }

      setShowFollowModal(false);
    } catch (err) {
      console.error("Follow/unfollow failed", err);
    }
  };






  return (
    <View style={styles.mainContainer}>
      <LinearGradient colors={["#0f0f0f", "#1a1a1a", "#2a2a00"]} style={{ flex: 1 }}>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 150 }}>
          {/* COVER AREA */}
          <View style={styles.coverContainer}>
            <Image
              source={{ uri: podcast?.coverImage }}
              style={styles.cover}
            />
            <LinearGradient
              colors={["rgba(15,15,15,0)", "rgba(15,15,15,1)"]}
              style={styles.coverOverlay}
            />

            {/* FLOATING HEADER */}
            <View style={styles.header}>
              <TouchableOpacity
                style={styles.headerBtn}
                onPress={() => navigation.goBack()}
                accessibilityLabel="Go back"
                accessibilityRole="button"
              >
                <Ionicons name="chevron-back" size={24} color="#fff" />
              </TouchableOpacity>
            </View>
          </View>

          {/* PODCAST INFO CONTENT */}
          <View style={styles.podcastContentArea}>
            <View style={styles.titleBadge}>
              <Text style={styles.badgeText}>Podcast</Text>
            </View>

            <Text style={styles.podcastTitle}>{podcast?.title}</Text>

            <TouchableOpacity
              onPress={() => setShowFollowModal(true)}
              activeOpacity={0.7}
              style={styles.podcasterRow}
              accessibilityLabel={`View ${podcast?.podcasterName}'s profile`}
              accessibilityRole="button"
            >
              <View style={styles.podcasterAvatarPlaceholder}>
                <Text style={styles.avatarLetter}>
                  {podcast?.podcasterName?.charAt(0) || "P"}
                </Text>
              </View>
              <Text style={styles.podcasterName}>
                by {podcast?.podcasterName}
              </Text>
              <Ionicons
                name="chevron-forward"
                size={14}
                color="#E6F14A"
                style={{ marginLeft: 6 }}
              />
            </TouchableOpacity>

            <View style={styles.metadataRow}>
              {/* <View style={[styles.metaItem, { marginRight: 20 }]}>
                <Ionicons name="headset-outline" size={16} color="#777" />
                <Text style={styles.metaText}>1.2k Plays</Text>
              </View> */}
              <View style={styles.metaItem}>
                <Ionicons name="list" size={16} color="#777" />
                <Text style={styles.metaText}>{episodes.length} Episodes</Text>
              </View>
            </View>

            <View style={styles.divider} />

            {/* EPISODES SECTION */}
            <View style={styles.episodesHeader}>
              <Text style={styles.sectionLabel}>Episodes</Text>
              <TouchableOpacity>
                <Ionicons name="filter-outline" size={20} color="#777" />
              </TouchableOpacity>
            </View>

            {episodes.map((item) => (
              <View key={item.id}>
                {renderEpisode({ item })}
              </View>
            ))}
          </View>
        </ScrollView>

        <MiniPlayer />

        <BottomNavbar
          activeTab={activeTab}
          onTabPress={(tab) => {
            setActiveTab(tab as any);
            if (tab === "Home") {
              (navigation as any).navigate("ListenerHome", { openSearch: false });
              return;
            }
            if (tab === "Search") {
              (navigation as any).navigate("ListenerHome", { openSearch: true });
              return;
            }

            if (tab === "Chat") {
              (navigation as any).navigate("Conversations");
              return;
            }

            if (tab === "Library") {
              (navigation as any).navigate("Library");
              return;
            }
          }}
        />

        <Modal
          visible={showFollowModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowFollowModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalBox}>
              <Text style={styles.modalTitle}>
                {isFollowing ? "Unfollow" : "Follow"} @{podcast?.podcasterName}?
              </Text>

              <TouchableOpacity
                style={[
                  styles.followButton,
                  isFollowing && styles.followingButton,
                ]}
                onPress={handleFollow}
                accessibilityLabel={isFollowing ? `Unfollow ${podcast?.podcasterName}` : `Follow ${podcast?.podcasterName}`}
                accessibilityRole="button"
              >
                <Text style={styles.followButtonText}>
                  {isFollowing ? "Unfollow" : "Follow"}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setShowFollowModal(false)}
                accessibilityLabel="Cancel"
                accessibilityRole="button"
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

      </LinearGradient>
    </View>
  );
}


const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: "#0f0f0f",
  },

  /* COVER AREA */
  coverContainer: {
    width: "100%",
    height: 350,
    position: "relative",
  },
  cover: {
    width: "100%",
    height: "100%",
  },
  coverOverlay: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: "100%",
  },
  header: {
    position: "absolute",
    top: 50,
    left: 20,
    zIndex: 10,
  },
  headerBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },

  /* CONTENT AREA */
  podcastContentArea: {
    paddingHorizontal: 24,
    marginTop: -40,
  },
  titleBadge: {
    backgroundColor: "rgba(230, 241, 74, 0.15)",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 8,
    alignSelf: "flex-start",
    marginBottom: 12,
  },
  badgeText: {
    color: "#E6F14A",
    fontSize: 12,
    fontWeight: "900",
    textTransform: "uppercase",
  },
  podcastTitle: {
    color: "#fff",
    fontSize: 32,
    fontWeight: "900",
    letterSpacing: -1,
    lineHeight: 38,
  },
  podcasterRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 16,
  },
  podcasterAvatarPlaceholder: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "#2a2a2a",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  avatarLetter: {
    color: "#fff",
    fontWeight: "900",
    fontSize: 14,
  },
  podcasterName: {
    color: "#E6F14A",
    fontSize: 16,
    fontWeight: "800",
  },
  metadataRow: {
    flexDirection: "row",
    marginTop: 24,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
  },
  metaText: {
    color: "#777",
    fontSize: 14,
    fontWeight: "600",
    marginLeft: 6,
  },
  divider: {
    height: 1,
    backgroundColor: "rgba(255,255,255,0.05)",
    marginVertical: 30,
  },

  /* EPISODES SECTION */
  episodesHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  sectionLabel: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "900",
  },
  episodeCard: {
    backgroundColor: "rgba(255,255,255,0.04)",
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 20,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
  },
  episodePlayBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#E6F14A",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#E6F14A",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 4,
  },
  episodeTitle: {
    color: "#fff",
    fontWeight: "800",
    fontSize: 16,
  },
  episodeMeta: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
  },
  episodeDuration: {
    color: "#777",
    fontSize: 12,
    fontWeight: "600",
    marginLeft: 4,
  },

  /* MODAL STYLES */
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.85)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalBox: {
    width: "85%",
    backgroundColor: "#111",
    borderRadius: 30,
    padding: 30,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  modalTitle: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "900",
    marginBottom: 30,
    textAlign: "center",
  },
  followButton: {
    backgroundColor: "#E6F14A",
    height: 54,
    borderRadius: 27,
    width: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  followingButton: {
    backgroundColor: "#333",
  },
  followButtonText: {
    color: "#000",
    fontWeight: "900",
    fontSize: 16,
  },
  cancelText: {
    color: "#666",
    marginTop: 20,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 1,
    fontSize: 12,
  },
});
