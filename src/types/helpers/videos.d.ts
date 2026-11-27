import type { Video } from "../models.js";
export interface VideosHelper { get(videoId: string, options?: Record<string, unknown>): Promise<Video>; getRaw(videoId: string, options?: Record<string, unknown>): Promise<any>; next(videoId: string, options?: Record<string, unknown>): Promise<any>; }
