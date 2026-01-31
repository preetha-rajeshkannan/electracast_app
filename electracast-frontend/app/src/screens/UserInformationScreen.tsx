import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "@react-navigation/native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import axios from "axios";
import * as AuthSession from "expo-auth-session";
import { Video } from "expo-av";
import { LinearGradient } from "expo-linear-gradient";
import * as Linking from "expo-linking";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import Toast from 'react-native-toast-message';
import { RootStackParamList } from "../../App";
import BottomNavbarPodcaster from "../../components/ui/BottomNavbarPodcaster";
import { PostsListSkeleton } from "../../components/ui/SkeletonLayouts";
import { API_BASE_URL } from "../config/api";

type Props = NativeStackScreenProps<RootStackParamList, "UserInformation">;


type Section = "About" | "Posts" | "Podcasts";

export default function UserInformationScreen({ navigation }: Props) {
  const [activeTab, setActiveTab] = useState<"About" | "My Posts" | "My Podcasts">(
    "About"
  );
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [connections, setConnections] = useState<any>({});
  const [profileId, setProfileId] = useState<string | null>(null);
  const [scheduledPosts, setScheduledPosts] = useState<any[]>([]);
  const [publishedPosts, setPublishedPosts] = useState<any[]>([]);
  const [postsLoading, setPostsLoading] = useState(false);
  const [selectedPost, setSelectedPost] = useState<any>(null);
  const [showModal, setShowModal] = useState(false);
  const [podcasts, setPodcasts] = useState<any[]>([]);
  const [podcastsLoading, setPodcastsLoading] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const fetchConnections = async () => {
    try {
      setLoading(true);
      const token = await AsyncStorage.getItem("token");
      if (!token) {
        setLoading(false);
        return;
      }

      // 1. Get or create user's GetLate profile from backend
      const profileRes = await axios.get(
        `${API_BASE_URL}/api/podcaster/getlate-profile`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (profileRes.data.success) {
        const currentId = profileRes.data.data.profileId;
        setProfileId(currentId);

        // 2. Fetch user's profile data (includes socialConnections from database)
        const userProfileRes = await axios.get(
          `${API_BASE_URL}/api/podcaster/profile`,
          { headers: { Authorization: `Bearer ${token}` } }
        );

        // 3. Use database socialConnections as primary source
        const dbConnections = userProfileRes.data.socialConnections || {};
        const connMap: any = {};

        // Convert database connections to the format UI expects
        Object.keys(dbConnections).forEach((platform) => {
          connMap[platform.toLowerCase()] = {
            connected: true,
            username: dbConnections[platform],
            platform: platform
          };
        });

        // 4. Merge account IDs from GetLate into our connection map
        try {
          const accountsRes = await axios.get(
            `${API_BASE_URL}/api/podcaster/getlate-accounts`,
            { headers: { Authorization: `Bearer ${token}` } }
          );

          if (accountsRes.data.success) {
            const getlateConnections = accountsRes.data.data.connections || {};

            // Merge GetLate account IDs into our map
            Object.keys(getlateConnections).forEach((platform) => {
              const platformLower = platform.toLowerCase();
              const glData = getlateConnections[platform];

              if (connMap[platformLower]) {
                // If exists, just add the accountId from GetLate
                connMap[platformLower].accountId = glData.accountId;
              } else {
                // If not in DB yet but exists in GetLate, add it fully
                connMap[platformLower] = glData;
              }
            });
          }
        } catch (err) {
          console.log("GetLate accounts fetch failed, using database only:", err);
        }

        setConnections(connMap);

        // 5. Fetch posts for this user
        if (currentId) {
          fetchPosts(currentId);
        }
      }

      setLoading(false);
      setProcessingId(null);
    } catch (err) {
      console.error("Failed to fetch GetLate connections/profiles:", err);
      setLoading(false);
      setProcessingId(null);
    }
  };

  const fetchPosts = async (overrideId?: string) => {
    try {
      const token = await AsyncStorage.getItem("token");
      if (!token) return;

      setPostsLoading(true);

      // Fetch published posts from backend
      const pubRes = await axios.get(
        `${API_BASE_URL}/api/podcaster/getlate-posts?status=published`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const published = pubRes.data.success ? (pubRes.data.data.posts || []) : [];
      // console.log(`📊 Published posts received:`, published.length, published);

      // Fetch scheduled posts from backend
      const schedRes = await axios.get(
        `${API_BASE_URL}/api/podcaster/getlate-posts?status=scheduled`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const scheduled = schedRes.data.success ? (schedRes.data.data.posts || []) : [];
      // console.log(`📊 Scheduled posts received:`, scheduled.length, scheduled);

      setPublishedPosts(published);
      setScheduledPosts(scheduled);
      // console.log(`✅ Posts state updated - Published: ${published.length}, Scheduled: ${scheduled.length}`);
    } catch (err) {
      console.error("Failed to fetch GetLate posts:", err);
    } finally {
      setPostsLoading(false);
    }
  };

  const fetchPodcasts = async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      if (!token) return;

      setPodcastsLoading(true);

      const res = await axios.get(`${API_BASE_URL}/api/podcaster/my-podcasts`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setPodcasts(res.data.podcasts || []);
    } catch (err) {
      console.error("Failed to fetch podcasts:", err);
    } finally {
      setPodcastsLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchConnections();
      fetchPodcasts();
    }, [profileId])
  );

  useEffect(() => {
    const loadData = async () => {
      try {
        const token = await AsyncStorage.getItem("token");
        const res = await axios.get(`${API_BASE_URL}/api/podcaster/profile-page`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setData(res.data);
      } catch (err) {
        console.error("Failed to load user info:", err);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  // Handle deep link from GetLate after connection
  useEffect(() => {
    const handleDeepLink = async (event: any) => {
      const url = event.url;
      if (url && url.includes('UserInformation')) {
        console.log('Returned from GetLate connection flow');

        try {
          const token = await AsyncStorage.getItem("token");
          if (!token) return;

          // Fetch latest accounts from backend (which queries GetLate)
          const accountsRes = await axios.get(
            `${API_BASE_URL}/api/podcaster/getlate-accounts`,
            { headers: { Authorization: `Bearer ${token}` } }
          );

          if (accountsRes.data.success) {
            const accounts = accountsRes.data.data.accounts || [];

            // Get current socialConnections from database
            const profileRes = await axios.get(
              `${API_BASE_URL}/api/podcaster/profile`,
              { headers: { Authorization: `Bearer ${token}` } }
            );

            const currentSocialConnections = profileRes.data.socialConnections || {};
            const updatedSocialConnections: any = { ...currentSocialConnections };

            // Add all GetLate accounts to socialConnections
            // This ensures they show in UI even if GetLate doesn't have profile association
            accounts.forEach((acc: any) => {
              const platform = acc.platform.toLowerCase();
              updatedSocialConnections[platform] = acc.username || acc.displayName || acc.name || platform;
            });

            // Sync to backend database
            await axios.put(
              `${API_BASE_URL}/api/podcaster/social-connections`,
              { socialConnections: updatedSocialConnections },
              { headers: { Authorization: `Bearer ${token}` } }
            );

            console.log('Successfully synced connections to backend database');
            fetchConnections(); // Refresh UI
          }
        } catch (err) {
          console.error('Failed to sync GetLate connections to backend:', err);
        }
      }
    };

    const subscription = Linking.addEventListener('url', handleDeepLink);
    return () => subscription.remove();
  }, [profileId]);

  // Auto-refresh posts when screen comes into focus (e.g., after creating a new post)
  useFocusEffect(
    useCallback(() => {
      if (profileId && activeTab === "My Posts") {
        console.log("Screen focused, refreshing posts...");
        fetchPosts(profileId);
      }
    }, [profileId, activeTab])
  );


  return (
    <LinearGradient
      colors={["#0f0f0f", "#1a1a1a", "#2a2a00"]}
      style={styles.container}
    >
      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={22} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>User Information</Text>
        <View style={{ width: 22 }} />
      </View>

      {/* SEGMENT TABS */}
      <View style={styles.segmentContainer}>
        {["About", "My Posts", "My Podcasts"].map((tab) => {
          const isActive = activeTab === tab;

          return (
            <TouchableOpacity
              key={tab}
              onPress={() => setActiveTab(tab as any)}
              style={[
                styles.segmentButton,
                isActive && styles.segmentButtonActive,
              ]}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.segmentText,
                  isActive && styles.segmentTextActive,
                ]}
              >
                {tab}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>


      {/* CONTENT */}
      <ScrollView contentContainerStyle={styles.content}>
        {activeTab === "About" && (
          <AboutSection
            connections={connections}
            profileId={profileId}
            setProfileId={setProfileId}
            onRefresh={fetchConnections}
            loading={loading}
            processingId={processingId}
            setProcessingId={setProcessingId}
          />
        )}
        {activeTab === "My Posts" && (
          <MyPostsSection
            scheduled={scheduledPosts}
            published={publishedPosts}
            loading={postsLoading}
            onRefresh={fetchPosts}
            onView={(post: any) => {
              setSelectedPost(post);
              setShowModal(true);
            }}
          />
        )}
        {activeTab === "My Podcasts" && (
          <MyPodcastsSection
            podcasts={podcasts}
            loading={podcastsLoading}
            onRefresh={fetchPodcasts}
          />
        )}
      </ScrollView>

      <PostDetailModal
        visible={showModal}
        post={selectedPost}
        onClose={() => setShowModal(false)}
      />

      <BottomNavbarPodcaster
        activeTab={undefined}
        onTabPress={(tab: any) => {
          if (tab === "Home") navigation.replace("PodcasterHome");
          if (tab === "Create") navigation.replace("Create");
          if (tab === "Chat") navigation.navigate("Conversations");
          if (tab === "User") navigation.navigate("PodcasterProfile");
        }}
      />
    </LinearGradient>
  );
}


const PostCard = ({ title, preview, date, type, onView }: any) => {
  return (
    <View style={styles.postCard}>
      <View style={styles.postInfoContainer}>
        <Text style={styles.postTitle}>{title}</Text>

        {preview && (
          <View style={{ marginBottom: 12 }}>
            <Text style={{ color: '#E9DF1A', fontSize: 11, fontWeight: '800', marginBottom: 2, textTransform: 'uppercase' }}>Description</Text>
            <Text style={styles.postPreview} numberOfLines={3}>
              {preview}
            </Text>
          </View>
        )}

        <Text style={styles.postDateLabel}>
          {type === "scheduled" ? "Scheduled for : " : "Posted on : "}
          <Text style={styles.postDateValue}>{date}</Text>
        </Text>
      </View>
      <TouchableOpacity style={styles.viewButton} onPress={onView}>
        <Text style={styles.viewButtonText}>View</Text>
      </TouchableOpacity>
    </View>
  );
};

const MyPostsSection = ({ scheduled, published, loading, onRefresh, onView }: any) => {
  if (loading) {
    return <PostsListSkeleton />;
  }

  const hasScheduled = scheduled && scheduled.length > 0;
  const hasPublished = published && published.length > 0;

  if (!hasScheduled && !hasPublished) {
    return (
      <View style={{ paddingTop: 40, alignItems: 'center' }}>
        <Ionicons name="document-text-outline" size={64} color="#333" />
        <Text style={{ color: '#666', fontSize: 16, marginTop: 16, textAlign: 'center' }}>
          No posts found.{"\n"}Publish or schedule something to see it here!
        </Text>
        <TouchableOpacity
          style={{ marginTop: 24, padding: 12, backgroundColor: 'rgba(230, 241, 74, 0.1)', borderRadius: 12 }}
          onPress={onRefresh}
        >
          <Text style={{ color: '#E6F14A', fontWeight: 'bold' }}>Refresh</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View>
      {hasScheduled && (
        <>
          <Text style={styles.subHeaderTitle}>Future Posts</Text>
          {scheduled.map((p: any, i: number) => {
            const lines = p.content?.split('\n') || [];
            const title = lines[0] || "Untitled Post";
            const description = lines.length > 1 ? lines.slice(1).join('\n') : (p.content || "No content");

            return (
              <PostCard
                key={p.id || i}
                title={title}
                preview={description}
                date={p.scheduledFor ? new Date(p.scheduledFor).toLocaleDateString() : "Pending"}
                type="scheduled"
                onView={() => onView(p)}
              />
            );
          })}
        </>
      )}

      {hasPublished && (
        <>
          <Text style={[styles.subHeaderTitle, { marginTop: hasScheduled ? 24 : 0 }]}>Previous Posts</Text>
          {published.map((p: any, i: number) => {
            const lines = p.content?.split('\n') || [];
            const title = lines[0] || "Untitled Post";
            const description = lines.length > 1 ? lines.slice(1).join('\n') : (p.content || "No content");

            return (
              <PostCard
                key={p.id || i}
                title={title}
                preview={description}
                date={p.publishedAt ? new Date(p.publishedAt).toLocaleDateString() : (p.updatedAt ? new Date(p.updatedAt).toLocaleDateString() : "Recently")}
                type="posted"
                onView={() => onView(p)}
              />
            );
          })}
        </>
      )}
    </View>
  );
};

const MyPodcastsSection = ({ podcasts, loading, onRefresh }: any) => {
  if (loading) {
    return (
      <View style={{ paddingTop: 40, alignItems: 'center' }}>
        <ActivityIndicator color="#E6F14A" size="large" />
        <Text style={{ color: '#aaa', marginTop: 12 }}>Loading your podcasts...</Text>
      </View>
    );
  }

  if (!podcasts || podcasts.length === 0) {
    return (
      <View style={{ paddingTop: 40, alignItems: 'center' }}>
        <Ionicons name="mic-outline" size={64} color="#333" />
        <Text style={{ color: '#666', fontSize: 16, marginTop: 16, textAlign: 'center' }}>
          No podcasts found.{"\n"}Create your first podcast to see it here!
        </Text>
        <TouchableOpacity
          style={{ marginTop: 24, padding: 12, backgroundColor: 'rgba(230, 241, 74, 0.1)', borderRadius: 12 }}
          onPress={onRefresh}
        >
          <Text style={{ color: '#E6F14A', fontWeight: 'bold' }}>Refresh</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View>
      <Text style={styles.subHeaderTitle}>Your Podcasts</Text>
      {podcasts.map((podcast: any, index: number) => {
        // Handle both full URLs and relative paths
        const imageUri = (
          podcast.coverImage?.startsWith('http') ||
          podcast.coverImage?.startsWith('file://') ||
          podcast.coverImage?.startsWith('content://') ||
          podcast.coverImage?.startsWith('data:')
        )
          ? podcast.coverImage
          : `${API_BASE_URL}${podcast.coverImage}`;

        return (
          <View key={podcast._id || podcast.id || index} style={styles.podcastCard}>
            <Image
              source={{ uri: imageUri }}
              style={styles.podcastCover}
            />
            <View style={styles.podcastInfo}>
              <Text style={styles.podcastTitle}>{podcast.title}</Text>
              <View style={styles.statsRow}>
                <Text style={styles.podcastEpisodes}>
                  {podcast.episodeCount || 0} Episodes
                </Text>
                <View style={styles.statsDivider} />
                <Ionicons name="eye-outline" size={12} color="#777" style={{ marginRight: 4 }} />
                <Text style={styles.podcastEpisodes}>
                  {(podcast.totalViews || 0).toLocaleString()} Views
                </Text>
              </View>
            </View>
          </View>
        );
      })}
    </View>
  );
};

const AboutSection = ({ connections, profileId, setProfileId, onRefresh, loading, processingId, setProcessingId }: any) => {
  const platforms = [
    { id: "instagram", name: "Instagram", icon: "logo-instagram", color: "#E1306C" },
    { id: "facebook", name: "Facebook", icon: "logo-facebook", color: "#1877F2" },
    { id: "twitter", name: "X (Twitter)", icon: "logo-twitter", color: "#1DA1F2" },
    { id: "bluesky", name: "BlueSky", icon: "cloud-outline", color: "#0085ff" },
    { id: "youtube", name: "YouTube", icon: "logo-youtube", color: "#FF0000" },
  ];

  // Show skeleton while loading
  if (loading) {
    return (
      <View>
        <View style={{ marginBottom: 16 }}>
          {[1, 2, 3, 4].map(i => (
            <View key={i} style={styles.socialConnectItem}>
              <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: '#222', marginRight: 16 }} />
                <View style={{ flex: 1 }}>
                  <View style={{ width: '40%', height: 16, backgroundColor: '#222', borderRadius: 4, marginBottom: 6 }} />
                  <View style={{ width: '30%', height: 12, backgroundColor: '#1a1a1a', borderRadius: 4 }} />
                </View>
              </View>
              <View style={{ width: 90, height: 36, backgroundColor: '#222', borderRadius: 12 }} />
            </View>
          ))}
        </View>
      </View>
    );
  }

  const handleConnectMain = async () => {
    const apiKey = process.env.EXPO_PUBLIC_GETLATE_API_KEY;
    if (!apiKey) {
      alert("Please configure your GetLate API key in .env");
      return;
    }

    try {
      const redirectUri = AuthSession.makeRedirectUri({
        scheme: 'electracast',
        path: 'UserInformation'
      });

      // Open the general GetLate connector if possible, or just use a default platform as entry
      const connectUrl = `https://getlate.dev/api/v1/connect?api_key=${apiKey}&redirect_url=${encodeURIComponent(redirectUri)}&profileId=${profileId || ''}`;
      console.log("Opening main connector URL:", connectUrl);
      await Linking.openURL(connectUrl);
    } catch (err) {
      console.error("Main connection error:", err);
    }
  };

  const handleConnectPlatform = async (platformId: string) => {
    const apiKey = process.env.EXPO_PUBLIC_GETLATE_API_KEY;
    if (!apiKey) {
      alert("Please configure your GetLate API key in .env");
      return;
    }

    setProcessingId(platformId);
    try {
      const token = await AsyncStorage.getItem("token");
      if (!token) return;

      const redirectUri = AuthSession.makeRedirectUri({
        scheme: 'electracast',
        path: 'UserInformation'
      });

      let currentProfileId = profileId;

      // If profileId is still null, fetch it from backend
      if (!currentProfileId) {
        console.log("Profile ID missing in state, fetching from backend...");
        const profileRes = await axios.get(
          `${API_BASE_URL}/api/podcaster/getlate-profile`,
          { headers: { Authorization: `Bearer ${token}` } }
        );

        if (profileRes.data.success) {
          currentProfileId = profileRes.data.data.profileId;
          setProfileId(currentProfileId);
        } else {
          Toast.show({
            type: 'error',
            text1: 'Error',
            text2: 'Could not find or create a GetLate profile. Please refresh and try again.'
          });
          setProcessingId(null);
          return;
        }
      }

      // console.log(`Initiating connection for ${platformId} with Profile: ${currentProfileId}`);

      const response = await axios.get(
        `https://getlate.dev/api/v1/connect/${platformId}`,
        {
          params: {
            redirect_url: redirectUri,
            profileId: currentProfileId
          },
          headers: {
            Authorization: `Bearer ${apiKey}`
          },
          maxRedirects: 0,
          validateStatus: (status) => status >= 200 && status < 400,
        }
      );

      // The URL might be in response.data.url, response.data.authUrl or in the Location header
      const connectUrl = response.data.url || response.data.authUrl || response.headers.location;

      if (connectUrl) {
        // console.log("Opening connection URL:", connectUrl);
        await Linking.openURL(connectUrl);
      } else {
        // If we still don't have a URL, and it's not a redirect, maybe it's the direct link we need
        // but without headless=true so GetLate handles the redirect.
        const directUrl = `https://getlate.dev/api/v1/connect/${platformId}?api_key=${apiKey}&redirect_url=${encodeURIComponent(redirectUri)}&profileId=${currentProfileId}`;
        console.log("Fallback to direct URL:", directUrl);
        await Linking.openURL(directUrl);
      }
    } catch (err: any) {
      console.error("Connection error:", err.response?.data || err.message);

      // Secondary Fallback
      try {
        const redirectUri = AuthSession.makeRedirectUri({
          scheme: 'electracast',
          path: 'UserInformation'
        });
        const fallbackUrl = `https://getlate.dev/api/v1/connect/${platformId}?api_key=${apiKey}&redirect_url=${encodeURIComponent(redirectUri)}&profileId=${profileId || 'default'}`;
        console.log("Retrying with fallback URL...");
        await Linking.openURL(fallbackUrl);
      } catch (e) {
        Toast.show({
          type: 'error',
          text1: 'Connection Failed',
          text2: 'Please check your console for details.'
        });
      }
      setProcessingId(null);
    }
  };

  const handleDisconnectPlatform = async (platformId: string) => {
    const token = await AsyncStorage.getItem("token");
    const apiKey = process.env.EXPO_PUBLIC_GETLATE_API_KEY;
    if (!token || !apiKey) return;

    // Find the accountId for this platform from our state
    const accountInfo = connections[platformId.toLowerCase()];
    const accountId = accountInfo?.accountId;

    if (!accountId) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Account information not found. Please refresh and try again.'
      });
      return;
    }

    Alert.alert(
      "Disconnect Account",
      `Are you sure you want to disconnect your ${platformId} account? This will also remove the connection from GetLate.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Disconnect",
          style: "destructive",
          onPress: async () => {
            setProcessingId(platformId);
            try {
              // Use new unified backend endpoint for disconnection
              const response = await axios.post(
                `${API_BASE_URL}/api/podcaster/disconnect-social`,
                {
                  platformId: platformId.toLowerCase(),
                  accountId
                },
                { headers: { Authorization: `Bearer ${token}` } }
              );

              if (response.data.success) {
                Toast.show({
                  type: 'success',
                  text1: 'Success',
                  text2: `${platformId} account disconnected successfully.`
                });
                onRefresh(); // Refresh the connections
              } else {
                Toast.show({
                  type: 'error',
                  text1: 'Error',
                  text2: response.data.message || "Failed to disconnect account."
                });
              }
            } catch (err: any) {
              console.error("Disconnection error:", err.response?.data || err.message);
              Toast.show({
                type: 'error',
                text1: 'Error',
                text2: 'Failed to disconnect account. Please try again.'
              });
            } finally {
              setProcessingId(null);
            }
          }
        }
      ]
    );
  };




  return (
    <View>
      <Text style={styles.sectionTitle}>About User</Text>
      <Text style={{ color: "#ccc", marginBottom: 24 }}>
        Information about the podcaster profile and stats.
      </Text>



      <Text style={[styles.sectionTitle, { fontSize: 12, color: "#888", marginTop: 20, marginBottom: 12 }]}>
        CONNECTION STATUS
      </Text>

      {platforms.map((platform) => {
        const conn = connections[platform.id];
        const isConnected = !!conn;
        return (
          <View key={platform.id} style={styles.socialConnectItem}>
            <View style={[styles.socialIconBoxLarge, { backgroundColor: `${platform.color}22` }]}>
              <Ionicons name={platform.icon as any} size={24} color={platform.color} />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.socialNameLarge}>{platform.name}</Text>
              <Text style={[styles.socialStatus, { color: isConnected ? "#4CAF50" : "#888" }]}>
                {isConnected ? "Connected" : "Not Connected"}
              </Text>
            </View>
            <TouchableOpacity
              style={[
                styles.connectToggleBtn,
                isConnected ? styles.disconnectBtn : styles.connectBtnMain,
              ]}
              onPress={() => isConnected ? handleDisconnectPlatform(platform.id) : handleConnectPlatform(platform.id)}
            >
              {processingId === platform.id ? (
                <ActivityIndicator size="small" color={isConnected ? "#fff" : "#000"} />
              ) : (
                <Text style={[styles.connectToggleText, { color: isConnected ? "#fff" : "#000" }]}>
                  {isConnected ? "Disconnect" : "Connect"}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        );
      })}

      {/* REFRESH STATUS */}
      <TouchableOpacity
        style={{ marginTop: 10, alignSelf: 'center', padding: 8 }}
        onPress={onRefresh}
      >
        <Text style={{ color: '#E6F14A', fontSize: 12, fontWeight: '600' }}>Refresh Status</Text>
      </TouchableOpacity>
    </View>
  );
};





const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 50 },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  headerTitle: { color: "#fff", fontSize: 18, fontWeight: "700" },

  tabs: {
    flexDirection: "row",
    justifyContent: "center",
    marginBottom: 12,
  },
  tab: {
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 20,
    marginHorizontal: 6,
    backgroundColor: "#222",
  },
  activeTab: { backgroundColor: "#E9DF1A" },
  tabText: { color: "#bbb", fontSize: 13 },
  activeTabText: { color: "#000", fontWeight: "700" },

  content: { paddingHorizontal: 20, paddingBottom: 120 },

  sectionTitle: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "700",
    marginBottom: 10,
  },

  alertBox: {
    borderWidth: 1,
    borderColor: "#E9DF1A",
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  alertTitle: { color: "#E9DF1A", fontWeight: "700" },
  alertText: { color: "#fff", marginTop: 4 },

  alertActions: { flexDirection: "row", marginTop: 10 },
  editBtn: {
    backgroundColor: "#E9DF1A",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
    marginRight: 10,
  },
  deleteBtn: {
    backgroundColor: "#fff",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
  },

  episodeRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  episodeText: { color: "#fff", marginLeft: 10 },

  subHeaderTitle: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 16,
  },
  postCard: {
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: 16,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.05)",
  },
  postInfoContainer: {
    flex: 1,
    marginRight: 10,
  },
  postTitle: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 4,
  },
  postPreview: {
    color: "#aaa",
    fontSize: 13,
    marginBottom: 12,
    lineHeight: 18,
  },
  postDateLabel: {
    color: "#888",
    fontSize: 11,
    fontWeight: "600",
  },
  postDateValue: {
    color: "#E9DF1A",
  },
  viewButton: {
    backgroundColor: "#B3AB12", // Olive-yellow button
    paddingVertical: 10,
    paddingHorizontal: 28,
    borderRadius: 20,
  },
  viewButtonText: {
    color: "#000",
    fontWeight: "800",
    fontSize: 14,
  },

  segmentContainer: {
    flexDirection: "row",
    marginBottom: 24,
    paddingHorizontal: 16,
  },

  segmentButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
    marginHorizontal: 4,
  },

  segmentButtonActive: {
    borderColor: "#E9DF1A",
    backgroundColor: "rgba(233, 223, 26, 0.05)",
  },

  segmentText: {
    color: "#aaa",
    fontSize: 13,
    fontWeight: "500",
  },

  segmentTextActive: {
    color: "#E9DF1A",
    fontWeight: "700",
  },

  /* CONNECT CARD STYLES */
  connectCard: {
    borderRadius: 24,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(230, 241, 74, 0.2)",
    marginBottom: 20,
  },
  connectCardGradient: {
    padding: 20,
  },
  connectHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  getLateLogo: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: "rgba(230, 241, 74, 0.1)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  connectTitle: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "800",
  },
  connectSubtitle: {
    color: "#E6F14A",
    fontSize: 12,
    fontWeight: "600",
    opacity: 0.8,
  },
  connectDescription: {
    color: "rgba(255, 255, 255, 0.6)",
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 20,
    fontWeight: "500",
  },
  connectButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#E6F14A",
    paddingVertical: 14,
    borderRadius: 16,
    gap: 8,
  },
  connectButtonText: {
    color: "#000",
    fontSize: 15,
    fontWeight: "800",
  },

  /* REFINED SOCIAL CONNECT STYLES */
  socialConnectItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    padding: 16,
    borderRadius: 20,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.05)",
  },
  socialIconBoxLarge: {
    width: 48,
    height: 48,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  socialNameLarge: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },
  socialStatus: {
    fontSize: 12,
    marginTop: 2,
    fontWeight: "500",
  },
  connectToggleBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    minWidth: 90,
    alignItems: "center",
  },
  connectBtnMain: {
    backgroundColor: "#E6F14A",
  },
  disconnectBtn: {
    backgroundColor: "rgba(255, 255, 255, 0.1)",
  },
  connectToggleText: {
    fontSize: 13,
    fontWeight: "700",
  },
  mainConnectBtnFull: {
    marginBottom: 20,
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#E6F14A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  mainConnectGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    gap: 10,
  },
  mainConnectText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 0.5,
  },

  /* PODCAST CARD STYLES */
  podcastCard: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 16,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  podcastCover: {
    width: 80,
    height: 80,
    borderRadius: 12,
    backgroundColor: '#222',
  },
  podcastInfo: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'center',
  },
  podcastTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 6,
  },
  podcastEpisodes: {
    color: '#aaa',
    fontSize: 13,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  statsDivider: {
    width: 1,
    height: 12,
    backgroundColor: 'rgba(255,255,255,0.1)',
    marginHorizontal: 10,
  },

  /* MODAL STYLES */
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.85)",
    justifyContent: "center",
    padding: 20,
  },
  modalContent: {
    borderRadius: 24,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  modalGradient: {
    padding: 24,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  modalTitle: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "900",
    flex: 1,
    marginRight: 10,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  mediaWrapper: {
    width: "100%",
    height: 200,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: "#222",
    marginBottom: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  modalImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  modalVideo: {
    width: "100%",
    height: "100%",
  },
  modalSectionLabel: {
    color: "#E9DF1A",
    fontSize: 11,
    fontWeight: "800",
    textTransform: "uppercase",
    marginBottom: 8,
    letterSpacing: 1,
  },
  modalDescription: {
    color: "#ccc",
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 20,
  },
  platformRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 20,
  },
  platformBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.06)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
  },
  platformLabel: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
  },
  modalFooter: {
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.05)",
    paddingTop: 16,
  },
  modalDate: {
    color: "#888",
    fontSize: 13,
  },
});

/* ---------------- DETAIL MODAL ---------------- */

const PostDetailModal = ({ visible, post, onClose }: any) => {
  if (!post) return null;

  const lines = post.content?.split('\n') || [];
  const title = lines[0] || "Untitled Post";
  const description = lines.length > 1 ? lines.slice(1).join('\n') : (post.content || "No content");

  // Handle both array and object formats
  let platforms: string[] = [];
  if (post.platforms) {
    if (Array.isArray(post.platforms)) {
      // If it's an array, the platform names might be in the array items
      platforms = post.platforms.map((p: any) => p.platform || p.name || p).filter(Boolean);
    } else if (typeof post.platforms === 'object') {
      // If it's an object, the keys are the platform names
      platforms = Object.keys(post.platforms);
    }
  }

  const date = post.publishedAt
    ? new Date(post.publishedAt).toLocaleString()
    : (post.scheduledFor ? new Date(post.scheduledFor).toLocaleString() : "Recently");

  // Extract media from mediaItems
  let mediaUrl = undefined;
  let mediaType = 'image';

  if (post.mediaItems && post.mediaItems.length > 0) {
    const media = post.mediaItems[0];
    mediaUrl = media.url || media.mediaUrl || media.src || media;
    mediaType = media.type || media.mediaType || 'image';

    // Detect type from URL if not specified
    if (typeof mediaUrl === 'string' && mediaType === 'image') {
      if (mediaUrl.includes('.mp4') || mediaUrl.includes('.mov') || mediaUrl.includes('.avi')) {
        mediaType = 'video';
      } else if (mediaUrl.includes('.mp3') || mediaUrl.includes('.wav') || mediaUrl.includes('.m4a')) {
        mediaType = 'audio';
      }
    }
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <LinearGradient colors={["#1a1a1a", "#0f0f0f"]} style={styles.modalGradient}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{title}</Text>
              <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                <Ionicons name="close" size={20} color="#fff" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {mediaUrl && (
                <View style={styles.mediaWrapper}>
                  {mediaType === 'video' || mediaUrl.includes('.mp4') || mediaUrl.includes('.mov') ? (
                    <Video
                      source={{ uri: mediaUrl }}
                      style={styles.modalVideo}
                      useNativeControls
                      resizeMode={'cover' as any}
                    />
                  ) : mediaType === 'audio' || mediaUrl.includes('.mp3') || mediaUrl.includes('.wav') ? (
                    <View style={{ padding: 20, alignItems: 'center' }}>
                      <Ionicons name="musical-notes" size={64} color="#E6F14A" />
                      <Text style={{ color: '#fff', marginTop: 12, fontSize: 14 }}>Audio File</Text>
                      <Video
                        source={{ uri: mediaUrl }}
                        style={{ width: '100%', height: 60, marginTop: 12 }}
                        useNativeControls
                      />
                    </View>
                  ) : (
                    <Image source={{ uri: mediaUrl }} style={styles.modalImage} />
                  )}
                </View>
              )}

              <Text style={styles.modalSectionLabel}>Content</Text>
              <Text style={styles.modalDescription}>{description}</Text>

              {platforms.length > 0 && (
                <>
                  <Text style={styles.modalSectionLabel}>Shared On</Text>
                  <View style={styles.platformRow}>
                    {platforms.map(p => {
                      const platformName = p.toLowerCase().trim();

                      let iconName = 'globe-outline'; // Better default
                      let iconColor = '#E6F14A';

                      // Check exact matches first
                      if (platformName === 'instagram') {
                        iconName = 'logo-instagram';
                        iconColor = '#E1306C';
                      } else if (platformName === 'facebook') {
                        iconName = 'logo-facebook';
                        iconColor = '#1877F2';
                      } else if (platformName === 'twitter' || platformName === 'x') {
                        iconName = 'logo-twitter';
                        iconColor = '#1DA1F2';
                      } else if (platformName === 'bluesky') {
                        iconName = 'cloud-outline';
                        iconColor = '#0085ff';
                      } else if (platformName === 'linkedin') {
                        iconName = 'logo-linkedin';
                        iconColor = '#0A66C2';
                      } else if (platformName === 'youtube') {
                        iconName = 'logo-youtube';
                        iconColor = '#FF0000';
                      } else if (platformName === 'tiktok') {
                        iconName = 'logo-tiktok';
                        iconColor = '#000000';
                      } else if (platformName === 'snapchat') {
                        iconName = 'logo-snapchat';
                        iconColor = '#FFFC00';
                      } else if (platformName === 'reddit') {
                        iconName = 'logo-reddit';
                        iconColor = '#FF4500';
                      } else if (platformName === 'pinterest') {
                        iconName = 'logo-pinterest';
                        iconColor = '#E60023';
                      }
                      // Then check partial matches
                      else if (platformName.includes('insta')) {
                        iconName = 'logo-instagram';
                        iconColor = '#E1306C';
                      } else if (platformName.includes('face')) {
                        iconName = 'logo-facebook';
                        iconColor = '#1877F2';
                      } else if (platformName.includes('twit')) {
                        iconName = 'logo-twitter';
                        iconColor = '#1DA1F2';
                      } else if (platformName.includes('blue')) {
                        iconName = 'cloud-outline';
                        iconColor = '#0085ff';
                      } else if (platformName.includes('link')) {
                        iconName = 'logo-linkedin';
                        iconColor = '#0A66C2';
                      } else if (platformName.includes('you')) {
                        iconName = 'logo-youtube';
                        iconColor = '#FF0000';
                      } else if (platformName.includes('tik')) {
                        iconName = 'logo-tiktok';
                        iconColor = '#000000';
                      } else if (platformName.includes('snap')) {
                        iconName = 'logo-snapchat';
                        iconColor = '#FFFC00';
                      }

                      return (
                        <TouchableOpacity
                          key={p}
                          style={styles.platformBadge}
                          onPress={() => {
                            // Find link in various possible locations in the post object
                            const results = post.results || post.platforms || [];
                            const platformData = Array.isArray(results) ? results.find((item: any) => {
                              const name = (item.platform || item.name || "").toLowerCase();
                              return name === platformName || platformName.includes(name) || name.includes(platformName);
                            }) : null;

                            const url = platformData?.url || platformData?.permalink || post.url;

                            if (url && typeof url === 'string') {
                              Linking.openURL(url);
                            } else {
                              Toast.show({
                                type: 'info',
                                text1: 'Link Unavailable',
                                text2: `The direct link for ${p} is not available.`
                              });
                            }
                          }}
                        >
                          <Ionicons
                            name={iconName as any}
                            size={20}
                            color={iconColor}
                          />
                          <Text style={styles.platformLabel}>{p}</Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </>
              )}

              <View style={styles.modalFooter}>
                <Text style={styles.modalDate}>
                  {post.status === 'scheduled' ? 'Scheduled for: ' : 'Posted on: '}
                  <Text style={{ color: '#E9DF1A' }}>{date}</Text>
                </Text>
              </View>
            </ScrollView>
          </LinearGradient>
        </View>
      </View>
    </Modal>
  );
};


