import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import DateTimePicker, { DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import axios from "axios";
import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useState } from "react";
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
import { RootStackParamList } from "../../App";
import BottomNavbarPodcaster from "../../components/ui/BottomNavbarPodcaster";
import { API_BASE_URL } from "../config/api";

type Props = NativeStackScreenProps<RootStackParamList, "NewPost">;

export default function NewPostScreen({ navigation }: Props) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [hashtags, setHashtags] = useState("");
  const [connections, setConnections] = useState<any>({});
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([]);
  const [profileId, setProfileId] = useState<string | null>(null);
  const [image, setImage] = useState<string | null>(null);
  const [video, setVideo] = useState<{ uri: string; name: string } | null>(null);
  const [audio, setAudio] = useState<{ uri: string; name: string } | null>(null);
  const [scheduledDate, setScheduledDate] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [datePickerMode, setDatePickerMode] = useState<"date" | "time">("date");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = await AsyncStorage.getItem("token");
        if (!token) return;

        // 1. Fetch user's GetLate profile from backend
        const profileRes = await axios.get(
          `${API_BASE_URL}/api/podcaster/getlate-profile`,
          { headers: { Authorization: `Bearer ${token}` } }
        );

        if (profileRes.data.success) {
          setProfileId(profileRes.data.data.profileId);
        }

        // 2. Fetch connected accounts from backend
        const accountsRes = await axios.get(
          `${API_BASE_URL}/api/podcaster/getlate-accounts`,
          { headers: { Authorization: `Bearer ${token}` } }
        );

        if (accountsRes.data.success) {
          setConnections(accountsRes.data.data.connections || {});
        }
      } catch (err) {
        console.error("Failed to fetch GetLate data in NewPostScreen:", err);
      }
    };
    fetchData();
  }, []);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.8,
    });

    if (!result.canceled) {
      setImage(result.assets[0].uri);
    }
  };

  const pickVideo = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Videos,
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled) {
      const uri = result.assets[0].uri;
      const name = uri.split('/').pop() || "video.mp4";
      setVideo({ uri, name });
    }
  };

  const pickAudio = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: "audio/*",
      copyToCacheDirectory: true,
    });

    if (!result.canceled) {
      setAudio({ uri: result.assets[0].uri, name: result.assets[0].name });
    }
  };

  const uploadMedia = async (
    uri: string,
    fileName: string,
    profileId: string | null
  ): Promise<string | null> => {
    try {
      const apiKey = process.env.EXPO_PUBLIC_GETLATE_API_KEY;
      if (!apiKey || !profileId) return null;

      const ext = fileName.split(".").pop()?.toLowerCase();
      let contentType = "application/octet-stream";
      if (["jpg", "jpeg", "png"].includes(ext!)) contentType = "image/jpeg";
      if (["mp4", "mov"].includes(ext!)) contentType = "video/mp4";
      if (["mp3", "wav"].includes(ext!)) contentType = "audio/mpeg";

      // Step 1: Get Presigned URL
      console.log(`Requesting presigned URL for ${fileName}...`);
      const presignRes = await axios.post(
        "https://getlate.dev/api/v1/media/presign",
        {
          filename: fileName,
          contentType: contentType,
        },
        {
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
        }
      );

      const { uploadUrl, publicUrl } = presignRes.data;
      if (!uploadUrl || !publicUrl) {
        throw new Error("Failed to get upload/public URLs from presign");
      }

      console.log(`Uploading ${fileName} to storage...`);

      // Step 2: Upload binary data via PUT
      // In React Native/Expo, we need to fetch the local URI and send it as a blob or use XMLHttpRequest
      const response = await fetch(uri);
      const blob = await response.blob();

      await fetch(uploadUrl, {
        method: "PUT",
        body: blob,
        headers: {
          "Content-Type": contentType,
        },
      });

      console.log("Upload complete. Permanent URL:", publicUrl);
      return publicUrl;
    } catch (err: any) {
      console.error("Media upload failed:", err.response?.data || err.message);
      return null;
    }
  };



  const togglePlatform = (id: string) => {
    if (!connections[id]) {
      Toast.show({
        type: 'error',
        text1: 'Not Connected',
        text2: `Please connect your ${id} account in the profile section first.`
      });
      return;
    }
    setSelectedPlatforms(prev =>
      prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]
    );
  };

  const handleDateChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
    setShowDatePicker(false);
    if (selectedDate) {
      if (datePickerMode === "date") {
        setScheduledDate(selectedDate);
        // After picking date, automatically show time picker
        setTimeout(() => {
          setDatePickerMode("time");
          setShowDatePicker(true);
        }, 100);
      } else {
        // Update the existing date with picked time
        const newDate = new Date(scheduledDate || new Date());
        newDate.setHours(selectedDate.getHours());
        newDate.setMinutes(selectedDate.getMinutes());
        setScheduledDate(newDate);
      }
    }
  };

  const openDatePicker = () => {
    setDatePickerMode("date");
    setShowDatePicker(true);
  };

  const handlePublish = async () => {
    if (!title.trim() || !description.trim()) {
      Toast.show({
        type: 'error',
        text1: 'Input Required',
        text2: 'Please provide at least a title and description before publishing.'
      });
      return;
    }

    setLoading(true);
    try {
      // 1. Media Upload Step
      let imageUrl = null;
      let videoUrl = null;
      let audioUrl = null;

      if (image) {
        imageUrl = await uploadMedia(image, "cover.jpg", profileId);
      }
      if (video) {
        videoUrl = await uploadMedia(video.uri, video.name, profileId);
      }
      if (audio) {
        audioUrl = await uploadMedia(audio.uri, audio.name, profileId);
      }

      // 2. Social Publishing Logic
      if (selectedPlatforms.length > 0) {
        // Special check for Instagram
        if (selectedPlatforms.includes('instagram') && !imageUrl && !videoUrl) {
          Toast.show({
            type: 'error',
            text1: 'Instagram Requirement',
            text2: 'Instagram requires at least one image or video to publish.'
          });
          setLoading(false);
          return;
        }
        if (selectedPlatforms.includes('youtube') && !videoUrl) {
          Toast.show({
            type: 'error',
            text1: 'YouTube Requirement',
            text2: 'YouTube requires a video to publish.'
          });
          setLoading(false);
          return;
        }
        const apiKey = process.env.EXPO_PUBLIC_GETLATE_API_KEY;

        const postData: any = {
          content: `${title}\n\n${description}\n\n${hashtags}`,
          profileId: profileId,
          platforms: selectedPlatforms.map(p => ({
            platform: p,
            accountId: connections[p]?.accountId
          })),
          status: scheduledDate ? "scheduled" : "published"
        };

        if (scheduledDate) {
          postData.scheduledFor = scheduledDate.toISOString();
        }

        // Attach media if any
        const mediaItems = [];
        if (imageUrl) mediaItems.push({ url: imageUrl, type: 'image' });
        if (videoUrl) mediaItems.push({ url: videoUrl, type: 'video' });

        if (mediaItems.length > 0) {
          postData.mediaItems = mediaItems;
        }

        console.log("Publishing to GetLate:", JSON.stringify(postData, null, 2));

        const response = await axios.post("https://getlate.dev/api/v1/posts", postData, {
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json"
          }
        });

        console.log("GetLate Post Success:", response.data);

        // Track the post ID in backend for this user
        console.log("Attempting to extract post ID from response...");
        const postId = response.data.post?._id || response.data.post?.id || response.data.id || response.data._id || response.data.postId;
        console.log("Extracted post ID:", postId);

        if (postId) {
          try {
            const token = await AsyncStorage.getItem("token");
            if (token) {
              console.log(`Tracking post ${postId} in backend...`);
              const trackResponse = await axios.post(
                `${API_BASE_URL}/api/podcaster/track-getlate-post`,
                { postId },
                { headers: { Authorization: `Bearer ${token}` } }
              );
              console.log(`✅ Successfully tracked post ${postId}:`, trackResponse.data);
            } else {
              console.error("❌ No auth token found, cannot track post");
            }
          } catch (trackErr: any) {
            console.error("❌ Failed to track post ID:", trackErr.response?.data || trackErr.message);
            // Don't fail the whole operation if tracking fails
          }
        } else {
          console.error("❌ Could not extract post ID from GetLate response");
          console.error("Response structure:", JSON.stringify(response.data, null, 2));
        }

        const platNames = selectedPlatforms.map(p => p.charAt(0).toUpperCase() + p.slice(1)).join(", ");
        Toast.show({
          type: 'success',
          text1: scheduledDate ? "Scheduled! 📅" : "Success! 🚀",
          text2: scheduledDate
            ? `Episode scheduled to be shared to: ${platNames} on ${scheduledDate.toLocaleString()}`
            : `Episode shared to: ${platNames}`
        });
        navigation.goBack();
      } else {
        Toast.show({
          type: 'success',
          text1: scheduledDate ? "Scheduled! 📅" : "Success! 🚀",
          text2: scheduledDate
            ? `Episode scheduled for ElectraCast on ${scheduledDate.toLocaleString()}`
            : "Episode published to ElectraCast!"
        });
        navigation.goBack();
      }
    } catch (err: any) {
      console.error("Publishing error:", err.response?.data || err.message);
      const errMsg = err.response?.data?.error || err.response?.data?.message || err.message;
      Toast.show({
        type: 'error',
        text1: 'Publishing Failed',
        text2: `Error: ${errMsg}`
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
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            accessibilityLabel="Go back"
            accessibilityRole="button"
          >
            <Ionicons name="chevron-back" size={26} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>New Episode</Text>
          <View style={{ width: 26 }} />
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          {/* MEDIA UPLOAD SECTION */}
          <View style={styles.mediaContainer}>
            {/* IMAGE UPLOAD */}
            <TouchableOpacity
              style={[styles.mediaBox, image && styles.mediaBoxActive]}
              onPress={pickImage}
              activeOpacity={0.7}
              accessibilityLabel={image ? "Change cover image" : "Upload cover image"}
              accessibilityRole="button"
            >
              {image ? (
                <>
                  <Image source={{ uri: image }} style={styles.previewImage} />
                  <TouchableOpacity
                    style={styles.removeMediaBtn}
                    onPress={() => setImage(null)}
                  >
                    <Ionicons name="close" size={16} color="#fff" />
                  </TouchableOpacity>
                </>
              ) : (
                <>
                  <View style={styles.uploadIconCircleSmall}>
                    <Ionicons name="image-outline" size={24} color="#E6F14A" />
                  </View>
                  <Text style={styles.mediaBoxTitle}>Image</Text>
                  <Text style={styles.mediaBoxSubtitle}>JPG, PNG</Text>
                </>
              )}
            </TouchableOpacity>

            {/* VIDEO UPLOAD */}
            <TouchableOpacity
              style={[styles.mediaBox, video && styles.mediaBoxActive]}
              onPress={pickVideo}
              activeOpacity={0.7}
              accessibilityLabel={video ? "Change video" : "Upload video"}
              accessibilityRole="button"
            >
              {video ? (
                <View style={styles.audioPreview}>
                  <Ionicons name="videocam-outline" size={32} color="#E6F14A" />
                  <Text style={styles.audioName} numberOfLines={1}>{video.name}</Text>
                  <TouchableOpacity
                    style={styles.removeMediaBtn}
                    onPress={() => setVideo(null)}
                  >
                    <Ionicons name="close" size={16} color="#fff" />
                  </TouchableOpacity>
                </View>
              ) : (
                <>
                  <View style={styles.uploadIconCircleSmall}>
                    <Ionicons name="videocam-outline" size={24} color="#E6F14A" />
                  </View>
                  <Text style={styles.mediaBoxTitle}>Video</Text>
                  <Text style={styles.mediaBoxSubtitle}>MP4, MOV</Text>
                </>
              )}
            </TouchableOpacity>

            {/* AUDIO UPLOAD
            <TouchableOpacity
              style={[styles.mediaBox, audio && styles.mediaBoxActive]}
              onPress={pickAudio}
              activeOpacity={0.7}
            >
              {audio ? (
                <View style={styles.audioPreview}>
                  <Ionicons name="musical-notes-outline" size={32} color="#E6F14A" />
                  <Text style={styles.audioName} numberOfLines={1}>{audio.name}</Text>
                  <TouchableOpacity
                    style={styles.removeMediaBtn}
                    onPress={() => setAudio(null)}
                  >
                    <Ionicons name="close" size={16} color="#fff" />
                  </TouchableOpacity>
                </View>
              ) : (
                <>
                  <View style={styles.uploadIconCircleSmall}>
                    <Ionicons name="mic-outline" size={24} color="#E6F14A" />
                  </View>
                  <Text style={styles.mediaBoxTitle}>Audio</Text>
                  <Text style={styles.mediaBoxSubtitle}>MP3, WAV</Text>
                </>
              )}
            </TouchableOpacity> */}
          </View>

          {/* FORM FIELDS */}
          <View style={styles.formSection}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>EPISODE TITLE</Text>
              <TextInput
                placeholder="Give your episode a name..."
                placeholderTextColor="rgba(255,255,255,0.2)"
                style={styles.input}
                value={title}
                onChangeText={setTitle}
                accessibilityLabel="Episode title"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>DESCRIPTION</Text>
              <TextInput
                placeholder="What is this episode about?"
                placeholderTextColor="rgba(255,255,255,0.2)"
                style={[styles.input, styles.textArea]}
                multiline
                maxLength={300}
                value={description}
                onChangeText={setDescription}
              />
              <Text style={styles.counter}>{description.length}/300</Text>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>HASHTAGS</Text>
              <TextInput
                placeholder="e.g. #tech #lifestyle"
                placeholderTextColor="rgba(255,255,255,0.2)"
                style={styles.input}
                value={hashtags}
                onChangeText={setHashtags}
              />
              <View style={styles.tagWrapper}>
                <View style={styles.tagBadge}>
                  <Text style={styles.tagBadgeText}>#technology</Text>
                  <Ionicons name="close-circle" size={14} color="#777" />
                </View>
                <View style={styles.tagBadge}>
                  <Text style={styles.tagBadgeText}>#podcasting</Text>
                  <Ionicons name="close-circle" size={14} color="#777" />
                </View>
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>SCHEDULE PUBLISHING</Text>
              <TouchableOpacity style={styles.datePicker} onPress={openDatePicker}>
                <Ionicons name="calendar-outline" size={18} color="#E6F14A" />
                <Text style={[styles.datePickerText, scheduledDate && { color: "#E6F14A" }]}>
                  {scheduledDate
                    ? `Scheduled: ${scheduledDate.toLocaleDateString()} ${scheduledDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                    : "Set Date & Time (Optional)"}
                </Text>
                {scheduledDate && (
                  <TouchableOpacity
                    style={{ marginLeft: 'auto' }}
                    onPress={(e) => {
                      e.stopPropagation();
                      setScheduledDate(null);
                    }}
                  >
                    <Ionicons name="close-circle" size={18} color="#888" />
                  </TouchableOpacity>
                )}
              </TouchableOpacity>
            </View>

            {showDatePicker && (
              <DateTimePicker
                value={scheduledDate || new Date()}
                mode={datePickerMode}
                is24Hour={true}
                display="default"
                onChange={handleDateChange}
                minimumDate={new Date()}
              />
            )}

            {/* SOCIAL CONNECT */}
            <Text style={[styles.label, { marginTop: 24, marginBottom: 16 }]}>AUTO-POST TO SOCIALS</Text>
            <View style={styles.socialToggleRow}>
              {[
                { id: 'instagram', name: 'Instagram', icon: 'logo-instagram', color: '#E1306C' },
                { id: 'twitter', name: 'X (Twitter)', icon: 'logo-twitter', color: '#1DA1F2' },
                { id: 'facebook', name: 'Facebook', icon: 'logo-facebook', color: '#1877F2' },
                { id: 'bluesky', name: 'BlueSky', icon: 'cloud-outline', color: '#0085ff' },
                { id: 'youtube', name: 'YouTube', icon: 'logo-youtube', color: '#FF0000' },
              ].map((plat) => {
                const isConnected = !!connections[plat.id];
                const isSelected = selectedPlatforms.includes(plat.id);

                return (
                  <TouchableOpacity
                    key={plat.id}
                    style={[styles.socialItem, !isConnected && { opacity: 0.5 }]}
                    onPress={() => togglePlatform(plat.id)}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.socialIconBox, { backgroundColor: `${plat.color}22` }]}>
                      <Ionicons name={plat.icon as any} size={20} color={plat.color} />
                    </View>
                    <Text style={styles.socialName}>{plat.name}</Text>
                    <View style={[
                      styles.toggleTrack,
                      isSelected && { backgroundColor: `${plat.color}44`, alignItems: 'flex-end' },
                      !isSelected && { alignItems: 'flex-start' }
                    ]}>
                      <View style={[styles.toggleCircle, isSelected && { backgroundColor: plat.color }]} />
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* ACTION BUTTONS */}
            <TouchableOpacity
              style={[styles.mainPostBtn, loading && { opacity: 0.7 }]}
              onPress={handlePublish}
              disabled={loading}
              activeOpacity={0.8}
              accessibilityLabel={loading ? "Publishing episode" : "Publish episode"}
              accessibilityRole="button"
            >
              <Text style={styles.mainPostText}>{loading ? "Publishing..." : "Publish Episode"}</Text>
            </TouchableOpacity>

            {/* <TouchableOpacity style={styles.draftBtn} activeOpacity={0.7}>
              <Text style={styles.draftBtnText}>Save as Draft</Text>
            </TouchableOpacity> */}
          </View>
        </ScrollView>
      </LinearGradient>

      <BottomNavbarPodcaster
        activeTab="Create"
        onTabPress={(tab) => {
          if (tab === "Home") navigation.replace("PodcasterHome");
          if (tab === "Create") navigation.replace("Create");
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
    paddingBottom: 150,
  },

  /* MEDIA UPLOAD SECTION */
  mediaContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 30,
    gap: 12,
  },
  mediaBox: {
    flex: 1,
    height: 140,
    borderRadius: 24,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "rgba(255,255,255,0.15)",
    backgroundColor: "rgba(255,255,255,0.02)",
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
    position: 'relative',
  },
  mediaBoxActive: {
    borderStyle: 'solid',
    borderColor: '#E6F14A66',
    backgroundColor: 'rgba(230, 241, 74, 0.03)',
  },
  uploadIconCircleSmall: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(230, 241, 74, 0.1)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  mediaBoxTitle: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "800",
  },
  mediaBoxSubtitle: {
    color: "#666",
    fontSize: 11,
    marginTop: 2,
    fontWeight: "500",
  },
  previewImage: {
    width: '100%',
    height: '100%',
    borderRadius: 22,
  },
  audioPreview: {
    flex: 1,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 10,
  },
  audioName: {
    color: '#fff',
    fontSize: 12,
    marginTop: 8,
    textAlign: 'center',
    fontWeight: '600',
    paddingHorizontal: 10,
  },
  removeMediaBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(0,0,0,0.6)',
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },

  /* FORM ELEMENTS */
  formSection: {
    marginTop: 10,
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
  textArea: {
    height: 120,
    textAlignVertical: "top",
  },
  counter: {
    color: "#444",
    fontSize: 11,
    textAlign: "right",
    marginTop: 6,
    fontWeight: "700",
  },

  /* TAGS */
  tagWrapper: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 12,
  },
  tagBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
  },
  tagBadgeText: {
    color: "#eee",
    fontSize: 12,
    fontWeight: "600",
    marginRight: 6,
  },

  /* DATE PICKER */
  datePicker: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
  },
  datePickerText: {
    color: "#777",
    fontSize: 14,
    fontWeight: "600",
    marginLeft: 12,
  },

  /* SOCIALS */
  socialToggleRow: {
    marginBottom: 30,
  },
  socialItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.03)",
    padding: 12,
    borderRadius: 20,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
  },
  socialIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  socialName: {
    flex: 1,
    color: "#ddd",
    fontSize: 14,
    fontWeight: "700",
  },
  toggleTrack: {
    width: 36,
    height: 20,
    borderRadius: 10,
    backgroundColor: "rgba(255,255,255,0.1)",
    padding: 2,
    alignItems: "flex-end", // Simulated 'on' state
  },
  toggleCircle: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "#E6F14A",
  },

  /* BUTTONS */
  mainPostBtn: {
    backgroundColor: "#E6F14A",
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#E6F14A",
    shadowOpacity: 0.3,
    shadowRadius: 15,
    elevation: 8,
    marginTop: 20,
  },
  mainPostText: {
    color: "#000",
    fontSize: 16,
    fontWeight: "900",
  },
  draftBtn: {
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 12,
  },
  draftBtnText: {
    color: "#888",
    fontSize: 14,
    fontWeight: "800",
  },
});
