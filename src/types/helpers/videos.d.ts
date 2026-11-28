import type { RawResponse, Video } from "../models.js";
export interface VideosHelper { get(videoId: string, options?: Record<string, unknown>): Promise<Video>; getRaw(videoId: string, options?: Record<string, unknown>): Promise<RawResponse>; next(videoId: string, options?: Record<string, unknown>): Promise<RawResponse>; }
