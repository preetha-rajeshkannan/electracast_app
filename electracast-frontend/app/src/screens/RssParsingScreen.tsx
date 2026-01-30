import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import axios from "axios";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { RootStackParamList } from "../../App";
import BottomNavbarPodcaster from "../../components/ui/BottomNavbarPodcaster";
import { API_BASE_URL } from "../config/api";

type Props = NativeStackScreenProps<
  RootStackParamList,
  "RssParsing"
>;

export default function RssParsingScreen({ route, navigation }: Props) {
  const { rssUrl } = route.params;

  const [current, setCurrent] = useState(1);
  const [total, setTotal] = useState(30); // temp placeholder

  useEffect(() => {
    const importFeed = async () => {
      try {
        const token = await AsyncStorage.getItem("token");

        const res = await axios.post(
          `${API_BASE_URL}/api/podcasts/import-rss`,
          { rssUrl },
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const episodesCount = res.data.total || 1;
        setTotal(episodesCount);

        // fake progress animation
        let i = 1;
        const timer = setInterval(() => {
          i++;
          setCurrent(i);

          if (i >= episodesCount) {
            clearInterval(timer);
            setTimeout(() => {
              navigation.replace("RssReview", {
                data: res.data,
              });
            }, 600);
          }
        }, 120);

      } catch (err: any) {
        alert(err.response?.data?.message || "Import failed");
        navigation.goBack();
      }
    };

    importFeed();
  }, []);

  return (
    <View style={styles.screen}>
      <LinearGradient
        colors={["#0f0f0f", "#1a1a1a", "#2a2a00"]}
        style={styles.container}
      >
        <View style={styles.center}>
          <View style={styles.loaderBox}>
            <View style={styles.spinner} />
            <Ionicons name="logo-rss" size={24} color="#E6F14A" style={styles.centerIcon} />
          </View>

          <Text style={styles.title}>Parsing Your Feed</Text>
          <Text style={styles.subtitle}>
            We're analyzing your episodes and metadata. This process typically takes under a minute.
          </Text>

          <View style={styles.progressContainer}>
            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${(current / total) * 100}%` },
                ]}
              />
            </View>
            <View style={styles.progressLabelRow}>
              <Text style={styles.progressLabel}>Processing episodes</Text>
              <Text style={styles.progressValue}>{current} of {total}</Text>
            </View>
          </View>
        </View>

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


const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#000",
  },
  container: {
    flex: 1,
  },

  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 40,
  },

  loaderBox: {
    width: 100,
    height: 100,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 32,
  },
  spinner: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 2,
    borderColor: "rgba(230, 241, 74, 0.1)",
    borderTopColor: "#E6F14A",
  },
  centerIcon: {
    position: "absolute",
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
    color: "#666",
    fontSize: 15,
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 48,
    fontWeight: "500",
  },

  progressContainer: {
    width: "100%",
  },
  progressBar: {
    width: "100%",
    height: 8,
    borderRadius: 4,
    backgroundColor: "rgba(255,255,255,0.05)",
    overflow: "hidden",
    marginBottom: 12,
  },
  progressFill: {
    height: "100%",
    backgroundColor: "#E6F14A",
    borderRadius: 4,
  },
  progressLabelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  progressLabel: {
    color: "#444",
    fontSize: 12,
    fontWeight: "700",
  },
  progressValue: {
    color: "#E6F14A",
    fontSize: 12,
    fontWeight: "800",
  },
});
