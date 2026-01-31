import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import React from "react";
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAudioPlayer } from "../../src/context/AudioPlayerContext";

// Constants for layout calculations
const BOTTOM_NAVBAR_HEIGHT = 65;
const MINI_PLAYER_HEIGHT = 64;
const MINI_PLAYER_MARGIN = 8;

const MiniPlayer = () => {
  const navigation = useNavigation<any>();
  const { currentTrack, isPlaying, togglePlay } = useAudioPlayer();
  const insets = useSafeAreaInsets();

  // ❌ Nothing playing → don't render
  if (!currentTrack) return null;

  // Calculate bottom position: navbar height + safe area + small margin
  const bottomPosition = BOTTOM_NAVBAR_HEIGHT + (insets.bottom || 10) + MINI_PLAYER_MARGIN;

  return (
    <TouchableOpacity
      style={[styles.container, { bottom: bottomPosition }]}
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
    left: 12,
    right: 12,
    height: MINI_PLAYER_HEIGHT,
    backgroundColor: "#1F1D00",
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    elevation: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    zIndex: 999,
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

