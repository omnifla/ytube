import { parseVideo } from "../parsers/video.ts";
export async function get(videoId: string, options: Record<string, unknown> = {}) {
  if (!videoId) throw new TypeError("videoId is required");
  const raw = await this.innertube.request("player", { videoId, ...options });
  return parseVideo(raw);
}
export async function getRaw(videoId: string, options: Record<string, unknown> = {}) {
  if (!videoId) throw new TypeError("videoId is required");
  return this.innertube.request("player", { videoId, ...options });
}
export async function next(videoId: string, options: Record<string, unknown> = {}) {
  return this.innertube.request("next", { videoId, ...options });
}
