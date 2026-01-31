import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import axios from "axios";
import { LinearGradient } from "expo-linear-gradient";
import React, { memo, useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  Image,
  LayoutAnimation,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  UIManager,
  View
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { RootStackParamList } from "../../App";
import BottomNavbar from "../../components/ui/BottomNavbar";
import MiniPlayer from "../../components/ui/MiniPlayer";
import OnboardingTour, { TourStep } from "../../components/ui/OnboardingTour";
import { PodcastCardSkeleton, PodcasterCircleSkeleton, TrendingEpisodeSkeleton } from "../../components/ui/SkeletonLayouts";
import { useAudioPlayer } from "../../src/context/AudioPlayerContext";
import { API_BASE_URL } from "../config/api";
import { useNotifications } from "../contexts/NotificationContext";

// Only enable LayoutAnimation on Android if needed, but be cautious as it can cause jank
if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  // Disabled for performance - can cause jank on some devices
  // UIManager.setLayoutAnimationEnabledExperimental(true);
}

const SCREEN_WIDTH = Dimensions.get("window").width;
const CONTENT_PADDING = 20;
const EPISODE_CARD_HEIGHT = 340; // Approximate height for getItemLayout

type Props = NativeStackScreenProps<RootStackParamList, "ListenerHome">;

type PodcastCardItem = {
  podcastId: number;
  title: string;
  coverImage: string;
  latestEpisode: {
    id: number;
    title: string;
    audioUrl: string;
    duration: string;
  };
};

type PodcasterItem = {
  id: number;
  username: string;
  profileImage: string;
};

type PodcastItem = {
  id: number;
  title: string;
  image: string;
  description?: string;
  audio?: string;
  duration?: number | string;
  podcastName?: string;
  podcastId?: number;
  author?: string;
  feedUrl?: string;
};

/* -------- CATEGORY DATA -------- */
const CATEGORY_PAGES = [
  [
    { title: "Comedy", color: "#B38B2D" },
    { title: "Health", color: "#5A7A2F" },
    { title: "Crime", color: "#9E3B3B" },
    { title: "Success", color: "#2F4858" },
  ],
  [
    { title: "Science", color: "#7B5EA7" },
    { title: "History", color: "#C57A2A" },
    { title: "Travel", color: "#B89A2E" },
    { title: "Storytelling", color: "#4A4A4A" },
  ],
  [
    { title: "Psychology", color: "#7A6A14" },
    { title: "Business", color: "#000000" },
    { title: "Motivation", color: "#6B3B6F" },
    { title: "Drama", color: "#B89A2E" },
  ],
];

// Global cache to persist data across re-mounts
let cachedPodcasts: PodcastItem[] = [];
let cachedPodcasters: PodcasterItem[] = [];
let cachedNewPosts: PodcastCardItem[] = [];
let initialLoadDone = false;

/* ==================== MEMOIZED ITEM COMPONENTS ==================== */

// Memoized Podcast Post Card
const PodcastPostCard = memo(({
  item,
  onPress,
  onLike,
  isLiked
}: {
  item: PodcastCardItem;
  onPress: () => void;
  onLike: () => void;
  isLiked: boolean;
}) => (
  <TouchableOpacity style={styles.podcastPostCard} onPress={onPress}>
    <View style={styles.imageWrapper}>
      <Image source={{ uri: item.coverImage }} style={styles.podcastPostImage} />
      <LinearGradient
        colors={["transparent", "rgba(0,0,0,0.8)"]}
        style={styles.cardGradient}
      />
      <TouchableOpacity
        style={styles.cardPlayBadge}
        onPress={onLike}
        accessibilityLabel={isLiked ? "Unlike podcast" : "Like podcast"}
        accessibilityRole="button"
      >
        <Ionicons
          name={isLiked ? "heart" : "play"}
          size={16}
          color={isLiked ? "#ff4444" : "#000"}
        />
      </TouchableOpacity>
    </View>
    <Text style={styles.podcastPostTitle} numberOfLines={1}>
      {item.title}
    </Text>
    <Text style={styles.podcastPostSubtitle} numberOfLines={1}>
      {item.latestEpisode?.title || "New Podcast"}
    </Text>
  </TouchableOpacity>
));

