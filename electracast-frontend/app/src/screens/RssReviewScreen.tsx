import { Ionicons } from "@expo/vector-icons";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Audio } from "expo-av";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useRef, useState } from "react";
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { RootStackParamList } from "../../App";
import BottomNavbarPodcaster from "../../components/ui/BottomNavbarPodcaster";

type Props = NativeStackScreenProps<RootStackParamList, "RssReview">;

export default function RssReviewScreen({ route, navigation }: Props) {
  const data = route.params?.data;

  if (!data) return null;

  /* ---------------- SAFE DATA ---------------- */
  const podcast = data.podcast || data.feed || {};
  const episodes: any[] = data.episodes || data.items || [];

  // console.log("RSS Review Data:", JSON.stringify(data, null, 2));
  // console.log("Podcast Object:", JSON.stringify(podcast, null, 2));

  /* ---------------- AUDIO STATE ---------------- */
  const soundRef = useRef<Audio.Sound | null>(null);
  const [playingId, setPlayingId] = useState<number | null>(null);

  useEffect(() => {
    return () => {
      soundRef.current?.unloadAsync();
    };
  }, []);

  const togglePlay = async (episode: any, index: number) => {
    try {
      if (!episode.audioUrl && !episode.enclosure?.url) return;

      const audioUrl = episode.audioUrl || episode.enclosure.url;

      if (playingId === index && soundRef.current) {
        await soundRef.current.pauseAsync();
        setPlayingId(null);
        return;
      }

      if (soundRef.current) {
        await soundRef.current.unloadAsync();
      }

      const { sound } = await Audio.Sound.createAsync(
        { uri: audioUrl },
        { shouldPlay: true }
      );

      soundRef.current = sound;
      setPlayingId(index);
    } catch (err) {
      console.log("Audio error:", err);
    }
  };

  const getCoverImage = (p: any) => {
    try {
      if (p.coverImage && typeof p.coverImage === "string") return p.coverImage;

      if (p.image) {
        if (typeof p.image === "string") return p.image;
        if (typeof p.image.url === "string") return p.image.url;
        if (typeof p.image.href === "string") return p.image.href;
      }

      if (p.itunes?.image) {
        if (typeof p.itunes.image === "string") return p.itunes.image;
        if (typeof p.itunes.image.href === "string") return p.itunes.image.href;
      }

      if (typeof p.feedImage === "string") return p.feedImage;
    } catch (e) {
      console.log("Error extracting cover image:", e);
    }
    return null;
  };

  const cover = getCoverImage(podcast);


  const formatDuration = (duration: any): string => {
    if (!duration) return "—";

    // If already formatted like 00:13:49 or 13:49
    if (typeof duration === "string" && duration.includes(":")) {
      return duration;
    }

    // Convert seconds → time
    const totalSeconds = Number(duration);
    if (isNaN(totalSeconds)) return "—";

    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    if (hours > 0) {
      return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
    }

    return `${minutes}:${String(seconds).padStart(2, "0")}`;
  };



  return (
    <View style={styles.screen}>
      <LinearGradient
        colors={["#0f0f0f", "#1a1a1a", "#2a2a00"]}
        style={styles.container}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 150 }}
        >
          {/* HEADER */}
          <View style={styles.header}>
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <Ionicons name="chevron-back" size={26} color="#fff" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Review Import</Text>
            <View style={{ width: 26 }} />
          </View>

          {/* PODCAST CARD (GLASS) */}
          <View style={styles.glassCard}>
            <LinearGradient
              colors={["rgba(255,255,255,0.08)", "rgba(255,255,255,0.02)"]}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.cardHeader}>
              {cover ? (
                <Image source={{ uri: cover }} style={styles.coverImage} />
              ) : (
                <View style={[styles.coverImage, { backgroundColor: '#E6F14A22', justifyContent: 'center', alignItems: 'center' }]}>
                  <Ionicons name="mic-outline" size={32} color="#E6F14A" />
                </View>
              )}
              <View style={styles.cardInfo}>
                <Text style={styles.podcastMainTitle}>{podcast.title}</Text>
                <Text style={styles.authorName}>by {podcast.author || "Unknown Creator"}</Text>
                <View style={styles.badgeRow}>
                  <View style={styles.statusBadge}>
                    <Text style={styles.statusText}>{episodes.length} Episodes</Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: 'rgba(255,255,255,0.05)' }]}>
                    <Text style={[styles.statusText, { color: '#888' }]}>{podcast.language || "English"}</Text>
                  </View>
                </View>
              </View>
            </View>

            <Text style={styles.podcastDescription} numberOfLines={3}>
              {podcast.description}
            </Text>

            <View style={styles.metaGrid}>
              <View style={styles.metaBox}>
                <Ionicons name="globe-outline" size={14} color="#666" />
                <Text style={styles.metaBoxText}>{podcast.language || "EN"}</Text>
              </View>
              <View style={styles.metaBox}>
                <Ionicons name="pricetag-outline" size={14} color="#666" />
                <Text style={styles.metaBoxText} numberOfLines={1}>
                  {Array.isArray(podcast.categories) ? podcast.categories[0] : "General"}
                </Text>
              </View>
            </View>
          </View>

          {/* EPISODES SECTION */}
          <Text style={styles.sectionHeader}>Episode Preview</Text>

          {episodes.map((ep, index) => (
            <TouchableOpacity
              key={index}
              style={styles.episodeItem}
              onPress={() => togglePlay(ep, index)}
              activeOpacity={0.7}
            >
              <View style={styles.playIconBox}>
                <Ionicons
                  name={playingId === index ? "pause" : "play"}
                  size={20}
                  color={playingId === index ? "#000" : "#E6F14A"}
                />
                {playingId === index && (
                  <View style={[StyleSheet.absoluteFill, { backgroundColor: '#E6F14A', borderRadius: 20, zIndex: -1 }]} />
                )}
              </View>

              <View style={styles.epTextContent}>
                <Text style={styles.epMainTitle} numberOfLines={1}>{ep.title}</Text>
                <View style={styles.epBottomRow}>
                  <Text style={styles.epDate}>
                    {ep.pubDate ? new Date(ep.pubDate).toLocaleDateString() : "—"}
                  </Text>
                  <View style={styles.dotSeparator} />
                  <Text style={styles.epDuration}>
                    {formatDuration(ep.itunes?.duration || ep.duration)}
                  </Text>
                </View>
              </View>

              <Ionicons name="chevron-forward" size={16} color="#333" />
            </TouchableOpacity>
          ))}

          {/* ACTIONS */}
          <View style={styles.actionSection}>
            <TouchableOpacity
              style={styles.confirmActionButton}
              onPress={() =>
                navigation.replace("CreatePodcastPost", {
                  podcast,
                  cover,
                  episodes,
                })
              }
            >
              <Text style={styles.confirmActionText}>Finalize Import</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.editBtn}>
              <Ionicons name="create-outline" size={18} color="#fff" />
              <Text style={styles.editText}>Configure Details</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>

        <BottomNavbarPodcaster
          activeTab="Create"
          onTabPress={(tab) => {
            if (tab === "Home") navigation.replace("PodcasterHome");
            if (tab === "Create") return;
            if (tab === "Chat") navigation.navigate("Conversations");
            if (tab === "User") navigation.replace("PodcasterProfile");
          }}
        />
      </LinearGradient>
    </View>
  );
}

