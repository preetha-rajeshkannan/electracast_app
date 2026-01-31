import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import axios from "axios";
import { Audio } from "expo-av";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useRef, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Animated,
    Dimensions,
    Image,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import Toast from 'react-native-toast-message';
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import io from "socket.io-client";
import { RootStackParamList } from "../../App";
import BottomNavbarPodcaster from "../../components/ui/BottomNavbarPodcaster";
import { API_BASE_URL } from "../config/api";

const { width } = Dimensions.get("window");

type Props = NativeStackScreenProps<RootStackParamList, "AudiogramShare">;

interface Connection {
    accountId: string;
    username?: string;
    connected: boolean;
}

interface Connections {
    [key: string]: Connection;
}

const PLATFORMS = [
    { id: 'instagram', name: 'Instagram', icon: 'logo-instagram', color: '#E1306C' },
    { id: 'twitter', name: 'X (Twitter)', icon: 'logo-twitter', color: '#1DA1F2' },
    { id: 'facebook', name: 'Facebook', icon: 'logo-facebook', color: '#1877F2' },
    { id: 'youtube', name: 'YouTube', icon: 'logo-youtube', color: '#FF0000' },
    { id: 'tiktok', name: 'TikTok', icon: 'musical-notes', color: '#000000' },
    { id: 'linkedin', name: 'LinkedIn', icon: 'logo-linkedin', color: '#0A66C2' },
    { id: 'bluesky', name: 'Bluesky', icon: 'planet-outline', color: '#1185FE' },
];

// Animated Waveform Component for Preview
const AnimatedWaveform = ({ isPlaying, color = "#E6F14A" }: { isPlaying: boolean; color?: string }) => {
    const animations = useRef(
        Array.from({ length: 16 }, () => new Animated.Value(0.3))
    ).current;

    useEffect(() => {
        if (isPlaying) {
            const animate = () => {
                const animationSequences = animations.map((anim) => {
                    const randomHeight = 0.2 + Math.random() * 0.8;
                    const duration = 100 + Math.random() * 200;
                    return Animated.sequence([
                        Animated.timing(anim, {
                            toValue: randomHeight,
                            duration: duration,
                            useNativeDriver: false,
                        }),
                        Animated.timing(anim, {
                            toValue: 0.2 + Math.random() * 0.3,
                            duration: duration,
                            useNativeDriver: false,
                        }),
                    ]);
                });
                Animated.parallel(animationSequences).start(() => {
                    if (isPlaying) animate();
                });
            };
            animate();
        } else {
            animations.forEach(anim => anim.setValue(0.3));
        }
    }, [isPlaying]);

    return (
        <View style={waveStyles.container}>
            {animations.map((anim, i) => (
                <Animated.View
                    key={i}
                    style={[
                        waveStyles.bar,
                        {
                            backgroundColor: color,
                            height: anim.interpolate({
                                inputRange: [0, 1],
                                outputRange: ['10%', '100%'],
                            }),
                        },
                    ]}
                />
            ))}
        </View>
    );
};

