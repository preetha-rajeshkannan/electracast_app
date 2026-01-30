import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Skeleton from './Skeleton';

export const PodcastCardSkeleton = () => (
    <View style={styles.podcastPostCard}>
        <Skeleton width={180} height={180} borderRadius={18} />
        <Skeleton width={120} height={16} borderRadius={4} style={{ marginTop: 12, alignSelf: 'center' }} />
    </View>
);

export const PodcasterCircleSkeleton = () => (
    <View style={styles.podcasterCard}>
        <Skeleton width={80} height={80} borderRadius={40} />
        <Skeleton width={60} height={12} borderRadius={4} style={{ marginTop: 8 }} />
    </View>
);

export const TrendingEpisodeSkeleton = () => (
    <View style={styles.episodeCard}>
        <View style={styles.episodeHeader}>
            <Skeleton width={40} height={40} borderRadius={20} />
            <View style={styles.episodeHeaderText}>
                <Skeleton width={120} height={16} borderRadius={4} />
                <Skeleton width={60} height={12} borderRadius={4} style={{ marginTop: 6 }} />
            </View>
        </View>
        <View style={styles.episodeImageContainer}>
            <Skeleton width="100%" height={200} borderRadius={0} />
        </View>
        <View style={styles.episodeInfo}>
            <Skeleton width="90%" height={18} borderRadius={4} />
            <Skeleton width="70%" height={12} borderRadius={4} style={{ marginTop: 8 }} />
        </View>
    </View>
);

export const PodcastDetailSkeleton = () => (
    <View style={{ flex: 1 }}>
        <View style={styles.header}>
            <Skeleton width={30} height={30} borderRadius={15} />
        </View>
        <View style={styles.podcastInfo}>
            <Skeleton width="90%" height={200} borderRadius={20} />
            <Skeleton width="70%" height={24} borderRadius={4} style={{ marginTop: 14 }} />
            <Skeleton width="40%" height={16} borderRadius={4} style={{ marginTop: 8 }} />
            <Skeleton width="30%" height={14} borderRadius={4} style={{ marginTop: 8 }} />
        </View>
        <View style={{ paddingHorizontal: 20, marginTop: 20 }}>
            {[1, 2, 3, 4].map((i) => (
                <View key={i} style={styles.episodeRow}>
                    <Skeleton width={32} height={32} borderRadius={16} />
                    <View style={{ marginLeft: 12, flex: 1 }}>
                        <Skeleton width="60%" height={16} borderRadius={4} />
                        <Skeleton width="30%" height={12} borderRadius={4} style={{ marginTop: 4 }} />
                    </View>
                </View>
            ))}
        </View>
    </View>
);

export const PodcasterProfileSkeleton = () => (
    <View style={{ flex: 1 }}>
        <View style={styles.header}>
            <Skeleton width={22} height={22} borderRadius={11} />
            <Skeleton width={100} height={16} borderRadius={4} />
            <Skeleton width={20} height={20} borderRadius={10} />
        </View>
        <View style={styles.coverPlaceholder}>
            <Skeleton width="100%" height={150} borderRadius={0} />
        </View>
        <View style={styles.avatarWrapper}>
            <Skeleton width={90} height={90} borderRadius={45} style={{ borderWidth: 3, borderColor: '#000' }} />
        </View>
        <Skeleton width={120} height={18} borderRadius={4} style={{ marginTop: 10, alignSelf: 'center' }} />
        <Skeleton width="60%" height={14} borderRadius={4} style={{ marginTop: 8, alignSelf: 'center' }} />
        <View style={styles.statsRow}>
            {[1, 2, 3].map(i => <Skeleton key={i} width="28%" height={50} borderRadius={12} />)}
        </View>
        <View style={{ paddingHorizontal: 20 }}>
            <Skeleton width="100%" height={100} borderRadius={12} style={{ marginTop: 10 }} />
            <Skeleton width="100%" height={50} borderRadius={12} style={{ marginTop: 10 }} />
            <Skeleton width="100%" height={50} borderRadius={12} style={{ marginTop: 10 }} />
        </View>
    </View>
);

export const ProfileSkeleton = () => (
    <View style={{ flex: 1 }}>
        <View style={styles.header}>
            <Skeleton width={26} height={26} borderRadius={13} />
            <Skeleton width={60} height={16} borderRadius={4} />
            <Skeleton width={22} height={22} borderRadius={11} />
        </View>
        <View style={styles.profileSectionSkeleton}>
            <Skeleton width={104} height={104} borderRadius={52} />
            <Skeleton width={120} height={18} borderRadius={4} style={{ marginTop: 12 }} />
        </View>
        <View style={{ marginTop: 32, paddingHorizontal: 20 }}>
            {[1, 2, 3, 4, 5, 6, 7].map(i => (
                <View key={i} style={styles.menuItemSkeleton}>
                    <Skeleton width={20} height={20} borderRadius={4} />
                    <Skeleton width="60%" height={14} borderRadius={4} style={{ marginLeft: 14 }} />
                </View>
            ))}
        </View>
    </View>
);

export const UserInformationSkeleton = () => (
    <View style={{ flex: 1 }}>
        <View style={styles.header}>
            <Skeleton width={22} height={22} borderRadius={11} />
            <Skeleton width={120} height={18} borderRadius={4} />
            <View style={{ width: 22 }} />
        </View>
        <View style={styles.segmentContainerSkeleton}>
            {[1, 2, 3].map(i => <Skeleton key={i} width="30%" height={36} borderRadius={8} />)}
        </View>
        <PostsListSkeleton />
    </View>
);

