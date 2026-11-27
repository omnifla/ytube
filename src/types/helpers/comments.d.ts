import type { CommentsResponse } from "../models.js";
export interface CommentsHelper { get(videoId: string, options?: Record<string, unknown>): Promise<CommentsResponse>; getRaw(videoId: string, options?: Record<string, unknown>): Promise<any>; continuation(token: string): Promise<CommentsResponse>; }