// Memoized Podcaster Card with fallback
const PodcasterCard = memo(({
  item,
  onPress
}: {
  item: PodcasterItem;
  onPress: () => void;
}) => {
  const [imageError, setImageError] = React.useState(false);

  // 🔥 Reset error state if the image URL changes
  React.useEffect(() => {
    setImageError(false);
  }, [item.profileImage]);

  const hasValidImage = item.profileImage &&
    item.profileImage !== "https://via.placeholder.com/150" &&
    !imageError;

  return (
    <TouchableOpacity
      style={styles.podcasterCard}
      onPress={onPress}
      accessibilityLabel={`View ${item.username}'s profile`}
      accessibilityHint="Opens podcaster profile page"
      accessibilityRole="button"
    >
      {hasValidImage ? (
        <Image
          source={{ uri: item.profileImage }}
          style={styles.podcasterImage}
          onError={() => setImageError(true)}
        />
      ) : (
        <View style={styles.podcasterImageFallback}>
          <Text style={styles.podcasterInitial}>
            {item.username?.charAt(0)?.toUpperCase() || "P"}
          </Text>
        </View>
      )}
      <Text style={styles.podcasterName} numberOfLines={1}>
        {item.username}
      </Text>
    </TouchableOpacity>
  );
});

// Memoized Episode Card (Trending)
const EpisodeCard = memo(({
  item,
  onPlay,
  onLike,
  isLiked
}: {
  item: PodcastItem;
  onPlay: () => void;
  onLike: () => void;
  isLiked: boolean;
}) => (
  <View style={styles.episodeCard}>
    {/* HEADER SECTION */}
    <View style={styles.episodeHeader}>
      <View style={styles.episodeAvatarPlaceholder}>
        <Text style={styles.avatarLetter}>{item.podcastName?.charAt(0) || "P"}</Text>
      </View>

      <View style={styles.episodeHeaderText}>
        <Text style={styles.episodePodcast} numberOfLines={1}>
          {item.podcastName || item.title}
        </Text>
        <View style={styles.trendingBadge}>
          <Text style={styles.trendingText}>Trending</Text>
        </View>
      </View>

      <TouchableOpacity
        style={styles.moreBtn}
        onPress={onLike}
        accessibilityLabel={isLiked ? "Unlike this episode" : "Like this episode"}
        accessibilityRole="button"
      >
        <Ionicons
          name={isLiked ? "heart" : "heart-outline"}
          size={22}
          color={isLiked ? "#ff4444" : "#555"}
        />
      </TouchableOpacity>
    </View>

    {/* MEDIA AREA */}
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={onPlay}
      style={styles.episodeImageContainer}
      accessibilityLabel={`Play episode: ${item.title}`}
      accessibilityHint="Opens the now playing screen"
      accessibilityRole="button"
    >
      <Image source={{ uri: item.image }} style={styles.episodeImage} />
      <LinearGradient
        colors={["transparent", "rgba(0,0,0,0.6)"]}
        style={styles.episodeGradient}
      />

      {item.audio && (
        <View style={styles.episodePlayBtn}>
          <Ionicons name="play" size={28} color="#000" />
        </View>
      )}
    </TouchableOpacity>

    {/* DETAILS */}
    <View style={styles.episodeInfo}>
      <Text style={styles.episodeTitle} numberOfLines={2}>
        {item.title}
      </Text>
      <Text style={styles.episodeDescription} numberOfLines={2}>
        {item.description}
      </Text>
    </View>
  </View>
));

// Memoized Search Item
const SearchItem = memo(({
  item,
  onPress,
  onLike,
  isLiked
}: {
  item: PodcastItem;
  onPress: () => void;
  onLike: () => void;
  isLiked: boolean;
}) => (
  <TouchableOpacity style={styles.searchItem} onPress={onPress}>
    <Image
      source={{
        uri: item.image && item.image.startsWith("http")
          ? item.image
          : `${API_BASE_URL}${item.image}`
      }}
      style={styles.searchImage}
    />
    <View style={{ flex: 1, marginLeft: 12 }}>
      <Text style={styles.searchTitle} numberOfLines={1}>{item.title}</Text>
      <Text style={styles.searchSubtitle} numberOfLines={1}>
        {item.author || item.description}
      </Text>
    </View>
    <TouchableOpacity
      style={{ marginRight: 15 }}
      onPress={onLike}
      accessibilityLabel={isLiked ? "Unlike" : "Like"}
      accessibilityRole="button"
    >
      <Ionicons
        name={isLiked ? "heart" : "heart-outline"}
        size={22}
        color={isLiked ? "#ff4444" : "#555"}
      />
    </TouchableOpacity>
  </TouchableOpacity>
));

/* ==================== MAIN COMPONENT ==================== */