/* ---------------- SMALL COMPONENT ---------------- */

const Meta = ({ icon, text }: any) => (
  <View style={styles.metaItem}>
    <Ionicons name={icon} size={14} color="#bdbdbd" />
    <Text style={styles.metaText}>{text}</Text>
  </View>
);

/* ---------------- STYLES ---------------- */

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#000",
  },
  container: {
    flex: 1,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    marginTop: 60,
    marginBottom: 20,
  },
  headerTitle: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "900",
    letterSpacing: -0.5,
  },

  /* PODCAST CARD */
  glassCard: {
    marginHorizontal: 20,
    borderRadius: 24,
    padding: 20,
    marginBottom: 30,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    overflow: "hidden",
  },
  cardHeader: {
    flexDirection: "row",
    marginBottom: 16,
  },
  coverImage: {
    width: 100,
    height: 100,
    borderRadius: 16,
    marginRight: 16,
  },
  cardInfo: {
    flex: 1,
    justifyContent: "center",
  },
  podcastMainTitle: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "900",
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  authorName: {
    color: "#888",
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 12,
  },
  badgeRow: {
    flexDirection: "row",
    gap: 8,
  },
  statusBadge: {
    backgroundColor: "rgba(230, 241, 74, 0.1)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusText: {
    color: "#E6F14A",
    fontSize: 11,
    fontWeight: "800",
  },
  podcastDescription: {
    color: "#aaa",
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "500",
    marginBottom: 20,
  },
  metaGrid: {
    flexDirection: "row",
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.05)",
    paddingTop: 16,
  },
  metaBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.2)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    gap: 6,
  },
  metaBoxText: {
    color: "#888",
    fontSize: 12,
    fontWeight: "700",
  },

  /* EPISODES */
  sectionHeader: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "900",
    marginLeft: 24,
    marginBottom: 16,
    letterSpacing: -0.5,
  },
  episodeItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: "rgba(255,255,255,0.02)",
    marginHorizontal: 16,
    borderRadius: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.03)",
  },
  playIconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.05)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  epTextContent: {
    flex: 1,
  },
  epMainTitle: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 4,
  },
  epBottomRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  epDate: {
    color: "#666",
    fontSize: 12,
    fontWeight: "600",
  },
  dotSeparator: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: "#333",
    marginHorizontal: 8,
  },
  epDuration: {
    color: "#666",
    fontSize: 12,
    fontWeight: "600",
  },

  /* ACTIONS */
  actionSection: {
    marginTop: 20,
    paddingHorizontal: 20,
  },
  confirmActionButton: {
    backgroundColor: "#E6F14A",
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#E6F14A",
    shadowOpacity: 0.3,
    shadowRadius: 15,
    elevation: 8,
    marginBottom: 12,
  },
  confirmActionText: {
    color: "#000",
    fontSize: 16,
    fontWeight: "900",
  },
  editBtn: {
    height: 56,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
  },
  editText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "800",
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  metaText: {
    color: "#bdbdbd",
    fontSize: 12,
  },
});
