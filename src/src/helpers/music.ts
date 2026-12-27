import { parseMusicPlaylist, parseMusicSearch } from "../parsers/music.ts";
import { requestContinuation } from "./continuation.ts";

export async function search(query: string, options: Record<string, unknown> = {}) {
  return parseMusicSearch(await this.innertube.request("search", { query, ...options }, { client: "webRemix" }));
}

export async function continueSearch(continuation: string) {
  return requestContinuation(this.innertube, "search", continuation, parseMusicSearch, { client: "webRemix" });
}

export async function continuePlaylist(continuation: string) {
  return requestContinuation(this.innertube, "browse", continuation, parseMusicPlaylist, { client: "webRemix" });
}

export async function getPlaylist(playlistId: string) {
  const id = playlistId.startsWith("VL") ? playlistId : `VL${playlistId}`;
  return parseMusicPlaylist(await this.innertube.request("browse", { browseId: id }, { client: "webRemix" }));
}
