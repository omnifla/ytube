export type RawResponse = Record<string, unknown>;
export interface Thumbnail { url: string; width?: number; height?: number; }
export interface VideoStream { itag?: number; url?: string; mimeType?: string; bitrate?: number; width?: number; height?: number; fps?: number; quality?: string; qualityLabel?: string; audioQuality?: string; contentLength?: string; approxDurationMs?: string; delivery: "direct" | "ciphered" | "unavailable"; requiresDeciphering: boolean; requiresPoToken: boolean; }
export interface VideoPlayback { status: string; reason?: string; hasHlsManifest: boolean; hasDashManifest: boolean; unsupported: boolean; unsupportedReason?: string; }
export interface Video { id?: string; title?: string; description?: string; channelId?: string; author?: string; lengthSeconds?: number; viewCount?: number; isLive?: boolean; thumbnails: Thumbnail[]; streams: VideoStream[]; playback: VideoPlayback; publishDate?: string; uploadDate?: string; category?: string; raw: unknown; }
export interface Channel { id?: string; title?: string; description?: string; vanityUrl?: string; tabs: unknown[]; header: unknown; raw: unknown; }
export interface SearchResult { type: "video" | "channel" | "playlist" | "unknown"; id?: string; title?: string; url?: string; thumbnails?: Thumbnail[]; raw: unknown; }
export interface SearchResponse { items: SearchResult[]; continuation: string | null; raw: unknown; }
export interface Comment { id?: string; text?: string; author?: string; authorChannelId?: string; publishedTime?: string; likes?: string; replyCount?: string; isReply: boolean; repliesContinuation: string | null; raw: unknown; }
export interface CommentsResponse { items: Comment[]; continuation: string | null; total?: string; raw: unknown; }
export interface MusicItem { id?: string; title?: string; artists: string[]; album?: string; duration?: string; thumbnails: Thumbnail[]; type: string; raw: unknown; }
export interface MusicResponse { items: MusicItem[]; continuation: string | null; raw: unknown; }
export interface MusicPlaylist extends MusicResponse { id?: string; title?: string; author?: string; }
