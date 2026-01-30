const crypto = require("crypto");

const API_KEY = process.env.PODCAST_API_KEY;
const API_SECRET = process.env.PODCAST_API_SECRET;
const BASE_URL = "https://api.podcastindex.org/api/1.0";

if (!API_KEY || !API_SECRET) {
  throw new Error("❌ Podcast API keys not loaded. Check .env location.");
}

const getAuthHeaders = () => {
  const now = Math.floor(Date.now() / 1000).toString();

  const hash = crypto
    .createHash("sha1")
    .update(`${API_KEY}${API_SECRET}${now}`)
    .digest("hex");

  return {
    "X-Auth-Date": now,
    "X-Auth-Key": API_KEY,
    Authorization: hash,
    "User-Agent": "ElectraCast/1.0 (9922008108@klu.ac.in)",
  };
};


module.exports = { BASE_URL, getAuthHeaders };
