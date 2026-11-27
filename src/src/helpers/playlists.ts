export async function get(playlistId: string) {
  if (!playlistId) throw new TypeError("playlistId is required");
  return this.innertube.request("browse", { browseId: `VL${playlistId}` });
}
export async function continuation(token: string) { return requestContinuation(this.innertube, "browse", token); }
import { requestContinuation } from "./continuation.ts";
