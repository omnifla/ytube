import type { RawResponse, Video } from "../models.js";
import type { ClientName, ClientProfile } from "../index.js";
export interface VideosHelper { get(videoId: string, options?: Record<string, unknown>): Promise<Video>; getRaw(videoId: string, options?: Record<string, unknown>): Promise<RawResponse>; getByClient(videoId: string, clients: (ClientName | ClientProfile)[], options?: Record<string, unknown>): Promise<Record<string, any>>; next(videoId: string, options?: Record<string, unknown>): Promise<RawResponse>; }
