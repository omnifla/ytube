import { parseSearch } from "../parsers/search.ts";
import { requestContinuation } from "./continuation.ts";

export async function all(query: string, options: Record<string, unknown> = {}) {
  const raw = await this.innertube.request("search", { query, ...options });
  return parseSearch(raw);
}
export async function videos(query: string, options: Record<string, unknown> = {}) {
  const raw = await this.innertube.request("search", { query, ...options, params: options.params ?? "EgIQAQ%3D%3D" });
  const parsed = parseSearch(raw);
  return { ...parsed, items: parsed.items.filter((item) => item.type === "video") };
}
export async function channels(query: string, options: Record<string, unknown> = {}) {
  const raw = await this.innertube.request("search", { query, ...options, params: options.params ?? "EgIQAg%3D%3D" });
  const parsed = parseSearch(raw);
  return { ...parsed, items: parsed.items.filter((item) => item.type === "channel") };
}
export async function playlists(query: string, options: Record<string, unknown> = {}) {
  const raw = await this.innertube.request("search", { query, ...options, params: options.params ?? "EgIQAw%3D%3D" });
  const parsed = parseSearch(raw);
  return { ...parsed, items: parsed.items.filter((item) => item.type === "playlist") };
}
export async function continueSearch(continuation: string) {
  return requestContinuation(this.innertube, "search", continuation, parseSearch);
}
