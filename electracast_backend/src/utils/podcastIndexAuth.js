const crypto = require("crypto");

function getPodcastIndexHeaders() {
  const apiKey = process.env.PODCAST_INDEX_KEY;
  const apiSecret = process.env.PODCAST_INDEX_SECRET;
  const authDate = Math.floor(Date.now() / 1000);

  const authString = apiKey + apiSecret + authDate;
  const authHash = crypto.createHash("sha1").update(authString).digest("hex");

  return {
    "X-Auth-Key": apiKey,
    "X-Auth-Date": authDate,
    Authorization: authHash,
    "User-Agent": "ElectraConnect/1.0",
  };
}

module.exports = getPodcastIndexHeaders;