const ListenerScreen = ({ route, navigation }: Props) => {
  const insets = useSafeAreaInsets();

  const [podcasts, setPodcasts] = useState<PodcastItem[]>(cachedPodcasts);
  const [podcastersList, setPodcastersList] = useState<PodcasterItem[]>(cachedPodcasters);
  const [trendingLoading, setTrendingLoading] = useState(false);
  const [podcastersLoading, setPodcastersLoading] = useState(false);
  const [newPostsLoading, setNewPostsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"Home" | "Search" | "Chat" | "Library">("Home");
  const { playTrack, likedPodcastIds, toggleLike } = useAudioPlayer();
  const { unreadCount: unreadNotificationCount } = useNotifications();

  /* 🔍 SEARCH */
  const [searchActive, setSearchActive] = useState(false);
  const [query, setQuery] = useState("");
  const [categoryPage, setCategoryPage] = useState(0);
  const [searchResults, setSearchResults] = useState<PodcastItem[]>([]);
  const [newPosts, setNewPosts] = useState<PodcastCardItem[]>(cachedNewPosts);
  const [searchLoading, setSearchLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [showTour, setShowTour] = useState(false);

  // Memoized tour steps
  const tourSteps: TourStep[] = useMemo(() => [
    {
      targetId: 'home',
      title: 'Home',
      description: 'Find personalized podcast recommendations and trending episodes here.',
      position: { bottom: 45, left: SCREEN_WIDTH * 0.15 - 25 },
      highlightSize: { width: 50, height: 50, borderRadius: 25 },
    },
    {
      targetId: 'search',
      title: 'Search',
      description: 'Explore podcasts by category, creator, or keywords.',
      position: { bottom: 45, left: SCREEN_WIDTH * 0.38 - 25 },
      highlightSize: { width: 50, height: 50, borderRadius: 25 },
    },
    {
      targetId: 'chat',
      title: 'Chat',
      description: 'Engage with your favorite podcasters and the community.',
      position: { bottom: 45, left: SCREEN_WIDTH * 0.62 - 25 },
      highlightSize: { width: 50, height: 50, borderRadius: 25 },
    },
    {
      targetId: 'library',
      title: 'Library',
      description: 'Your saved podcasts, liked episodes, and playlist collection.',
      position: { bottom: 45, left: SCREEN_WIDTH * 0.85 - 25 },
      highlightSize: { width: 50, height: 50, borderRadius: 25 },
    },
    {
      targetId: 'notifications',
      title: 'Notifications',
      description: 'Stay updated with new episode alerts and mentions.',
      position: { top: insets.top + 5, right: 48 },
      highlightSize: { width: 44, height: 44, borderRadius: 22 },
    },
    {
      targetId: 'profile',
      title: 'Profile',
      description: 'Manage your account, settings, and listening preferences.',
      position: { top: insets.top + 5, right: 12 },
      highlightSize: { width: 44, height: 44, borderRadius: 22 },
    },
  ], [insets.top]);

  /* -------- DATA LOADING -------- */

  const loadTrending = useCallback(async () => {
    try {
      if (podcasts.length === 0) setTrendingLoading(true);
      const res = await fetch(`${API_BASE_URL}/api/podcasts/trending`);
      const data = await res.json();
      setPodcasts(data);
      cachedPodcasts = data;
    } catch (err) {
      console.error("Failed to load podcasts", err);
    } finally {
      setTrendingLoading(false);
    }
  }, [podcasts.length]);

  const loadPodcasters = useCallback(async () => {
    try {
      if (podcastersList.length === 0) setPodcastersLoading(true);
      const res = await fetch(`${API_BASE_URL}/api/podcaster/all`);
      const data = await res.json();

      let podcastersArray = [];
      if (Array.isArray(data)) {
        podcastersArray = data;
      } else if (data && Array.isArray(data.data)) {
        podcastersArray = data.data;
      } else if (data && Array.isArray(data.podcasters)) {
        podcastersArray = data.podcasters;
      }

      const mappedData = podcastersArray.map((item: any) => {
        // Favor logo/avatar for circular pods, fall back to profileImage or coverImage
        let imageUrl = item.logo || item.avatar || item.profileImage || item.coverImage;

        if (
          imageUrl &&
          !imageUrl.startsWith("http") &&
          !imageUrl.startsWith("file://") &&
          !imageUrl.startsWith("content://") &&
          !imageUrl.startsWith("data:")
        ) {
          imageUrl = `${API_BASE_URL}${imageUrl}`;
        }
        return {
          id: item.podcasterId || item.id,
          username: item.podcasterName || item.username,
          profileImage: imageUrl || "https://via.placeholder.com/150"
        };
      });
      setPodcastersList(mappedData);
      cachedPodcasters = mappedData;
    } catch (err) {
      console.error("Failed to load podcasters", err);
    } finally {
      setPodcastersLoading(false);
    }
  }, [podcastersList.length]);

  const loadNewPosts = useCallback(async () => {
    try {
      if (newPosts.length === 0) setNewPostsLoading(true);
      const res = await fetch(`${API_BASE_URL}/api/posts/new`);
      const data = await res.json();
      setNewPosts(data);
      cachedNewPosts = data;
    } catch (err) {
      console.error("Failed to load new posts", err);
    } finally {
      setNewPostsLoading(false);
    }
  }, [newPosts.length]);

  const loadAllData = useCallback(async (isManual = false) => {
    if (isManual) {
      setRefreshing(true);
    } else if (initialLoadDone) {
      return;
    }

    initialLoadDone = true;

    try {
      await Promise.all([
        (isManual || cachedPodcasts.length === 0) ? loadTrending() : Promise.resolve(),
        (isManual || cachedPodcasters.length === 0) ? loadPodcasters() : Promise.resolve(),
        (isManual || cachedNewPosts.length === 0) ? loadNewPosts() : Promise.resolve(),
      ]);
    } catch (err) {
      console.error("Error refreshing data:", err);
    }

    if (isManual) setRefreshing(false);
  }, [loadTrending, loadPodcasters, loadNewPosts]);

  const onRefresh = useCallback(() => {
    loadAllData(true);
  }, [loadAllData]);

  /* -------- TOUR -------- */

  const checkTourStatus = useCallback(async () => {
    try {
      const tourDone = await AsyncStorage.getItem('onboardingTourCompleted');
      if (!tourDone) {
        setShowTour(true);
      }
    } catch (err) {
      console.error("Error checking tour status:", err);
    }
  }, []);

  const handleTourComplete = useCallback(async () => {
    setShowTour(false);
    try {
      await AsyncStorage.setItem('onboardingTourCompleted', 'true');
      const token = await AsyncStorage.getItem('token');
      if (token) {
        await axios.post(`${API_BASE_URL}/api/auth/complete-onboarding-tour`, {}, {
          headers: { Authorization: `Bearer ${token}` }
        });
      }
    } catch (err) {
      console.error("Error saving tour completion:", err);
    }
  }, []);

  const handleTourSkip = useCallback(async () => {
    setShowTour(false);
    try {
      await AsyncStorage.setItem('onboardingTourCompleted', 'true');
    } catch (err) {
      console.error("Error saving tour skip:", err);
    }
  }, []);

  /* -------- EFFECTS -------- */

  useEffect(() => {
    checkTourStatus();
    loadAllData();
  }, []);

  useEffect(() => {
    if (route.params?.openSearch) {
      setSearchActive(true);
      setActiveTab("Search");
    }
  }, [route.params?.openSearch]);

  useEffect(() => {
    if (!searchActive || query.trim().length < 3) {
      setSearchResults([]);
      setSearchLoading(false);
      return;
    }

    const timeout = setTimeout(async () => {
      try {
        setSearchLoading(true);
        // Using same search logic as audiogram (iTunes API)
        const response = await axios.post(`${API_BASE_URL}/api/audiogram/search`, {
          query: query.trim()
        });

        if (response.data.success && response.data.results) {
          const mapped = response.data.results.map((p: any) => ({
            id: p.id,
            title: p.title,
            image: p.coverImage,
            author: p.author,
            feedUrl: p.feedUrl,
            description: p.author || ""
          }));
          setSearchResults(mapped);
        }
      } catch (err) {
        console.error("Search failed", err);
      } finally {
        setSearchLoading(false);
      }
    }, 500);

    return () => clearTimeout(timeout);
  }, [query, searchActive]);

  /* -------- CALLBACKS FOR ITEMS -------- */

  const handlePlayEpisode = useCallback((item: PodcastItem) => {
    if (item.audio) {
      playTrack({
        title: item.title,
        image: item.image,
        audio: item.audio || "",
        duration: Number(item.duration) || 0,
        podcastName: item.podcastName || item.title,
        podcastId: item.podcastId || item.id,
        id: item.id,
      });
      navigation.navigate("NowPlaying");
    }
  }, [playTrack, navigation]);

  const handleToggleLike = useCallback((id: number) => {
    toggleLike(id);
  }, [toggleLike]);

  const handlePodcastPress = useCallback((podcastId: number) => {
    navigation.navigate("PodcastDetail", { podcastId });
  }, [navigation]);

  const handlePodcasterPress = useCallback((userId: number) => {
    navigation.navigate("PodcasterPublicProfile", { userId } as any);
  }, [navigation]);

  const handleSearchItemPress = useCallback((item: PodcastItem) => {
    // Navigate to PodcastDetail with feed information to fetch all episodes
    navigation.navigate("PodcastDetail", {
      podcastId: item.podcastId || item.id,
      feedUrl: item.feedUrl,
      podcastTitle: item.title,
      podcastImage: item.image,
      podcastAuthor: item.author
    });
  }, [navigation]);

  const handleTabPress = useCallback((tab: "Home" | "Search" | "Chat" | "Library") => {
    setActiveTab(tab);
    if (tab === "Search") {
      setSearchActive(true);
    }
    if (tab === "Home") {
      setSearchActive(false);
    }
    if (tab === "Chat") {
      navigation.navigate("Conversations");
    }
    if (tab === "Library") {
      (navigation as any).navigate("Library");
    }
  }, [navigation]);

  const handleCloseSearch = useCallback(() => {
    LayoutAnimation.easeInEaseOut();
    setSearchActive(false);
    setQuery("");
    setActiveTab("Home");
  }, []);

  /* -------- RENDER ITEM CALLBACKS -------- */

  const renderEpisode = useCallback(({ item }: { item: PodcastItem }) => (
    <EpisodeCard
      item={item}
      onPlay={() => handlePlayEpisode(item)}
      onLike={() => handleToggleLike(item.podcastId || item.id)}
      isLiked={likedPodcastIds.includes(item.podcastId || item.id)}
    />
  ), [handlePlayEpisode, handleToggleLike, likedPodcastIds]);

  const renderPodcastPost = useCallback(({ item }: { item: PodcastCardItem }) => (
    <PodcastPostCard
      item={item}
      onPress={() => handlePodcastPress(item.podcastId)}
      onLike={() => handleToggleLike(item.podcastId)}
      isLiked={likedPodcastIds.includes(item.podcastId)}
    />
  ), [handlePodcastPress, handleToggleLike, likedPodcastIds]);

  const renderPodcaster = useCallback(({ item }: { item: PodcasterItem }) => (
    <PodcasterCard
      item={item}
      onPress={() => handlePodcasterPress(item.id)}
    />
  ), [handlePodcasterPress]);

  const renderSearchItem = useCallback(({ item }: { item: PodcastItem }) => (
    <SearchItem
      item={item}
      onPress={() => handleSearchItemPress(item)}
      onLike={() => handleToggleLike(item.podcastId || item.id)}
      isLiked={likedPodcastIds.includes(item.podcastId || item.id)}
    />
  ), [handleSearchItemPress, handleToggleLike, likedPodcastIds]);

  const handleCategoryPress = useCallback((category: string, color: string) => {
    navigation.navigate("CategoryResults", { category, categoryColor: color });
  }, [navigation]);

  const renderCategoryPage = useCallback(({ item }: any) => (
    <View style={styles.categoryPage}>
      {item.map((cat: any, i: number) => (
        <TouchableOpacity
          key={i}
          style={[styles.categoryCard, { backgroundColor: cat.color }]}
          onPress={() => handleCategoryPress(cat.title, cat.color)}
          activeOpacity={0.8}
        >
          <Text style={styles.categoryText}>{cat.title}</Text>
        </TouchableOpacity>
      ))}
    </View>
  ), [handleCategoryPress]);

  /* -------- KEY EXTRACTORS -------- */

  const keyExtractorEpisode = useCallback((item: PodcastItem) => String(item.id), []);
  const keyExtractorPost = useCallback((item: PodcastCardItem) => String(item.podcastId), []);
  const keyExtractorPodcaster = useCallback((item: PodcasterItem) => String(item.id), []);
  const keyExtractorSearch = useCallback((item: PodcastItem) => String(item.id), []);
  const keyExtractorCategory = useCallback((_: any, i: number) => i.toString(), []);

  /* -------- GETITEMLAYOUT FOR PERFORMANCE -------- */

  const getItemLayout = useCallback((data: any, index: number) => ({
    length: EPISODE_CARD_HEIGHT,
    offset: EPISODE_CARD_HEIGHT * index,
    index,
  }), []);

  /* -------- MEMOIZED SLICED DATA -------- */

  const newPostsSliced = useMemo(() => newPosts.slice(0, 5), [newPosts]);
  const podcastersSliced = useMemo(() => podcastersList.slice(0, 5), [podcastersList]);

  /* -------- LIST HEADER (New Podcasts + Podcasters) -------- */

  const ListHeader = useMemo(() => (
    <>
      {/* 1. NEW PODCASTS - Only show if loading or has content */}
      {(newPostsLoading || newPostsSliced.length > 0) && (
        <>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>New Podcasts</Text>
            <TouchableOpacity
              onPress={() => navigation.navigate("AllNewPodcasts", { podcasts: newPosts })}
              accessibilityLabel="Show all new podcasts"
              accessibilityRole="button"
            >
              <Text style={styles.showAll}>Show all</Text>
            </TouchableOpacity>
          </View>

          {newPostsLoading ? (
            <View style={{ flexDirection: 'row', paddingBottom: 10 }}>
              {[1, 2, 3].map((i) => <PodcastCardSkeleton key={i} />)}
            </View>
          ) : (
            <FlatList
              data={newPostsSliced}
              renderItem={renderPodcastPost}
              keyExtractor={keyExtractorPost}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 10 }}
              removeClippedSubviews={true}
              initialNumToRender={3}
              maxToRenderPerBatch={3}
            />
          )}
        </>
      )}

      {/* 2. PODCASTERS - Only show if loading or has content */}
      {(podcastersLoading || podcastersSliced.length > 0) && (
        <>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Podcasters</Text>
            <TouchableOpacity
              onPress={() => navigation.navigate("AllPodcasters", { podcasters: podcastersList })}
              accessibilityLabel="Show all podcasters"
              accessibilityRole="button"
            >
              <Text style={styles.showAll}>Show all</Text>
            </TouchableOpacity>
          </View>

          {podcastersLoading ? (
            <View style={{ flexDirection: 'row', paddingHorizontal: 10, paddingBottom: 10 }}>
              {[1, 2, 3, 4, 5].map((i) => <PodcasterCircleSkeleton key={i} />)}
            </View>
          ) : (
            <FlatList
              data={podcastersSliced}
              renderItem={renderPodcaster}
              keyExtractor={keyExtractorPodcaster}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 10, paddingBottom: 10 }}
              removeClippedSubviews={true}
              initialNumToRender={5}
              maxToRenderPerBatch={3}
            />
          )}
        </>
      )}

      {/* 3. TRENDING EPISODES HEADER - Only show if loading or has content */}
      {(trendingLoading || podcasts.length > 0) && (
        <>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Trending Episodes</Text>
          </View>

          {trendingLoading && (
            <View style={{ paddingHorizontal: 0 }}>
              {[1, 2].map((i) => <TrendingEpisodeSkeleton key={i} />)}
            </View>
          )}
        </>
      )}
    </>
  ), [
    newPostsLoading, newPostsSliced, renderPodcastPost, keyExtractorPost,
    podcastersLoading, podcastersSliced, renderPodcaster, keyExtractorPodcaster,
    trendingLoading, navigation, newPosts, podcastersList, podcasts.length
  ]);

  /* -------- CATEGORY SCROLL HANDLER -------- */

  const onCategoryScroll = useCallback((e: any) => {
    const pageIndex = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
    setCategoryPage(pageIndex);
  }, []);

  /* ---------------- UI ---------------- */

  return (
    <View style={styles.root}>
      <LinearGradient colors={["#0f0f0f", "#1a1a1a", "#2a2a00"]} style={StyleSheet.absoluteFill} />
      <SafeAreaView style={styles.container}>

        {/* HEADER */}
        <View style={[styles.header, { marginTop: insets.top + 5 }]}>
          {!searchActive ? (
            <>
              <Text style={styles.headerTitle}>Home</Text>
              <View style={styles.headerIcons}>
                <TouchableOpacity
                  onPress={() => navigation.navigate("Notifications")}
                  style={styles.notificationButton}
                  accessibilityLabel={unreadNotificationCount > 0 ? `Notifications, ${unreadNotificationCount} unread` : "Notifications"}
                  accessibilityRole="button"
                >
                  <Ionicons name="notifications-outline" size={24} color="#fff" />
                  {unreadNotificationCount > 0 && (
                    <View style={styles.notificationBadge}>
                      <Text style={styles.notificationBadgeText}>
                        {unreadNotificationCount > 99 ? "99+" : unreadNotificationCount}
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => navigation.navigate("Profile")}
                  accessibilityLabel="Open profile"
                  accessibilityRole="button"
                >
                  <Ionicons name="person-circle-outline" size={28} color="#fff" />
                </TouchableOpacity>
              </View>
            </>
          ) : (
            <View style={styles.searchBar}>
              <Ionicons name="search" size={18} color="#aaa" />
              <TextInput
                placeholder="Search podcasts, episodes, creators..."
                placeholderTextColor="#aaa"
                value={query}
                onChangeText={setQuery}
                autoFocus
                style={styles.searchInput}
                accessibilityLabel="Search input"
                accessibilityHint="Type to search podcasts, episodes, or creators"
              />
              <TouchableOpacity
                onPress={handleCloseSearch}
                accessibilityLabel="Close search"
                accessibilityRole="button"
              >
                <Ionicons name="close" size={20} color="#aaa" />
              </TouchableOpacity>
            </View>
          )}
        </View>

        {searchActive ? (
          query === "" ? (
            <>
              <Text style={[styles.sectionTitle, { marginLeft: 20, marginTop: 15, marginBottom: 20 }]}>
                Start browsing
              </Text>
              <FlatList
                data={CATEGORY_PAGES}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                keyExtractor={keyExtractorCategory}
                style={{ height: 200, flexGrow: 0 }}
                onMomentumScrollEnd={onCategoryScroll}
                renderItem={renderCategoryPage}
                removeClippedSubviews={true}
              />
              <View style={styles.dots}>
                {CATEGORY_PAGES.map((_, i) => (
                  <View key={i} style={[styles.dot, i === categoryPage && styles.activeDot]} />
                ))}
              </View>
            </>
          ) : searchLoading ? (
            <ActivityIndicator color="#E6F14A" />
          ) : (
            <FlatList
              data={searchResults}
              keyExtractor={keyExtractorSearch}
              renderItem={renderSearchItem}
              removeClippedSubviews={true}
              initialNumToRender={10}
              maxToRenderPerBatch={5}
              windowSize={5}
            />
          )
        ) : (
          /* MAIN CONTENT - Single FlatList with header */
          <FlatList
            data={trendingLoading ? [] : podcasts}
            renderItem={renderEpisode}
            keyExtractor={keyExtractorEpisode}
            ListHeaderComponent={ListHeader}
            contentContainerStyle={{ paddingBottom: 140 }}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor="#0e0e0eff"
                colors={["#070707ff"]}
              />
            }
            // Performance optimizations
            removeClippedSubviews={true}
            initialNumToRender={3}
            maxToRenderPerBatch={3}
            windowSize={5}
            getItemLayout={getItemLayout}
            updateCellsBatchingPeriod={50}
          />
        )}

        <MiniPlayer />

        <BottomNavbar activeTab={activeTab} onTabPress={handleTabPress} />

        <OnboardingTour
          visible={showTour}
          steps={tourSteps}
          onComplete={handleTourComplete}
          onSkip={handleTourSkip}
        />

      </SafeAreaView>
    </View>
  );
};

