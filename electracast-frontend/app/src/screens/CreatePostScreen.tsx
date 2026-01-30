import { Ionicons } from "@expo/vector-icons";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { RootStackParamList } from "../../App";
import BottomNavbarPodcaster from "../../components/ui/BottomNavbarPodcaster";

type Props = NativeStackScreenProps<RootStackParamList, "CreatePost">;

export default function CreatePostScreen({ navigation }: Props) {
  return (
    <View style={styles.screen}>
      <LinearGradient
        colors={["#0f0f0f", "#1a1a1a", "#2a2a00"]}
        style={styles.container}
      >
        {/* HEADER */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.replace("PodcasterHome")}>
            <Ionicons name="chevron-back" size={26} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Create Content</Text>
          <View style={{ width: 26 }} />
        </View>

        <View style={styles.content}>
          <Text style={styles.welcomeTitle}>Share your voice with the world</Text>
          <Text style={styles.welcomeSubtitle}>Pick a method to start publishing your podcast episodes today.</Text>

          {/* CARDS */}
          <TouchableOpacity
            style={styles.optionCard}
            onPress={() => navigation.navigate("NewPost")}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={["rgba(233, 223, 26, 0.15)", "rgba(233, 223, 26, 0.02)"]}
              style={styles.cardGradient}
            />
            <View style={styles.iconCircle}>
              <Ionicons name="mic-outline" size={32} color="#E6F14A" />
            </View>
            <View style={styles.cardInfo}>
              <Text style={styles.cardTitle}>Manual Upload</Text>
              <Text style={styles.cardDesc}>Upload audio files, add metadata, and publish manually to your feed.</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#444" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.optionCard}
            onPress={() => navigation.navigate("RssImport")}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={["rgba(47, 128, 237, 0.15)", "rgba(47, 128, 237, 0.02)"]}
              style={styles.cardGradient}
            />
            <View style={[styles.iconCircle, { backgroundColor: 'rgba(47, 128, 237, 0.1)' }]}>
              <Ionicons name="logo-rss" size={32} color="#2F80ED" />
            </View>
            <View style={styles.cardInfo}>
              <Text style={styles.cardTitle}>RSS Feed Import</Text>
              <Text style={styles.cardDesc}>Sync your existing podcast by importing episodes via your RSS feed URL.</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#444" />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <BottomNavbarPodcaster
        activeTab="Create"
        onTabPress={(tab) => {
          if (tab === "Home") navigation.replace("PodcasterHome");
          if (tab === "Create") return;
          if (tab === "Chat") navigation.navigate("Conversations");
          if (tab === "User") navigation.replace("PodcasterProfile");
        }}
      />
    </View>
  );
}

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

  content: {
    paddingHorizontal: 24,
    marginTop: 20,
  },

  welcomeTitle: {
    color: "#fff",
    fontSize: 28,
    fontWeight: "900",
    lineHeight: 34,
    letterSpacing: -1,
    marginBottom: 12,
  },
  welcomeSubtitle: {
    color: "#888",
    fontSize: 16,
    fontWeight: "500",
    lineHeight: 22,
    marginBottom: 40,
  },

  optionCard: {
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    borderRadius: 24,
    padding: 20,
    marginBottom: 20,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.06)",
    overflow: "hidden",
  },
  cardGradient: {
    ...StyleSheet.absoluteFillObject,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "rgba(233, 223, 26, 0.1)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  cardInfo: {
    flex: 1,
  },
  cardTitle: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "800",
    marginBottom: 4,
  },
  cardDesc: {
    color: "#777",
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "500",
  },
});
