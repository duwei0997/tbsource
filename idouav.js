const API = "https://api.idouav.com/api/v1";
const ORIGIN = "https://www.idouav.com";
const CATEGORY = "ai-dj";

function json(value) { return JSON.stringify(value); }

function parseBody(response) {
  if (!response || Number(response.code) < 200 || Number(response.code) >= 300) {
    throw new Error("HTTP " + (response && response.code));
  }
  const body = JSON.parse(response.content || "{}");
  if (body.code !== 0) throw new Error(body.message || body.error_code || "API error");
  return body.data || {};
}

function requestHeaders() {
  return { Accept: "application/json", Origin: ORIGIN, Referer: ORIGIN + "/" };
}

function enc(value) { return encodeURIComponent(String(value || "")); }
function dec(value) {
  try { return decodeURIComponent(value); } catch (_) { return value; }
}
function pack(parts) { return parts.map(enc).join("|"); }
function unpack(value, minimum) {
  const parts = String(value || "").split("|");
  if (parts.length < minimum) throw new Error("Invalid idouav id");
  return parts.map(dec);
}

export default {
  init(ext) {
    if (ext && typeof ext === "object") {
      if (ext.api) this.api = String(ext.api).replace(/\/$/, "");
      if (ext.categorySlug) this.categorySlug = String(ext.categorySlug);
    }
    this.api = this.api || API;
    this.categorySlug = this.categorySlug || CATEGORY;
  },

  detail(id) {
    try {
      // detail id: movieId|categorySlug|movieSlug
      const parts = unpack(id, 3);
      const movieId = parts[0];
      const categorySlug = parts[1];
      const movieSlug = parts.slice(2).join("|");
      const data = parseBody(req(
        this.api + "/public/vod/movies/" + enc(categorySlug) + "/" + enc(movieSlug),
        { headers: requestHeaders(), timeout: 15000 }
      ));
      const video = data.video || {};
      const playlists = Array.isArray(data.playlists) ? data.playlists : [];
      const playFrom = [];
      const playUrl = [];
      playlists.forEach((playlist) => {
        const from = String(playlist.from || "");
        const episodes = Array.isArray(playlist.list) ? playlist.list : [];
        if (!from || !episodes.length) return;
        const entries = episodes.map((episode) => {
          const name = String(episode.name || "");
          return name + "$" + pack([movieId, from, name]);
        });
        if (entries.length) {
          playFrom.push(String(playlist.label || from));
          playUrl.push(entries.join("#"));
        }
      });
      return json({ list: [{
        vod_id: pack([movieId, categorySlug, video.slug || movieSlug]),
        vod_name: video.title || "",
        type_name: video.category_name || video.type_name || "",
        vod_pic: video.cover || "",
        vod_remarks: video.remark || video.subtitle || "",
        vod_year: video.year || "",
        vod_area: video.area || "",
        vod_director: video.director || "",
        vod_actor: video.actor || "",
        vod_content: video.content || video.blurb || "",
        vod_play_from: playFrom.join("$$$"),
        vod_play_url: playUrl.join("$$$")
      }] });
    } catch (error) {
      return json({ list: [], error: String(error && error.message || error) });
    }
  },

  async play(flag, id, flags) {
    try {
      const parts = unpack(id, 3);
      const url = this.api + "/app/vod/play-url?movie_id=" + enc(parts[0])
        + "&from=" + enc(parts[1]) + "&name=" + enc(parts.slice(2).join("|"));
      const response = await http(url, { headers: requestHeaders(), timeout: 20000 });
      const data = parseBody(response);
      if (!data.url || !/^https?:\/\//i.test(data.url)) throw new Error("play-url did not return an HTTP URL");
      return json({ parse: 0, jx: 0, url: data.url, format: "application/x-mpegURL" });
    } catch (error) {
      return json({ parse: 0, jx: 0, url: "", error: String(error && error.message || error) });
    }
  }
};
