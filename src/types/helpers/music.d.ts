import type { MusicPlaylist, MusicResponse } from "../models.js";
export interface MusicHelper { search(query: string, options?: Record<string, unknown>): Promise<MusicResponse>; continueSearch(continuation: string): Promise<MusicResponse>; getPlaylist(playlistId: string): Promise<MusicPlaylist>; continuePlaylist(continuation: string): Promise<MusicResponse>; }
