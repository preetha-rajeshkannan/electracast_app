import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import axios from "axios";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useState } from "react";
import {
    ActivityIndicator,
    FlatList,
    Image,
    RefreshControl,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { RootStackParamList } from "../../App";
import BottomNavbar from "../../components/ui/BottomNavbar";
import { API_BASE_URL } from "../config/api";
import { useNotifications } from "../contexts/NotificationContext";

type Props = NativeStackScreenProps<RootStackParamList, "Notifications">;

interface NotificationItem {
    id: number;
    type: "message" | "comment_like" | "new_episode" | "recommendation";
    title: string;
    message: string;
    sourceUserName: string | null;
    sourceUserImage: string | null;
    referenceId: number | null;
    referenceType: string | null;
    isRead: boolean;
    createdAt: string;
}

interface GroupedNotifications {
    today: NotificationItem[];
    thisWeek: NotificationItem[];
    earlier: NotificationItem[];
}

const NotificationScreen = ({ navigation }: Props) => {
    const insets = useSafeAreaInsets();
    const { fetchUnreadCount, decrementUnread } = useNotifications();

    const [notifications, setNotifications] = useState<GroupedNotifications>({
        today: [],
        thisWeek: [],
        earlier: [],
    });
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [activeTab, setActiveTab] = useState<"Home" | "Search" | "Chat" | "Library">("Home");

    const loadNotifications = async () => {
        try {
            const token = await AsyncStorage.getItem("token");
            if (!token) return;

            const response = await axios.get(`${API_BASE_URL}/api/notifications`, {
                headers: { Authorization: `Bearer ${token}` },
            });

            if (response.data.success) {
                setNotifications(response.data.data.notifications);
            }
        } catch (error) {
            console.error("Error loading notifications:", error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const markAsRead = async (notificationId: number) => {
        try {
            const token = await AsyncStorage.getItem("token");
            if (!token) return;

            await axios.put(
                `${API_BASE_URL}/api/notifications/${notificationId}/read`,
                {},
                { headers: { Authorization: `Bearer ${token}` } }
            );

            // Update local state
            const updateSection = (items: NotificationItem[]) =>
                items.map((item) =>
                    item.id === notificationId ? { ...item, isRead: true } : item
                );

            setNotifications((prev) => ({
                today: updateSection(prev.today),
                thisWeek: updateSection(prev.thisWeek),
                earlier: updateSection(prev.earlier),
            }));

            decrementUnread();
        } catch (error) {
            console.error("Error marking notification as read:", error);
        }
    };

    const handleNotificationPress = (notification: NotificationItem) => {
        if (!notification.isRead) {
            markAsRead(notification.id);
        }

        // Navigate based on notification type
        if (notification.type === "message" && notification.referenceId) {
            navigation.navigate("Conversations");
        } else if (notification.type === "new_episode" && notification.referenceId) {
            navigation.navigate("PodcastDetail", { podcastId: notification.referenceId });
        }
    };

    useEffect(() => {
        loadNotifications();
    }, []);

    const onRefresh = () => {
        setRefreshing(true);
        loadNotifications();
        fetchUnreadCount();
    };

    const getImageUrl = (path: string | null) => {
        if (!path) return null;
        if (path.startsWith("http")) return path;
        return `${API_BASE_URL}${path}`;
    };

    const filterNotifications = (items: NotificationItem[]) => {
        if (!searchQuery.trim()) return items;
        const query = searchQuery.toLowerCase();
        return items.filter(
            (item) =>
                item.title.toLowerCase().includes(query) ||
                item.message.toLowerCase().includes(query) ||
                item.sourceUserName?.toLowerCase().includes(query)
        );
    };

    const renderNotificationItem = ({ item }: { item: NotificationItem }) => {
        const imageUrl = getImageUrl(item.sourceUserImage);

        return (
            <TouchableOpacity
                style={styles.notificationItem}
                onPress={() => handleNotificationPress(item)}
                activeOpacity={0.7}
                accessibilityLabel={`${item.message}${item.isRead ? '' : ', unread'}`}
                accessibilityRole="button"
            >
                <View style={styles.notificationAvatar}>
                    {imageUrl ? (
                        <Image source={{ uri: imageUrl }} style={styles.avatarImage} />
                    ) : (
                        <View style={styles.avatarPlaceholder}>
                            <Ionicons
                                name={
                                    item.type === "message"
                                        ? "chatbubble"
                                        : item.type === "new_episode"
                                            ? "musical-notes"
                                            : item.type === "comment_like"
                                                ? "heart"
                                                : "star"
                                }
                                size={20}
                                color="#E6F14A"
                            />
                        </View>
                    )}
                </View>

                <View style={styles.notificationContent}>
                    <Text style={styles.notificationMessage} numberOfLines={2}>
                        {item.message}
                    </Text>
                </View>

                {!item.isRead && <View style={styles.unreadDot} />}
            </TouchableOpacity>
        );
    };

    const renderSection = (title: string, items: NotificationItem[]) => {
        const filtered = filterNotifications(items);
        if (filtered.length === 0) return null;

        return (
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>{title}</Text>
                {filtered.map((item) => (
                    <View key={item.id}>{renderNotificationItem({ item })}</View>
                ))}
            </View>
        );
    };

    const allNotifications = [
        ...notifications.today,
        ...notifications.thisWeek,
        ...notifications.earlier,
    ];
    const unreadCount = allNotifications.filter((n) => !n.isRead).length;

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
                        accessibilityLabel="Go back"
                        accessibilityRole="button"
                    >
                        <Ionicons name="chevron-back" size={24} color="#fff" />
                    </TouchableOpacity>

                    <View style={styles.titleContainer}>
                        <Text style={styles.title}>Notifications</Text>
                        {unreadCount > 0 && (
                            <View style={styles.badge}>
                                <Text style={styles.badgeText}>{unreadCount}</Text>
                            </View>
                        )}
                    </View>

                    <TouchableOpacity
                        style={styles.searchIcon}
                        accessibilityLabel="Search notifications"
                        accessibilityRole="button"
                    >
                        <Ionicons name="search" size={22} color="#fff" />
                    </TouchableOpacity>
                </View>

                {/* Search Bar */}
                <View style={styles.searchContainer}>
                    <View style={styles.searchBar}>
                        <TextInput
                            style={styles.searchInput}
                            placeholder="Search"
                            placeholderTextColor="#666"
                            value={searchQuery}
                            onChangeText={setSearchQuery}
                            accessibilityLabel="Search notifications"
                        />
                    </View>
                </View>

                {/* Content */}
                {loading ? (
                    <View style={styles.loadingContainer}>
                        <ActivityIndicator size="large" color="#E6F14A" />
                    </View>
                ) : (
                    <FlatList
                        data={[1]} // Dummy data to enable pull-to-refresh
                        keyExtractor={() => "content"}
                        renderItem={() => (
                            <View style={styles.contentContainer}>
                                {renderSection("Today:", notifications.today)}
                                {renderSection("This week:", notifications.thisWeek)}
                                {renderSection("Earlier:", notifications.earlier)}
                                {allNotifications.length === 0 && (
                                    <View style={styles.emptyContainer}>
                                        <Ionicons name="notifications-off-outline" size={64} color="#444" />
                                        <Text style={styles.emptyText}>No notifications yet</Text>
                                        <Text style={styles.emptySubtext}>
                                            You'll see new message alerts and episode updates here
                                        </Text>
                                    </View>
                                )}
                            </View>
                        )}
                        contentContainerStyle={{ paddingBottom: 140 }}
                        refreshControl={
                            <RefreshControl
                                refreshing={refreshing}
                                onRefresh={onRefresh}
                                tintColor="#E6F14A"
                                colors={["#E6F14A"]}
                            />
                        }
                    />
                )}

                <BottomNavbar
                    activeTab={activeTab}
                    onTabPress={(tab) => {
                        setActiveTab(tab);
                        if (tab === "Home") {
                            navigation.navigate("ListenerHome", {});
                        } else if (tab === "Search") {
                            navigation.navigate("ListenerHome", { openSearch: true });
                        } else if (tab === "Chat") {
                            navigation.navigate("Conversations");
                        } else if (tab === "Library") {
                            (navigation as any).navigate("Library");
                        }
                    }}
                />
            </SafeAreaView>
        </View>
    );
};

export default NotificationScreen;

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
        paddingHorizontal: 16,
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
    titleContainer: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
    },
    title: {
        fontSize: 28,
        fontWeight: "900",
        color: "#fff",
        letterSpacing: -0.5,
    },
    badge: {
        backgroundColor: "#E6F14A",
        borderRadius: 12,
        paddingHorizontal: 8,
        paddingVertical: 2,
        minWidth: 24,
        alignItems: "center",
    },
    badgeText: {
        color: "#000",
        fontSize: 14,
        fontWeight: "700",
    },
    searchIcon: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: "rgba(255,255,255,0.1)",
        alignItems: "center",
        justifyContent: "center",
    },
    searchContainer: {
        paddingHorizontal: 20,
        marginBottom: 20,
    },
    searchBar: {
        backgroundColor: "rgba(255,255,255,0.08)",
        borderRadius: 12,
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 16,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.1)",
    },
    searchInput: {
        flex: 1,
        height: 44,
        color: "#fff",
        fontSize: 16,
    },
    loadingContainer: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
    },
    contentContainer: {
        paddingHorizontal: 20,
    },
    section: {
        marginBottom: 24,
    },
    sectionTitle: {
        color: "#888",
        fontSize: 14,
        fontWeight: "600",
        marginBottom: 12,
    },
    notificationItem: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "rgba(255,255,255,0.06)",
        borderRadius: 16,
        padding: 14,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.08)",
    },
    notificationAvatar: {
        width: 48,
        height: 48,
        borderRadius: 12,
        overflow: "hidden",
        marginRight: 12,
    },
    avatarImage: {
        width: "100%",
        height: "100%",
    },
    avatarPlaceholder: {
        width: "100%",
        height: "100%",
        backgroundColor: "rgba(230,241,74,0.15)",
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 12,
    },
    notificationContent: {
        flex: 1,
    },
    notificationMessage: {
        color: "#fff",
        fontSize: 15,
        lineHeight: 20,
        fontWeight: "500",
    },
    unreadDot: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: "#ff4444",
        marginLeft: 8,
    },
    emptyContainer: {
        alignItems: "center",
        justifyContent: "center",
        paddingVertical: 80,
    },
    emptyText: {
        color: "#666",
        fontSize: 18,
        fontWeight: "600",
        marginTop: 16,
    },
    emptySubtext: {
        color: "#555",
        fontSize: 14,
        marginTop: 8,
        textAlign: "center",
        paddingHorizontal: 40,
    },
});
