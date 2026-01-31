const axios = require("axios");
const { BASE_URL, getAuthHeaders } = require("../config/podcastIndex");

/* ---------------- HELPER ---------------- */

const fetchAPI = async (url) => {
  const response = await axios.get(url, {
    headers: getAuthHeaders(),
  });
  return response.data;
};

/* ---------------- TRENDING PODCASTS ---------------- */
/* Returns podcasts WITH latest episode audio */

exports.getTrendingPodcasts = async () => {
  try {
    const data = await fetchAPI(`${BASE_URL}/podcasts/trending?max=20`);

    return Promise.all(
      data.feeds.map(async (feed) => {
        const episodeData = await fetchAPI(
          `${BASE_URL}/episodes/byfeedid?id=${feed.id}&max=1`
        );

        const latest = episodeData.items?.[0] || null;

        return {
          id: feed.id,
          title: feed.title,
          description: feed.description || "",
          image: feed.image || "",

          // 🎧 latest episode audio
          audio: latest?.enclosureUrl || null,

          // ⏱ duration in seconds
          duration: latest?.duration || 0,

          // 🎙 podcast name
          podcastName: feed.title,
        };
      })
    );
  } catch (error) {
    console.error("Error fetching trending podcasts:", error.message);
    throw error;
  }
};

/* ---------------- PODCASTS BY CATEGORY ---------------- */
/* Returns podcasts from Podcast Index API filtered by category */

exports.getPodcastsByCategory = async (category) => {
  try {
    // Use trending endpoint with category filter
    const data = await fetchAPI(
      `${BASE_URL}/podcasts/trending?max=30&cat=${encodeURIComponent(category)}`
    );

    return Promise.all(
      (data.feeds || []).map(async (feed) => {
        const episodeData = await fetchAPI(
          `${BASE_URL}/episodes/byfeedid?id=${feed.id}&max=1`
        );

        const latest = episodeData.items?.[0] || null;

        return {
          id: feed.id,
          title: feed.title,
          description: feed.description || "",
          image: feed.image || feed.artwork || "",
          audio: latest?.enclosureUrl || null,
          duration: latest?.duration || 0,
          podcastName: feed.title,
          author: feed.author || "",
          feedUrl: feed.url || feed.originalUrl || "",
        };
      })
    );
  } catch (error) {
    console.error("Error fetching podcasts by category:", error.message);
    throw error;
  }
};

/* ---------------- SEARCH PODCASTS ---------------- */

exports.searchPodcasts = async (query) => {
  try {
    const data = await fetchAPI(
      `${BASE_URL}/search/byterm?q=${encodeURIComponent(query)}`
    );

    return Promise.all(
      data.feeds.map(async (feed) => {
        const episodeData = await fetchAPI(
          `${BASE_URL}/episodes/byfeedid?id=${feed.id}&max=1`
        );

        const latest = episodeData.items?.[0] || null;

        return {
          id: feed.id,
          title: feed.title,
          description: feed.description || "",
          image: feed.image || "",
          audio: latest?.enclosureUrl || null,
          duration: latest?.duration || 0,
          podcastName: feed.title,
        };
      })
    );
  } catch (error) {
    console.error("Error searching podcasts:", error.message);
    throw error;
  }
};

/* ---------------- EPISODES BY PODCAST ---------------- */

exports.getEpisodesByPodcast = async (feedId) => {
  try {
    const data = await fetchAPI(`${BASE_URL}/episodes/byfeedid?id=${feedId}`);

    return data.items || [];
  } catch (error) {
    console.error("Error fetching episodes:", error.message);
    throw error;
  }
};
