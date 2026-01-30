import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import React from "react";
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useAudioPlayer } from "../../src/context/AudioPlayerContext";

const MiniPlayer = () => {
  const navigation = useNavigation<any>();
  const { currentTrack, isPlaying, togglePlay } = useAudioPlayer();

  // ❌ Nothing playing → don't render
  if (!currentTrack) return null;

  return (
    <TouchableOpacity
      style={styles.container}
      activeOpacity={0.9}
      onPress={() => navigation.navigate("NowPlaying")}
    >
      <Image source={{ uri: currentTrack.image }} style={styles.image} />

      <View style={styles.textWrap}>
        <Text style={styles.title} numberOfLines={1}>
          {currentTrack.title}
        </Text>
        <Text style={styles.subtitle} numberOfLines={1}>
          {currentTrack.podcastName}
        </Text>
      </View>

      <TouchableOpacity
        onPress={togglePlay}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <Ionicons
          name={isPlaying ? "pause" : "play"}
          size={26}
          color="#E6F14A"
        />
      </TouchableOpacity>
    </TouchableOpacity>
  );
};

export default MiniPlayer;

/* ---------------- STYLES ---------------- */

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    bottom: 120, // 👈 above BottomNavbar
    left: 12,
    right: 12,
    height: 64,
    backgroundColor: "#1F1D00",
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    elevation: 12,
  },

  image: {
    width: 44,
    height: 44,
    borderRadius: 8,
  },

  textWrap: {
    flex: 1,
    marginHorizontal: 12,
  },

  title: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 14,
  },

  subtitle: {
    color: "#aaa",
    fontSize: 12,
    marginTop: 2,
  },
});
