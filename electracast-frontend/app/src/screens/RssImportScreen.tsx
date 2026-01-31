import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import axios from "axios";
import { LinearGradient } from "expo-linear-gradient";
import React, { useState } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Toast from 'react-native-toast-message';
import { RootStackParamList } from "../../App";
import BottomNavbarPodcaster from "../../components/ui/BottomNavbarPodcaster";

import { API_BASE_URL } from "../config/api";

type Props = NativeStackScreenProps<
  RootStackParamList,
  "RssImport"
>;

export default function RssImportScreen({ navigation }: Props) {
  const [rssUrl, setRssUrl] = useState("");
  const [loading, setLoading] = useState(false);

  const handleImport = async () => {
    const trimmedUrl = rssUrl.trim();

    if (!trimmedUrl) {
      Toast.show({
        type: 'error',
        text1: 'Missing RSS URL',
        text2: 'Please enter an RSS feed URL.'
      });
      return;
    }

    if (loading) return;

    try {
      setLoading(true);

      const token = await AsyncStorage.getItem("token");

      if (!token) {
        Toast.show({
          type: 'error',
          text1: 'Session expired',
          text2: 'Please log in again.'
        });
        return;
      }

      const res = await axios.post(
        `${API_BASE_URL}/api/podcasts/import-rss`,
        { rssUrl: trimmedUrl },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      // ✅ Navigate only on success
      navigation.navigate("RssReview", {
        data: res.data,
      });

    } catch (err: any) {
      console.log("RSS Import Error:", err.response?.data || err.message);

      // ✅ Duplicate RSS feed
      if (err.response?.status === 409) {
        Toast.show({
          type: 'info',
          text1: 'Already Imported',
          text2: 'This podcast RSS feed has already been imported.'
        });
        return;
      }

      // ✅ Invalid RSS / server errors
      Toast.show({
        type: 'error',
        text1: 'Import Failed',
        text2: err.response?.data?.message || "Failed to import RSS feed."
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.screen}>
      <LinearGradient
        colors={["#0f0f0f", "#1a1a1a", "#2a2a00"]}
        style={styles.container}
      >
        {/* HEADER */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.replace("CreatePost")}>
            <Ionicons name="chevron-back" size={26} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>RSS Import</Text>
          <View style={{ width: 26 }} />
        </View>

        {/* CONTENT */}
        <View style={styles.content}>
          <View style={styles.illustrationBox}>
            <View style={styles.iconCircle}>
              <Ionicons name="logo-rss" size={32} color="#E6F14A" />
            </View>
            <View style={styles.line} />
            <View style={[styles.iconCircle, { backgroundColor: 'rgba(255,255,255,0.05)' }]}>
              <Ionicons name="folder-outline" size={32} color="#fff" />
            </View>
          </View>

          <Text style={styles.title}>Sync Existing Content</Text>
          <Text style={styles.subtitle}>
            Connect your podcast host to Electracast using your RSS feed. We'll handle the rest.
          </Text>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>RSS FEED URL</Text>
            <TextInput
              style={styles.input}
              placeholder="https://anchor.fm/s/your-id/podcast/rss"
              placeholderTextColor="rgba(255,255,255,0.2)"
              value={rssUrl}
              onChangeText={setRssUrl}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          <TouchableOpacity
            style={[
              styles.importBtn,
              (!rssUrl.trim() || loading) && { opacity: 0.5 },
            ]}
            onPress={handleImport}
            disabled={!rssUrl.trim() || loading}
            activeOpacity={0.8}
          >
            {loading ? (
              <ActivityIndicator color="#000" />
            ) : (
              <Text style={styles.importText}>Start Importing</Text>
            )}
          </TouchableOpacity>

          <Text style={styles.infoText}>
            Importing usually takes 1-2 minutes depending on your episode count.
          </Text>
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
    marginBottom: 40,
  },
  headerTitle: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "900",
    letterSpacing: -0.5,
  },

  content: {
    paddingHorizontal: 24,
  },

  illustrationBox: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 32,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "rgba(230, 241, 74, 0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  line: {
    width: 40,
    height: 1,
    backgroundColor: "rgba(255,255,255,0.1)",
    marginHorizontal: 12,
  },

  title: {
    color: "#fff",
    fontSize: 24,
    fontWeight: "900",
    textAlign: "center",
    marginBottom: 12,
    letterSpacing: -0.5,
  },
  subtitle: {
    color: "#888",
    fontSize: 15,
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 40,
    fontWeight: "500",
    paddingHorizontal: 10,
  },

  inputGroup: {
    marginBottom: 24,
  },
  label: {
    color: "#888",
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1,
    marginBottom: 10,
  },
  input: {
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: "#fff",
    fontSize: 15,
    fontWeight: "600",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
  },

  importBtn: {
    backgroundColor: "#E6F14A",
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#E6F14A",
    shadowOpacity: 0.3,
    shadowRadius: 15,
    elevation: 8,
    marginTop: 10,
  },
  importText: {
    color: "#000",
    fontWeight: "900",
    fontSize: 16,
  },
  infoText: {
    color: "#444",
    fontSize: 12,
    textAlign: "center",
    marginTop: 20,
    fontWeight: "600",
  },
});