export default ListenerScreen;

/* ---------------- STYLES ---------------- */

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0f0f0f" },
  container: { flex: 1 },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 15,
    marginBottom: 5,
  },
  headerTitle: {
    fontSize: 25,
    fontWeight: "900",
    color: "#fff",
    letterSpacing: -0.5,
  },
  headerIcons: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  notificationButton: {
    position: "relative",
    padding: 4,
  },
  notificationBadge: {
    position: "absolute",
    top: -2,
    right: -2,
    backgroundColor: "#E6F14A",
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  notificationBadgeText: {
    color: "#000",
    fontSize: 10,
    fontWeight: "700",
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.06)",
    borderRadius: 20,
    paddingHorizontal: 16,
    height: 46,
    flex: 1,
    marginHorizontal: 10,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  searchInput: {
    flex: 1,
    color: "#fff",
    marginHorizontal: 10,
    fontSize: 15,
  },

  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    marginTop: 25,
    marginBottom: 15,
  },
  sectionTitle: {
    color: "#fff",
    fontSize: 22,
    fontWeight: "900",
    letterSpacing: -0.5,
  },
  showAll: {
    color: "#E6F14A",
    fontSize: 14,
    fontWeight: "800",
  },

  /* NEW PODCASTS */
  podcastPostCard: {
    width: 170,
    marginLeft: 20,
  },
  imageWrapper: {
    position: "relative",
    borderRadius: 24,
    overflow: "hidden",
    backgroundColor: "#111",
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  podcastPostImage: {
    width: "100%",
    height: 180,
  },
  cardGradient: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: "100%",
  },
  cardPlayBadge: {
    position: "absolute",
    bottom: 12,
    right: 12,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#E6F14A",
    justifyContent: "center",
    alignItems: "center",
  },
  podcastPostTitle: {
    color: "#fff",
    fontWeight: "800",
    fontSize: 16,
    marginTop: 10,
    paddingHorizontal: 4,
  },
  podcastPostSubtitle: {
    color: "#555",
    fontSize: 13,
    fontWeight: "600",
    marginTop: 2,
    paddingHorizontal: 4,
  },

  /* PODCASTERS */
  podcasterCard: {
    marginRight: 10,
    marginLeft: 10,
    alignItems: "center",
    width: 90,
  },
  podcasterImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.1)",
    backgroundColor: "#111",
  },
  podcasterName: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "700",
    marginTop: 10,
    textAlign: "center",
  },
  podcasterImageFallback: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 2,
    borderColor: "rgba(230,241,74,0.3)",
    backgroundColor: "rgba(230,241,74,0.15)",
    justifyContent: "center",
    alignItems: "center",
  },
  podcasterInitial: {
    color: "#E6F14A",
    fontSize: 28,
    fontWeight: "900",
  },

  /* TRENDING EPISODES */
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
  episodeAvatarPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#2a2a2a",
    justifyContent: "center",
    alignItems: "center",
    borderColor: "rgba(230,241,74,0.1)",
  },
  avatarLetter: { color: "#fff", fontWeight: "900", fontSize: 16 },
  episodeHeaderText: { flex: 1, marginLeft: 12 },
  episodePodcast: { color: "#E6F14A", fontWeight: "800", fontSize: 15 },
  trendingBadge: {
    backgroundColor: "rgba(230,241,74,0.1)",
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
    alignSelf: "flex-start",
    marginTop: 2,
  },
  trendingText: { color: "#E6F14A", fontSize: 10, fontWeight: "900", textTransform: "uppercase" },
  moreBtn: { padding: 4 },

  episodeImageContainer: {
    height: 200,
    borderRadius: 20,
    overflow: "hidden",
    position: "relative"
  },
  episodeImage: { width: "100%", height: "100%" },
  episodeGradient: { ...StyleSheet.absoluteFillObject },
  episodePlayBtn: {
    position: "absolute",
    bottom: 15,
    right: 15,
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: "#E6F14A",
    justifyContent: "center",
    alignItems: "center",
    elevation: 10,
    shadowColor: "#E6F14A",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
  },
  episodeInfo: { marginTop: 16 },
  episodeTitle: { color: "#fff", fontSize: 18, fontWeight: "900", lineHeight: 24, letterSpacing: -0.3 },
  episodeDescription: { color: "#777", fontSize: 13, marginTop: 6, lineHeight: 18, fontWeight: "600" },

  /* CATEGORY SEARCH */
  categoryPage: {
    width: SCREEN_WIDTH,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    paddingHorizontal: 20,
  },
  categoryCard: {
    width: "48%",
    height: 70,
    borderRadius: 16,
    justifyContent: "center",
    paddingHorizontal: 16,
    marginBottom: 16,
    elevation: 3,
  },
  categoryText: { color: "#fff", fontSize: 16, fontWeight: "900", letterSpacing: -0.5 },
  dots: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 10,
    marginBottom: 20,
    zIndex: 10,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "rgba(255,255,255,0.5)",
    marginHorizontal: 5
  },
  activeDot: {
    backgroundColor: "#E6F14A",
    width: 22,
    borderRadius: 4,
    opacity: 1
  },

  /* MISC */
  searchItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    marginHorizontal: 20,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 16,
    marginBottom: 12,
  },
  searchImage: {
    width: 55,
    height: 55,
    borderRadius: 10,
    backgroundColor: '#1a1a1a'
  },
  searchTitle: { color: "#fff", fontWeight: "800", fontSize: 15, flex: 1 },
  searchSubtitle: { color: "#888", fontSize: 12, marginTop: 2 },

  /* FALLBACKS FOR renderPodcast */
  podcastCard: {
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 16,
    flexDirection: "row",
    padding: 12,
    marginRight: 15,
    width: SCREEN_WIDTH * 0.75,
  },
  podcastImage: {
    width: 60,
    height: 60,
    borderRadius: 12,
  },
  podcastTextContainer: {
    flex: 1,
    marginLeft: 12,
    justifyContent: "center",
  },
  podcastTitle: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "700",
  },
  podcastDescription: {
    color: "#777",
    fontSize: 12,
  },
});
