import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Image,
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from "react-native";
import { PodcasterProfileSkeleton } from "../../components/ui/SkeletonLayouts";
import { useAudioPlayer } from "../../src/context/AudioPlayerContext";
import { API_BASE_URL } from "../config/api";

type PodcastItem = {
    id: number;
    podcastId?: number;
    title?: string;
    name?: string;
    coverImage?: string;
    cover_image?: string;
    description?: string;
    summary?: string;
    likesCount?: number;
};


export default function PodcasterPublicProfileScreen({ navigation, route }: any) {
    const [profile, setProfile] = useState<any>(null);
    const [podcasts, setPodcasts] = useState<PodcastItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [isFollowing, setIsFollowing] = useState(false);
    const [community, setCommunity] = useState<any>(null);
    const [hasJoined, setHasJoined] = useState(false);
    const [joining, setJoining] = useState(false);
    const [showFollowModal, setShowFollowModal] = useState(false);
    const { likedPodcastIds, toggleLike, likesVersion } = useAudioPlayer();

    // 🔒 SAFELY read userId
    const userId =
        route?.params?.userId ??
        route?.params?.id ??
        route?.params ??
        null;

    const checkFollowStatus = async (pId: number) => {
        try {
            const token = await AsyncStorage.getItem("token");
            if (!token) return;

            const res = await axios.get(`${API_BASE_URL}/api/follow-status`, {
                params: { podcasterId: pId },
                headers: { Authorization: `Bearer ${token}` },
            });
            setIsFollowing(res.data.isFollowing);
        } catch (err) {
            console.error("Check follow status failed", err);
        }
    };

    const fetchCommunity = async (pId: number) => {
        try {
            const token = await AsyncStorage.getItem("token");
            const res = await axios.get(`${API_BASE_URL}/api/community/by-creator/${pId}`, {
                headers: { Authorization: `Bearer ${token}` },
            });

            const commData = res.data.community || res.data.communities?.[0];
            if (commData) {
                setCommunity(commData);

                // New status endpoint check
                try {
                    const statusRes = await axios.get(`${API_BASE_URL}/api/community/status/${commData.id}`, {
                        headers: { Authorization: `Bearer ${token}` },
                    });
                    setHasJoined(statusRes.data.isMember);
                } catch (statusErr) {
                    console.error("Status check failed", statusErr);
                    // Fallback to previous value if available or default
                    setHasJoined(res.data.hasJoined || false);
                }
            } else {
                setCommunity(null);
            }
        } catch (err) {
            console.log("Community fetching failed (might not exist yet)");
            setCommunity(null);
        }
    };

    useEffect(() => {
        if (!userId) {
            setErrorMsg("Invalid user ID");
            setLoading(false);
            return;
        }

        const loadData = async () => {
            try {
                // Only show loading on initial fetch
                if (!profile) setLoading(true);
                setErrorMsg(null);

                // PROFILE
                const profileRes = await axios.get(
                    `${API_BASE_URL}/api/podcaster/${userId}`
                );

                // 🔥 FIX #1: unwrap podcaster
                const pData = profileRes.data.podcaster;
                setProfile(pData);

                if (pData) {
                    const pId = pData.podcasterId || pData.id;
                    await checkFollowStatus(pId);

                    // Check if community info is already in profile data
                    if (pData.community) {
                        setCommunity(pData.community);
                        setHasJoined(pData.hasJoined || false);
                    } else {
                        await fetchCommunity(pId);
                    }
                }

                // PODCASTS
                const podcastsRes = await axios.get(
                    `${API_BASE_URL}/api/podcaster/${userId}/podcasts`
                );

                // 🔥 FIX #2: unwrap podcasts array
                setPodcasts(
                    Array.isArray(podcastsRes.data.podcasts)
                        ? podcastsRes.data.podcasts
                        : []
                );
            } catch (err: any) {
                console.error("❌ Load failed:", err);
                setErrorMsg("Failed to load podcaster");
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, [userId, likesVersion]);

    const handleToggleLike = async (pId: number) => {
        try {
            const isCurrentlyLiked = likedPodcastIds.includes(pId);

            // Optimistically update podcasts list
            setPodcasts(prev => prev.map(p => {
                if ((p.podcastId || p.id) === pId) {
                    return {
                        ...p,
                        likesCount: (p.likesCount || 0) + (isCurrentlyLiked ? -1 : 1)
                    };
                }
                return p;
            }));

            // Optimistically update profile total
            if (profile) {
                setProfile({
                    ...profile,
                    likesCount: (profile.likesCount || profile.totalLikes || 0) + (isCurrentlyLiked ? -1 : 1)
                });
            }

            await toggleLike(pId);
        } catch (err) {
            console.error("Local toggle like update failed", err);
        }
    };

    const handleFollow = async () => {
        try {
            const token = await AsyncStorage.getItem("token");
            if (!token || !profile) return;

            const pId = profile.podcasterId || profile.id;

            if (isFollowing) {
                await axios.delete(`${API_BASE_URL}/api/unfollow`, {
                    data: { podcasterId: pId },
                    headers: { Authorization: `Bearer ${token}` },
                });
                setIsFollowing(false);
            } else {
                await axios.post(
                    `${API_BASE_URL}/api/follow`,
                    { podcasterId: pId },
                    { headers: { Authorization: `Bearer ${token}` } }
                );
                setIsFollowing(true);
            }
            setShowFollowModal(false);
        } catch (err) {
            console.error("Follow/unfollow failed", err);
        }
    };

    const handleJoinCommunity = async () => {
        if (!community) return;

        // Fetch user data to check if we are the creator
        const storedUser = await AsyncStorage.getItem("user");
        const user = storedUser ? JSON.parse(storedUser) : null;
        const currentUserId = user?.id || user?.podcasterId;
        const isSelf = currentUserId === community.creator_id || currentUserId === community.creatorId;

        if (hasJoined || isSelf) {
            navigation.navigate("CommunityChat", {
                communityId: community.id,
                name: community.name,
                isCreator: isSelf
            });
            return;
        }

        try {
            setJoining(true);
            const token = await AsyncStorage.getItem("token");
            await axios.post(`${API_BASE_URL}/api/community/join/${community.id}`, {}, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setHasJoined(true);
            navigation.navigate("CommunityChat", {
                communityId: community.id,
                name: community.name,
                isCreator: false
            });
        } catch (err) {
            console.error("Join community failed", err);
        } finally {
            setJoining(false);
        }
    };


    // ⏳ LOADING
    if (loading) {
        return (
            <View style={styles.screen}>
                <LinearGradient
                    colors={["#0f0f0f", "#141414"]}
                    style={styles.shell}
                >
                    <PodcasterProfileSkeleton />
                </LinearGradient>
            </View>
        );
    }

    // ❌ ERROR
    if (errorMsg) {
        return (
            <View style={styles.center}>
                <Ionicons name="alert-circle" size={48} color="#E9DF1A" />
                <Text style={styles.errorText}>{errorMsg}</Text>
                <TouchableOpacity onPress={() => navigation.goBack()}>
                    <Text style={styles.backBtn}>Go Back</Text>
                </TouchableOpacity>
            </View>
        );
    }

    if (!profile) {
        return (
            <View style={styles.center}>
                <Text style={{ color: "#fff" }}>User not found</Text>
            </View>
        );
    }

    // 🖼 SAFE IMAGES
    const getFullUrl = (path?: string) => {
        if (!path) return null;
        if (
            path.startsWith("http") ||
            path.startsWith("file://") ||
            path.startsWith("content://") ||
            path.startsWith("data:")
        ) return path;
        return `${API_BASE_URL}${path}`;
    };

    const coverUri = getFullUrl(profile.coverImage) || "https://via.placeholder.com/600x400";

    // Priority: logo -> profileImage -> placeholder
    const avatarPath = profile.logo || profile.profileImage;
    const avatarUri = getFullUrl(avatarPath) || "https://via.placeholder.com/150";

    return (
        <View style={styles.screen}>
            <LinearGradient
                colors={["#0f0f0f", "#1a1a1a", "#2a2a00"]}
                style={styles.shell}
            >
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{ paddingBottom: 100 }}
                >
                    {/* COVER AREA */}
                    <View style={styles.coverContainer}>
                        <Image source={{ uri: coverUri }} style={styles.cover} />
                        <LinearGradient
                            colors={["rgba(15,15,15,0)", "rgba(15,15,15,1)"]}
                            style={styles.coverOverlay}
                        />

                        {/* FLOATING HEADER */}
                        <View style={styles.header}>
                            <TouchableOpacity style={styles.headerBtn} onPress={() => navigation.goBack()}>
                                <Ionicons name="chevron-back" size={24} color="#fff" />
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.headerBtn} onPress={() => setShowFollowModal(true)}>
                                <Ionicons
                                    name={isFollowing ? "person-remove" : "person-add"}
                                    size={22}
                                    color={isFollowing ? "#888" : "#E9DF1A"}
                                />
                            </TouchableOpacity>
                        </View>
                    </View>

                    {/* PROFILE INFO CONTAINER */}
                    <View style={styles.profileInfoContent}>
                        {/* AVATAR */}
                        <View style={styles.avatarWrapper}>
                            <Image source={{ uri: avatarUri }} style={styles.avatar} />
                        </View>

                        {/* TEXT INFO */}
                        <View style={styles.infoTextContainer}>
                            <Text style={styles.username}>@{profile.username}</Text>
                            <Text style={styles.bio}>
                                {profile.bio || "No bio available. This creator is still working on their story."}
                            </Text>
                        </View>



                        {/* STATS */}
                        <View style={styles.statsRow}>
                            <View style={styles.statCard}>
                                <Text style={styles.statValue}>
                                    {(profile.followersCount || 0).toLocaleString()}
                                </Text>
                                <Text style={styles.statLabel}>Followers</Text>
                            </View>
                            <View style={styles.statCard}>
                                <Text style={styles.statValue}>
                                    {(profile.likesCount || profile.totalLikes || podcasts.reduce((acc, p: any) => acc + (p.likesCount || 0), 0)).toLocaleString()}
                                </Text>
                                <Text style={styles.statLabel}>Total Likes</Text>
                            </View>
                            <View style={styles.statCard}>
                                <Text style={styles.statValue}>{podcasts.length}</Text>
                                <Text style={styles.statLabel}>Podcasts</Text>
                            </View>
                        </View>

                        {/* ACTIONS */}
                        <View style={styles.actionBlock}>
                            <TouchableOpacity
                                style={[styles.mainFollowBtn, isFollowing && styles.mainFollowingBtn]}
                                onPress={() => setShowFollowModal(true)}
                            >
                                <Ionicons
                                    name={isFollowing ? "person-remove-outline" : "person-add-outline"}
                                    size={18}
                                    color={isFollowing ? "#aaa" : "#000"}
                                    style={{ marginRight: 8 }}
                                />
                                <Text style={[styles.mainFollowBtnText, isFollowing && styles.mainFollowingBtnText]}>
                                    {isFollowing ? "Following" : "Follow Creator"}
                                </Text>
                            </TouchableOpacity>

                            <View style={styles.secondaryActions}>
                                <TouchableOpacity
                                    style={styles.messageBtn}
                                    onPress={() => navigation.navigate("ChatDetail", {
                                        otherUserId: profile.podcasterId || profile.id,
                                        otherUserName: profile.podcasterName || profile.username,
                                        otherUserRole: "Podcaster"
                                    })}
                                >
                                    <Ionicons name="chatbubble-ellipses-outline" size={20} color="#E6F14A" />
                                    <Text style={styles.messageBtnText}>Message</Text>
                                </TouchableOpacity>

                                {community ? (
                                    <TouchableOpacity
                                        style={[styles.communityBtn, hasJoined && styles.joinedBtn]}
                                        onPress={handleJoinCommunity}
                                        disabled={joining}
                                    >
                                        {joining ? (
                                            <ActivityIndicator color="#000" size="small" />
                                        ) : (
                                            <>
                                                <Ionicons
                                                    name={hasJoined ? "people" : "people-outline"}
                                                    size={20}
                                                    color={hasJoined ? "#fff" : "#000"}
                                                />
                                                <Text style={[styles.communityBtnText, hasJoined && { color: '#fff' }]}>
                                                    {hasJoined ? "Community" : "Join"}
                                                </Text>
                                            </>
                                        )}
                                    </TouchableOpacity>
                                ) : (
                                    <View style={{ flex: 1 }} /> // Spacer to keep Message button at half width if desired, or remove to make it full width
                                )}
                            </View>
                        </View>
                    </View>




                    {/* PODCASTS */}
                    <View style={styles.section}>
                        <View style={styles.sectionHeader}>
                            <Text style={styles.sectionTitle}>Published Podcasts</Text>
                            <View style={styles.badge}>
                                <Text style={styles.badgeText}>{podcasts.length}</Text>
                            </View>
                        </View>

                        {podcasts.length === 0 ? (
                            <View style={styles.emptyContainer}>
                                <Ionicons name="mic-off-outline" size={40} color="#444" />
                                <Text style={styles.emptyText}>No podcasts published yet.</Text>
                            </View>
                        ) : (
                            podcasts.map((p) => (
                                <TouchableOpacity
                                    key={p.podcastId || p.id}
                                    style={styles.podcastCard}
                                    onPress={() =>
                                        navigation.navigate("PodcastDetail", {
                                            podcastId: p.podcastId || p.id,
                                        })
                                    }
                                >
                                    <View style={styles.podcastImageContainer}>
                                        <Image
                                            source={{
                                                uri: (() => {
                                                    const path = p.coverImage || p.cover_image;
                                                    if (!path) return "https://via.placeholder.com/100";
                                                    if (
                                                        path.startsWith("http") ||
                                                        path.startsWith("file://") ||
                                                        path.startsWith("content://") ||
                                                        path.startsWith("data:")
                                                    ) return path;
                                                    return `${API_BASE_URL}${path}`;
                                                })()
                                            }}
                                            style={styles.podcastImage}
                                        />
                                        <View style={styles.playBadge}>
                                            <Ionicons name="play" size={12} color="#000" />
                                        </View>
                                    </View>
                                    <View style={{ flex: 1, marginLeft: 16 }}>
                                        <Text style={styles.podcastTitle} numberOfLines={1}>
                                            {p.title || p.name || "Untitled Podcast"}
                                        </Text>
                                        <Text style={styles.podcastDesc} numberOfLines={2}>
                                            {p.description || p.summary || "Listen to this amazing episode from @" + profile.username}
                                        </Text>
                                        <View style={styles.miniStats}>
                                            <Ionicons name="heart" size={12} color="#ff4444" />
                                            <Text style={styles.miniStatText}>{(p as any).likesCount || 0} likes</Text>
                                        </View>
                                    </View>
                                    <View style={styles.rightActions}>
                                        <TouchableOpacity
                                            onPress={() => handleToggleLike(p.podcastId || p.id)}
                                            style={styles.heartBtn}
                                        >
                                            <Ionicons
                                                name={likedPodcastIds.includes(p.podcastId || p.id) ? "heart" : "heart-outline"}
                                                size={18}
                                                color={likedPodcastIds.includes(p.podcastId || p.id) ? "#ff4444" : "#666"}
                                            />
                                        </TouchableOpacity>
                                        <View style={styles.circleArrow}>
                                            <Ionicons
                                                name="chevron-forward"
                                                size={16}
                                                color="#fff"
                                            />
                                        </View>
                                    </View>
                                </TouchableOpacity>
                            ))
                        )}
                    </View>
                </ScrollView>

                {/* FOLLOW MODAL */}
                <Modal
                    visible={showFollowModal}
                    transparent
                    animationType="fade"
                    onRequestClose={() => setShowFollowModal(false)}
                >
                    <View style={styles.modalOverlay}>
                        <View style={styles.modalBox}>
                            <Text style={styles.modalTitle}>
                                {isFollowing ? "Unfollow" : "Follow"} @{profile.username}?
                            </Text>

                            <TouchableOpacity
                                style={[
                                    styles.followButton,
                                    isFollowing && styles.followingButton,
                                ]}
                                onPress={handleFollow}
                            >
                                <Text style={styles.followButtonText}>
                                    {isFollowing ? "Unfollow" : "Follow"}
                                </Text>
                            </TouchableOpacity>

                            <TouchableOpacity onPress={() => setShowFollowModal(false)}>
                                <Text style={styles.cancelText}>Cancel</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </Modal>
            </LinearGradient>
        </View>
    );
}


const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: "#0f0f0f" },
    shell: { flex: 1 },

    center: {
        flex: 1,
        backgroundColor: "#0f0f0f",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
    },

    errorText: { color: "#fff", textAlign: "center", marginVertical: 10, fontSize: 16 },
    backBtn: { color: "#E6F14A", marginTop: 10, fontWeight: "700" },

    /* COVER AREA */
    coverContainer: {
        width: "100%",
        height: 280,
        position: "relative",
    },
    cover: { width: "100%", height: "100%" },
    coverOverlay: {
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        height: "60%",
    },
    header: {
        position: "absolute",
        top: 40,
        left: 0,
        right: 0,
        height: 60,
        paddingHorizontal: 20,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        zIndex: 10,
    },
    headerBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: "rgba(0,0,0,0.4)",
        justifyContent: "center",
        alignItems: "center",
    },

    /* PROFILE INFO */
    profileInfoContent: {
        marginTop: -60,
        paddingHorizontal: 20,
        alignItems: "center",
    },
    avatarWrapper: {
        padding: 4,
        borderRadius: 60,
        backgroundColor: "#0f0f0f",
        elevation: 10,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 5 },
        shadowOpacity: 0.5,
        shadowRadius: 10,
    },
    avatar: {
        width: 110,
        height: 110,
        borderRadius: 55,
        borderWidth: 3,
        borderColor: "#1a1a1a",
    },
    infoTextContainer: {
        alignItems: "center",
        marginTop: 15,
        marginBottom: 20,
    },
    username: {
        color: "#fff",
        fontSize: 24,
        fontWeight: "900",
        letterSpacing: -0.5,
    },
    bio: {
        color: "#aaa",
        fontSize: 14,
        textAlign: "center",
        marginTop: 8,
        lineHeight: 20,
        paddingHorizontal: 10,
    },

    /* STATS */
    statsRow: {
        flexDirection: "row",
        width: "100%",
        justifyContent: "space-between",
        marginBottom: 25,
    },
    statCard: {
        width: "31%",
        backgroundColor: "rgba(255,255,255,0.05)",
        paddingVertical: 15,
        borderRadius: 16,
        alignItems: "center",
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.08)",
    },
    statValue: { color: "#fff", fontWeight: "900", fontSize: 18 },
    statLabel: { color: "#777", fontSize: 11, fontWeight: "700", textTransform: "uppercase", marginTop: 2 },

    /* ACTIONS */
    actionBlock: {
        width: "100%",
        marginBottom: 30,
    },
    secondaryActions: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 12,
        width: '100%',
    },
    mainFollowBtn: {
        backgroundColor: "#E6F14A",
        height: 54,
        borderRadius: 27,
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        width: "100%",
        elevation: 5,
        shadowColor: "#E6F14A",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
    },
    mainFollowingBtn: {
        backgroundColor: "rgba(255,255,255,0.08)",
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.2)",
        elevation: 0,
        shadowOpacity: 0,
    },
    mainFollowBtnText: {
        color: "#000",
        fontWeight: "900",
        fontSize: 16,
    },
    mainFollowingBtnText: {
        color: "#aaa",
    },
    messageBtn: {
        flex: 1,
        backgroundColor: "rgba(255,255,255,0.05)",
        height: 54,
        borderRadius: 27,
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        marginRight: 8,
        borderWidth: 1,
        borderColor: "rgba(230, 241, 74, 0.3)",
    },
    messageBtnText: {
        color: "#E6F14A",
        fontWeight: "900",
        fontSize: 16,
        marginLeft: 8,
    },
    communityBtn: {
        flex: 1,
        backgroundColor: "#E6F14A",
        height: 54,
        borderRadius: 27,
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        marginLeft: 8,
    },
    joinedBtn: {
        backgroundColor: "rgba(255,255,255,0.1)",
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.2)",
    },
    communityBtnText: {
        color: "#000",
        fontWeight: "900",
        fontSize: 16,
        marginLeft: 8,
    },

    /* SECTIONS */
    section: {
        paddingHorizontal: 20,
        paddingTop: 10,
    },
    sectionHeader: {
        flexDirection: "row",
        alignItems: "center",
        marginBottom: 20,
    },
    sectionTitle: {
        color: "#fff",
        fontSize: 20,
        fontWeight: "900",
        letterSpacing: -0.5,
    },
    badge: {
        backgroundColor: "rgba(230,241,74,0.15)",
        paddingHorizontal: 10,
        paddingVertical: 2,
        borderRadius: 12,
        marginLeft: 10,
    },
    badgeText: {
        color: "#E6F14A",
        fontSize: 12,
        fontWeight: "800",
    },

    podcastCard: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "rgba(255,255,255,0.04)",
        padding: 12,
        borderRadius: 20,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.06)",
    },
    podcastImageContainer: {
        position: "relative",
    },
    podcastImage: {
        width: 70,
        height: 70,
        borderRadius: 14,
        backgroundColor: "#222",
    },
    playBadge: {
        position: "absolute",
        bottom: -5,
        right: -5,
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: "#E6F14A",
        justifyContent: "center",
        alignItems: "center",
        borderWidth: 2,
        borderColor: "#1a1a1a",
    },
    podcastTitle: {
        color: "#fff",
        fontWeight: "800",
        fontSize: 16,
    },
    podcastDesc: {
        color: "#777",
        fontSize: 12,
        lineHeight: 18,
        marginTop: 4,
    },
    circleArrow: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: "rgba(255,255,255,0.08)",
        justifyContent: "center",
        alignItems: "center",
    },
    rightActions: {
        flexDirection: "row",
        alignItems: "center",
    },
    heartBtn: {
        marginRight: 12,
        padding: 4,
    },
    miniStats: {
        flexDirection: "row",
        alignItems: "center",
        marginTop: 6,
    },
    miniStatText: {
        color: "#777",
        fontSize: 11,
        marginLeft: 4,
        fontWeight: "600",
    },

    emptyContainer: {
        alignItems: "center",
        paddingVertical: 40,
    },
    emptyText: {
        color: "#555",
        marginTop: 10,
        fontSize: 14,
        fontWeight: "600",
    },

    /* MODAL STYLES */
    modalOverlay: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.85)",
        justifyContent: "center",
        alignItems: "center",
    },
    modalBox: {
        width: "85%",
        backgroundColor: "#111",
        borderRadius: 30,
        padding: 30,
        alignItems: "center",
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.1)",
    },
    modalTitle: {
        color: "#fff",
        fontSize: 20,
        fontWeight: "900",
        marginBottom: 30,
        textAlign: "center",
    },
    followButton: {
        backgroundColor: "#E6F14A",
        height: 54,
        borderRadius: 27,
        width: "100%",
        justifyContent: "center",
        alignItems: "center",
    },
    followingButton: {
        backgroundColor: "#333",
    },
    followButtonText: {
        color: "#000",
        fontWeight: "900",
        fontSize: 16,
    },
    cancelText: {
        color: "#666",
        marginTop: 20,
        fontWeight: "800",
        textTransform: "uppercase",
        letterSpacing: 1,
        fontSize: 12,
    },
});
