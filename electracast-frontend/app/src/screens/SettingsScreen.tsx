import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import * as Application from "expo-application";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useState } from "react";
import {
    Alert,
    Linking,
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

type Props = NativeStackScreenProps<RootStackParamList, "Settings">;

const AUDIO_QUALITY_OPTIONS = ["Low (64kbps)", "Medium (128kbps)", "High (256kbps)"];

export default function SettingsScreen({ navigation }: Props) {
    const insets = useSafeAreaInsets();

    // Settings state
    const [darkMode, setDarkMode] = useState(true);
    const [autoPlay, setAutoPlay] = useState(true);
    const [downloadOnWifi, setDownloadOnWifi] = useState(true);
    const [pushNotifications, setPushNotifications] = useState(true);
    const [audioQuality, setAudioQuality] = useState(1); // 0=Low, 1=Medium, 2=High
    const [cacheSize, setCacheSize] = useState("0 MB");

    useEffect(() => {
        loadSettings();
        calculateCacheSize();
    }, []);

    const loadSettings = async () => {
        try {
            const stored = await AsyncStorage.getItem("appSettings");
            if (stored) {
                const settings = JSON.parse(stored);
                setDarkMode(settings.darkMode ?? true);
                setAutoPlay(settings.autoPlay ?? true);
                setDownloadOnWifi(settings.downloadOnWifi ?? true);
                setPushNotifications(settings.pushNotifications ?? true);
                setAudioQuality(settings.audioQuality ?? 1);
            }
        } catch (err) {
            console.error("Failed to load settings", err);
        }
    };

    const saveSettings = async (key: string, value: any) => {
        try {
            const stored = await AsyncStorage.getItem("appSettings");
            const settings = stored ? JSON.parse(stored) : {};
            settings[key] = value;
            await AsyncStorage.setItem("appSettings", JSON.stringify(settings));
        } catch (err) {
            console.error("Failed to save settings", err);
        }
    };

    const calculateCacheSize = async () => {
        // Simulated cache size - in production you'd calculate actual cache
        setCacheSize("45.2 MB");
    };

    const clearCache = () => {
        Alert.alert(
            "Clear Cache",
            "This will remove all cached audio and images. Are you sure?",
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Clear",
                    style: "destructive",
                    onPress: async () => {
                        // In production, clear actual cache here
                        setCacheSize("0 MB");
                        Toast.show({
                            type: 'success',
                            text1: 'Success',
                            text2: 'Cache cleared successfully'
                        });
                    },
                },
            ]
        );
    };

    const handleToggle = (key: string, setter: Function, value: boolean) => {
        setter(!value);
        saveSettings(key, !value);
    };

    const cycleAudioQuality = () => {
        const next = (audioQuality + 1) % 3;
        setAudioQuality(next);
        saveSettings("audioQuality", next);
    };

    const appVersion = Application.nativeApplicationVersion || "1.0.0";

    return (
        <LinearGradient colors={["#0f0f0f", "#1a1a1a", "#2a2a00"]} style={{ flex: 1 }}>
            {/* HEADER */}
            <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
                <TouchableOpacity
                    onPress={() => navigation.goBack()}
                    style={styles.backBtn}
                    accessibilityLabel="Go back"
                    accessibilityRole="button"
                >
                    <Ionicons name="chevron-back" size={28} color="#fff" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Settings</Text>
                <View style={{ width: 28 }} />
            </View>

            <ScrollView
                style={{ flex: 1 }}
                contentContainerStyle={{ paddingBottom: 40 }}
                showsVerticalScrollIndicator={false}
            >
                {/* PLAYBACK SECTION */}
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Playback</Text>
                </View>
                <View style={styles.optionsContainer}>
                    <View style={[styles.optionItem, styles.optionBorder]}>
                        <View style={styles.optionLeft}>
                            <View style={styles.iconCircle}>
                                <Ionicons name="play-circle-outline" size={20} color="#E6F14A" />
                            </View>
                            <View style={styles.optionText}>
                                <Text style={styles.optionTitle}>Auto-Play Next</Text>
                                <Text style={styles.optionDescription}>Automatically play the next episode</Text>
                            </View>
                        </View>
                        <Switch
                            value={autoPlay}
                            onValueChange={() => handleToggle("autoPlay", setAutoPlay, autoPlay)}
                            trackColor={{ false: "#333", true: "rgba(230, 241, 74, 0.4)" }}
                            thumbColor={autoPlay ? "#E6F14A" : "#666"}
                            accessibilityLabel="Auto-play next episode"
                        />
                    </View>

                    <TouchableOpacity
                        style={styles.optionItem}
                        onPress={cycleAudioQuality}
                        accessibilityLabel={`Audio quality: ${AUDIO_QUALITY_OPTIONS[audioQuality]}`}
                        accessibilityHint="Tap to change audio quality"
                        accessibilityRole="button"
                    >
                        <View style={styles.optionLeft}>
                            <View style={styles.iconCircle}>
                                <Ionicons name="musical-notes-outline" size={20} color="#E6F14A" />
                            </View>
                            <View style={styles.optionText}>
                                <Text style={styles.optionTitle}>Audio Quality</Text>
                                <Text style={styles.optionDescription}>{AUDIO_QUALITY_OPTIONS[audioQuality]}</Text>
                            </View>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color="#666" />
                    </TouchableOpacity>
                </View>

                {/* DOWNLOADS SECTION */}
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Downloads</Text>
                </View>
                <View style={styles.optionsContainer}>
                    <View style={[styles.optionItem, styles.optionBorder]}>
                        <View style={styles.optionLeft}>
                            <View style={styles.iconCircle}>
                                <Ionicons name="wifi-outline" size={20} color="#E6F14A" />
                            </View>
                            <View style={styles.optionText}>
                                <Text style={styles.optionTitle}>Download on Wi-Fi Only</Text>
                                <Text style={styles.optionDescription}>Save mobile data</Text>
                            </View>
                        </View>
                        <Switch
                            value={downloadOnWifi}
                            onValueChange={() => handleToggle("downloadOnWifi", setDownloadOnWifi, downloadOnWifi)}
                            trackColor={{ false: "#333", true: "rgba(230, 241, 74, 0.4)" }}
                            thumbColor={downloadOnWifi ? "#E6F14A" : "#666"}
                            accessibilityLabel="Download on Wi-Fi only"
                        />
                    </View>

                    <TouchableOpacity
                        style={styles.optionItem}
                        onPress={clearCache}
                        accessibilityLabel={`Clear cache, ${cacheSize} used`}
                        accessibilityRole="button"
                    >
                        <View style={styles.optionLeft}>
                            <View style={styles.iconCircle}>
                                <Ionicons name="trash-outline" size={20} color="#E6F14A" />
                            </View>
                            <View style={styles.optionText}>
                                <Text style={styles.optionTitle}>Clear Cache</Text>
                                <Text style={styles.optionDescription}>{cacheSize} used</Text>
                            </View>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color="#666" />
                    </TouchableOpacity>
                </View>

                {/* NOTIFICATIONS SECTION */}
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Notifications</Text>
                </View>
                <View style={styles.optionsContainer}>
                    <View style={styles.optionItem}>
                        <View style={styles.optionLeft}>
                            <View style={styles.iconCircle}>
                                <Ionicons name="notifications-outline" size={20} color="#E6F14A" />
                            </View>
                            <View style={styles.optionText}>
                                <Text style={styles.optionTitle}>Push Notifications</Text>
                                <Text style={styles.optionDescription}>New episodes and updates</Text>
                            </View>
                        </View>
                        <Switch
                            value={pushNotifications}
                            onValueChange={() => handleToggle("pushNotifications", setPushNotifications, pushNotifications)}
                            trackColor={{ false: "#333", true: "rgba(230, 241, 74, 0.4)" }}
                            thumbColor={pushNotifications ? "#E6F14A" : "#666"}
                            accessibilityLabel="Enable push notifications"
                        />
                    </View>
                </View>

                {/* ABOUT SECTION */}
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>About</Text>
                </View>
                <View style={styles.optionsContainer}>
                    <TouchableOpacity
                        style={[styles.optionItem, styles.optionBorder]}
                        onPress={() => Linking.openURL("https://electracast.com/terms")}
                        accessibilityLabel="Terms of Service"
                        accessibilityHint="Opens in browser"
                        accessibilityRole="link"
                    >
                        <View style={styles.optionLeft}>
                            <View style={styles.iconCircle}>
                                <Ionicons name="document-text-outline" size={20} color="#E6F14A" />
                            </View>
                            <Text style={styles.optionTitle}>Terms of Service</Text>
                        </View>
                        <Ionicons name="open-outline" size={18} color="#666" />
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.optionItem, styles.optionBorder]}
                        onPress={() => Linking.openURL("https://electracast.com/privacy")}
                        accessibilityLabel="Privacy Policy"
                        accessibilityHint="Opens in browser"
                        accessibilityRole="link"
                    >
                        <View style={styles.optionLeft}>
                            <View style={styles.iconCircle}>
                                <Ionicons name="shield-outline" size={20} color="#E6F14A" />
                            </View>
                            <Text style={styles.optionTitle}>Privacy Policy</Text>
                        </View>
                        <Ionicons name="open-outline" size={18} color="#666" />
                    </TouchableOpacity>

                    <View style={styles.optionItem}>
                        <View style={styles.optionLeft}>
                            <View style={styles.iconCircle}>
                                <Ionicons name="information-circle-outline" size={20} color="#E6F14A" />
                            </View>
                            <Text style={styles.optionTitle}>App Version</Text>
                        </View>
                        <Text style={styles.versionText}>{appVersion}</Text>
                    </View>
                </View>

                {/* BRANDING */}
                <View style={styles.brandingContainer}>
                    <Text style={styles.brandingText}>ElectraCast</Text>
                    <Text style={styles.brandingSubtext}>Made with ❤️ for podcasters</Text>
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
    sectionHeader: {
        marginHorizontal: 24,
        marginTop: 24,
        marginBottom: 12,
    },
    sectionTitle: {
        color: "#888",
        fontSize: 12,
        fontWeight: "700",
        textTransform: "uppercase",
        letterSpacing: 1,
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
    },
    optionDescription: {
        color: "rgba(255,255,255,0.5)",
        fontSize: 12,
        marginTop: 2,
    },
    versionText: {
        color: "#666",
        fontSize: 14,
        fontWeight: "500",
    },
    brandingContainer: {
        alignItems: "center",
        marginTop: 40,
        marginBottom: 20,
    },
    brandingText: {
        color: "#E6F14A",
        fontSize: 20,
        fontWeight: "900",
        letterSpacing: 1,
    },
    brandingSubtext: {
        color: "rgba(255,255,255,0.4)",
        fontSize: 12,
        marginTop: 4,
    },
});
