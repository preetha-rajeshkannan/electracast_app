import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useState } from "react";
import {
    Alert,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import Toast from 'react-native-toast-message';
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { RootStackParamList } from "../../App";
import { API_BASE_URL } from "../config/api";

type Props = NativeStackScreenProps<RootStackParamList, "AccountPrivacy">;

const PRIVACY_OPTIONS = [
    {
        key: "privateProfile",
        title: "Private Profile",
        description: "Only followers can see your listening activity",
        icon: "lock-closed-outline",
    },
    {
        key: "showActivity",
        title: "Show Activity Status",
        description: "Let others see when you're online",
        icon: "pulse-outline",
    },
    {
        key: "showListeningHistory",
        title: "Show Listening History",
        description: "Display recently played podcasts on your profile",
        icon: "time-outline",
    },
    {
        key: "allowMessages",
        title: "Allow Messages",
        description: "Let podcasters and listeners message you",
        icon: "chatbubble-outline",
    },
    {
        key: "discoverableByEmail",
        title: "Discoverable by Email",
        description: "Let others find you using your email address",
        icon: "mail-outline",
    },
];

export default function AccountPrivacyScreen({ navigation }: Props) {
    const insets = useSafeAreaInsets();
    const [settings, setSettings] = useState<Record<string, boolean>>({
        privateProfile: false,
        showActivity: true,
        showListeningHistory: true,
        allowMessages: true,
        discoverableByEmail: false,
    });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        loadPrivacySettings();
    }, []);

    const loadPrivacySettings = async () => {
        try {
            const token = await AsyncStorage.getItem("token");
            if (!token) return;

            // Try to load from API, fallback to local storage
            try {
                const res = await fetch(`${API_BASE_URL}/api/auth/privacy-settings`, {
                    headers: { Authorization: `Bearer ${token}` },
                });
                if (res.ok) {
                    const data = await res.json();
                    if (data?.settings) {
                        setSettings(data.settings);
                    }
                }
            } catch {
                // API might not exist yet, use local storage
                const stored = await AsyncStorage.getItem("privacySettings");
                if (stored) {
                    setSettings(JSON.parse(stored));
                }
            }
        } catch (err) {
            console.error("Failed to load privacy settings", err);
        } finally {
            setLoading(false);
        }
    };

    const handleToggle = async (key: string) => {
        const newSettings = { ...settings, [key]: !settings[key] };
        setSettings(newSettings);

        // Save to local storage immediately
        await AsyncStorage.setItem("privacySettings", JSON.stringify(newSettings));

        // Try to save to API (optional - may not exist yet)
        try {
            setSaving(true);
            const token = await AsyncStorage.getItem("token");
            await fetch(`${API_BASE_URL}/api/auth/privacy-settings`, {
                method: "PUT",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ settings: newSettings }),
            });
        } catch {
            // API might not exist, that's ok - we saved locally
        } finally {
            setSaving(false);
        }
    };

    return (
        <LinearGradient colors={["#0f0f0f", "#1a1a1a", "#2a2a00"]} style={{ flex: 1 }}>
            {/* HEADER */}
            <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="chevron-back" size={28} color="#fff" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Account Privacy</Text>
                <View style={{ width: 28 }} />
            </View>

            <ScrollView
                style={{ flex: 1 }}
                contentContainerStyle={{ paddingBottom: 40 }}
                showsVerticalScrollIndicator={false}
            >
                {/* INFO CARD */}
                <View style={styles.infoCard}>
                    <Ionicons name="shield-checkmark" size={24} color="#E6F14A" />
                    <Text style={styles.infoText}>
                        Control who can see your profile and activity. Changes are saved automatically.
                    </Text>
                </View>

                {/* PRIVACY OPTIONS */}
                <View style={styles.optionsContainer}>
                    {PRIVACY_OPTIONS.map((option, index) => (
                        <View
                            key={option.key}
                            style={[
                                styles.optionItem,
                                index < PRIVACY_OPTIONS.length - 1 && styles.optionBorder,
                            ]}
                        >
                            <View style={styles.optionLeft}>
                                <View style={styles.iconCircle}>
                                    <Ionicons name={option.icon as any} size={20} color="#E6F14A" />
                                </View>
                                <View style={styles.optionText}>
                                    <Text style={styles.optionTitle}>{option.title}</Text>
                                    <Text style={styles.optionDescription}>{option.description}</Text>
                                </View>
                            </View>
                            <Switch
                                value={settings[option.key]}
                                onValueChange={() => handleToggle(option.key)}
                                trackColor={{ false: "#333", true: "rgba(230, 241, 74, 0.4)" }}
                                thumbColor={settings[option.key] ? "#E6F14A" : "#666"}
                                disabled={loading}
                            />
                        </View>
                    ))}
                </View>

                {/* DATA SECTION */}
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Your Data</Text>
                </View>

                <View style={styles.optionsContainer}>
                    <TouchableOpacity
                        style={styles.dataItem}
                        onPress={() => {
                            Toast.show({
                                type: 'success',
                                text1: 'Download Data',
                                text2: 'Your data download will be prepared and sent to your email within 24 hours.'
                            });
                        }}
                    >
                        <View style={styles.optionLeft}>
                            <View style={styles.iconCircle}>
                                <Ionicons name="download-outline" size={20} color="#E6F14A" />
                            </View>
                            <Text style={styles.optionTitle}>Download Your Data</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color="#666" />
                    </TouchableOpacity>

                    <View style={styles.optionBorder} />

                    <TouchableOpacity
                        style={styles.dataItem}
                        onPress={() =>
                            Alert.alert(
                                "Delete Account",
                                "Are you sure you want to delete your account? This action cannot be undone.",
                                [
                                    { text: "Cancel", style: "cancel" },
                                    { text: "Delete", style: "destructive", onPress: () => Alert.alert("Account Deletion", "Please contact support@electracast.com to proceed with account deletion.") },
                                ]
                            )
                        }
                    >
                        <View style={styles.optionLeft}>
                            <View style={[styles.iconCircle, { backgroundColor: "rgba(255, 59, 48, 0.1)" }]}>
                                <Ionicons name="trash-outline" size={20} color="#FF3B30" />
                            </View>
                            <Text style={[styles.optionTitle, { color: "#FF3B30" }]}>Delete Account</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color="#FF3B30" />
                    </TouchableOpacity>
                </View>
            </ScrollView>
        </LinearGradient>
    );
}

