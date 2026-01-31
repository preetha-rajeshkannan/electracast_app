import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "@react-navigation/native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import axios from "axios";
import { LinearGradient } from "expo-linear-gradient";
import React, { useCallback, useState } from "react";
import {
    FlatList,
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
import BottomNavbar from "../../components/ui/BottomNavbar";
import BottomNavbarPodcaster from "../../components/ui/BottomNavbarPodcaster";
import MiniPlayer from "../../components/ui/MiniPlayer";
import { ConversationsSkeleton } from "../../components/ui/SkeletonLayouts";
import { API_BASE_URL } from "../config/api";
import socketService from "../services/socket";

type Props = NativeStackScreenProps<RootStackParamList, "Conversations">;

export default function ConversationsScreen({ navigation }: Props) {
    const [conversations, setConversations] = useState<any[]>([]);
    const [followed, setFollowed] = useState<any[]>([]);
    const [communities, setCommunities] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [userRole, setUserRole] = React.useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState("");

    React.useEffect(() => {
        const loadUserRole = async () => {
            const storedUser = await AsyncStorage.getItem("user");
            if (storedUser) {
                const user = JSON.parse(storedUser);
                setUserRole(user.role?.toLowerCase());
            }
        };
        loadUserRole();
    }, []);

    const loadData = async () => {
        try {
            const storedUser = await AsyncStorage.getItem("user");
            let role = "";
            if (storedUser) {
                const user = JSON.parse(storedUser);
                role = user.role;
            }

            const token = await AsyncStorage.getItem("token");
            const isPodcaster = role?.toLowerCase() === "podcaster";

            const convRes = await axios.get(`${API_BASE_URL}/api/chat/conversations`, {
                headers: { Authorization: `Bearer ${token}` },
            });

            const mappedConvs = (convRes.data.conversations || []).map((c: any) => {
                const part = c.Listener || c.Podcaster || {};
                const lastMsgObj = (c.Messages && c.Messages[0]) || (c.messages && c.messages[0]);
                const participantRole = isPodcaster ? "Listener" : "Podcaster";

                // For podcasters (when listener is viewing), show coverImage
                // For listeners (when podcaster is viewing), show profileImage
                const avatarValue = participantRole === "Podcaster"
                    ? (part.coverImage || part.logo || part.profileImage || part.avatar)
                    : (part.profileImage || part.avatar);

                return {
                    id: c.id,
                    unreadCount: c.unreadCount || 0,
                    participant: {
                        id: part.id || part._id,
                        name: part.name || part.username || "User",
                        avatar: avatarValue,
                        role: participantRole
                    },
                    lastMessage: lastMsgObj ? lastMsgObj.message : "No messages yet",
                    lastMessageAt: lastMsgObj ? lastMsgObj.createdAt : c.updatedAt
                };
            });
            setConversations(mappedConvs);

            // Use participants from recent conversations for the horizontal section
            // This ensures we have actual Branding Images and truly recent people
            const recentParticipants: any[] = [];
            const seenIds = new Set();

            mappedConvs.forEach((conv: any) => {
                const p = conv.participant;
                if (!seenIds.has(p.id)) {
                    seenIds.add(p.id);
                    recentParticipants.push({
                        id: p.id,
                        name: p.name,
                        avatar: p.avatar,
                        role: p.role
                    });
                }
            });

            setFollowed(recentParticipants.slice(0, 10));

            // Fetch Communities
            if (isPodcaster) {
                // Podcasters see their own community
                try {
                    const storedUser = await AsyncStorage.getItem("user");
                    const user = storedUser ? JSON.parse(storedUser) : null;
                    const pId = user?.podcasterId || user?.id;

                    if (pId) {
                        const ownCommRes = await axios.get(`${API_BASE_URL}/api/community/by-creator/${pId}`, {
                            headers: { Authorization: `Bearer ${token}` },
                        });

                        // Backend spec: GET /api/community/by-creator/:creatorId returns community object or array
                        const commData = ownCommRes.data.community || ownCommRes.data.communities?.[0];
                        if (commData) {
                            setCommunities([{
                                id: commData.id,
                                name: commData.name,
                                logo: commData.logo || commData.creatorLogo || commData.Podcaster?.logo,
                                isCreator: true
                            }]);
                        }
                    }
                } catch (e) {
                    console.log("No owned community found");
                    setCommunities([]);
                }
            } else {
                // Listeners see joined communities
                const commRes = await axios.get(`${API_BASE_URL}/api/community/joined`, {
                    headers: { Authorization: `Bearer ${token}` },
                });

                const mappedJoined = (commRes.data.communities || []).map((c: any) => ({
                    id: c.id,
                    name: c.name,
                    logo: c.Podcaster?.logo || c.Podcaster?.coverImage || c.logo || c.avatar,
                    isCreator: false
                }));
                setCommunities(mappedJoined);
            }
        } catch (err) {
            console.error("Failed to load conversations:", err);
        } finally {
            setLoading(false);
        }
    };

    useFocusEffect(
        useCallback(() => {
            loadData();
        }, [])
    );

    // Added focus listener to refresh when returning to screen
    React.useEffect(() => {
        const unsubscribe = navigation.addListener('focus', () => {
            loadData();
        });

        const socket = socketService.connect();
        if (socket) {
            socket.on("conversationUpdated", () => {
                console.log("Conversation updated via socket, refreshing...");
                loadData();
            });
        }

        return () => {
            unsubscribe();
            if (socket) {
                socket.off("conversationUpdated");
            }
        };
    }, [navigation]);

    const renderFollowed = (item: any, index: number) => (
        <TouchableOpacity
            key={item.id || `recent-${index}`}
            style={styles.recentItem}
            onPress={() =>
                navigation.navigate("ChatDetail", {
                    otherUserId: item.id,
                    otherUserName: item.name,
                    otherUserRole: item.role,
                })
            }
            accessibilityLabel={`Chat with ${item.name}`}
            accessibilityRole="button"
        >
            <View style={styles.recentAvatarWrapper}>
                {item.avatar ? (() => {
                    let avatarUrl = item.avatar;

                    // Fix doubled URLs from backend bug
                    const doubledPrefix = `${API_BASE_URL}${API_BASE_URL}`;
                    if (avatarUrl.includes(doubledPrefix)) {
                        avatarUrl = avatarUrl.replace(doubledPrefix, API_BASE_URL);
                    }

                    // Construct full URL if needed
                    if (!avatarUrl.startsWith('http://') && !avatarUrl.startsWith('https://')) {
                        avatarUrl = avatarUrl.startsWith('/') ? avatarUrl.substring(1) : avatarUrl;
                        avatarUrl = `${API_BASE_URL}/${avatarUrl}`;
                    }

                    return <Image source={{ uri: avatarUrl }} style={styles.recentAvatar} />;
                })() : (
                    <View style={styles.recentAvatarPlaceholder}>
                        <Text style={styles.recentAvatarText}>{item.name?.charAt(0) || "?"}</Text>
                    </View>
                )}
            </View>
            <Text style={styles.recentName} numberOfLines={1}>{item.name.split(' ')[0]}</Text>
        </TouchableOpacity>
    );

    const renderConversation = (item: any) => {
        const otherUser = item.participant;
        const unreadCount = item.unreadCount || 0;

        return (
            <TouchableOpacity
                style={styles.convItem}
                onPress={() => {
                    const oId = otherUser.id || otherUser._id || otherUser.userId;
                    if (!oId) {
                        console.warn("Missing otherUserId for conversation", item.id);
                        return;
                    }
                    navigation.navigate("ChatDetail", {
                        conversationId: item.id,
                        otherUserId: oId,
                        otherUserName: otherUser.name || otherUser.username || "User",
                        otherUserRole: otherUser.role,
                    });
                }}
            >
                <View style={styles.convAvatarWrapper}>
                    {otherUser.avatar ? (() => {
                        let avatarUrl = otherUser.avatar;

                        // Fix doubled URLs from backend bug
                        const doubledPrefix = `${API_BASE_URL}${API_BASE_URL}`;
                        if (avatarUrl.includes(doubledPrefix)) {
                            avatarUrl = avatarUrl.replace(doubledPrefix, API_BASE_URL);
                        }

                        // Construct full URL if needed
                        if (!avatarUrl.startsWith('http://') && !avatarUrl.startsWith('https://')) {
                            avatarUrl = avatarUrl.startsWith('/') ? avatarUrl.substring(1) : avatarUrl;
                            avatarUrl = `${API_BASE_URL}/${avatarUrl}`;
                        }

                        return <Image source={{ uri: avatarUrl }} style={styles.convAvatar} />;
                    })() : (
                        <View style={styles.convAvatarPlaceholder}>
                            <Text style={styles.convAvatarText}>{otherUser.name.charAt(0)}</Text>
                        </View>
                    )}
                </View>

                <View style={styles.convMain}>
                    <Text style={styles.convName}>{otherUser.name}</Text>
                    <Text style={styles.convMsg} numberOfLines={1}>
                        {item.lastMessage}
                    </Text>
                </View>

                <View style={styles.convMeta}>
                    <Text style={styles.convTime}>
                        {new Date(item.lastMessageAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                            hour12: false
                        })}
                    </Text>
                    {unreadCount > 0 && (
                        <View style={styles.badge}>
                            <Text style={styles.badgeText}>{unreadCount}</Text>
                        </View>
                    )}
                </View>
            </TouchableOpacity>
        );
    };

    const insets = useSafeAreaInsets();

    return (
        <View style={styles.screen}>
            <LinearGradient colors={["#0f0f0f", "#1a1a1a", "#2a2a00"]} style={StyleSheet.absoluteFill} />
            <SafeAreaView style={styles.container}>
                {loading ? (
                    <ConversationsSkeleton />
                ) : (
                    <FlatList
                        ListHeaderComponent={
                            <>
                                <View style={[styles.header, { marginTop: insets.top + 10 }]}>
                                    <View style={styles.headerLeft}>
                                        <TouchableOpacity
                                            onPress={() => navigation.goBack()}
                                            style={styles.backBtn}
                                            accessibilityLabel="Go back"
                                            accessibilityRole="button"
                                        >
                                            <Ionicons name="chevron-back" size={24} color="#fff" />
                                        </TouchableOpacity>
                                        <Text style={styles.headerTitle}>Messages</Text>
                                    </View>
                                    <TouchableOpacity style={styles.headerIcon}>
                                        <Ionicons name="chatbubbles-outline" size={22} color="#E6F14A" />
                                    </TouchableOpacity>
                                </View>

                                <View style={styles.searchContainer}>
                                    <View style={styles.searchBar}>
                                        <Ionicons name="search-outline" size={20} color="#666" style={styles.searchIcon} />
                                        <TextInput
                                            style={styles.searchInput}
                                            placeholder="Search conversations..."
                                            placeholderTextColor="#666"
                                            value={searchQuery}
                                            onChangeText={setSearchQuery}
                                            accessibilityLabel="Search conversations"
                                        />
                                    </View>
                                </View>

                                {((userRole === "podcaster") || (communities.length > 0)) && (
                                    <View style={styles.recentSection}>
                                        <Text style={styles.sectionTitle}>
                                            {userRole === "podcaster" ? "My Community" : "Communities"}
                                        </Text>
                                        <ScrollView
                                            horizontal
                                            showsHorizontalScrollIndicator={false}
                                            contentContainerStyle={styles.recentList}
                                        >
                                            {userRole === "podcaster" && communities.length === 0 && (
                                                <TouchableOpacity
                                                    style={styles.recentItem}
                                                    onPress={() => navigation.navigate("CreateCommunity")}
                                                >
                                                    <View style={[styles.recentAvatarWrapper, styles.createCommunityCard]}>
                                                        <Ionicons name="add" size={30} color="#E6F14A" />
                                                    </View>
                                                    <Text style={styles.recentName} numberOfLines={1}>Create</Text>
                                                </TouchableOpacity>
                                            )}
                                            {communities.map((comm, index) => (
                                                <TouchableOpacity
                                                    key={comm.id || `comm-${index}`}
                                                    style={styles.recentItem}
                                                    onPress={() =>
                                                        navigation.navigate("CommunityChat", {
                                                            communityId: comm.id,
                                                            name: comm.name,
                                                            isCreator: userRole === "podcaster" || comm.isCreator || false,
                                                        })
                                                    }
                                                >
                                                    <View style={[styles.recentAvatarWrapper, styles.communityCard]}>
                                                        {comm.logo ? (
                                                            <Image
                                                                source={{ uri: comm.logo.startsWith('http') ? comm.logo : `${API_BASE_URL}${comm.logo}` }}
                                                                style={styles.communityLogo}
                                                            />
                                                        ) : (
                                                            <Ionicons name="people" size={30} color="#E6F14A" />
                                                        )}
                                                    </View>
                                                    <Text style={styles.recentName} numberOfLines={1}>{comm.name}</Text>
                                                </TouchableOpacity>
                                            ))}
                                        </ScrollView>
                                    </View>
                                )}

                                {followed.length > 0 && (
                                    <View style={styles.recentSection}>
                                        <Text style={styles.sectionTitle}>Recent Chats</Text>
                                        <ScrollView
                                            horizontal
                                            showsHorizontalScrollIndicator={false}
                                            contentContainerStyle={styles.recentList}
                                        >
                                            {followed.map((item, index) => renderFollowed(item, index))}
                                        </ScrollView>
                                    </View>
                                )}

                                <View style={styles.listSectionHeader}>
                                    <View style={styles.dragHandle} />
                                </View>
                            </>
                        }
                        data={conversations.filter(c =>
                            c.participant.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            c.lastMessage.toLowerCase().includes(searchQuery.toLowerCase())
                        )}
                        keyExtractor={(item, index) => item.id?.toString() || `conv-${index}`}
                        renderItem={({ item }) => renderConversation(item)}
                        contentContainerStyle={[styles.listContent, { paddingBottom: 160 + insets.bottom }]}
                        ListEmptyComponent={
                            <View style={styles.emptyContainer}>
                                <Ionicons name="chatbubbles-outline" size={64} color="#333" />
                                <Text style={styles.emptyText}>Start a conversation</Text>
                            </View>
                        }
                    />
                )}
            </SafeAreaView>

            <MiniPlayer />

            {
                userRole === "podcaster" ? (
                    <BottomNavbarPodcaster activeTab="Chat" onTabPress={(tab) => {
                        if (tab === "Home") (navigation as any).navigate("PodcasterHome");
                        if (tab === "Create") (navigation as any).navigate("CreatePost");
                        if (tab === "Chat") return;
                        if (tab === "User") (navigation as any).navigate("PodcasterProfile");
                    }} />
                ) : userRole === "listener" ? (
                    <BottomNavbar activeTab="Chat" onTabPress={(tab) => {
                        if (tab === "Home") (navigation as any).navigate("ListenerHome");
                        if (tab === "Search") (navigation as any).navigate("ListenerHome", { openSearch: true });
                        if (tab === "Library") (navigation as any).navigate("Library");
                    }} />
                ) : null
            }
        </View >
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: "#000" },
    container: { flex: 1 },
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        marginBottom: 20,
        marginTop: 20
    },
    headerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    backBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.05)',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    headerIcon: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.05)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerTitle: {
        color: "#fff",
        fontSize: 24,
        fontWeight: "900",
        letterSpacing: -0.5
    },
    searchContainer: {
        paddingHorizontal: 20,
        marginBottom: 25,
    },
    searchBar: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.04)',
        borderRadius: 15,
        paddingHorizontal: 15,
        height: 50,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.06)',
    },
    searchIcon: { marginRight: 10 },
    searchInput: {
        flex: 1,
        color: '#fff',
        fontSize: 15,
        fontWeight: '500',
    },
    recentSection: {
        marginBottom: 30,
    },
    sectionTitle: {
        color: "#fff",
        fontSize: 18,
        fontWeight: "800",
        marginBottom: 15,
        marginLeft: 20,
        letterSpacing: -0.2
    },
    recentList: {
        paddingLeft: 20,
    },
    recentItem: {
        alignItems: 'center',
        marginRight: 20,
        width: 70,
    },
    recentAvatarWrapper: {
        position: 'relative',
        marginBottom: 8,
    },
    recentAvatar: {
        width: 60,
        height: 60,
        borderRadius: 30,
        borderWidth: 2,
        borderColor: 'rgba(230, 241, 74, 0.3)',
    },
    communityCard: {
        width: 60,
        height: 60,
        borderRadius: 20,
        backgroundColor: "rgba(230,241,74,0.1)",
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: "rgba(230,241,74,0.3)",
    },
    createCommunityCard: {
        width: 60,
        height: 60,
        borderRadius: 20,
        backgroundColor: "rgba(255,255,255,0.05)",
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.1)",
        borderStyle: 'dashed',
    },
    communityLogo: {
        width: "100%",
        height: "100%",
        borderRadius: 20,
    },
    recentAvatarPlaceholder: {
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: "rgba(230, 241, 74, 0.1)",
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 1,
        borderColor: "rgba(230, 241, 74, 0.2)",
    },
    recentAvatarText: { color: "#E6F14A", fontSize: 24, fontWeight: "bold" },
    recentName: {
        color: '#aaa',
        fontSize: 12,
        fontWeight: '600',
        marginTop: 4,
    },
    listSectionHeader: {
        paddingTop: 12,
        marginTop: 10,
    },
    dragHandle: {
        width: 36,
        height: 4,
        backgroundColor: 'rgba(255,255,255,0.1)',
        borderRadius: 2,
        alignSelf: 'center',
        marginBottom: 10,
    },
    listContent: {
        paddingHorizontal: 0,
    },
    convItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 18,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255,255,255,0.03)',
    },
    convAvatarWrapper: {
        position: 'relative',
        marginRight: 15,
    },
    convAvatar: {
        width: 56,
        height: 56,
        borderRadius: 28,
    },
    convAvatarPlaceholder: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: 'rgba(255,255,255,0.05)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    convAvatarText: { color: '#fff', fontSize: 22, fontWeight: 'bold' },
    convMain: {
        flex: 1,
    },
    convName: {
        color: '#fff',
        fontSize: 17,
        fontWeight: '700',
        marginBottom: 4,
    },
    convMsg: {
        color: '#777',
        fontSize: 14,
        fontWeight: '500',
    },
    convMeta: {
        alignItems: 'flex-end',
    },
    convTime: {
        color: '#555',
        fontSize: 11,
        fontWeight: '600',
        marginBottom: 8,
    },
    badge: {
        backgroundColor: '#E6F14A',
        borderRadius: 10,
        minWidth: 18,
        height: 18,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 4,
    },
    badgeText: {
        color: '#000',
        fontSize: 10,
        fontWeight: '900',
    },
    emptyContainer: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        paddingTop: 80,
    },
    emptyText: { color: "#444", fontSize: 16, marginTop: 12, fontWeight: "700" },
});
