import { Ionicons } from "@expo/vector-icons";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import {
  FlatList,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { RootStackParamList } from "../../App";
import { useAudioPlayer } from "../../src/context/AudioPlayerContext";

/* -------- TYPES -------- */

type PodcastCardItem = {
  podcastId: number;
  title: string;
  coverImage: string;
};

type Props = NativeStackScreenProps<
  RootStackParamList,
  "AllNewPodcasts"
>;

/* -------- SCREEN -------- */

const AllNewPodcasts = ({ route, navigation }: Props) => {
  const { podcasts } = route.params;
  const { likedPodcastIds, toggleLike } = useAudioPlayer();

  const renderItem = ({ item }: { item: PodcastCardItem }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() =>
        navigation.navigate("PodcastDetail", {
          podcastId: item.podcastId,
        })
      }
    >
      <View style={styles.imageWrapper}>
        <Image source={{ uri: item.coverImage }} style={styles.image} />
        <LinearGradient
          colors={["transparent", "rgba(0,0,0,0.8)"]}
          style={styles.cardGradient}
        />
        <View style={styles.cardPlayBadge}>
          <Ionicons name="play" size={16} color="#000" />
        </View>
        <TouchableOpacity
          style={styles.heartOverlay}
          onPress={() => toggleLike(item.podcastId)}
        >
          <Ionicons
            name={likedPodcastIds.includes(item.podcastId) ? "heart" : "heart-outline"}
            size={18}
            color={likedPodcastIds.includes(item.podcastId) ? "#ff4444" : "#fff"}
          />
        </TouchableOpacity>
      </View>
      <Text style={styles.title} numberOfLines={2}>
        {item.title}
      </Text>
      <Text style={styles.subtitle} numberOfLines={1}>
        New Podcast
      </Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={["#0f0f0f", "#1a1a1a", "#2a2a00"]}
        style={StyleSheet.absoluteFill}
      />
      <SafeAreaView style={styles.container}>
        {/* HEADER */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>

          <Text style={styles.headerTitle}>New Podcasts</Text>

          <View style={{ width: 24 }} />
        </View>

        {/* GRID */}
        <FlatList
          data={podcasts}
          keyExtractor={(item) => String(item.podcastId)}
          renderItem={renderItem}
          numColumns={2}
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      </SafeAreaView>
    </View>
  );
};

export default AllNewPodcasts;

/* -------- STYLES -------- */

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#0f0f0f",
  },
  container: {
    flex: 1,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 15,
  },
  headerTitle: {
    color: "#fff",
    fontSize: 24,
    fontWeight: "900",
    letterSpacing: -0.5,
  },

  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  row: {
    justifyContent: "space-between",
  },

  card: {
    width: "47%",
    marginBottom: 25,
  },
  imageWrapper: {
    position: "relative",
    borderRadius: 24,
    overflow: "hidden",
    backgroundColor: "#111",
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  image: {
    width: "100%",
    height: 170,
  },
  cardGradient: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: "100%",
  },
  cardPlayBadge: {
    position: "absolute",
    bottom: 10,
    left: 10,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#E9DF1A",
    justifyContent: "center",
    alignItems: "center",
  },
  heartOverlay: {
    position: "absolute",
    top: 10,
    right: 10,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "800",
    marginTop: 12,
    paddingHorizontal: 4,
    lineHeight: 20,
  },
  subtitle: {
    color: "#555",
    fontSize: 13,
    fontWeight: "600",
    marginTop: 4,
    paddingHorizontal: 4,
  },
});