export const PostsListSkeleton = () => (
    <View style={{ paddingHorizontal: 0 }}>
        <Skeleton width={120} height={18} borderRadius={4} style={{ marginBottom: 16, marginLeft: 0 }} />
        {[1, 2, 3].map(i => (
            <View key={i} style={styles.postCardSkeleton}>
                <View style={{ flex: 1 }}>
                    <Skeleton width="70%" height={16} borderRadius={4} />
                    <Skeleton width="90%" height={12} borderRadius={4} style={{ marginTop: 8 }} />
                    <Skeleton width="40%" height={10} borderRadius={4} style={{ marginTop: 12 }} />
                </View>
                <Skeleton width={80} height={36} borderRadius={18} style={{ marginLeft: 10 }} />
            </View>
        ))}
    </View>
);

export const ConversationsSkeleton = () => (
    <View style={{ flex: 1, paddingTop: 60 }}>
        {/* Header */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, marginBottom: 20 }}>
            <Skeleton width={28} height={28} borderRadius={14} />
            <Skeleton width={60} height={24} borderRadius={4} />
            <Skeleton width={28} height={28} borderRadius={14} />
        </View>

        {/* Search Bar */}
        <View style={{ paddingHorizontal: 20, marginBottom: 20 }}>
            <Skeleton width="100%" height={50} borderRadius={25} />
        </View>

        {/* Communities Section */}
        <View style={{ marginBottom: 20 }}>
            <Skeleton width={120} height={16} borderRadius={4} style={{ marginLeft: 20, marginBottom: 15 }} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingLeft: 20 }}>
                {[1, 2, 3].map(i => (
                    <View key={i} style={{ marginRight: 20, alignItems: 'center' }}>
                        <Skeleton width={60} height={60} borderRadius={15} />
                        <Skeleton width={50} height={10} borderRadius={4} style={{ marginTop: 8 }} />
                    </View>
                ))}
            </ScrollView>
        </View>

        {/* Recent Section */}
        <View style={{ marginBottom: 20 }}>
            <Skeleton width={80} height={16} borderRadius={4} style={{ marginLeft: 20, marginBottom: 15 }} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingLeft: 20 }}>
                {[1, 2, 3, 4].map(i => (
                    <View key={i} style={{ marginRight: 20, alignItems: 'center' }}>
                        <Skeleton width={60} height={60} borderRadius={30} />
                        <Skeleton width={40} height={10} borderRadius={4} style={{ marginTop: 8 }} />
                    </View>
                ))}
            </ScrollView>
        </View>

        {/* Conversations List */}
        <View style={styles.convListSkeleton}>
            <View style={styles.dragHandleSkeleton} />
            {[1, 2, 3, 4].map(i => (
                <View key={i} style={styles.convItemSkeleton}>
                    <Skeleton width={60} height={60} borderRadius={30} />
                    <View style={{ flex: 1, marginLeft: 15 }}>
                        <Skeleton width="40%" height={16} borderRadius={4} />
                        <Skeleton width="80%" height={12} borderRadius={4} style={{ marginTop: 8 }} />
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                        <Skeleton width={40} height={10} borderRadius={4} />
                        <Skeleton width={20} height={20} borderRadius={10} style={{ marginTop: 8 }} />
                    </View>
                </View>
            ))}
        </View>
    </View>
);

const styles = StyleSheet.create({
    podcastPostCard: {
        width: 180,
        marginRight: 16,
    },
    podcasterCard: {
        marginRight: 16,
        alignItems: "center",
        width: 100,
    },
    episodeCard: {
        backgroundColor: "rgba(255,255,255,0.04)",
        borderRadius: 28,
        marginHorizontal: 20,
        padding: 16,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.06)",
    },
    episodeHeader: {
        flexDirection: "row",
        alignItems: "center",
        marginBottom: 16,
    },
    episodeHeaderText: {
        flex: 1,
        marginLeft: 12,
    },
    episodeImageContainer: {
        height: 200,
        borderRadius: 20,
        overflow: "hidden",
    },
    episodeInfo: {
        marginTop: 16,
    },
    header: {
        paddingTop: 50,
        paddingHorizontal: 16,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },
    podcastInfo: {
        alignItems: "center",
        marginVertical: 20,
    },
    episodeRow: {
        flexDirection: "row",
        alignItems: "center",
        paddingVertical: 14,
        borderBottomWidth: 0.5,
        borderBottomColor: "rgba(255,255,255,0.1)",
    },
    coverPlaceholder: {
        height: 150,
        backgroundColor: "#333",
    },
    avatarWrapper: {
        alignItems: "center",
        marginTop: -45,
    },
    statsRow: {
        flexDirection: "row",
        justifyContent: "space-around",
        marginVertical: 20,
    },
    profileSectionSkeleton: {
        alignItems: "center",
        marginTop: 24,
    },
    menuItemSkeleton: {
        flexDirection: "row",
        alignItems: "center",
        paddingVertical: 14,
        borderBottomWidth: 0.5,
        borderBottomColor: "rgba(255,255,255,0.1)",
    },
    segmentContainerSkeleton: {
        flexDirection: "row",
        justifyContent: "space-between",
        paddingHorizontal: 20,
        marginVertical: 20,
    },
    postCardSkeleton: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "rgba(255,255,255,0.05)",
        padding: 16,
        borderRadius: 16,
        marginBottom: 16,
    },
    convListSkeleton: {
        flex: 1,
        backgroundColor: 'rgba(26, 26, 26, 0.6)',
        borderTopLeftRadius: 40,
        borderTopRightRadius: 40,
        paddingTop: 12,
        marginTop: 10,
    },
    dragHandleSkeleton: {
        width: 40,
        height: 5,
        backgroundColor: '#333',
        borderRadius: 2.5,
        alignSelf: 'center',
        marginBottom: 20,
    },
    convItemSkeleton: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 15,
    },
});
