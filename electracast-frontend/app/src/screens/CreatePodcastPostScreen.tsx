import { Ionicons } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import * as ImagePicker from "expo-image-picker";
import { LinearGradient } from "expo-linear-gradient";
import React, { useState } from "react";
import {
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from "react-native";
import { RootStackParamList } from "../../App";
import BottomNavbarPodcaster from "../../components/ui/BottomNavbarPodcaster";
import { API_BASE_URL } from "../config/api";



type Props = NativeStackScreenProps<
  RootStackParamList,
  "CreatePodcastPost"
>;

export default function CreatePodcastPostScreen({ route, navigation }: Props) {
  const podcast = route.params?.podcast;
  const cover = route.params?.cover ?? null;

  const [caption, setCaption] = useState("");
  const [hashtags, setHashtags] = useState("#technology #ai");
  const [coverImage, setCoverImage] = useState<string | null>(cover);
  const [scheduleOn, setScheduleOn] = useState(false);
  const [date, setDate] = useState(new Date());
  const [pickerMode, setPickerMode] = useState<"date" | "time" | null>(null);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.9,
    });

    if (!result.canceled) {
      setCoverImage(result.assets[0].uri);
    }
  };

  if (!podcast) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: "#000",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <Text style={{ color: "#fff" }}>Missing podcast data</Text>
      </View>
    );
  }

  const handlePost = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/episodes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          podcastId: podcast.id,
          title: caption || podcast.title,
          description: caption,
          audioUrl: podcast.audioUrl,
          duration: "00:30",
          scheduledAt: scheduleOn ? date : null,
        }),
      });

      if (!res.ok) {
        throw new Error("Failed to create episode");
      }

      // ✅ SUCCESS FEEDBACK
      Alert.alert(
        "Success 🎉",
        "Podcast posted successfully",
        [
          {
            text: "OK",
            onPress: () => {
              // ✅ MOVE TO PODCASTER PROFILE
              navigation.reset({
                index: 0,
                routes: [{ name: "PodcasterProfile" }],
              });
            },
          },
        ],
        { cancelable: false }
      );
    } catch (err) {
      console.error(err);
      Alert.alert("Error", "Failed to post podcast. Please try again.");
    }
  };


  return (
    <View style={styles.screen}>
      <LinearGradient
        colors={["#0f0f0f", "#1a1a1a", "#2a2a00"]}
        style={styles.container}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 150 }}
        >
          {/* HEADER */}
          <View style={styles.header}>
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <Ionicons name="chevron-back" size={26} color="#fff" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Post Details</Text>
            <View style={{ width: 26 }} />
          </View>

          {/* IDENTITY CARD */}
          <View style={styles.identityRow}>
            <View style={styles.avatarContainer}>
              {coverImage ? (
                <Image source={{ uri: coverImage }} style={styles.avatarImg} />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Ionicons name="mic-outline" size={20} color="#E6F14A" />
                </View>
              )}
            </View>
            <View style={styles.identityInfo}>
              <Text style={styles.podcastDisplayName}>{podcast.title}</Text>
              <Text style={styles.postingAsLabel}>Posting to your feed</Text>
            </View>
          </View>

          {/* FORM FIELDS */}
          <View style={styles.formContainer}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>CAPTION</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                multiline
                placeholder="Tell your listeners about this episode..."
                placeholderTextColor="rgba(255,255,255,0.2)"
                value={caption}
                onChangeText={setCaption}
              />
            </View>

            {/* ARTWORK UPLOAD */}
            <Text style={styles.label}>EPISODE ARTWORK</Text>
            <TouchableOpacity style={styles.artworkUpload} onPress={pickImage} activeOpacity={0.8}>
              {coverImage ? (
                <Image source={{ uri: coverImage }} style={styles.fullArtwork} />
              ) : (
                <View style={styles.uploadPlaceholderContent}>
                  <Ionicons name="image-outline" size={28} color="#E6F14A" />
                  <Text style={styles.uploadCtaText}>Change Cover Image</Text>
                  <Text style={styles.uploadLimitText}>Optional: Drag & Drop or Click to Upload</Text>
                </View>
              )}
            </TouchableOpacity>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>HASHTAGS</Text>
              <TextInput
                style={styles.input}
                placeholder="#growth #lifestyle #tech"
                placeholderTextColor="rgba(255,255,255,0.2)"
                value={hashtags}
                onChangeText={setHashtags}
              />
              <View style={styles.tagPreviewRow}>
                {hashtags.split(' ').map((tag, i) => (
                  <View key={i} style={styles.miniTag}>
                    <Text style={styles.miniTagText}>{tag}</Text>
                  </View>
                ))}
              </View>
            </View>

            {/* SCHEDULE TOGGLE */}
            {/* <View style={styles.scheduleContainer}>
              <View style={styles.scheduleTextWrap}>
                <Text style={styles.scheduleMainTitle}>Schedule Publication</Text>
                <Text style={styles.scheduleSubTitle}>Publish at a specific time in the future</Text>
              </View>
              <Switch
                value={scheduleOn}
                onValueChange={setScheduleOn}
                trackColor={{ false: "#333", true: "#E6F14A55" }}
                thumbColor={scheduleOn ? "#E6F14A" : "#777"}
              />
            </View> */}

            {scheduleOn && (
              <View style={styles.pickerRow}>
                <TouchableOpacity
                  style={styles.pickerBox}
                  onPress={() => setPickerMode("date")}
                >
                  <Ionicons name="calendar-outline" size={16} color="#E6F14A" />
                  <Text style={styles.pickerText}>{date.toLocaleDateString()}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.pickerBox}
                  onPress={() => setPickerMode("time")}
                >
                  <Ionicons name="time-outline" size={16} color="#E6F14A" />
                  <Text style={styles.pickerText}>{date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>
                </TouchableOpacity>
              </View>
            )}

            {pickerMode && (
              <DateTimePicker
                value={date}
                mode={pickerMode}
                display="default"
                onChange={(event, selected) => {
                  setPickerMode(null);
                  if (selected) {
                    const newDate = new Date(date);
                    if (pickerMode === "date") {
                      newDate.setFullYear(selected.getFullYear(), selected.getMonth(), selected.getDate());
                    } else {
                      newDate.setHours(selected.getHours(), selected.getMinutes());
                    }
                    setDate(newDate);
                  }
                }}
              />
            )}

            {/* CTA */}
            <TouchableOpacity style={styles.publishMainBtn} onPress={handlePost}>
              <Text style={styles.publishBtnText}>Publish to Electracast</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>

        <BottomNavbarPodcaster
          activeTab="Create"
          onTabPress={(tab) => {
            if (tab === "Home") navigation.replace("PodcasterHome");
            if (tab === "Create") return;
            if (tab === "Chat") navigation.replace("Conversations");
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

  identityRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 24,
    marginBottom: 30,
    backgroundColor: "rgba(255,255,255,0.03)",
    paddingVertical: 16,
    marginHorizontal: 20,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
  },
  avatarContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(230, 241, 74, 0.1)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
    overflow: "hidden",
  },
  avatarImg: {
    width: "100%",
    height: "100%",
  },
  avatarPlaceholder: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  identityInfo: {
    flex: 1,
  },
  podcastDisplayName: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "800",
  },
  postingAsLabel: {
    color: "#666",
    fontSize: 12,
    fontWeight: "600",
  },

  formContainer: {
    paddingHorizontal: 24,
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
    marginLeft: 4,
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

  artworkUpload: {
    height: 200,
    borderRadius: 24,
    backgroundColor: "rgba(255,255,255,0.02)",
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "rgba(255,255,255,0.1)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 30,
    overflow: "hidden",
  },
  fullArtwork: {
    width: "100%",
    height: "100%",
  },
  uploadPlaceholderContent: {
    alignItems: "center",
  },
  uploadCtaText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "800",
    marginTop: 12,
  },
  uploadLimitText: {
    color: "#555",
    fontSize: 11,
    marginTop: 4,
    fontWeight: "600",
  },

  tagPreviewRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 12,
    gap: 8,
  },
  miniTag: {
    backgroundColor: "rgba(230, 241, 74, 0.1)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  miniTagText: {
    color: "#E6F14A",
    fontSize: 11,
    fontWeight: "800",
  },

  scheduleContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "rgba(255,255,255,0.03)",
    padding: 20,
    borderRadius: 24,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
  },
  scheduleTextWrap: {
    flex: 1,
  },
  scheduleMainTitle: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "800",
  },
  scheduleSubTitle: {
    color: "#666",
    fontSize: 12,
    fontWeight: "600",
    marginTop: 2,
  },

  pickerRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 30,
  },
  pickerBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.05)",
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
    gap: 10,
  },
  pickerText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "700",
  },

  publishMainBtn: {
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
  publishBtnText: {
    color: "#000",
    fontSize: 16,
    fontWeight: "900",
  },
});
