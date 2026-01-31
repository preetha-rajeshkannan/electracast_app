import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import * as ImagePicker from "expo-image-picker";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useState } from "react";
import {
  Image,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Toast from 'react-native-toast-message';
import { useSafeAreaInsets } from "react-native-safe-area-context";
import BottomNavbarPodcaster from "../../components/ui/BottomNavbarPodcaster";

const THEME_COLORS = [
  { name: "Neon Purple", value: "#9B5CFF" },
  { name: "Electric Blue", value: "#3DA5FF" },
  { name: "Sunset Orange", value: "#FF8A3D" },
  { name: "Mint Green", value: "#32E6A5" },
  { name: "Hot Pink", value: "#FF4FD8" },
  { name: "Gold", value: "#FFD23F" },
];

import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../../App";
import { API_BASE_URL } from "../config/api";

type Props = NativeStackScreenProps<RootStackParamList, "ThemeSetup">;

export default function ThemeSetupScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [selectedTheme, setSelectedTheme] = useState(THEME_COLORS[0]);
  const [roundedCorners, setRoundedCorners] = useState(true);
  const [useGradient, setUseGradient] = useState(true);
  const [saving, setSaving] = useState(false);

  // 🔥 profile data
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [coverImage, setCoverImage] = useState<string | null>(null);
  const [logo, setLogo] = useState<string | null>(null);

  /* ---------------------------------- */
  /* Fetch profile data (from DB)        */
  /* ---------------------------------- */
  useEffect(() => {
    const loadProfile = async () => {
      try {
        const token = await AsyncStorage.getItem("token");

        const res = await axios.get(
          `${API_BASE_URL}/api/podcaster/profile`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );

        setUsername(res.data.username);
        setBio(res.data.bio);
        setCoverImage(res.data.coverImage);
        setLogo(res.data.logo);

        // preload theme if exists
        if (res.data.themeColor) {
          const found = THEME_COLORS.find(
            (t) => t.value === res.data.themeColor
          );
          if (found) setSelectedTheme(found);
        }

        setRoundedCorners(res.data.roundedCorners ?? true);
        setUseGradient(res.data.useGradient ?? true);
      } catch (err) {
        console.log("Profile load failed");
      }
    };

    loadProfile();
  }, []);

  /* ---------------------------------- */
  /* Image picker                        */
  /* ---------------------------------- */
  const pickImage = async (setter: (uri: string) => void) => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
    });

    if (!result.canceled) {
      setter(result.assets[0].uri);
    }
  };

  /* 💾 SAVE THEME + IMAGES */
  const handleSave = async () => {
    try {
      setSaving(true);
      const token = await AsyncStorage.getItem("token");

      // Upload cover image if it's a new local URI
      let finalCoverImage = coverImage;
      if (coverImage && (coverImage.startsWith('file://') || coverImage.startsWith('content://'))) {
        const coverFormData = new FormData();
        coverFormData.append("image", {
          uri: coverImage,
          name: "cover.jpg",
          type: "image/jpeg",
        } as any);

        const coverRes = await fetch(`${API_BASE_URL}/api/podcaster/upload-cover`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "multipart/form-data",
          },
          body: coverFormData,
        });

        const coverData = await coverRes.json();
        if (coverData?.image) {
          finalCoverImage = coverData.image;
        }
      }

      // Upload logo if it's a new local URI
      let finalLogo = logo;
      if (logo && (logo.startsWith('file://') || logo.startsWith('content://'))) {
        const logoFormData = new FormData();
        logoFormData.append("image", {
          uri: logo,
          name: "logo.jpg",
          type: "image/jpeg",
        } as any);

        const logoRes = await fetch(`${API_BASE_URL}/api/podcaster/upload-logo`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "multipart/form-data",
          },
          body: logoFormData,
        });

        const logoData = await logoRes.json();
        if (logoData?.image) {
          finalLogo = logoData.image;
        }
      }

      await axios.put(
        `${API_BASE_URL}/api/podcaster/theme`,
        {
          themeColor: selectedTheme.value,
          roundedCorners,
          useGradient,
          coverImage: finalCoverImage,
          logo: finalLogo,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      navigation.replace("MetadataSetup");
    } catch (err) {
      console.error("Theme save error:", err);
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Failed to save theme'
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <LinearGradient
      colors={["#000000", "#0a0a0a", "#1a1200"]}
      style={[styles.container, { paddingTop: insets.top + 10 }]}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.replace("ProfileSetup")} style={styles.backButton}>
          <Ionicons name="chevron-back" size={24} color="#fff" />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Customize Theme</Text>

        <TouchableOpacity onPress={handleSave} style={styles.saveButton}>
          <Text style={styles.saveText}>
            {saving ? "..." : "Next"}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Color Theme */}
        <Text style={styles.sectionTitle}>BRAND COLOR</Text>
        <View style={styles.grid}>
          {THEME_COLORS.map((item) => {
            const active = selectedTheme.name === item.name;
            return (
              <TouchableOpacity
                key={item.name}
                style={[styles.colorCard, active && styles.activeCard]}
                onPress={() => setSelectedTheme(item)}
              >
                <View
                  style={[styles.colorDot, { backgroundColor: item.value }]}
                />
                <Text style={styles.cardText}>{item.name}</Text>
                {active && (
                  <Ionicons name="checkmark-circle" size={16} color="#FACC15" style={styles.checkIcon} />
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Style Options */}
        <Text style={styles.sectionTitle}>VISUAL STYLE</Text>
        <View style={styles.optionsCard}>
          <View style={styles.toggleRow}>
            <View>
              <Text style={styles.toggleText}>Rounded UI</Text>
              <Text style={styles.toggleSub}>Softened corners for a modern look</Text>
            </View>
            <Switch
              value={roundedCorners}
              onValueChange={setRoundedCorners}
              trackColor={{ false: "#333", true: "rgba(250, 204, 21, 0.4)" }}
              thumbColor={roundedCorners ? "#FACC15" : "#666"}
            />
          </View>

          <View style={[styles.toggleRow, { borderTopWidth: 1, borderColor: "rgba(255,255,255,0.05)", marginTop: 8, paddingTop: 16 }]}>
            <View>
              <Text style={styles.toggleText}>Enable Gradients</Text>
              <Text style={styles.toggleSub}>Add depth with smooth color blends</Text>
            </View>
            <Switch
              value={useGradient}
              onValueChange={setUseGradient}
              trackColor={{ false: "#333", true: "rgba(250, 204, 21, 0.4)" }}
              thumbColor={useGradient ? "#FACC15" : "#666"}
            />
          </View>
        </View>

        {/* Preview */}
        <Text style={styles.sectionTitle}>LIVE PREVIEW</Text>
        <View style={styles.previewOuter}>
          <View
            style={[
              styles.previewContainer,
              { borderRadius: roundedCorners ? 24 : 4 },
            ]}
          >
            {/* Cover */}
            {coverImage ? (
              <Image source={{ uri: coverImage }} style={styles.previewCover} />
            ) : (
              <LinearGradient
                colors={useGradient ? [selectedTheme.value, "#000"] : [selectedTheme.value, selectedTheme.value]}
                style={styles.previewCover}
              />
            )}

            {/* Logo */}
            <View style={styles.logoWrapper}>
              {logo ? (
                <Image source={{ uri: logo }} style={styles.previewLogo} />
              ) : (
                <View
                  style={[
                    styles.previewLogo,
                    { backgroundColor: selectedTheme.value },
                  ]}
                />
              )}

              <TouchableOpacity
                style={styles.cameraIcon}
                onPress={() => pickImage(setLogo)}
              >
                <Ionicons name="camera" size={12} color="#000" />
              </TouchableOpacity>
            </View>

            <View style={styles.previewContent}>
              <Text style={styles.previewTitle}>
                {username || "Podcast Name"}
              </Text>
              <Text style={styles.previewSub}>
                {bio || "Podcast bio and description placeholder"}
              </Text>
            </View>
          </View>
        </View>
        <View style={{ height: 120 }} />
      </ScrollView>

      <BottomNavbarPodcaster onTabPress={() => { }} />
    </LinearGradient>
  );
}

/* ---------------------------------- */
/* Styles                              */
/* ---------------------------------- */
const styles = StyleSheet.create({
  container: { flex: 1 },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 24,
    marginBottom: 24,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "900",
    letterSpacing: 0.5,
  },
  saveButton: {
    backgroundColor: "rgba(250, 204, 21, 0.1)",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(250, 204, 21, 0.2)",
  },
  saveText: {
    color: "#FACC15",
    fontSize: 14,
    fontWeight: "800",
  },

  sectionTitle: {
    color: "rgba(255, 255, 255, 0.4)",
    fontSize: 12,
    fontWeight: "800",
    marginLeft: 24,
    marginBottom: 12,
    letterSpacing: 1.5,
  },

  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 16,
    justifyContent: "space-between",
    marginBottom: 24,
  },
  colorCard: {
    width: "47%",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    alignItems: "center",
    flexDirection: "row",
  },
  activeCard: {
    borderColor: "#FACC15",
    backgroundColor: "rgba(250, 204, 21, 0.05)",
  },
  colorDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    marginRight: 12,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.2)",
  },
  cardText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "700",
    flex: 1,
  },
  checkIcon: {
    marginLeft: 4,
  },

  optionsCard: {
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    marginHorizontal: 20,
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.06)",
    marginBottom: 32,
  },
  toggleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  toggleText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 2,
  },
  toggleSub: {
    color: "rgba(255,255,255,0.4)",
    fontSize: 12,
    fontWeight: "500",
  },

  previewOuter: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  previewContainer: {
    overflow: "hidden",
    backgroundColor: "#0a0a0a",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 5,
  },
  previewCover: {
    width: "100%",
    height: 100,
  },

  logoWrapper: {
    position: "absolute",
    top: 60,
    alignSelf: "center",
  },
  previewLogo: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 4,
    borderColor: "#0a0a0a",
  },
  cameraIcon: {
    position: "absolute",
    bottom: 0,
    right: 0,
    backgroundColor: "#FACC15",
    borderRadius: 12,
    padding: 6,
    borderWidth: 2,
    borderColor: "#0a0a0a",
  },

  previewContent: {
    marginTop: 50,
    padding: 20,
    alignItems: "center",
  },
  previewTitle: {
    color: "#fff",
    fontWeight: "900",
    fontSize: 18,
    textAlign: "center",
    marginBottom: 4,
  },
  previewSub: {
    textAlign: "center",
    color: "rgba(255, 255, 255, 0.5)",
    fontSize: 13,
    lineHeight: 18,
  },
});