const AudiogramShareScreen = ({ route, navigation }: Props) => {
    const insets = useSafeAreaInsets();
    const { podcast, episode, videoFormat, waveformStyle, clipStart = 0 } = route.params as any;

    // Audio
    const soundRef = useRef<Audio.Sound | null>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [isAudioLoading, setIsAudioLoading] = useState(false);

    const [connections, setConnections] = useState<Connections>({});
    const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([]);
    const [profileId, setProfileId] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isPublishing, setIsPublishing] = useState(false);
    const [publishStatus, setPublishStatus] = useState("");
    const renderingIdRef = useRef<string | null>(null);

    // Preview dimensions
    const previewWidth = width - 40;
    const previewHeight = videoFormat === "horizontal" ? (previewWidth * 9) / 16 : Math.min((previewWidth * 16) / 9 * 0.45, 260);

    // Cleanup audio on unmount
    useEffect(() => {
        return () => {
            if (soundRef.current) {
                soundRef.current.unloadAsync();
            }
        };
    }, []);

    // Fetch connected accounts and profile ID
    useEffect(() => {
        const fetchGetLateData = async () => {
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

                // 2. Fetch connected accounts
                const response = await axios.get(
                    `${API_BASE_URL}/api/podcaster/getlate-accounts`,
                    { headers: { Authorization: `Bearer ${token}` } }
                );

                if (response.data.success) {
                    setConnections(response.data.data.connections || {});
                }
            } catch (err) {
                console.error("Failed to fetch GetLate data:", err);
            } finally {
                setIsLoading(false);
            }
        };

        fetchGetLateData();
    }, []);

    // Socket.IO for rendering progress
    useEffect(() => {
        const socket = io(API_BASE_URL);

        socket.on("connect", () => {
            console.log("Connected to Socket.IO for progress updates");
        });

        socket.on("audiogramProgress", (data: { outputId: string; percentage: number }) => {
            if (renderingIdRef.current === data.outputId) {
                setPublishStatus(`Rendering Video (${data.percentage}%)...`);
            }
        });

        return () => {
            socket.disconnect();
        };
    }, []);

    const uploadMedia = async (
        uri: string,
        fileName: string,
        profileId: string | null
    ): Promise<string | null> => {
        try {
            const apiKey = (process as any).env.EXPO_PUBLIC_GETLATE_API_KEY;
            if (!apiKey || !profileId) return null;

            const ext = fileName.split(".").pop()?.toLowerCase();
            let contentType = "application/octet-stream";
            if (["jpg", "jpeg", "png"].includes(ext!)) contentType = "image/jpeg";
            if (["mp4", "mov"].includes(ext!)) contentType = "video/mp4";
            if (["mp3", "wav"].includes(ext!)) contentType = "audio/mpeg";

            // Step 1: Get Presigned URL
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

            // Step 2: Upload binary data via PUT
            const response = await fetch(uri);
            const blob = await response.blob();

            await fetch(uploadUrl, {
                method: "PUT",
                body: blob,
                headers: {
                    "Content-Type": contentType,
                },
            });

            return publicUrl;
        } catch (err: any) {
            console.error("Media upload failed:", err.response?.data || err.message);
            return null;
        }
    };

    // Get only connected platforms
    const connectedPlatforms = PLATFORMS.filter(p => connections[p.id]);

    const togglePlayPause = async () => {
        try {
            if (isPlaying && soundRef.current) {
                await soundRef.current.pauseAsync();
                setIsPlaying(false);
                return;
            }

            const audioUrl = episode?.audioUrl;
            if (!audioUrl) {
                console.log("No audio URL");
                return;
            }

            setIsAudioLoading(true);

            if (soundRef.current) {
                await soundRef.current.unloadAsync();
                soundRef.current = null;
            }

            const { sound } = await Audio.Sound.createAsync(
                { uri: audioUrl },
                { shouldPlay: true }
            );

            soundRef.current = sound;
            setIsPlaying(true);
            setIsAudioLoading(false);

        } catch (err) {
            console.error("Audio error:", err);
            setIsAudioLoading(false);
        }
    };

    const togglePlatform = (id: string) => {
        setSelectedPlatforms(prev =>
            prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]
        );
    };

    const handlePublish = async () => {
        if (selectedPlatforms.length === 0) {
            Toast.show({
                type: 'error',
                text1: 'Select Platforms',
                text2: 'Please select at least one platform to share.'
            });
            return;
        }

        setIsPublishing(true);

        try {
            const apiKey = (process as any).env.EXPO_PUBLIC_GETLATE_API_KEY;

            if (!apiKey) {
                throw new Error("GetLate API key not configured in environment");
            }

            // 1. Render Audiogram Video on Backend
            setPublishStatus("Initializing Render...");
            console.log("Requesting video rendering...");
            const renderRes = await axios.post(`${API_BASE_URL}/api/audiogram/render`, {
                audioUrl: episode?.audioUrl,
                coverImage: podcast?.coverImage || episode?.image,
                title: episode?.title,
                clipStart: clipStart,
                duration: 60,
                videoFormat,
                waveformStyle
            });

            if (!renderRes.data.success) {
                throw new Error(renderRes.data.message || "Rendering failed");
            }

            // Set the rendering ID to track progress events
            renderingIdRef.current = renderRes.data.outputId;

            const renderedVideoUrl = renderRes.data.videoUrl;
            console.log("Video rendered at:", renderedVideoUrl);

            // 2. Upload the RENDERED VIDEO to GetLate storage
            setPublishStatus("Uploading Video...");
            let gLVideoUrl = await uploadMedia(renderedVideoUrl, "audiogram.mp4", profileId);

            if (!gLVideoUrl) {
                throw new Error("Failed to upload generated video to GetLate");
            }

            // 3. Construct post data
            setPublishStatus("Sharing to Socials...");
            const postData: any = {
                content: `Check out our latest audiogram for: ${episode?.title}\n\nListen to the full episode of ${podcast?.title} here: ${episode?.audioUrl || podcast?.feedUrl}\n\n#podcast #audiogram #electracast`,
                profileId: profileId,
                platforms: selectedPlatforms.map(p => ({
                    platform: p,
                    accountId: connections[p]?.accountId
                })),
                status: "published"
            };

            // Attach the VIDEO media
            postData.mediaItems = [{ url: gLVideoUrl, type: 'video' }];

            console.log("Publishing video post to GetLate:", JSON.stringify(postData, null, 2));

            const response = await axios.post("https://getlate.dev/api/v1/posts", postData, {
                headers: {
                    Authorization: `Bearer ${apiKey}`,
                    "Content-Type": "application/json"
                }
            });

            console.log("GetLate Post Success:", response.data);

            // Track the post ID in backend
            const postId = response.data.post?._id || response.data.post?.id || response.data.id || response.data._id || response.data.postId;

            if (postId) {
                try {
                    const token = await AsyncStorage.getItem("token");
                    if (token) {
                        await axios.post(
                            `${API_BASE_URL}/api/podcaster/track-getlate-post`,
                            { postId },
                            { headers: { Authorization: `Bearer ${token}` } }
                        );
                        console.log(`Tracked post ${postId} in backend`);
                    }
                } catch (trackErr) {
                    console.error("Failed to track post ID:", trackErr);
                }
            }

            const platformNames = selectedPlatforms
                .map(id => PLATFORMS.find(p => p.id === id)?.name)
                .join(", ");

            Toast.show({
                type: 'success',
                text1: 'Success! 🎉',
                text2: `Your audiogram has been shared to: ${platformNames}`
            });
            navigation.navigate("PodcasterHome");
        } catch (error: any) {
            console.error("Publish error:", error.response?.data || error.message);
            const errMsg = error.response?.data?.error || error.response?.data?.message || error.message;
            Toast.show({
                type: 'error',
                text1: 'Publishing Failed',
                text2: `Error: ${errMsg}`
            });
        } finally {
            setIsPublishing(false);
        }
    };

    return (
        <View style={styles.root}>
            <LinearGradient
                colors={["#0f0f0f", "#1a1a1a", "#2a2a00"]}
                style={StyleSheet.absoluteFill}
            />
            <SafeAreaView style={[styles.container, { paddingTop: insets.top }]}>
                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity
                        style={styles.backButton}
                        onPress={() => navigation.goBack()}
                    >
                        <Ionicons name="chevron-back" size={24} color="#fff" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Preview & Share</Text>
                    <View style={{ width: 40 }} />
                </View>

                <ScrollView
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                >
                    {/* Video-like Preview */}
                    <View style={[styles.previewContainer, { height: previewHeight }]}>
                        <Image
                            source={{ uri: podcast?.coverImage || episode?.image }}
                            style={styles.previewBackground}
                            blurRadius={3}
                        />
                        <View style={styles.previewOverlay} />

                        <View style={styles.previewContent}>
                            <Image
                                source={{ uri: podcast?.coverImage || episode?.image }}
                                style={styles.previewThumb}
                            />
                            <Text style={styles.previewTitle} numberOfLines={2}>
                                {episode?.title}
                            </Text>

                            {/* Waveform Animation */}
                            <View style={styles.waveformContainer}>
                                <AnimatedWaveform isPlaying={isPlaying} />
                            </View>
                        </View>

                        {/* Play Button Overlay */}
                        <TouchableOpacity
                            style={styles.playOverlay}
                            onPress={togglePlayPause}
                            activeOpacity={0.8}
                        >
                            {isAudioLoading ? (
                                <ActivityIndicator size="large" color="#E6F14A" />
                            ) : (
                                <View style={styles.playButtonCircle}>
                                    <Ionicons
                                        name={isPlaying ? "pause" : "play"}
                                        size={32}
                                        color="#000"
                                    />
                                </View>
                            )}
                        </TouchableOpacity>
                    </View>

                    {/* Info Tags */}
                    <View style={styles.tagsRow}>
                        <View style={styles.tag}>
                            <Ionicons name="videocam-outline" size={14} color="#E6F14A" />
                            <Text style={styles.tagText}>
                                {videoFormat === "horizontal" ? "16:9" : "9:16"}
                            </Text>
                        </View>
                        <View style={styles.tag}>
                            <Ionicons name="pulse-outline" size={14} color="#E6F14A" />
                            <Text style={styles.tagText}>{waveformStyle}</Text>
                        </View>
                        <View style={styles.tag}>
                            <Ionicons name="time-outline" size={14} color="#E6F14A" />
                            <Text style={styles.tagText}>1 min</Text>
                        </View>
                    </View>

                    {/* Platform Selection - Only Connected */}
                    <Text style={styles.sectionTitle}>Share to Connected Accounts</Text>

                    {isLoading ? (
                        <ActivityIndicator size="small" color="#E6F14A" style={{ marginTop: 20 }} />
                    ) : connectedPlatforms.length === 0 ? (
                        <View style={styles.noAccountsBox}>
                            <Ionicons name="link-outline" size={24} color="#666" />
                            <Text style={styles.noAccountsText}>
                                No social accounts connected
                            </Text>
                            <TouchableOpacity
                                style={styles.connectButton}
                                onPress={() => (navigation as any).navigate("PodcasterProfile")}
                            >
                                <Text style={styles.connectButtonText}>Connect Accounts</Text>
                            </TouchableOpacity>
                        </View>
                    ) : (
                        <View style={styles.platformsContainer}>
                            {connectedPlatforms.map((platform) => {
                                const isSelected = selectedPlatforms.includes(platform.id);
                                const username = connections[platform.id]?.username;

                                return (
                                    <TouchableOpacity
                                        key={platform.id}
                                        style={[
                                            styles.platformItem,
                                            isSelected && styles.platformItemSelected
                                        ]}
                                        onPress={() => togglePlatform(platform.id)}
                                        activeOpacity={0.7}
                                    >
                                        <View style={[styles.platformIcon, { backgroundColor: `${platform.color}22` }]}>
                                            <Ionicons name={platform.icon as any} size={22} color={platform.color} />
                                        </View>
                                        <View style={styles.platformInfo}>
                                            <Text style={styles.platformName}>{platform.name}</Text>
                                            {username && (
                                                <Text style={styles.platformUsername}>@{username}</Text>
                                            )}
                                        </View>
                                        <View style={[
                                            styles.checkbox,
                                            isSelected && { backgroundColor: platform.color, borderColor: platform.color }
                                        ]}>
                                            {isSelected && (
                                                <Ionicons name="checkmark" size={16} color="#fff" />
                                            )}
                                        </View>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>
                    )}

                    {/* Publish Button */}
                    <TouchableOpacity
                        style={[
                            styles.publishButton,
                            (isPublishing || selectedPlatforms.length === 0) && styles.publishButtonDisabled
                        ]}
                        onPress={handlePublish}
                        disabled={isPublishing || selectedPlatforms.length === 0}
                    >
                        {isPublishing ? (
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                                <ActivityIndicator size="small" color="#000" />
                                <Text style={styles.publishButtonText}>{publishStatus}</Text>
                            </View>
                        ) : (
                            <>
                                <Ionicons name="share-outline" size={20} color="#000" />
                                <Text style={styles.publishButtonText}>
                                    Share Audiogram
                                </Text>
                            </>
                        )}
                    </TouchableOpacity>

                    {/* Save Draft Option */}
                    <TouchableOpacity style={styles.draftButton}>
                        <Ionicons name="download-outline" size={18} color="#888" />
                        <Text style={styles.draftButtonText}>Save to Device</Text>
                    </TouchableOpacity>
                </ScrollView>
            </SafeAreaView>

            <BottomNavbarPodcaster
                activeTab="Create"
                onTabPress={(tab: "Home" | "Create" | "Chat" | "User") => {
                    if (tab === "Create") return;
                    if (tab === "Home") navigation.navigate("PodcasterHome");
                    if (tab === "Chat") (navigation as any).navigate("Conversations");
                    if (tab === "User") (navigation as any).navigate("PodcasterProfile");
                }}
            />
        </View>
    );
};

export default AudiogramShareScreen;

// Waveform styles
const waveStyles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        height: 40,
        gap: 3,
    },
    bar: {
        width: 4,
        borderRadius: 2,
    },
});

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: "#0f0f0f",
    },
    container: {
        flex: 1,
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: 20,
        paddingVertical: 12,
    },
    backButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: "rgba(255,255,255,0.1)",
        alignItems: "center",
        justifyContent: "center",
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: "700",
        color: "#fff",
    },
    scrollContent: {
        paddingHorizontal: 20,
        paddingBottom: 120,
    },

    /* Preview */
    previewContainer: {
        width: "100%",
        borderRadius: 16,
        overflow: "hidden",
        marginBottom: 16,
        position: "relative",
    },
    previewBackground: {
        ...StyleSheet.absoluteFillObject,
        resizeMode: "cover",
    },
    previewOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: "rgba(0,0,0,0.6)",
    },
    previewContent: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        padding: 16,
    },
    previewThumb: {
        width: 50,
        height: 50,
        borderRadius: 10,
        marginBottom: 10,
    },
    previewTitle: {
        color: "#fff",
        fontSize: 13,
        fontWeight: "600",
        textAlign: "center",
        marginBottom: 12,
    },
    waveformContainer: {
        width: "80%",
        height: 40,
    },
    playOverlay: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: "center",
        alignItems: "center",
    },
    playButtonCircle: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: "#E6F14A",
        justifyContent: "center",
        alignItems: "center",
        paddingLeft: 4,
    },

    /* Tags */
    tagsRow: {
        flexDirection: "row",
        gap: 10,
        marginBottom: 24,
    },
    tag: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "rgba(230,241,74,0.1)",
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 16,
        gap: 6,
    },
    tagText: {
        color: "#E6F14A",
        fontSize: 12,
        fontWeight: "600",
    },

    /* Section */
    sectionTitle: {
        fontSize: 14,
        fontWeight: "600",
        color: "#fff",
        marginBottom: 16,
    },

    /* No accounts */
    noAccountsBox: {
        alignItems: "center",
        padding: 30,
        backgroundColor: "rgba(255,255,255,0.03)",
        borderRadius: 16,
        marginBottom: 24,
    },
    noAccountsText: {
        color: "#666",
        fontSize: 14,
        marginTop: 12,
        marginBottom: 16,
    },
    connectButton: {
        backgroundColor: "rgba(230,241,74,0.1)",
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 20,
    },
    connectButtonText: {
        color: "#E6F14A",
        fontSize: 14,
        fontWeight: "600",
    },

    /* Platforms */
    platformsContainer: {
        marginBottom: 24,
    },
    platformItem: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "rgba(255,255,255,0.03)",
        padding: 14,
        borderRadius: 16,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.05)",
    },
    platformItemSelected: {
        borderColor: "rgba(230,241,74,0.3)",
        backgroundColor: "rgba(230,241,74,0.05)",
    },
    platformIcon: {
        width: 44,
        height: 44,
        borderRadius: 12,
        justifyContent: "center",
        alignItems: "center",
        marginRight: 12,
    },
    platformInfo: {
        flex: 1,
    },
    platformName: {
        fontSize: 14,
        fontWeight: "600",
        color: "#fff",
        marginBottom: 2,
    },
    platformUsername: {
        fontSize: 12,
        color: "#888",
    },
    checkbox: {
        width: 24,
        height: 24,
        borderRadius: 6,
        borderWidth: 2,
        borderColor: "rgba(255,255,255,0.2)",
        justifyContent: "center",
        alignItems: "center",
    },

    /* Buttons */
    publishButton: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#E6F14A",
        height: 56,
        borderRadius: 28,
        gap: 8,
        marginBottom: 12,
    },
    publishButtonDisabled: {
        opacity: 0.5,
    },
    publishButtonText: {
        fontSize: 16,
        fontWeight: "700",
        color: "#000",
    },
    draftButton: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        height: 48,
        borderRadius: 24,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.1)",
        gap: 8,
    },
    draftButtonText: {
        fontSize: 14,
        fontWeight: "600",
        color: "#888",
    },
});
