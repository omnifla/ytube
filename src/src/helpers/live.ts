export async function chat(videoId: string, options: Record<string, unknown> = {}) {
  const data = await this.innertube.request("live_chat/get_live_chat", { videoId, ...options });
  return data;
}
export async function chatContinuation(continuation: string) {
  return requestContinuation(this.innertube, "live_chat/get_live_chat", continuation);
}
import { requestContinuation } from "./continuation.ts";
