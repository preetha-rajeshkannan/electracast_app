import { Ionicons } from "@expo/vector-icons";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import axios from "axios";
import { LinearGradient } from "expo-linear-gradient";
import React, { useCallback, useState } from "react";
import {
    ActivityIndicator,
    Dimensions,
    Image,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { RootStackParamList } from "../../App";
import BottomNavbarPodcaster from "../../components/ui/BottomNavbarPodcaster";
import { API_BASE_URL } from "../config/api";

const { width } = Dimensions.get("window");

type Props = NativeStackScreenProps<RootStackParamList, "AudiogramCreator">;

type VideoFormat = "horizontal" | "vertical" | null;

interface PodcastResult {
    id: number;
    title: string;
    author: string;
    coverImage: string;
    feedUrl: string;
    genres?: string[];
    episodeCount?: number;
}

interface Episode {
    id: number;
    title: string;
    description: string;
    pubDate: string;
    duration: string | null;
    audioUrl: string | null;
    image: string | null;
    episode?: number;
    season?: number;
}

interface PodcastDetails {
    title: string;
    author: string;
    description: string;
    coverImage: string | null;
    language: string;
    feedUrl: string;
}

const AudiogramCreatorScreen = ({ navigation }: Props) => {
    const insets = useSafeAreaInsets();
    const [searchQuery, setSearchQuery] = useState("");
    const [videoFormat, setVideoFormat] = useState<VideoFormat>(null);

    // Search states
    const [isSearching, setIsSearching] = useState(false);
    const [searchResults, setSearchResults] = useState<PodcastResult[]>([]);
    const [showSuggestions, setShowSuggestions] = useState(false);

    // Selected podcast states
    const [selectedPodcast, setSelectedPodcast] = useState<PodcastDetails | null>(null);
    const [episodes, setEpisodes] = useState<Episode[]>([]);
    const [isLoadingEpisodes, setIsLoadingEpisodes] = useState(false);
    const [selectedEpisode, setSelectedEpisode] = useState<Episode | null>(null);
    const [showEpisodeDropdown, setShowEpisodeDropdown] = useState(false);

    // Debounced search for autocomplete
    const searchPodcasts = useCallback(async (query: string) => {
        if (!query.trim() || query.length < 2) {
            setSearchResults([]);
            setShowSuggestions(false);
            return;
        }

        // Check if it's an RSS URL - don't search, wait for button click
        if (query.startsWith('http://') || query.startsWith('https://')) {
            setSearchResults([]);
            setShowSuggestions(false);
            return;
        }

        try {
            setIsSearching(true);
            const response = await axios.post(
                `${API_BASE_URL}/api/audiogram/search`,
                { query: query.trim() }
            );

            if (response.data.success && response.data.results) {
                setSearchResults(response.data.results);
                setShowSuggestions(true);
            }
        } catch (error) {
            console.error("Search error:", error);
        } finally {
            setIsSearching(false);
        }
    }, []);

    // Handle text change with debounce
    const handleSearchChange = (text: string) => {
        setSearchQuery(text);
        setSelectedPodcast(null);
        setEpisodes([]);
        setSelectedEpisode(null);

        // Debounce search
        const timeoutId = setTimeout(() => {
            searchPodcasts(text);
        }, 300);

        return () => clearTimeout(timeoutId);
    };

    // Handle podcast selection from suggestions
    const handleSelectPodcast = async (podcast: PodcastResult) => {
        setSearchQuery(podcast.title);
        setShowSuggestions(false);

        // Check if feedUrl exists
        if (!podcast.feedUrl) {
            console.error("No feed URL available for this podcast");
            return;
        }

        setIsLoadingEpisodes(true);

        try {
            const response = await axios.post(
                `${API_BASE_URL}/api/audiogram/parse-feed`,
                { feedUrl: podcast.feedUrl }
            );

            if (response.data.success) {
                setSelectedPodcast(response.data.podcast);
                setEpisodes(response.data.episodes || []);
            }
        } catch (error: any) {
            console.error("Failed to load podcast details:", error?.response?.data?.message || error.message);
        } finally {
            setIsLoadingEpisodes(false);
        }
    };

    // Handle Search button click (for RSS URL)
    const handleSearchPress = async () => {
        if (!searchQuery.trim()) return;

        setShowSuggestions(false);
        setIsLoadingEpisodes(true);

        try {
            const response = await axios.post(
                `${API_BASE_URL}/api/audiogram/search-or-parse`,
                { query: searchQuery.trim() }
            );

            if (response.data.success) {
                // If it's a direct RSS parse result
                if (response.data.podcast) {
                    setSelectedPodcast(response.data.podcast);
                    setEpisodes(response.data.episodes || []);
                }
                // If it's search results
                else if (response.data.results) {
                    setSearchResults(response.data.results);
                    setShowSuggestions(true);
                }
            }
        } catch (error) {
            console.error("Search/Parse error:", error);
        } finally {
            setIsLoadingEpisodes(false);
        }
    };

    // Format duration
    const formatDuration = (duration: string | null): string => {
        if (!duration) return "—";
        if (typeof duration === "string" && duration.includes(":")) return duration;

        const totalSeconds = Number(duration);
        if (isNaN(totalSeconds)) return "—";

        const hours = Math.floor(totalSeconds / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;

        if (hours > 0) {
            return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
        }
        return `${minutes}:${String(seconds).padStart(2, "0")}`;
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
                    keyboardShouldPersistTaps="handled"
                >
                    {/* Choose a Podcast Section */}
                    <Text style={styles.sectionLabel}>Choose a Podcast</Text>

                    <View style={styles.inputMethodContainer}>
                        {/* Search by Podcast Name */}
                        <View style={styles.inputMethodCard}>
                            <View style={styles.inputMethodIcon}>
                                <Ionicons name="mic-outline" size={28} color="#E6F14A" />
                            </View>
                            <Text style={styles.inputMethodLabel}>Search by</Text>
                            <Text style={styles.inputMethodText}>Podcast Name</Text>
                        </View>

                        {/* OR Separator */}
                        <View style={styles.orContainer}>
                            <Text style={styles.orText}>(or)</Text>
                        </View>

                        {/* Paste RSS Feed URL */}
                        <View style={styles.inputMethodCard}>
                            <View style={styles.inputMethodIcon}>
                                <Ionicons name="link-outline" size={28} color="#E6F14A" />
                            </View>
                            <Text style={styles.inputMethodLabel}>Paste your</Text>
                            <Text style={styles.inputMethodText}>RSS feed URL</Text>
                        </View>
                    </View>

                    {/* Search Input */}
                    <View style={styles.searchInputWrapper}>
                        <View style={styles.searchContainer}>
                            <TextInput
                                style={styles.searchInput}
                                placeholder="Enter a Podcast Name or RSS Feed"
                                placeholderTextColor="rgba(255,255,255,0.4)"
                                value={searchQuery}
                                onChangeText={handleSearchChange}
                                onFocus={() => searchQuery.length >= 2 && setShowSuggestions(true)}
                            />
                            {isSearching ? (
                                <ActivityIndicator size="small" color="#E6F14A" />
                            ) : (
                                <Ionicons name="chevron-down" size={20} color="#fff" style={styles.dropdownIcon} />
                            )}
                        </View>

                        {/* Autocomplete Suggestions Dropdown */}
                        {showSuggestions && searchResults.length > 0 && (
                            <View style={styles.suggestionsDropdown}>
                                {searchResults.map((podcast) => (
                                    <TouchableOpacity
                                        key={podcast.id}
                                        style={styles.suggestionItem}
                                        onPress={() => handleSelectPodcast(podcast)}
                                    >
                                        <Image
                                            source={{ uri: podcast.coverImage }}
                                            style={styles.suggestionImage}
                                        />
                                        <View style={styles.suggestionTextContainer}>
                                            <Text style={styles.suggestionTitle} numberOfLines={1}>
                                                {podcast.title}
                                            </Text>
                                            <Text style={styles.suggestionAuthor} numberOfLines={1}>
                                                {podcast.author}
                                            </Text>
                                        </View>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        )}
                    </View>

                    {/* Search Button */}
                    <TouchableOpacity
                        style={[styles.searchButton, isLoadingEpisodes && { opacity: 0.7 }]}
                        activeOpacity={0.8}
                        onPress={handleSearchPress}
                        disabled={isLoadingEpisodes}
                    >
                        {isLoadingEpisodes ? (
                            <ActivityIndicator size="small" color="#000" />
                        ) : (
                            <Text style={styles.searchButtonText}>Search</Text>
                        )}
                    </TouchableOpacity>

                    {/* Selected Podcast Card */}
                    {selectedPodcast && (
                        <View style={styles.podcastCard}>
                            <View style={styles.podcastCardHeader}>
                                {selectedPodcast.coverImage ? (
                                    <Image
                                        source={{ uri: selectedPodcast.coverImage }}
                                        style={styles.podcastCover}
                                    />
                                ) : (
                                    <View style={[styles.podcastCover, styles.podcastCoverPlaceholder]}>
                                        <Ionicons name="mic-outline" size={24} color="#E6F14A" />
                                    </View>
                                )}
                                <View style={styles.podcastInfo}>
                                    <Text style={styles.podcastTitle} numberOfLines={2}>
                                        {selectedPodcast.title}
                                    </Text>
                                    <Text style={styles.podcastAuthor}>
                                        by {selectedPodcast.author}
                                    </Text>
                                    <View style={styles.episodeBadge}>
                                        <Text style={styles.episodeBadgeText}>
                                            {episodes.length} Episodes
                                        </Text>
                                    </View>
                                </View>
                            </View>

                            {/* Episode Selector Dropdown */}
                            <Text style={styles.selectEpisodeLabel}>Select an Episode</Text>
                            <TouchableOpacity
                                style={styles.episodeDropdownTrigger}
                                onPress={() => setShowEpisodeDropdown(!showEpisodeDropdown)}
                            >
                                <Text style={styles.episodeDropdownText} numberOfLines={1}>
                                    {selectedEpisode ? selectedEpisode.title : "Choose an episode..."}
                                </Text>
                                <Ionicons
                                    name={showEpisodeDropdown ? "chevron-up" : "chevron-down"}
                                    size={20}
                                    color="#888"
                                />
                            </TouchableOpacity>

                            {/* Episodes Dropdown List */}
                            {showEpisodeDropdown && (
                                <ScrollView
                                    style={styles.episodeDropdownList}
                                    nestedScrollEnabled={true}
                                    showsVerticalScrollIndicator={true}
                                >
                                    {episodes.slice(0, 50).map((item) => (
                                        <TouchableOpacity
                                            key={item.id}
                                            style={[
                                                styles.episodeItem,
                                                selectedEpisode?.id === item.id && styles.episodeItemSelected
                                            ]}
                                            onPress={() => {
                                                setSelectedEpisode(item);
                                                setShowEpisodeDropdown(false);
                                            }}
                                        >
                                            <Image
                                                source={{ uri: item.image || selectedPodcast.coverImage || undefined }}
                                                style={styles.episodeImage}
                                            />
                                            <View style={styles.episodeTextContent}>
                                                <Text style={styles.episodeTitle} numberOfLines={2}>
                                                    {item.title}
                                                </Text>
                                                <View style={styles.episodeMeta}>
                                                    <Text style={styles.episodeDate}>
                                                        {item.pubDate ? new Date(item.pubDate).toLocaleDateString() : "—"}
                                                    </Text>
                                                    <View style={styles.dotSeparator} />
                                                    <Text style={styles.episodeDuration}>
                                                        {formatDuration(item.duration)}
                                                    </Text>
                                                </View>
                                            </View>
                                            {selectedEpisode?.id === item.id && (
                                                <Ionicons name="checkmark-circle" size={20} color="#E6F14A" />
                                            )}
                                        </TouchableOpacity>
                                    ))}
                                </ScrollView>
                            )}
                        </View>
                    )}

                    {/* Select Video Format Section */}
                    <Text style={[styles.sectionLabel, { marginTop: 32 }]}>Select a video format :</Text>

                    {/* Horizontal Format */}
                    <TouchableOpacity
                        style={[
                            styles.formatCard,
                            videoFormat === "horizontal" && styles.formatCardActive,
                        ]}
                        onPress={() => setVideoFormat("horizontal")}
                        activeOpacity={0.8}
                    >
                        <View style={styles.formatPreview}>
                            <View style={[styles.formatShape, styles.horizontalShape]} />
                        </View>
                        <View style={styles.formatTextContainer}>
                            <Text style={styles.formatTitle}>Horizontal (16:9)</Text>
                            <Text style={styles.formatDescription}>Add your entire podcast</Text>
                        </View>
                    </TouchableOpacity>

                    {/* Vertical Format */}
                    <TouchableOpacity
                        style={[
                            styles.formatCard,
                            videoFormat === "vertical" && styles.formatCardActive,
                        ]}
                        onPress={() => setVideoFormat("vertical")}
                        activeOpacity={0.8}
                    >
                        <View style={styles.formatPreview}>
                            <View style={[styles.formatShape, styles.verticalShape]} />
                        </View>
                        <View style={styles.formatTextContainer}>
                            <Text style={styles.formatTitle}>Vertical (9:16)</Text>
                            <Text style={styles.formatDescription}>Create short shorts</Text>
                        </View>
                    </TouchableOpacity>

                    {/* Next Button */}
                    <View style={styles.nextButtonContainer}>
                        <TouchableOpacity
                            style={[
                                styles.nextButton,
                                (!selectedEpisode || !videoFormat) && styles.nextButtonDisabled
                            ]}
                            activeOpacity={0.8}
                            disabled={!selectedEpisode || !videoFormat}
                            onPress={() => {
                                if (selectedPodcast && selectedEpisode && videoFormat) {
                                    navigation.navigate("AudiogramEditor", {
                                        podcast: selectedPodcast,
                                        episode: selectedEpisode,
                                        videoFormat: videoFormat,
                                    });
                                }
                            }}
                        >
                            <Text style={styles.nextButtonText}>next</Text>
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

export default AudiogramCreatorScreen;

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
    sectionLabel: {
        fontSize: 14,
        fontWeight: "600",
        color: "#fff",
        marginBottom: 16,
        marginTop: 8,
    },

    /* Input Method Section */
    inputMethodContainer: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 20,
    },
    inputMethodCard: {
        flex: 1,
        backgroundColor: "rgba(255,255,255,0.03)",
        borderRadius: 16,
        borderWidth: 1,
        borderStyle: "dashed",
        borderColor: "rgba(255,255,255,0.15)",
        paddingVertical: 20,
        paddingHorizontal: 12,
        alignItems: "center",
    },
    inputMethodIcon: {
        width: 48,
        height: 48,
        borderRadius: 12,
        backgroundColor: "rgba(230,241,74,0.1)",
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 8,
    },
    inputMethodLabel: {
        fontSize: 11,
        color: "#888",
        marginBottom: 2,
    },
    inputMethodText: {
        fontSize: 12,
        color: "#fff",
        fontWeight: "600",
    },
    orContainer: {
        paddingHorizontal: 10,
    },
    orText: {
        fontSize: 12,
        color: "#888",
    },

    /* Search Section */
    searchInputWrapper: {
        position: "relative",
        zIndex: 10,
        marginBottom: 16,
    },
    searchContainer: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "rgba(255,255,255,0.05)",
        borderRadius: 12,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.1)",
        paddingHorizontal: 16,
    },
    searchInput: {
        flex: 1,
        color: "#fff",
        fontSize: 14,
        paddingVertical: 14,
    },
    dropdownIcon: {
        opacity: 0.6,
    },

    /* Suggestions Dropdown */
    suggestionsDropdown: {
        position: "absolute",
        top: "100%",
        left: 0,
        right: 0,
        backgroundColor: "#1a1a1a",
        borderRadius: 12,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.1)",
        marginTop: 4,
        maxHeight: 280,
        overflow: "hidden",
        zIndex: 100,
    },
    suggestionItem: {
        flexDirection: "row",
        alignItems: "center",
        padding: 12,
        borderBottomWidth: 1,
        borderBottomColor: "rgba(255,255,255,0.05)",
    },
    suggestionImage: {
        width: 44,
        height: 44,
        borderRadius: 8,
        backgroundColor: "#333",
        marginRight: 12,
    },
    suggestionTextContainer: {
        flex: 1,
    },
    suggestionTitle: {
        fontSize: 14,
        fontWeight: "600",
        color: "#fff",
        marginBottom: 2,
    },
    suggestionAuthor: {
        fontSize: 12,
        color: "#888",
    },

    searchButton: {
        backgroundColor: "#E6F14A",
        borderRadius: 30,
        paddingVertical: 14,
        alignItems: "center",
        marginBottom: 24,
    },
    searchButtonText: {
        color: "#000",
        fontSize: 16,
        fontWeight: "700",
    },

    /* Podcast Card */
    podcastCard: {
        backgroundColor: "rgba(255,255,255,0.03)",
        borderRadius: 16,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.1)",
        padding: 16,
        marginBottom: 8,
    },
    podcastCardHeader: {
        flexDirection: "row",
        marginBottom: 16,
    },
    podcastCover: {
        width: 80,
        height: 80,
        borderRadius: 12,
        marginRight: 14,
    },
    podcastCoverPlaceholder: {
        backgroundColor: "rgba(230,241,74,0.1)",
        alignItems: "center",
        justifyContent: "center",
    },
    podcastInfo: {
        flex: 1,
        justifyContent: "center",
    },
    podcastTitle: {
        fontSize: 16,
        fontWeight: "700",
        color: "#fff",
        marginBottom: 4,
    },
    podcastAuthor: {
        fontSize: 13,
        color: "#888",
        marginBottom: 8,
    },
    episodeBadge: {
        backgroundColor: "rgba(230,241,74,0.1)",
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 8,
        alignSelf: "flex-start",
    },
    episodeBadgeText: {
        fontSize: 11,
        fontWeight: "700",
        color: "#E6F14A",
    },
    selectEpisodeLabel: {
        fontSize: 12,
        fontWeight: "600",
        color: "#888",
        marginBottom: 8,
    },
    episodeDropdownTrigger: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        backgroundColor: "rgba(255,255,255,0.05)",
        borderRadius: 12,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.1)",
        padding: 14,
    },
    episodeDropdownText: {
        flex: 1,
        fontSize: 14,
        color: "#fff",
        marginRight: 8,
    },
    episodeDropdownList: {
        marginTop: 8,
        backgroundColor: "rgba(0,0,0,0.3)",
        borderRadius: 12,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.05)",
        overflow: "hidden",
    },
    episodeItem: {
        flexDirection: "row",
        alignItems: "center",
        padding: 12,
        borderBottomWidth: 1,
        borderBottomColor: "rgba(255,255,255,0.05)",
    },
    episodeItemSelected: {
        backgroundColor: "rgba(230,241,74,0.1)",
    },
    episodeImage: {
        width: 50,
        height: 50,
        borderRadius: 8,
        backgroundColor: "#333",
        marginRight: 12,
    },
    episodeTextContent: {
        flex: 1,
    },
    episodeTitle: {
        fontSize: 13,
        fontWeight: "600",
        color: "#fff",
        marginBottom: 4,
    },
    episodeMeta: {
        flexDirection: "row",
        alignItems: "center",
    },
    episodeDate: {
        fontSize: 11,
        color: "#666",
    },
    dotSeparator: {
        width: 3,
        height: 3,
        borderRadius: 1.5,
        backgroundColor: "#444",
        marginHorizontal: 6,
    },
    episodeDuration: {
        fontSize: 11,
        color: "#666",
    },

    /* Format Section */
    formatCard: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "rgba(255,255,255,0.03)",
        borderRadius: 16,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.1)",
        padding: 16,
        marginBottom: 12,
    },
    formatCardActive: {
        borderColor: "#E6F14A",
        backgroundColor: "rgba(230,241,74,0.05)",
    },
    formatPreview: {
        width: 60,
        height: 50,
        borderRadius: 8,
        backgroundColor: "rgba(79, 134, 163, 0.3)",
        marginRight: 16,
        alignItems: "center",
        justifyContent: "center",
    },
    formatShape: {
        backgroundColor: "rgba(79, 134, 163, 0.6)",
        borderRadius: 4,
    },
    horizontalShape: {
        width: 44,
        height: 26,
    },
    verticalShape: {
        width: 22,
        height: 34,
    },
    formatTextContainer: {
        flex: 1,
    },
    formatTitle: {
        fontSize: 15,
        fontWeight: "600",
        color: "#fff",
        marginBottom: 4,
    },
    formatDescription: {
        fontSize: 13,
        color: "#888",
    },

    /* Next Button */
    nextButtonContainer: {
        alignItems: "flex-end",
        marginTop: 24,
    },
    nextButton: {
        flexDirection: "row",
        alignItems: "center",
    },
    nextButtonDisabled: {
        opacity: 0.4,
    },
    nextButtonText: {
        fontSize: 18,
        fontWeight: "600",
        color: "#fff",
    },
    nextButtonArrow: {
        fontSize: 18,
        fontWeight: "600",
        color: "#E6F14A",
    },
});
