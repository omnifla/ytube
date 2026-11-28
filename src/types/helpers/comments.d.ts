import type { CommentsResponse, RawResponse } from "../models.js";
export interface CommentsHelper { get(videoId: string, options?: Record<string, unknown>): Promise<CommentsResponse>; getRaw(videoId: string, options?: Record<string, unknown>): Promise<RawResponse>; continuation(token: string): Promise<CommentsResponse>; }
