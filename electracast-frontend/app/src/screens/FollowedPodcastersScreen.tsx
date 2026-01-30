import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import axios from "axios";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { RootStackParamList } from "../../App";
import { API_BASE_URL } from "../config/api";

type Props = NativeStackScreenProps<
  RootStackParamList,
  "FollowedPodcasters"
>;

type Podcaster = {
  podcasterId: number;
  podcasterName: string;
  avatar?: string;
};

export default function FollowedPodcastersScreen({
  navigation,
}: Props) {
  const [podcasters, setPodcasters] = useState<Podcaster[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadFollowed();
  }, []);

  const loadFollowed = async () => {
    try {
      const token = await AsyncStorage.getItem("token");

      const res = await axios.get(
        `${API_BASE_URL}/api/followed-podcasters`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const mapped = (res.data || []).map((item: any) => ({
        ...item,
        podcasterId: item.podcasterId || item.id || item._id,
        podcasterName: item.podcasterName || item.username || item.name || "Unknown",
        avatar: item.avatar || item.profileImage || item.coverImage
      }));
      setPodcasters(mapped);
    } catch (err) {
      console.error("Failed to load followed podcasters", err);
    } finally {
      setLoading(false);
    }
  };

  const renderItem = ({ item, index }: { item: Podcaster; index: number }) => (
    <TouchableOpacity
      style={styles.row}
      onPress={() =>
        navigation.navigate("ChatDetail", {
          otherUserId: item.podcasterId,
          otherUserName: item.podcasterName,
          otherUserRole: "Podcaster",
        })
      }
    >
      {item.avatar ? (
        <Image source={{ uri: item.avatar }} style={styles.avatar} />
      ) : (
        <View style={styles.avatarPlaceholder}>
          <Ionicons name="person" size={20} color="#000" />
        </View>
      )}

      <Text style={styles.name}>{item.podcasterName}</Text>

      <Ionicons
        name="chevron-forward"
        size={18}
        color="#aaa"
        style={{ marginLeft: "auto" }}
      />
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#E6F14A" />
      </View>
    );
  }

  return (
    <LinearGradient colors={["#000", "#1F1D00"]} style={styles.container}>
      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={26} color="#fff" />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Chats</Text>

        <View style={{ width: 26 }} />
      </View>

      {/* LIST */}
      <FlatList
        data={podcasters}
        keyExtractor={(item, index) => item.podcasterId ? String(item.podcasterId) : `temp-${index}`}
        renderItem={renderItem}
        contentContainerStyle={{ padding: 16 }}
        ListEmptyComponent={
          <Text style={styles.emptyText}>
            You are not following any podcasters yet
          </Text>
        }
      />
    </LinearGradient>
  );
}



const styles = StyleSheet.create({
  container: { flex: 1 },

  header: {
    height: 60,
    marginTop: 40,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  headerTitle: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },

  row: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.06)",
    padding: 14,
    borderRadius: 14,
    marginBottom: 12,
  },

  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    marginRight: 12,
  },

  avatarPlaceholder: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#E6F14A",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },

  name: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 15,
  },

  loading: {
    flex: 1,
    backgroundColor: "#000",
    justifyContent: "center",
    alignItems: "center",
  },

  emptyText: {
    color: "#aaa",
    textAlign: "center",
    marginTop: 40,
  },
});
