import { parseComments } from "../parsers/comments.ts";
import { requestContinuation } from "./continuation.ts";

export async function get(videoId: string, options: Record<string, unknown> = {}) {
  if (!videoId) throw new TypeError("videoId is required");
  const next = await this.innertube.request("next", { videoId, ...options });
  return parseComments(next);
}
export async function getRaw(videoId: string, options: Record<string, unknown> = {}) {
  if (!videoId) throw new TypeError("videoId is required");
  const next = await this.innertube.request("next", { videoId, ...options });
  const token = findCommentsToken(next);
  return token ? this.innertube.request("next", { continuation: token }) : next;
}
export async function continuation(token: string) {
  return requestContinuation(this.innertube, "next", token, parseComments);
}
function findCommentsToken(node: any): string | null {
  if (!node || typeof node !== "object") return null;
  if (node.itemSectionRenderer?.sectionIdentifier === "comment-item-section") {
    return node.itemSectionRenderer.contents?.[0]?.continuationItemRenderer?.continuationEndpoint?.continuationCommand?.token ?? null;
  }
  for (const child of Object.values(node)) {
    const found = findCommentsToken(child);
    if (found) return found;
  }
  return null;
}
