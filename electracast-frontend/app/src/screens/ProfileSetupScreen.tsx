import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import * as ImagePicker from "expo-image-picker";
import { LinearGradient } from "expo-linear-gradient";
import React, { useState } from "react";
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Toast from 'react-native-toast-message';
import { useSafeAreaInsets } from "react-native-safe-area-context";
import BottomNavbarPodcaster from "../../components/ui/BottomNavbarPodcaster";

import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../../App";
import { API_BASE_URL } from "../config/api";

type Props = NativeStackScreenProps<RootStackParamList, "ProfileSetup">;

export default function ProfileSetupScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const token = (route.params as any)?.token;

  const [username, setUsername] = useState("music_lover");
  const [bio, setBio] = useState("Getting Started");
  const [coverImage, setCoverImage] = useState<string | null>(null);
  const [logo, setLogo] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);

  /* 📸 IMAGE PICKER */
  const pickImage = async (setter: (uri: string) => void) => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
    });

    if (!result.canceled) {
      setter(result.assets[0].uri);
    }
  };

  /* 💾 SAVE PROFILE */
  const handleSave = async () => {
    const token = await AsyncStorage.getItem("token");

    if (!token) {
      Toast.show({
        type: 'error',
        text1: 'Session expired',
        text2: 'Please login again'
      });
      navigation.replace("Login");
      return;
    }

    try {
      setLoading(true);

      // Upload cover image if selected and is a local URI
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

      // Upload logo if selected and is a local URI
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

      // Save profile with uploaded image paths
      await axios.put(
        `${API_BASE_URL}/api/podcaster/profile`,
        {
          username,
          bio,
          coverImage: finalCoverImage,
          logo: finalLogo
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      navigation.replace("ThemeSetup");
    } catch (err) {
      console.error("Profile setup error:", err);
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Failed to save profile'
      });
    } finally {
      setLoading(false);
    }
  };


  return (
    <LinearGradient
      colors={["#000000", "#0a0a0a", "#1a1200"]}
      style={[styles.container, { paddingTop: insets.top + 10 }]}
    >
      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity disabled style={styles.backButton}>
          <Ionicons name="chevron-back" size={24} color="rgba(255,255,255,0.2)" />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Profile Setup</Text>

        <TouchableOpacity
          onPress={handleSave}
          disabled={loading}
          style={styles.saveButton}
        >
          <Text style={styles.saveText}>
            {loading ? "..." : "Next"}
          </Text>
        </TouchableOpacity>
      </View>

      {/* CONTENT */}
      <View style={styles.content}>
        <ScrollView showsVerticalScrollIndicator={false}>
          <View style={styles.glassCard}>
            {/* USERNAME */}
            <Text style={styles.label}>Choose a Username</Text>
            <View style={styles.inputContainer}>
              <Ionicons name="at" size={18} color="#FACC15" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                value={username}
                onChangeText={setUsername}
                placeholderTextColor="rgba(255,255,255,0.3)"
              />
            </View>

            {/* BIO */}
            <Text style={styles.label}>Bio</Text>
            <View style={styles.inputContainer}>
              <Ionicons name="information-circle-outline" size={18} color="#FACC15" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                value={bio}
                onChangeText={setBio}
                placeholderTextColor="rgba(255,255,255,0.3)"
              />
            </View>

            {/* COVER IMAGE */}
            <Text style={styles.label}>Cover Image</Text>
            <TouchableOpacity
              style={styles.coverBox}
              onPress={() => pickImage(setCoverImage)}
              activeOpacity={0.7}
            >
              {coverImage ? (
                <Image source={{ uri: coverImage }} style={styles.coverPreview} />
              ) : (
                <View style={styles.uploadPlaceholder}>
                  <View style={styles.uploadIconCircle}>
                    <Ionicons name="image-outline" size={24} color="#FACC15" />
                  </View>
                  <Text style={styles.uploadText}>Upload Cover Image</Text>
                  <Text style={styles.optionalText}>Recommended: 1600x400</Text>
                </View>
              )}
            </TouchableOpacity>

            {/* LOGO */}
            <Text style={styles.label}>Profile Logo</Text>
            <TouchableOpacity
              style={styles.logoCircle}
              onPress={() => pickImage(setLogo)}
              activeOpacity={0.7}
            >
              {logo ? (
                <Image source={{ uri: logo }} style={styles.logoPreview} />
              ) : (
                <View style={styles.uploadPlaceholder}>
                  <Ionicons name="camera-outline" size={28} color="#FACC15" />
                  <Text style={styles.uploadTextSmall}>Add Logo</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
          <View style={{ height: 100 }} />
        </ScrollView>
      </View>

      <BottomNavbarPodcaster onTabPress={() => { }} />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 24,
    marginBottom: 20,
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

  content: { paddingHorizontal: 20 },
  glassCard: {
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },

  label: {
    color: "rgba(255, 255, 255, 0.5)",
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 8,
    marginLeft: 4,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
    marginBottom: 20,
    paddingHorizontal: 12,
  },
  inputIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    paddingVertical: 12,
    color: "#fff",
    fontSize: 15,
    fontWeight: "500",
  },

  coverBox: {
    height: 120,
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "rgba(250, 204, 21, 0.4)",
    backgroundColor: "rgba(250, 204, 21, 0.03)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
    overflow: "hidden",
  },
  coverPreview: {
    width: "100%",
    height: "100%",
  },
  uploadPlaceholder: {
    alignItems: "center",
  },
  uploadIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(250, 204, 21, 0.1)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  uploadText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "700",
  },
  uploadTextSmall: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 4,
  },
  optionalText: {
    color: "rgba(255, 255, 255, 0.4)",
    fontSize: 11,
    marginTop: 2,
  },

  logoCircle: {
    width: 110,
    height: 110,
    borderRadius: 55,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "rgba(250, 204, 21, 0.4)",
    backgroundColor: "rgba(250, 204, 21, 0.03)",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginTop: 8,
    overflow: "hidden",
  },
  logoPreview: {
    width: "100%",
    height: "100%",
  },
});
