import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { LinearGradient } from "expo-linear-gradient";
import React, { useState } from "react";
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import BottomNavbarPodcaster from "../../components/ui/BottomNavbarPodcaster";

const TITLE_OPTIONS = [
  { label: "UPPERCASE", value: "uppercase" },
  { label: "Title Case", value: "titlecase" },
  { label: "Lowercase", value: "lowercase" },
  { label: "No Change", value: "none" },
];

import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { ScrollView } from "react-native";
import { RootStackParamList } from "../../App";
import { API_BASE_URL } from "../config/api";

type Props = NativeStackScreenProps<RootStackParamList, "MetadataSetup">;

export default function MetadataSetupScreen({ navigation }: Props) {
  const [titleFormat, setTitleFormat] = useState("titlecase");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [hashtags, setHashtags] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  const parsedHashtags = hashtags
    .split(" ")
    .filter((t) => t.startsWith("#"));

  const handleSave = async () => {
    try {
      setSaving(true);
      const token = await AsyncStorage.getItem("token");

      await axios.put(
        `${API_BASE_URL}/api/podcaster/metadata`,
        {
          titleFormat,
          hashtags: parsedHashtags,
          description,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      navigation.reset({
        index: 0,
        routes: [{ name: "PodcasterProfile" }],
      });

    } catch (err) {
      console.log(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <LinearGradient
      colors={["#000000", "#0a0a0a", "#1a1200"]}
      style={styles.container}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.replace("ThemeSetup")} style={styles.backButton}>
          <Ionicons name="chevron-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Metadata</Text>
        <TouchableOpacity onPress={handleSave} style={styles.saveButton}>
          <Text style={styles.saveText}>
            {saving ? "..." : "Finish"}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          <Text style={styles.sectionHeader}>Define your content organization rules</Text>

          <View style={styles.glassCard}>
            {/* Title Formatting */}
            <Text style={styles.label}>Title Normalization</Text>
            <TouchableOpacity
              style={[styles.dropdown, dropdownOpen && styles.dropdownActive]}
              onPress={() => setDropdownOpen(!dropdownOpen)}
              activeOpacity={0.7}
            >
              <Text style={styles.dropdownValue}>
                {TITLE_OPTIONS.find((o) => o.value === titleFormat)?.label}
              </Text>
              <Ionicons
                name={dropdownOpen ? "chevron-up" : "chevron-down"}
                size={18}
                color="#FACC15"
              />
            </TouchableOpacity>

            {dropdownOpen && (
              <View style={styles.dropdownMenu}>
                {TITLE_OPTIONS.map((item) => (
                  <TouchableOpacity
                    key={item.value}
                    style={styles.dropdownItem}
                    onPress={() => {
                      setTitleFormat(item.value);
                      setDropdownOpen(false);
                    }}
                  >
                    <Text style={[styles.dropdownItemText, titleFormat === item.value && styles.activeItemText]}>
                      {item.label}
                    </Text>
                    {titleFormat === item.value && (
                      <Ionicons name="checkmark-circle" size={18} color="#FACC15" />
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {/* Hashtags */}
            <Text style={[styles.label, { marginTop: 24 }]}>Default Hashtags</Text>
            <View style={styles.inputContainer}>
              <Ionicons name="pricetag-outline" size={18} color="#FACC15" style={styles.inputIcon} />
              <TextInput
                placeholder="#technology #education"
                placeholderTextColor="rgba(255,255,255,0.3)"
                style={styles.input}
                value={hashtags}
                onChangeText={setHashtags}
              />
            </View>

            <View style={styles.tagRow}>
              {parsedHashtags.map((tag) => (
                <View key={tag} style={styles.tag}>
                  <Text style={styles.tagText}>{tag}</Text>
                </View>
              ))}
            </View>

            {/* Description */}
            <Text style={[styles.label, { marginTop: 12 }]}>Appended Description</Text>
            <View style={styles.textAreaContainer}>
              <TextInput
                placeholder="Content to append to all your RSS imports..."
                placeholderTextColor="rgba(255,255,255,0.3)"
                style={styles.textArea}
                multiline
                value={description}
                onChangeText={setDescription}
                maxLength={300}
              />
              <Text style={styles.counter}>{description.length}/300</Text>
            </View>
          </View>
        </View>
        <View style={{ height: 120 }} />
      </ScrollView>

      <BottomNavbarPodcaster onTabPress={() => { }} />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 60 },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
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
  sectionHeader: {
    color: "rgba(255, 255, 255, 0.5)",
    fontSize: 14,
    fontWeight: "500",
    marginBottom: 24,
    marginLeft: 4,
  },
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
    marginBottom: 10,
    marginLeft: 4,
  },

  dropdown: {
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 14,
    padding: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
  },
  dropdownActive: {
    borderColor: "#FACC15",
    backgroundColor: "rgba(250, 204, 21, 0.05)",
  },
  dropdownValue: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "600",
  },

  dropdownMenu: {
    backgroundColor: "#111",
    borderRadius: 16,
    marginTop: 8,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
    overflow: "hidden",
  },
  dropdownItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.05)",
    alignItems: "center",
  },
  dropdownItemText: {
    color: "rgba(255, 255, 255, 0.6)",
    fontSize: 14,
    fontWeight: "500",
  },
  activeItemText: {
    color: "#fff",
    fontWeight: "700",
  },

  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
    paddingHorizontal: 16,
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    paddingVertical: 14,
    color: "#fff",
    fontSize: 15,
    fontWeight: "500",
  },

  tagRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 12,
  },
  tag: {
    backgroundColor: "rgba(250, 204, 21, 0.1)",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "rgba(250, 204, 21, 0.2)",
  },
  tagText: {
    color: "#FACC15",
    fontSize: 12,
    fontWeight: "700",
  },

  textAreaContainer: {
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
    padding: 16,
    height: 140,
  },
  textArea: {
    flex: 1,
    color: "#fff",
    fontSize: 15,
    fontWeight: "500",
    textAlignVertical: "top",
  },
  counter: {
    color: "rgba(255, 255, 255, 0.3)",
    fontSize: 11,
    fontWeight: "600",
    textAlign: "right",
    marginTop: 4,
  },
});
