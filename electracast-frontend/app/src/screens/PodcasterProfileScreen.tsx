import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { CommonActions, useFocusEffect } from '@react-navigation/native';
import axios from "axios";
import * as ImagePicker from "expo-image-picker";
import { LinearGradient } from "expo-linear-gradient";
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Toast from 'react-native-toast-message';
import BottomNavbarPodcaster from "../../components/ui/BottomNavbarPodcaster";
import { PodcasterProfileSkeleton } from "../../components/ui/SkeletonLayouts";
import { API_BASE_URL } from "../config/api";

export default function PodcasterProfileScreen({ navigation }: any) {
  const [data, setData] = useState<any>(null);
  const [ownedCommunity, setOwnedCommunity] = useState<any>(null);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  /* 🛠️ URL NORMALIZATION */
  const getFullImageUrl = (path: string | null) => {
    if (!path) return null;
    if (
      path.startsWith('http://') ||
      path.startsWith('https://') ||
      path.startsWith('file://') ||
      path.startsWith('content://') ||
      path.startsWith('data:')
    ) {
      if (path.includes('localhost') || path.includes('127.0.0.1')) {
        return path.replace(/http:\/\/(localhost|127\.0\.0\.1):[0-9]+/, API_BASE_URL);
      }
      return path;
    }
    const cleanPath = path.startsWith('/') ? path.substring(1) : path;
    return `${API_BASE_URL}/${cleanPath}`;
  };

  useFocusEffect(
    useCallback(() => {
      const loadProfile = async () => {
        const token = await AsyncStorage.getItem("token");

        try {
          const res = await axios.get(
            `${API_BASE_URL}/api/podcaster/profile-page`,
            {
              headers: { Authorization: `Bearer ${token}` },
            }
          );

          // Normalize URLs in fetched data
          const profileData = res.data;
          if (profileData.coverImage) profileData.coverImage = getFullImageUrl(profileData.coverImage);
          if (profileData.logo) profileData.logo = getFullImageUrl(profileData.logo);

          setData(profileData);

          // Check for owned community
          const userStr = await AsyncStorage.getItem("user");
          const user = userStr ? JSON.parse(userStr) : null;
          const pId = user?.podcasterId || user?.id;

          if (pId) {
            try {
              const commRes = await axios.get(`${API_BASE_URL}/api/community/by-creator/${pId}`, {
                headers: { Authorization: `Bearer ${token}` },
              });
              const comm = commRes.data.community || commRes.data.communities?.[0];
              setOwnedCommunity(comm);
            } catch (e) {
              console.log("No community found for podcaster");
              setOwnedCommunity(null); // Clear state if not found (critical for sync)
            }
          } else {
            setOwnedCommunity(null);
          }
        } catch (error) {
          console.error("Failed to load profile:", error);
        }
      };

      loadProfile();
    }, [])
  );

  const pickCoverImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
      aspect: [16, 9],
    });

    if (result.canceled) return;

    try {
      setUploadingCover(true);
      const token = await AsyncStorage.getItem("token");
      const uri = result.assets[0].uri;

      const formData = new FormData();
      formData.append("image", {
        uri,
        name: "cover.jpg",
        type: "image/jpeg",
      } as any);

      const res = await fetch(`${API_BASE_URL}/api/podcaster/upload-cover`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data",
        },
        body: formData,
      });

      const responseData = await res.json();
      if (responseData?.image) {
        setData({ ...data, coverImage: getFullImageUrl(responseData.image) });
      }
    } catch (err) {
      console.error("Cover image upload failed", err);
    } finally {
      setUploadingCover(false);
    }
  };

  const pickLogo = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
    });

    if (result.canceled) return;

    try {
      setUploadingLogo(true);
      const token = await AsyncStorage.getItem("token");
      const uri = result.assets[0].uri;

      const formData = new FormData();
      formData.append("image", {
        uri,
        name: "logo.jpg",
        type: "image/jpeg",
      } as any);

      const res = await fetch(`${API_BASE_URL}/api/podcaster/upload-logo`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data",
        },
        body: formData,
      });

      const responseData = await res.json();
      if (responseData?.image) {
        setData({ ...data, logo: getFullImageUrl(responseData.image) });
      }
    } catch (err) {
      console.error("Logo upload failed", err);
    } finally {
      setUploadingLogo(false);
    }
  };

  if (!data) return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <LinearGradient colors={["#0f0f0f", "#1a1a1a", "#2a2a00"]} style={{ flex: 1 }}>
        <PodcasterProfileSkeleton />
      </LinearGradient>
    </View>
  );

  return (
    <View style={styles.screen}>
      <LinearGradient
        colors={["#0f0f0f", "#1a1a1a", "#2a2a00"]}
        style={styles.shell}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 120 }}
        >
          {/* HEADER */}
          <View style={styles.header}>
            <TouchableOpacity
              onPress={() => navigation.replace("PodcasterHome")}
              accessibilityLabel="Go back"
              accessibilityRole="button"
            >
              <Ionicons name="chevron-back" size={26} color="#fff" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Profile</Text>
            <TouchableOpacity>
              {/* <Ionicons name="settings-outline" size={22} color="#fff" /> */}
            </TouchableOpacity>
          </View>

          {/* COVER */}
          <View style={styles.coverWrapper}>
            {data.coverImage ? (
              <Image source={{ uri: data.coverImage }} style={styles.cover} />
            ) : (
              <View style={styles.coverPlaceholder} />
            )}
            <LinearGradient
              colors={["transparent", "rgba(15,15,15,0.8)"]}
              style={styles.coverOverlay}
            />
            {/* Edit Cover Button */}
            <TouchableOpacity
              style={styles.editCoverBtn}
              onPress={pickCoverImage}
              disabled={uploadingCover}
              accessibilityLabel="Change cover image"
              accessibilityRole="button"
            >
              {uploadingCover ? (
                <ActivityIndicator color="#000" size="small" />
              ) : (
                <Ionicons name="camera" size={20} color="#000" />
              )}
            </TouchableOpacity>
          </View>

          {/* AVATAR AREA */}
          <View style={styles.avatarWrapper}>
            {data.logo ? (
              <Image source={{ uri: data.logo }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarPlaceholder} />
            )}
            {/* Edit Logo Button */}
            <TouchableOpacity
              style={styles.editLogoBtn}
              onPress={pickLogo}
              disabled={uploadingLogo}
              accessibilityLabel="Change profile logo"
              accessibilityRole="button"
            >
              {uploadingLogo ? (
                <ActivityIndicator color="#000" size="small" />
              ) : (
                <Ionicons name="camera" size={18} color="#000" />
              )}
            </TouchableOpacity>
          </View>

          {/* INFO */}
          <Text style={styles.username}>@{data.username}</Text>
          <Text style={styles.bio}>{data.bio || "No bio available yet. Tell your listeners about yourself!"}</Text>

          <View style={styles.statsRow}>
            <StatCard

              label="Likes"
              value={data.likesCount?.toLocaleString() || "0"}
            />
            <StatCard
              label="Followers"
              value={data.followersCount?.toLocaleString() || "0"}
            />
            <StatCard
              label="Episodes"
              value={data.episodesCount?.toLocaleString() || "0"}
            />
          </View>

          {/* CONNECTED ACCOUNTS */}
          {/* <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Connected Accounts</Text>
              <Text style={styles.seeMore}>Edit ›</Text>
            </View>

            <AccountRow
              icon="logo-instagram"
              label="Instagram"
              value={data.social?.instagram || "Not Connected"}
              connected={!!data.social?.instagram}
            />
            <AccountRow
              icon="logo-linkedin"
              label="LinkedIn"
              value={data.social?.linkedin || "Not Connected"}
              connected={!!data.social?.linkedin}
            />
          </View> */}

          {/* SETTINGS LIST */}
          <View style={{ marginTop: 24 }}>
            {/* <SettingRow icon="lock-closed-outline" label="Account Privacy" />
            <SettingRow icon="shield-checkmark-outline" label="Security & Safety" /> */}
            <SettingRow
              icon="people-outline"
              label={ownedCommunity ? "Manage Community" : "Create Community"}
              onPress={() => {
                if (ownedCommunity) {
                  navigation.navigate("CommunityChat", {
                    communityId: ownedCommunity.id,
                    name: ownedCommunity.name,
                    isCreator: true
                  });
                } else {
                  navigation.navigate("CreateCommunity");
                }
              }}
            />
          </View>

          {/* LOGOUT */}
          <TouchableOpacity
            style={styles.logout}
            onPress={() => {
              AsyncStorage.clear();
              Toast.show({
                type: 'success',
                text1: 'Signed Out',
                text2: 'You have been logged out successfully.'
              });
              navigation.dispatch(
                CommonActions.reset({
                  index: 0,
                  routes: [{ name: 'Login' }],
                })
              );
            }}
            accessibilityLabel="Log out of account"
            accessibilityRole="button"
          >
            <Ionicons name="log-out-outline" size={20} color="#ff4444" />
            <Text style={styles.logoutText}>Log Out Account</Text>
          </TouchableOpacity>
        </ScrollView>

        <BottomNavbarPodcaster
          activeTab="User"
          onTabPress={(tab) => {
            if (tab === "Home") navigation.navigate("PodcasterHome");
            if (tab === "Create") navigation.navigate("Create");
            if (tab === "Chat") navigation.navigate("Conversations");
            if (tab === "User") return;
          }}
        />
      </LinearGradient>
    </View>
  );
}

