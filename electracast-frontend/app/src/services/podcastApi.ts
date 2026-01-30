import { API_BASE_URL } from "../config/api";

export const fetchTrendingPodcasts = async () => {
  const res = await fetch(`${API_BASE_URL}/api/podcasts/trending`);
  if (!res.ok) throw new Error("Failed to load trending podcasts");
  return res.json();
};

export const searchPodcasts = async (q: string) => {
  const res = await fetch(`${API_BASE_URL}/api/podcasts/search?q=${q}`);
  if (!res.ok) throw new Error("Search failed");
  return res.json();
};