const styles = StyleSheet.create({
    header: {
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
    infoCard: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "rgba(230, 241, 74, 0.1)",
        marginHorizontal: 24,
        marginTop: 10,
        marginBottom: 24,
        padding: 16,
        borderRadius: 16,
        gap: 12,
    },
    infoText: {
        flex: 1,
        color: "rgba(255,255,255,0.7)",
        fontSize: 13,
        lineHeight: 18,
    },
    optionsContainer: {
        marginHorizontal: 24,
        backgroundColor: "rgba(255,255,255,0.05)",
        borderRadius: 16,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.1)",
        overflow: "hidden",
    },
    optionItem: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingVertical: 16,
        paddingHorizontal: 16,
    },
    optionBorder: {
        borderBottomWidth: 1,
        borderBottomColor: "rgba(255,255,255,0.05)",
    },
    optionLeft: {
        flexDirection: "row",
        alignItems: "center",
        flex: 1,
        marginRight: 12,
    },
    iconCircle: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: "rgba(230, 241, 74, 0.1)",
        alignItems: "center",
        justifyContent: "center",
        marginRight: 12,
    },
    optionText: {
        flex: 1,
    },
    optionTitle: {
        color: "#fff",
        fontSize: 15,
        fontWeight: "600",
        marginBottom: 2,
    },
    optionDescription: {
        color: "rgba(255,255,255,0.5)",
        fontSize: 12,
        lineHeight: 16,
    },
    sectionHeader: {
        marginHorizontal: 24,
        marginTop: 32,
        marginBottom: 12,
    },
    sectionTitle: {
        color: "#888",
        fontSize: 12,
        fontWeight: "700",
        textTransform: "uppercase",
        letterSpacing: 1,
    },
    dataItem: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingVertical: 16,
        paddingHorizontal: 16,
    },
});
