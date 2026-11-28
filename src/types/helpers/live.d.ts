import type { RawResponse } from "../models.js";
export interface LiveHelper { chat(videoId: string, options?: Record<string, unknown>): Promise<RawResponse>; chatContinuation(token: string): Promise<RawResponse>; }
