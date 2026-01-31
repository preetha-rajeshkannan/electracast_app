import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import axios from 'axios';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback, useState } from 'react';
import {
    ActivityIndicator,
    Dimensions,
    FlatList,
    Image,
    RefreshControl,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import BottomNavbar from '../../components/ui/BottomNavbar';
import { API_BASE_URL } from '../config/api';
import { useAudioPlayer } from '../context/AudioPlayerContext';

const SCREEN_WIDTH = Dimensions.get('window').width;

type TabType = 'Liked' | 'Bookmarks' | 'Following';

const LibraryScreen = ({ navigation }: any) => {
    const insets = useSafeAreaInsets();
    const { playTrack } = useAudioPlayer();
    const [activeTab, setActiveTab] = useState<TabType>('Liked');
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [data, setData] = useState<{
        likedEpisodes: any[];
        bookmarks: any[];
        following: any[];
    }>({
        likedEpisodes: [],
        bookmarks: [],
        following: [],
    });

    const getFullUrl = (path?: string) => {
        if (!path) return null;
        if (path.startsWith('http') || path.startsWith('file://')) return path;
        const cleanPath = path.startsWith('/') ? path : `/${path}`;
        return `${API_BASE_URL}${cleanPath}`;
    };

    const fetchLibraryData = async () => {
        try {
            const token = await AsyncStorage.getItem('token');
            const response = await axios.get(`${API_BASE_URL}/api/library`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            if (response.data.success) {
                setData(response.data.data);
            }
        } catch (err) {
            console.error('Error fetching library data:', err);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useFocusEffect(
        useCallback(() => {
            fetchLibraryData();
        }, [])
    );

    const onRefresh = () => {
        setRefreshing(true);
        fetchLibraryData();
    };

    const renderEpisodeItem = ({ item }: { item: any }) => (
        <TouchableOpacity
            style={styles.episodeCard}
            onPress={() => {
                const episodeImage = getFullUrl(item.Podcast?.coverImage || item.coverImage) || 'https://via.placeholder.com/150';
                playTrack({
                    id: item.id,
                    title: item.title,
                    image: episodeImage,
                    audio: item.audioUrl,
                    duration: item.duration,
                    podcastName: item.Podcast?.title || 'Unknown Podcast',
                    podcastId: item.podcastId,
                });
                navigation.navigate('NowPlaying');
            }}
            accessibilityLabel={`Play ${item.title} from ${item.Podcast?.title || 'Podcast'}`}
            accessibilityRole="button"
        >
            <Image
                source={{ uri: getFullUrl(item.Podcast?.coverImage || item.coverImage) || 'https://via.placeholder.com/150' }}
                style={styles.episodeImage}
            />
            <View style={styles.episodeInfo}>
                <Text style={styles.episodeTitle} numberOfLines={1}>{item.title}</Text>
                <Text style={styles.episodeSubtitle} numberOfLines={1}>{item.Podcast?.title || 'Podcast'}</Text>
            </View>
            <Ionicons name="play-circle" size={32} color="#E6F14A" />
        </TouchableOpacity>
    );

    const renderPodcasterItem = ({ item }: { item: any }) => (
        <TouchableOpacity
            style={styles.podcasterCard}
            onPress={() => navigation.navigate('PodcasterPublicProfile', { userId: item.id })}
            accessibilityLabel={`View ${item.username}'s profile`}
            accessibilityRole="button"
        >
            <Image
                source={{ uri: getFullUrl(item.profileImage || item.coverImage) || 'https://via.placeholder.com/150' }}
                style={styles.podcasterImage}
            />
            <Text style={styles.podcasterName} numberOfLines={1}>{item.username}</Text>
        </TouchableOpacity>
    );

    const getActiveData = () => {
        switch (activeTab) {
            case 'Liked': return data.likedEpisodes;
            case 'Bookmarks': return data.bookmarks;
            case 'Following': return data.following;
            default: return [];
        }
    };

    return (
        <View style={styles.container}>
            <LinearGradient colors={['#1a1a1a', '#000']} style={StyleSheet.absoluteFill} />
            <SafeAreaView style={{ flex: 1 }}>
                <View style={[styles.header, { marginTop: insets.top + 10 }]}>
                    <Text style={styles.headerTitle}>Your Library</Text>
                </View>

                {/* TABS */}
                <View style={styles.tabBar}>
                    {(['Liked', 'Bookmarks', 'Following'] as TabType[]).map((tab) => (
                        <TouchableOpacity
                            key={tab}
                            onPress={() => setActiveTab(tab)}
                            style={[styles.tabItem, activeTab === tab && styles.activeTabItem]}
                            accessibilityLabel={`${tab} tab${activeTab === tab ? ', selected' : ''}`}
                            accessibilityRole="tab"
                            accessibilityState={{ selected: activeTab === tab }}
                        >
                            <Text style={[styles.tabLink, activeTab === tab && styles.activeTabLink]}>{tab}</Text>
                        </TouchableOpacity>
                    ))}
                </View>

                {loading ? (
                    <View style={styles.center}>
                        <ActivityIndicator color="#E6F14A" size="large" />
                    </View>
                ) : (
                    <FlatList
                        data={getActiveData()}
                        keyExtractor={(item: any) => String(item.id)}
                        renderItem={activeTab === 'Following' ? renderPodcasterItem : renderEpisodeItem}
                        numColumns={activeTab === 'Following' ? 3 : 1}
                        key={activeTab === 'Following' ? 'following-grid' : 'episode-list'}
                        contentContainerStyle={styles.listContent}
                        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#E6F14A" />}
                        ListEmptyComponent={
                            <View style={styles.emptyState}>
                                <Ionicons name="library-outline" size={64} color="#333" />
                                <Text style={styles.emptyText}>Nothing here yet</Text>
                            </View>
                        }
                    />
                )}

                <BottomNavbar
                    activeTab="Library"
                    onTabPress={(tab) => {
                        if (tab === 'Home') navigation.navigate('ListenerHome');
                        if (tab === 'Search') navigation.navigate('ListenerHome', { openSearch: true });
                        if (tab === 'Chat') navigation.navigate('Conversations');
                    }}
                />
            </SafeAreaView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000',
    },
    header: {
        paddingHorizontal: 20,
        paddingVertical: 15,
    },
    headerTitle: {
        color: '#fff',
        fontSize: 24,
        fontWeight: '900',
    },
    tabBar: {
        flexDirection: 'row',
        paddingHorizontal: 20,
        marginBottom: 20,
    },
    tabItem: {
        marginRight: 20,
        paddingVertical: 8,
        borderBottomWidth: 3,
        borderBottomColor: 'transparent',
    },
    activeTabItem: {
        borderBottomColor: '#E6F14A',
    },
    tabLink: {
        color: '#666',
        fontSize: 16,
        fontWeight: '700',
    },
    activeTabLink: {
        color: '#E6F14A',
    },
    listContent: {
        paddingHorizontal: 20,
        paddingBottom: 100,
    },
    episodeCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderRadius: 15,
        padding: 12,
        marginBottom: 12,
    },
    episodeImage: {
        width: 60,
        height: 60,
        borderRadius: 10,
    },
    episodeInfo: {
        flex: 1,
        marginLeft: 15,
    },
    episodeTitle: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '700',
        marginBottom: 4,
    },
    episodeSubtitle: {
        color: '#aaa',
        fontSize: 13,
    },
    podcasterCard: {
        width: (SCREEN_WIDTH - 60) / 3,
        alignItems: 'center',
        marginBottom: 20,
        marginRight: 10,
    },
    podcasterImage: {
        width: 80,
        height: 80,
        borderRadius: 40,
        marginBottom: 8,
    },
    podcasterName: {
        color: '#fff',
        fontSize: 12,
        fontWeight: '600',
        textAlign: 'center',
    },
    center: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    emptyState: {
        alignItems: 'center',
        marginTop: 100,
    },
    emptyText: {
        color: '#444',
        fontSize: 18,
        fontWeight: '600',
        marginTop: 15,
    },
});

export default LibraryScreen;
