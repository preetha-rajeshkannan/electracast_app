import { Ionicons } from "@expo/vector-icons";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Audio } from "expo-av";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useRef, useState } from "react";
import {
    ActivityIndicator,
    Animated,
    Dimensions,
    Image,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { RootStackParamList } from "../../App";
import BottomNavbarPodcaster from "../../components/ui/BottomNavbarPodcaster";

const { width } = Dimensions.get("window");
const CLIP_DURATION = 60; // 60 seconds (1 minute) clip

type Props = NativeStackScreenProps<RootStackParamList, "AudiogramEditor">;

type WaveformStyle = "none" | "bars" | "dots" | "lines" | "mirror" | "wave" | "spectrum" | "pulse" | "custom";

const WAVEFORM_STYLES: WaveformStyle[] = [
    "none", "bars", "dots",
    "lines", "mirror", "wave",
    "spectrum", "pulse", "custom"
];

// Animated Waveform Component
const AnimatedWaveform = ({ style, isPlaying, color = "#E6F14A" }: { style: WaveformStyle; isPlaying: boolean; color?: string }) => {
    const animations = useRef(
        Array.from({ length: 20 }, () => new Animated.Value(0.3))
    ).current;

    useEffect(() => {
        if (isPlaying && style !== "none") {
            const animate = () => {
                const animationSequences = animations.map((anim, index) => {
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
    }, [isPlaying, style]);

    if (style === "none") return null;

    const renderWaveform = () => {
        switch (style) {
            case "bars":
                return (
                    <View style={waveStyles.barsContainer}>
                        {animations.slice(0, 12).map((anim, i) => (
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
            case "dots":
                return (
                    <View style={waveStyles.dotsContainer}>
                        {animations.slice(0, 15).map((anim, i) => (
                            <Animated.View
                                key={i}
                                style={[
                                    waveStyles.dot,
                                    {
                                        backgroundColor: color,
                                        opacity: anim,
                                        transform: [{
                                            scale: anim.interpolate({
                                                inputRange: [0, 1],
                                                outputRange: [0.5, 1.5],
                                            }),
                                        }],
                                    },
                                ]}
                            />
                        ))}
                    </View>
                );
            case "lines":
                return (
                    <View style={waveStyles.linesContainer}>
                        {animations.slice(0, 10).map((anim, i) => (
                            <Animated.View
                                key={i}
                                style={[
                                    waveStyles.line,
                                    {
                                        backgroundColor: color,
                                        height: anim.interpolate({
                                            inputRange: [0, 1],
                                            outputRange: ['20%', '90%'],
                                        }),
                                    },
                                ]}
                            />
                        ))}
                    </View>
                );
            case "mirror":
                return (
                    <View style={waveStyles.mirrorContainer}>
                        {animations.slice(0, 12).map((anim, i) => (
                            <View key={i} style={waveStyles.mirrorColumn}>
                                <Animated.View
                                    style={[
                                        waveStyles.mirrorBar,
                                        {
                                            backgroundColor: color,
                                            height: anim.interpolate({
                                                inputRange: [0, 1],
                                                outputRange: ['10%', '50%'],
                                            }),
                                        },
                                    ]}
                                />
                                <Animated.View
                                    style={[
                                        waveStyles.mirrorBar,
                                        {
                                            backgroundColor: color,
                                            height: anim.interpolate({
                                                inputRange: [0, 1],
                                                outputRange: ['10%', '50%'],
                                            }),
                                        },
                                    ]}
                                />
                            </View>
                        ))}
                    </View>
                );
            case "wave":
            case "spectrum":
            case "pulse":
                return (
                    <View style={waveStyles.barsContainer}>
                        {animations.slice(0, 16).map((anim, i) => {
                            const centerDistance = Math.abs(i - 8) / 8;
                            return (
                                <Animated.View
                                    key={i}
                                    style={[
                                        waveStyles.waveBar,
                                        {
                                            backgroundColor: color,
                                            height: anim.interpolate({
                                                inputRange: [0, 1],
                                                outputRange: [`${10 + centerDistance * 20}%`, `${50 + (1 - centerDistance) * 50}%`],
                                            }),
                                        },
                                    ]}
                                />
                            );
                        })}
                    </View>
                );
            default:
                return (
                    <View style={waveStyles.barsContainer}>
                        {animations.slice(0, 8).map((anim, i) => (
                            <Animated.View
                                key={i}
                                style={[
                                    waveStyles.bar,
                                    { backgroundColor: color, height: anim.interpolate({ inputRange: [0, 1], outputRange: ['20%', '80%'] }) },
                                ]}
                            />
                        ))}
                    </View>
                );
        }
    };

    return <View style={waveStyles.container}>{renderWaveform()}</View>;
};

// Static waveform icon for selector
const WaveformIcon = ({ type, selected }: { type: WaveformStyle; selected: boolean }) => {
    const color = selected ? "#E6F14A" : "#666";
    const barCount = type === "none" ? 0 : 5;

    if (type === "none") {
        return (
            <View style={iconStyles.container}>
                <View style={[iconStyles.circle, { borderColor: color }]}>
                    <View style={[iconStyles.slash, { backgroundColor: color }]} />
                </View>
            </View>
        );
    }

    if (type === "custom") {
        return (
            <View style={iconStyles.container}>
                <Ionicons name="add" size={28} color={color} />
            </View>
        );
    }

    const heights = {
        bars: [0.4, 0.7, 1, 0.6, 0.3],
        dots: [0.5, 0.8, 0.6, 0.9, 0.4],
        lines: [0.6, 0.9, 0.5, 0.8, 0.7],
        mirror: [0.5, 0.8, 1, 0.7, 0.4],
        wave: [0.3, 0.6, 0.9, 0.6, 0.3],
        spectrum: [0.8, 0.5, 0.9, 0.4, 0.7],
        pulse: [0.4, 0.8, 0.5, 0.9, 0.3],
    };

    return (
        <View style={iconStyles.container}>
            <View style={iconStyles.barsRow}>
                {(heights[type] || heights.bars).map((h, i) => (
                    <View
                        key={i}
                        style={[
                            iconStyles.bar,
                            { backgroundColor: color, height: h * 30 },
                        ]}
                    />
                ))}
            </View>
        </View>
    );
};

const AudiogramEditorScreen = ({ route, navigation }: Props) => {
    const insets = useSafeAreaInsets();
    const { podcast, episode, videoFormat } = route.params;

    // Audio states
    const soundRef = useRef<Audio.Sound | null>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [duration, setDuration] = useState(0);
    const [position, setPosition] = useState(0);
    const [isLoading, setIsLoading] = useState(false);

    // Clip selection (15 seconds)
    const [clipStart, setClipStart] = useState(0);
    const clipEnd = Math.min(clipStart + CLIP_DURATION * 1000, duration);

    // Editor states
    const [selectedWaveform, setSelectedWaveform] = useState<WaveformStyle>("bars");

    // Preview dimensions based on format
    const previewWidth = width - 40;
    const previewHeight = videoFormat === "horizontal" ? (previewWidth * 9) / 16 : Math.min((previewWidth * 16) / 9 * 0.5, 280);

    // Format time
    const formatTime = (ms: number) => {
        const totalSeconds = Math.floor(ms / 1000);
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;
        return `${minutes}:${String(seconds).padStart(2, "0")}`;
    };

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            if (soundRef.current) {
                soundRef.current.unloadAsync();
            }
        };
    }, []);

    const togglePlayPause = async () => {
        try {
            // If already playing, pause
            if (isPlaying && soundRef.current) {
                console.log("Pausing audio");
                await soundRef.current.pauseAsync();
                setIsPlaying(false);
                return;
            }

            // Get audio URL
            const audioUrl = episode?.audioUrl;
            if (!audioUrl) {
                console.log("No audio URL found in episode:", episode);
                return;
            }

            setIsLoading(true);

            // Unload existing sound if any
            if (soundRef.current) {
                await soundRef.current.unloadAsync();
                soundRef.current = null;
            }

            console.log("Loading and playing audio from:", audioUrl);

            // Create and play immediately
            const { sound } = await Audio.Sound.createAsync(
                { uri: audioUrl },
                { shouldPlay: true } // Play immediately!
            );

            soundRef.current = sound;
            setIsPlaying(true);
            setIsLoading(false);

            // Get duration
            const status = await sound.getStatusAsync();
            if (status.isLoaded && status.durationMillis) {
                setDuration(status.durationMillis);
                console.log("Audio playing, duration:", status.durationMillis);
            }

        } catch (err) {
            console.error("Audio error:", err);
            setIsLoading(false);
            setIsPlaying(false);
        }
    };

    // Move clip selection
    const moveClipStart = (direction: number) => {
        const step = 10000; // 10 second steps for 1 min clip
        const newStart = Math.max(0, Math.min(duration - CLIP_DURATION * 1000, clipStart + direction * step));
        setClipStart(newStart);
        soundRef.current?.setPositionAsync(newStart);
    };

    const handleNextStep = () => {
        navigation.navigate("AudiogramShare", {
            podcast,
            episode,
            videoFormat,
            waveformStyle: selectedWaveform,
            clipStart,
            clipEnd,
        } as any);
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
                    <Text style={styles.headerTitle}>Create Audiograms</Text>
                    <View style={{ width: 40 }} />
                </View>

                <ScrollView
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                >
                    {/* Preview Area with Cover & Waveform */}
                    <View style={[styles.previewContainer, { height: previewHeight }]}>
                        <Image
                            source={{ uri: podcast?.coverImage || episode?.image }}
                            style={styles.previewCover}
                            blurRadius={2}
                        />
                        <View style={styles.previewOverlay} />

                        {/* Episode Info */}
                        <View style={styles.previewContent}>
                            <Image
                                source={{ uri: podcast?.coverImage || episode?.image }}
                                style={styles.previewThumb}
                            />
                            <Text style={styles.previewTitle} numberOfLines={2}>
                                {episode?.title}
                            </Text>

                            {/* Animated Waveform */}
                            <View style={styles.waveformPreview}>
                                <AnimatedWaveform style={selectedWaveform} isPlaying={isPlaying} />
                            </View>
                        </View>
                    </View>

                    {/* Clip Selection Info */}
                    <View style={styles.clipInfoContainer}>
                        <Text style={styles.clipInfoLabel}>Selected Clip: 1 minute</Text>
                        <Text style={styles.clipInfoTime}>
                            {formatTime(clipStart)} - {formatTime(clipEnd)}
                        </Text>
                    </View>

                    {/* Audio Timeline with Clip Selection */}
                    <View style={styles.timelineContainer}>
                        <TouchableOpacity
                            style={styles.arrowButton}
                            onPress={() => moveClipStart(-1)}
                            disabled={clipStart <= 0}
                        >
                            <Ionicons name="chevron-back" size={20} color={clipStart <= 0 ? "#333" : "#E6F14A"} />
                        </TouchableOpacity>

                        <View style={styles.progressWrapper}>
                            <View style={styles.progressBar}>
                                {/* Full duration background */}
                                <View style={styles.progressBackground} />

                                {/* Selected clip highlight */}
                                <View
                                    style={[
                                        styles.clipHighlight,
                                        {
                                            left: duration > 0 ? `${(clipStart / duration) * 100}%` : '0%',
                                            width: duration > 0 ? `${((clipEnd - clipStart) / duration) * 100}%` : '0%',
                                        }
                                    ]}
                                />

                                {/* Playhead */}
                                <View
                                    style={[
                                        styles.playhead,
                                        { left: duration > 0 ? `${(position / duration) * 100}%` : '0%' }
                                    ]}
                                />
                            </View>
                            <View style={styles.timeLabels}>
                                <Text style={styles.timeText}>{formatTime(clipStart)}</Text>
                                <Text style={styles.timeText}>{formatTime(clipEnd)}</Text>
                            </View>
                        </View>

                        <TouchableOpacity
                            style={styles.arrowButton}
                            onPress={() => moveClipStart(1)}
                            disabled={clipEnd >= duration}
                        >
                            <Ionicons name="chevron-forward" size={20} color={clipEnd >= duration ? "#333" : "#E6F14A"} />
                        </TouchableOpacity>
                    </View>

                    {/* Play Button */}
                    <TouchableOpacity
                        style={styles.playButton}
                        onPress={togglePlayPause}
                        disabled={isLoading || !episode?.audioUrl}
                    >
                        {isLoading ? (
                            <ActivityIndicator size="small" color="#E6F14A" />
                        ) : (
                            <Ionicons
                                name={isPlaying ? "pause" : "play"}
                                size={28}
                                color="#E6F14A"
                            />
                        )}
                    </TouchableOpacity>

                    {/* Waveform Section */}
                    <Text style={styles.sectionTitle}>Select your Waveform :</Text>

                    <View style={styles.waveformGrid}>
                        {WAVEFORM_STYLES.map((style) => (
                            <TouchableOpacity
                                key={style}
                                style={[
                                    styles.waveformItem,
                                    selectedWaveform === style && styles.waveformItemSelected
                                ]}
                                onPress={() => setSelectedWaveform(style)}
                            >
                                <WaveformIcon type={style} selected={selectedWaveform === style} />
                            </TouchableOpacity>
                        ))}
                    </View>

                    {/* Next Step Button */}
                    <View style={styles.nextButtonContainer}>
                        <TouchableOpacity
                            style={styles.nextButton}
                            onPress={handleNextStep}
                        >
                            <Text style={styles.nextButtonText}>Next Step</Text>
                            <Text style={styles.nextButtonArrow}> &gt;&gt;</Text>
                        </TouchableOpacity>
                    </View>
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

export default AudiogramEditorScreen;

// Waveform animation styles
const waveStyles = StyleSheet.create({
    container: {
        width: '100%',
        height: 50,
        justifyContent: 'center',
        alignItems: 'center',
    },
    barsContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100%',
        gap: 3,
    },
    bar: {
        width: 4,
        borderRadius: 2,
    },
    waveBar: {
        width: 3,
        borderRadius: 1.5,
    },
    dotsContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        flexWrap: 'wrap',
        gap: 6,
        width: '80%',
    },
    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    linesContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100%',
        gap: 8,
    },
    line: {
        width: 2,
        borderRadius: 1,
    },
    mirrorContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100%',
        gap: 4,
    },
    mirrorColumn: {
        height: '100%',
        justifyContent: 'center',
        alignItems: 'center',
    },
    mirrorBar: {
        width: 4,
        borderRadius: 2,
    },
});

// Icon styles 
const iconStyles = StyleSheet.create({
    container: {
        width: 50,
        height: 50,
        justifyContent: 'center',
        alignItems: 'center',
    },
    circle: {
        width: 36,
        height: 36,
        borderRadius: 18,
        borderWidth: 2,
        justifyContent: 'center',
        alignItems: 'center',
    },
    slash: {
        width: 30,
        height: 2,
        transform: [{ rotate: '-45deg' }],
    },
    barsRow: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: 3,
    },
    bar: {
        width: 5,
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
    previewCover: {
        ...StyleSheet.absoluteFillObject,
        resizeMode: "cover",
    },
    previewOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: "rgba(0,0,0,0.5)",
    },
    previewContent: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        padding: 20,
    },
    previewThumb: {
        width: 60,
        height: 60,
        borderRadius: 12,
        marginBottom: 12,
    },
    previewTitle: {
        color: "#fff",
        fontSize: 14,
        fontWeight: "600",
        textAlign: "center",
        marginBottom: 16,
    },
    waveformPreview: {
        width: "100%",
        height: 50,
    },

    /* Clip Info */
    clipInfoContainer: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 12,
    },
    clipInfoLabel: {
        color: "#888",
        fontSize: 12,
        fontWeight: "600",
    },
    clipInfoTime: {
        color: "#E6F14A",
        fontSize: 12,
        fontWeight: "700",
    },

    /* Timeline */
    timelineContainer: {
        flexDirection: "row",
        alignItems: "center",
        marginBottom: 16,
    },
    arrowButton: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: "rgba(255,255,255,0.05)",
        justifyContent: "center",
        alignItems: "center",
    },
    progressWrapper: {
        flex: 1,
        marginHorizontal: 12,
    },
    progressBar: {
        height: 8,
        backgroundColor: "rgba(255,255,255,0.1)",
        borderRadius: 4,
        position: "relative",
        overflow: "hidden",
    },
    progressBackground: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: "rgba(255,255,255,0.05)",
    },
    clipHighlight: {
        position: "absolute",
        top: 0,
        bottom: 0,
        backgroundColor: "rgba(230,241,74,0.3)",
        borderRadius: 4,
    },
    playhead: {
        position: "absolute",
        top: -2,
        width: 4,
        height: 12,
        backgroundColor: "#E6F14A",
        borderRadius: 2,
        marginLeft: -2,
    },
    timeLabels: {
        flexDirection: "row",
        justifyContent: "space-between",
        marginTop: 6,
    },
    timeText: {
        color: "#666",
        fontSize: 11,
        fontWeight: "600",
    },

    /* Play Button */
    playButton: {
        alignSelf: "center",
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: "rgba(230,241,74,0.15)",
        justifyContent: "center",
        alignItems: "center",
        marginBottom: 28,
        borderWidth: 2,
        borderColor: "rgba(230,241,74,0.3)",
    },

    /* Sections */
    sectionTitle: {
        fontSize: 14,
        fontWeight: "600",
        color: "#fff",
        marginBottom: 16,
    },

    /* Waveform Grid */
    waveformGrid: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 12,
        marginBottom: 24,
    },
    waveformItem: {
        width: (width - 64) / 3,
        aspectRatio: 1,
        backgroundColor: "rgba(255,255,255,0.05)",
        borderRadius: 12,
        justifyContent: "center",
        alignItems: "center",
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.1)",
    },
    waveformItemSelected: {
        borderColor: "#E6F14A",
        backgroundColor: "rgba(230,241,74,0.1)",
    },

    /* Next Button */
    nextButtonContainer: {
        alignItems: "flex-end",
        marginTop: 8,
        marginBottom: 20,
    },
    nextButton: {
        flexDirection: "row",
        alignItems: "center",
    },
    nextButtonText: {
        fontSize: 16,
        fontWeight: "600",
        color: "#fff",
    },
    nextButtonArrow: {
        fontSize: 16,
        fontWeight: "600",
        color: "#E6F14A",
    },
});
