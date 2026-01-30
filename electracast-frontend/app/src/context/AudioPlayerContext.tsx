import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { Audio, AVPlaybackStatus } from "expo-av";
import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { API_BASE_URL } from "../config/api";

type Track = {
    title: string;
    image: string;
    audio: string;
    duration?: number;
    podcastName?: string;
    podcastId?: number;
    id?: number;
};

type AudioContextType = {
    currentTrack: Track | null;
    isPlaying: boolean;
    position: number;
    duration: number;
    likedPodcastIds: number[];
    likedEpisodeIds: number[];
    bookmarkedEpisodeIds: number[];
    playNext: () => void;
    playPrevious: () => void;
    playTrack: (track: Track, queue?: Track[]) => Promise<void>;
    togglePlay: () => Promise<void>;
    stop: () => Promise<void>;
    toggleLike: (podcastId: number) => Promise<void>;
    toggleEpisodeLike: (episodeId: number) => Promise<void>;
    toggleBookmark: (episodeId: number) => Promise<void>;
    refreshLikes: () => Promise<void>;
    likesVersion: number;
    seekTo: (seconds: number) => Promise<void>;
};


const AudioContext = createContext<AudioContextType>(null as any);
export const useAudioPlayer = () => useContext(AudioContext);

export const AudioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const soundRef = useRef<Audio.Sound | null>(null);

    const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [position, setPosition] = useState(0);
    const [duration, setDuration] = useState(1);
    const [queue, setQueue] = useState<Track[]>([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [likedPodcastIds, setLikedPodcastIds] = useState<number[]>([]);
    const [likedEpisodeIds, setLikedEpisodeIds] = useState<number[]>([]);
    const [bookmarkedEpisodeIds, setBookmarkedEpisodeIds] = useState<number[]>([]);
    const [likesVersion, setLikesVersion] = useState(0);

    // Refs to access current values in callbacks (avoiding stale closures)
    const queueRef = useRef<Track[]>([]);
    const currentIndexRef = useRef(0);

    // Keep refs in sync with state
    useEffect(() => {
        queueRef.current = queue;
    }, [queue]);

    useEffect(() => {
        currentIndexRef.current = currentIndex;
    }, [currentIndex]);

    // Lock to prevent multiple simultaneous track loads
    const isLoadingRef = useRef(false);

    /* 🔑 Enable background audio */
    useEffect(() => {
        Audio.setAudioModeAsync({
            allowsRecordingIOS: false,
            staysActiveInBackground: true,
            playsInSilentModeIOS: true,
            shouldDuckAndroid: true,
        });
        refreshLikes();
    }, []);

    const refreshLikes = async () => {
        try {
            const token = await AsyncStorage.getItem("token");
            if (!token) return;

            const res = await axios.get(`${API_BASE_URL}/api/likes/my-likes`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            console.log("Fetched liked podcasts:", res.data);

            const rawData = Array.isArray(res.data)
                ? res.data
                : (Array.isArray(res.data?.data) ? res.data.data : []);

            const ids = rawData.map((item: any) =>
                typeof item === 'number' ? item : (item.podcastId || item.id)
            );
            setLikedPodcastIds(ids);

            // Fetch Library (Episodes & Bookmarks)
            const libRes = await axios.get(`${API_BASE_URL}/api/library`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (libRes.data.success) {
                setLikedEpisodeIds(libRes.data.data.likedEpisodes.map((e: any) => e.id));
                setBookmarkedEpisodeIds(libRes.data.data.bookmarks.map((e: any) => e.id));
            }

        } catch (err: any) {
            if (err.response?.status === 401) {
                console.warn("Unauthorized: Clearing stale token.");
                await AsyncStorage.removeItem("token");
                await AsyncStorage.removeItem("user");
            }
            console.error("Failed to refresh likes", err);
        }
    };

    const toggleLike = async (podcastId: number) => {
        if (!podcastId) {
            console.warn("toggleLike called without a valid podcastId");
            return;
        }

        try {
            console.log("Toggling like for:", podcastId);
            // Optimistic update
            setLikedPodcastIds(prev =>
                prev.includes(podcastId)
                    ? prev.filter(id => id !== podcastId)
                    : [...prev, podcastId]
            );
            setLikesVersion(v => v + 1);

            const token = await AsyncStorage.getItem("token");
            await axios.post(`${API_BASE_URL}/api/likes/toggle`, { podcastId }, {
                headers: { Authorization: `Bearer ${token}` }
            });
        } catch (err) {
            console.error("Toggle like failed", err);
            // Rollback on error
            refreshLikes();
        }
    };

    const toggleEpisodeLike = async (episodeId: number) => {
        if (!episodeId) return;
        try {
            setLikedEpisodeIds(prev =>
                prev.includes(episodeId) ? prev.filter(id => id !== episodeId) : [...prev, episodeId]
            );
            const token = await AsyncStorage.getItem("token");

            // Send current track metadata if it matches the episode being liked
            const metadata = currentTrack && (currentTrack.id === episodeId) ? {
                id: currentTrack.id,
                title: currentTrack.title,
                audioUrl: currentTrack.audio,
                duration: currentTrack.duration,
                description: currentTrack.podcastName
            } : null;

            await axios.post(`${API_BASE_URL}/api/library/toggle-like`, { episodeId, metadata }, {
                headers: { Authorization: `Bearer ${token}` }
            });
        } catch (err) {
            console.error("Toggle episode like failed", err);
            refreshLikes();
        }
    };

    const toggleBookmark = async (episodeId: number) => {
        if (!episodeId) return;
        try {
            setBookmarkedEpisodeIds(prev =>
                prev.includes(episodeId) ? prev.filter(id => id !== episodeId) : [...prev, episodeId]
            );
            const token = await AsyncStorage.getItem("token");

            // Send current track metadata if it matches the episode being bookmarked
            const metadata = currentTrack && (currentTrack.id === episodeId) ? {
                id: currentTrack.id,
                title: currentTrack.title,
                audioUrl: currentTrack.audio,
                duration: currentTrack.duration,
                description: currentTrack.podcastName
            } : null;

            await axios.post(`${API_BASE_URL}/api/library/toggle-bookmark`, { episodeId, metadata }, {
                headers: { Authorization: `Bearer ${token}` }
            });
        } catch (err) {
            console.error("Toggle bookmark failed", err);
            refreshLikes();
        }
    };

    const onPlaybackStatusUpdate = (status: AVPlaybackStatus) => {
        if (!status.isLoaded) return;

        setPosition(status.positionMillis / 1000);
        setDuration(status.durationMillis ? status.durationMillis / 1000 : 1);
        setIsPlaying(status.isPlaying);

        if (status.didJustFinish) {
            playNext();
        }
    };

    const playTrack = async (track: Track, trackQueue: Track[] = []) => {
        if (!track.audio || track.audio.trim() === "") {
            console.warn("Invalid audio URL:", track);
            return;
        }

        // Prevent multiple simultaneous loads
        if (isLoadingRef.current) {
            return;
        }
        isLoadingRef.current = true;

        try {
            if (trackQueue.length > 0) {
                const validQueue = trackQueue.filter(
                    t => t.audio && t.audio.trim() !== ""
                );
                setQueue(validQueue);

                const index = validQueue.findIndex(t => t.audio === track.audio);
                setCurrentIndex(index >= 0 ? index : 0);
            }

            setCurrentTrack(track);
            setIsPlaying(true);
            setPosition(0);
            setDuration(1);

            // Unload previous sound completely
            if (soundRef.current) {
                try {
                    await soundRef.current.stopAsync();
                    await soundRef.current.unloadAsync();
                } catch (e) {
                    // Ignore errors during cleanup
                }
                soundRef.current = null;
            }

            const sound = new Audio.Sound();
            soundRef.current = sound;

            await sound.loadAsync(
                { uri: track.audio },
                { shouldPlay: true, progressUpdateIntervalMillis: 250 }
            );

            sound.setOnPlaybackStatusUpdate(onPlaybackStatusUpdate);
        } catch (error) {
            console.error("Error playing track:", error);
        } finally {
            isLoadingRef.current = false;
        }
    };

    const togglePlay = async () => {
        if (!soundRef.current) return;

        isPlaying
            ? await soundRef.current.pauseAsync()
            : await soundRef.current.playAsync();
    };

    const playNext = () => {
        const q = queueRef.current;
        const idx = currentIndexRef.current;

        if (q.length === 0) return;

        // If there's a next track, play it
        if (idx < q.length - 1) {
            const nextIndex = idx + 1;
            setCurrentIndex(nextIndex);
            playTrack(q[nextIndex], q);
        } else {
            // Loop back to the first track when queue ends
            setCurrentIndex(0);
            playTrack(q[0], q);
        }
    };

    const playPrevious = () => {
        const q = queueRef.current;
        const idx = currentIndexRef.current;

        if (idx > 0) {
            const prevIndex = idx - 1;
            setCurrentIndex(prevIndex);
            playTrack(q[prevIndex], q);
        }
    };


    const stop = async () => {
        if (soundRef.current) {
            try {
                await soundRef.current.stopAsync();
                await soundRef.current.unloadAsync();
            } catch (e) {
                console.warn("Failed to stop audio:", e);
            }
            soundRef.current = null;
        }

        setIsPlaying(false);
        setCurrentTrack(null);
        setPosition(0);
        setDuration(1);
        setQueue([]);
        setCurrentIndex(0);
    };

    const seekTo = async (seconds: number) => {
        if (!soundRef.current) return;
        try {
            await soundRef.current.setPositionAsync(seconds * 1000);
        } catch (e) {
            console.warn("Failed to seek:", e);
        }
    };


    return (
        <AudioContext.Provider
            value={{
                currentTrack,
                isPlaying,
                position,
                duration,
                likedPodcastIds,
                playTrack,
                togglePlay,
                playNext,
                playPrevious,
                stop,
                toggleLike,
                toggleEpisodeLike,
                toggleBookmark,
                refreshLikes,
                likesVersion,
                likedEpisodeIds,
                bookmarkedEpisodeIds,
                seekTo,
            }}
        >
            {children}
        </AudioContext.Provider>
    );
};