/* ---------------- Components ---------------- */

const StatCard = ({ label, value, icon, highlight }: any) => (
  <View style={[styles.statCard, highlight && styles.statCardHighlight]}>
    {icon && <Ionicons name={icon} size={14} color={highlight ? "#E6F14A" : "#888"} style={{ marginBottom: 4 }} />}
    <Text style={[styles.statValue, highlight && { color: "#E6F14A" }]}>{value}</Text>
    <Text style={[styles.statLabel, highlight && { color: "#E6F14A", opacity: 0.8 }]}>{label}</Text>
  </View>
);

const AccountRow = ({ icon, label, value, connected }: any) => (
  <View style={styles.accountRow}>
    <Ionicons name={icon} size={18} color="#fff" />
    <View style={{ flex: 1, marginLeft: 10 }}>
      <Text style={styles.accountLabel}>{label}</Text>
      <Text style={styles.accountValue}>{value}</Text>
    </View>
    <TouchableOpacity
      style={[
        styles.accountButton,
        connected ? styles.disconnect : styles.connect,
      ] as any}
    >
      <Text style={styles.accountBtnText}>
        {connected ? "Disconnect" : "Connect"}
      </Text>
    </TouchableOpacity>
  </View>
);

const SettingRow = ({ icon, label, onPress }: any) => (
  <TouchableOpacity style={styles.settingRow} onPress={onPress}>
    <Ionicons name={icon} size={18} color="#fff" />
    <Text style={styles.settingText}>{label}</Text>
    <Ionicons name="chevron-forward" size={16} color="#777" />
  </TouchableOpacity>
);

