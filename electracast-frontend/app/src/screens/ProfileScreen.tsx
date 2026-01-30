import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import * as ImagePicker from "expo-image-picker";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import { RootStackParamList } from "../../App";
import { ProfileSkeleton } from "../../components/ui/SkeletonLayouts";
import { API_BASE_URL } from "../config/api";
import { useAudioPlayer } from "../context/AudioPlayerContext";


type Props = NativeStackScreenProps<RootStackParamList, "Profile">;

const MENU_ITEMS = [
  { icon: "lock-closed-outline", label: "Account Privacy", action: "privacy" },
  { icon: "bar-chart-outline", label: "Your Activity", action: "activity" },
  { icon: "notifications-outline", label: "Notifications", action: "notifications" },
  { icon: "time-outline", label: "Time Management", action: "time" },
  { icon: "ban-outline", label: "Blocked", action: "blocked" },
  { icon: "call-outline", label: "Contact Us", action: "contact" },
  { icon: "settings-outline", label: "Settings", action: "settings" },
];

const ProfileScreen = ({ navigation }: Props) => {
  const [username, setUsername] = useState("");
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const { stop } = useAudioPlayer();

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", () => {
      loadProfile();
    });

    return unsubscribe;
  }, [navigation]);


  /* 🔥 LOAD PROFILE */
  const loadProfile = async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      if (!token) return;

      const res = await fetch(`${API_BASE_URL}/api/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await res.json();

      if (data?.user?.name) {
        setUsername(data.user.name);
      }

      if (data?.user?.profileImage) {
        console.log('[ProfileScreen] ===== RAW VALUE FROM API =====');
        console.log('[ProfileScreen] Raw profileImage:', data.user.profileImage);
        console.log('[ProfileScreen] Type:', typeof data.user.profileImage);

        let imagePath = data.user.profileImage;

        // WORKAROUND: Fix doubled URLs from backend bug
        const doubledPrefix = `${API_BASE_URL}${API_BASE_URL}`;
        if (imagePath.startsWith(doubledPrefix)) {
          console.log('[ProfileScreen] Detected doubled URL, fixing...');
          imagePath = imagePath.replace(doubledPrefix, API_BASE_URL);
        }

        let imageUrl;

        console.log('[ProfileScreen] After fix - imagePath:', imagePath);
        console.log('[ProfileScreen] Starts with http://:', imagePath.startsWith('http://'));
        console.log('[ProfileScreen] Starts with https://:', imagePath.startsWith('https://'));

        if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
          imageUrl = imagePath;
          console.log('[ProfileScreen] Using as full URL');
        } else {
          // Remove leading slash to avoid double slashes
          imagePath = imagePath.startsWith('/') ? imagePath.substring(1) : imagePath;
          imageUrl = `${API_BASE_URL}/${imagePath}`;
          console.log('[ProfileScreen] Constructed URL from relative path');
        }

        console.log('[ProfileScreen] Final image URL:', imageUrl);
        setProfileImage(`${imageUrl}?v=${Date.now()}`);
      }
    } catch (err) {
      console.error("Failed to load profile", err);
    } finally {
      setLoading(false);
    }
  };

  /* 📸 PICK + UPLOAD IMAGE */
  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
    });

    if (result.canceled) return;

    try {
      setUploading(true);
      const token = await AsyncStorage.getItem("token");
      const uri = result.assets[0].uri;

      const formData = new FormData();
      formData.append("image", {
        uri,
        name: "profile.jpg",
        type: "image/jpeg",
      } as any);

      const res = await fetch(`${API_BASE_URL}/api/auth/upload-profile`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data",
        },
        body: formData,
      });

      const data = await res.json();

      if (data?.image) {
        let imagePath = data.image;
        let imageUrl;

        if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
          imageUrl = imagePath;
        } else {
          // Remove leading slash to avoid double slashes
          imagePath = imagePath.startsWith('/') ? imagePath.substring(1) : imagePath;
          imageUrl = `${API_BASE_URL}/${imagePath}`;
        }

        console.log('[ProfileScreen] Uploaded image URL:', imageUrl);
        setProfileImage(`${imageUrl}?v=${Date.now()}`);
      }
    } catch (err) {
      console.error("Image upload failed", err);
    } finally {
      setUploading(false);
    }
  };

  const handleLogout = async () => {
    await stop();
    try {
      await AsyncStorage.removeItem("token");
      await AsyncStorage.removeItem("user"); // optional, if you store user

      navigation.reset({
        index: 0,
        routes: [{ name: "Login" }],
      });
    } catch (err) {
      Alert.alert("Error", "Failed to log out. Please try again.");
    }
  };

  const confirmLogout = () => {
    Alert.alert(
      "Logout",
      "Are you sure you want to log out?",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Logout", style: "destructive", onPress: handleLogout },
      ]
    );
  };

  const handleMenuPress = (action: string) => {
    switch (action) {
      case "notifications":
        navigation.navigate("Notifications");
        break;
      case "contact":
        Linking.openURL("mailto:support@electracast.com?subject=Support Request");
        break;
      case "privacy":
        navigation.navigate("AccountPrivacy");
        break;
      case "settings":
        navigation.navigate("Settings");
        break;
      case "activity":
      case "time":
      case "blocked":
        Alert.alert("Coming Soon", "This feature is under development.");
        break;
    }
  };


  return (
    <LinearGradient colors={["#0f0f0f", "#1a1a1a", "#2a2a00"]} style={{ flex: 1 }}>
      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
          accessibilityLabel="Go back"
          accessibilityRole="button"
        >
          <Ionicons name="chevron-back" size={28} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Profile</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
      >
        {/* PROFILE CARD */}
        <View style={styles.profileCard}>
          <TouchableOpacity
            onPress={pickImage}
            style={styles.avatarWrapper}
            accessibilityLabel="Change profile picture"
            accessibilityHint="Opens image picker to select a new profile photo"
            accessibilityRole="button"
          >
            {profileImage ? (
              <View style={styles.avatarRing}>
                <Image source={{ uri: profileImage }} style={styles.avatar} />
              </View>
            ) : (
              <View style={styles.placeholder}>
                <Ionicons name="person" size={40} color="#666" />
              </View>
            )}

            {/* EDIT ICON */}
            <View style={styles.editIcon}>
              <Ionicons name="camera" size={18} color="#000" />
            </View>
          </TouchableOpacity>

          {uploading && (
            <ActivityIndicator color="#E6F14A" style={{ marginTop: 12 }} />
          )}

          {loading ? (
            <ProfileSkeleton />
          ) : (
            <>
              <Text style={styles.name}>{username}</Text>
              <Text style={styles.subtitle}>Listener</Text>
            </>
          )}
        </View>

        {/* MENU SECTIONS */}
        <View style={styles.menuContainer}>
          {/* Account Section */}
          <View style={styles.menuSection}>
            <Text style={styles.sectionTitle}>Account</Text>
            <View style={styles.menuCard}>
              {MENU_ITEMS.slice(0, 3).map((item, i) => (
                <TouchableOpacity
                  key={i}
                  style={[
                    styles.menuItem,
                    i < 2 && styles.menuItemBorder
                  ]}
                  onPress={() => handleMenuPress(item.action)}
                >
                  <View style={styles.menuLeft}>
                    <View style={styles.iconCircle}>
                      <Ionicons name={item.icon as any} size={20} color="#E6F14A" />
                    </View>
                    <Text style={styles.menuText}>{item.label}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color="#666" />
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Preferences Section */}
          <View style={styles.menuSection}>
            <Text style={styles.sectionTitle}>Preferences</Text>
            <View style={styles.menuCard}>
              {MENU_ITEMS.slice(3).map((item, i) => (
                <TouchableOpacity
                  key={i}
                  style={[
                    styles.menuItem,
                    i < 3 && styles.menuItemBorder
                  ]}
                  onPress={() => handleMenuPress(item.action)}
                >
                  <View style={styles.menuLeft}>
                    <View style={styles.iconCircle}>
                      <Ionicons name={item.icon as any} size={20} color="#E6F14A" />
                    </View>
                    <Text style={styles.menuText}>{item.label}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color="#666" />
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* LOGOUT BUTTON */}
          <View style={styles.logoutContainer}>
            <TouchableOpacity
              style={styles.logoutButton}
              onPress={confirmLogout}
              accessibilityLabel="Logout from account"
              accessibilityRole="button"
            >
              <Ionicons name="log-out-outline" size={22} color="#000" />
              <Text style={styles.logoutText}>Logout</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

    </LinearGradient>
  );
};

export default ProfileScreen;

/* ---------------- STYLES ---------------- */

const styles = StyleSheet.create({
  header: {
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 24,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "700",
  },
  profileCard: {
    alignItems: "center",
    marginTop: 20,
    marginHorizontal: 24,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 24,
    padding: 32,
    borderWidth: 1,
    borderColor: "rgba(230, 241, 74, 0.2)",
  },
  avatarWrapper: {
    position: "relative",
  },
  avatarRing: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 3,
    borderColor: "#E6F14A",
    alignItems: "center",
    justifyContent: "center",
    padding: 4,
  },
  avatar: {
    width: 110,
    height: 110,
    borderRadius: 55,
  },
  placeholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "rgba(255,255,255,0.1)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "rgba(230, 241, 74, 0.3)",
    borderStyle: "dashed",
  },
  editIcon: {
    position: "absolute",
    bottom: 0,
    right: 0,
    backgroundColor: "#E6F14A",
    borderRadius: 20,
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "#1a1a1a",
  },
  name: {
    color: "#fff",
    fontSize: 24,
    fontWeight: "700",
    marginTop: 16,
  },
  subtitle: {
    color: "#E6F14A",
    fontSize: 14,
    fontWeight: "600",
    marginTop: 4,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  menuContainer: {
    marginTop: 24,
    paddingHorizontal: 24,
  },
  menuSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    color: "#888",
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 12,
    marginLeft: 4,
  },
  menuCard: {
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    overflow: "hidden",
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 16,
    paddingHorizontal: 16,
  },
  menuItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.05)",
  },
  menuLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(230, 241, 74, 0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  menuText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "500",
  },
  logoutContainer: {
    marginTop: 32,
    marginBottom: 24,
  },
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#E6F14A",
    paddingVertical: 16,
    borderRadius: 16,
    gap: 8,
  },
  logoutText: {
    color: "#000",
    fontWeight: "700",
    fontSize: 16,
  },
});
