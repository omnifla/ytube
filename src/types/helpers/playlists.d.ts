import type { RawResponse } from "../models.js";
export interface PlaylistsHelper { get(playlistId: string): Promise<RawResponse>; continuation(token: string): Promise<RawResponse>; }
