import type { RawResponse } from "../models.js";
export interface BrowseHelper { get(browseId: string, options?: Record<string, unknown>): Promise<RawResponse>; continuation(token: string): Promise<RawResponse>; }
