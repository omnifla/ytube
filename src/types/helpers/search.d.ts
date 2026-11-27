import type { SearchResponse } from "../models.js";
export interface SearchHelper {
  all(query: string, options?: Record<string, unknown>): Promise<SearchResponse>;
  videos(query: string, options?: Record<string, unknown>): Promise<SearchResponse>;
  channels(query: string, options?: Record<string, unknown>): Promise<SearchResponse>;
  playlists(query: string, options?: Record<string, unknown>): Promise<SearchResponse>;
  continueSearch(continuation: string): Promise<SearchResponse>;
}
