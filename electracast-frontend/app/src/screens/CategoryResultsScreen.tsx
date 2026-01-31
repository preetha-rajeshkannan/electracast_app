import { Ionicons } from "@expo/vector-icons";
import { RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import axios from "axios";
import React, { useEffect, useState } from "react";
import {
    ActivityIndicator,
    FlatList,
    Image,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { API_BASE_URL } from "../config/api";
import { RootStackParamList } from "../../App";

type Props = {
    navigation: NativeStackNavigationProp<RootStackParamList, "CategoryResults">;
    route: RouteProp<RootStackParamList, "CategoryResults">;
};

type Podcast = {
    id: number;
    title: string;
    description: string;
    image: string;
    author: string;
    feedUrl: string;
};

export default function CategoryResultsScreen({ navigation, route }: Props) {
    const { category, categoryColor } = route.params;
    const [podcasts, setPodcasts] = useState<Podcast[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        loadPodcasts();
    }, [category]);

    const loadPodcasts = async () => {
        try {
            setLoading(true);
            setError(null);
            const response = await axios.get(
                `${API_BASE_URL}/api/podcasts/category/${encodeURIComponent(category)}`
            );
            if (response.data.success) {
                setPodcasts(response.data.podcasts || []);
            }
        } catch (err: any) {
            console.error("Error loading category podcasts:", err);
            setError(err.message || "Failed to load podcasts");
        } finally {
            setLoading(false);
        }
    };

    const handlePodcastPress = (podcast: Podcast) => {
        navigation.navigate("PodcastDetail", {
            podcastId: podcast.id,
            feedUrl: podcast.feedUrl,
            podcastTitle: podcast.title,
            podcastImage: podcast.image,
            podcastAuthor: podcast.author,
        });
    };

    const renderPodcast = ({ item }: { item: Podcast }) => (
        <TouchableOpacity
            style={styles.podcastCard}
            onPress={() => handlePodcastPress(item)}
            activeOpacity={0.7}
        >
            <Image
                source={{ uri: item.image || "https://via.placeholder.com/100" }}
                style={styles.podcastImage}
            />
            <View style={styles.podcastInfo}>
                <Text style={styles.podcastTitle} numberOfLines={2}>
                    {item.title}
                </Text>
                <Text style={styles.podcastAuthor} numberOfLines={1}>
                    {item.author || "Unknown Author"}
                </Text>
                <Text style={styles.podcastDescription} numberOfLines={2}>
                    {item.description}
                </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#666" />
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={[styles.header, { backgroundColor: categoryColor || "#333" }]}>
                <TouchableOpacity
                    onPress={() => navigation.goBack()}
                    style={styles.backButton}
                >
                    <Ionicons name="arrow-back" size={24} color="#fff" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>{category}</Text>
                <View style={{ width: 40 }} />
            </View>

            {/* Content */}
            {loading ? (
                <View style={styles.centerContainer}>
                    <ActivityIndicator size="large" color="#E6F14A" />
                    <Text style={styles.loadingText}>Loading {category} podcasts...</Text>
                </View>
            ) : error ? (
                <View style={styles.centerContainer}>
                    <Ionicons name="alert-circle" size={48} color="#ff6b6b" />
                    <Text style={styles.errorText}>{error}</Text>
                    <TouchableOpacity style={styles.retryButton} onPress={loadPodcasts}>
                        <Text style={styles.retryText}>Retry</Text>
                    </TouchableOpacity>
                </View>
            ) : podcasts.length === 0 ? (
                <View style={styles.centerContainer}>
                    <Ionicons name="musical-notes-outline" size={48} color="#666" />
                    <Text style={styles.emptyText}>No podcasts found in this category</Text>
                </View>
            ) : (
                <FlatList
                    data={podcasts}
                    keyExtractor={(item) => item.id.toString()}
                    renderItem={renderPodcast}
                    contentContainerStyle={styles.listContainer}
                    showsVerticalScrollIndicator={false}
                />
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#0f0f0f",
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: 16,
        paddingVertical: 16,
    },
    backButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: "rgba(0,0,0,0.3)",
        justifyContent: "center",
        alignItems: "center",
    },
    headerTitle: {
        color: "#fff",
        fontSize: 20,
        fontWeight: "700",
    },
    centerContainer: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        paddingHorizontal: 20,
    },
    loadingText: {
        color: "#aaa",
        marginTop: 12,
        fontSize: 14,
    },
    errorText: {
        color: "#ff6b6b",
        marginTop: 12,
        fontSize: 14,
        textAlign: "center",
    },
    retryButton: {
        marginTop: 16,
        paddingHorizontal: 24,
        paddingVertical: 10,
        backgroundColor: "#E6F14A",
        borderRadius: 20,
    },
    retryText: {
        color: "#000",
        fontWeight: "600",
    },
    emptyText: {
        color: "#666",
        marginTop: 12,
        fontSize: 14,
        textAlign: "center",
    },
    listContainer: {
        padding: 16,
    },
    podcastCard: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#1a1a1a",
        borderRadius: 12,
        padding: 12,
        marginBottom: 12,
    },
    podcastImage: {
        width: 70,
        height: 70,
        borderRadius: 8,
        backgroundColor: "#333",
    },
    podcastInfo: {
        flex: 1,
        marginLeft: 12,
        marginRight: 8,
    },
    podcastTitle: {
        color: "#fff",
        fontSize: 15,
        fontWeight: "600",
        marginBottom: 4,
    },
    podcastAuthor: {
        color: "#E6F14A",
        fontSize: 12,
        marginBottom: 4,
    },
    podcastDescription: {
        color: "#888",
        fontSize: 12,
        lineHeight: 16,
    },
});