/* ---------------- Styles ---------------- */

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#000",
  },
  shell: {
    flex: 1,
  },

  /* HEADER */
  header: {
    height: 60,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    marginTop: 40,
  },
  headerTitle: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "900",
    letterSpacing: 0.5,
  },

  /* COVER */
  coverWrapper: {
    width: "100%",
    height: 180,
  },
  cover: {
    width: "100%",
    height: "100%",
  },
  coverPlaceholder: {
    flex: 1,
    backgroundColor: "#1a1a1a",
  },
  coverOverlay: {
    ...StyleSheet.absoluteFillObject,
  },

  /* AVATAR */
  avatarWrapper: {
    width: 100,
    height: 100,
    alignSelf: "center",
    marginTop: -50,
    position: 'relative',
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 4,
    borderColor: "#0f0f0f",
  },
  avatarPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#333",
    borderWidth: 4,
    borderColor: "#0f0f0f",
  },

  /* INFO */
  username: {
    color: "#fff",
    fontSize: 22,
    fontWeight: "900",
    textAlign: "center",
    marginTop: 12,
  },
  bio: {
    color: "#aaa",
    fontSize: 14,
    textAlign: "center",
    marginHorizontal: 40,
    marginTop: 6,
    lineHeight: 20,
  },

  /* STATS */
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    marginTop: 24,
  },
  statCard: {
    backgroundColor: "rgba(255,255,255,0.05)",
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: "center",
    width: "30%",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  statCardHighlight: {
    borderColor: "rgba(230, 241, 74, 0.2)",
    backgroundColor: "rgba(230, 241, 74, 0.05)",
  },
  statValue: {
    color: "#E6F14A",
    fontSize: 18,
    fontWeight: "900",
  },
  statLabel: {
    color: "#888",
    fontSize: 11,
    fontWeight: "700",
    marginTop: 4,
    textTransform: "uppercase",
  },

  /* SECTION */
  section: {
    paddingHorizontal: 20,
    marginTop: 32,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  sectionTitle: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "900",
  },
  seeMore: {
    color: "#E6F14A",
    fontSize: 12,
    fontWeight: "700",
  },

  /* ACCOUNTS */
  accountRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.05)",
    padding: 14,
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  accountLabel: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "700",
  },
  accountValue: {
    color: "#777",
    fontSize: 12,
    fontWeight: "500",
    marginTop: 2,
  },
  accountButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
  },
  connect: {
    backgroundColor: "#E6F14A"
  },
  disconnect: {
    backgroundColor: "rgba(255,255,255,0.1)"
  },
  accountBtnText: {
    color: "#000",
    fontWeight: "900",
    fontSize: 12,
  },

  /* SETTINGS */
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.03)",
    marginHorizontal: 20,
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
  },
  settingText: {
    flex: 1,
    color: "#eee",
    fontSize: 15,
    fontWeight: "600",
    marginLeft: 14,
  },

  /* LOGOUT */
  logout: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(255,68,68,0.1)",
    marginHorizontal: 20,
    marginTop: 30,
    paddingVertical: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255,68,68,0.2)",
  },
  logoutText: {
    color: "#ff4444",
    fontWeight: "700",
    fontSize: 15,
    marginLeft: 8,
  },

  /* EDIT BUTTONS */
  editCoverBtn: {
    position: "absolute",
    top: 16,
    right: 16,
    backgroundColor: "#E6F14A",
    borderRadius: 20,
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#1a1a1a",
  },
  editLogoBtn: {
    position: "absolute",
    bottom: 0,
    right: 0,
    backgroundColor: "#E6F14A",
    borderRadius: 18,
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#1a1a1a",
  },
});
