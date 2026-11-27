export interface Thumbnail { url: string; width?: number; height?: number; }
export interface Video { id?: string; title?: string; description?: string; channelId?: string; author?: string; lengthSeconds?: number; viewCount?: number; isLive?: boolean; thumbnails: Thumbnail[]; raw: unknown; }
export interface Channel { id?: string; title?: string; description?: string; vanityUrl?: string; raw: unknown; }
export interface SearchResult { type: "video" | "channel" | "playlist" | "unknown"; id?: string; title?: string; url?: string; thumbnails?: Thumbnail[]; raw: unknown; }
export interface SearchResponse { items: SearchResult[]; continuation: string | null; raw: unknown; }
export interface Comment { id?: string; text?: string; author?: string; authorChannelId?: string; publishedTime?: string; likes?: string; replyCount?: string; isReply: boolean; repliesContinuation: string | null; raw: unknown; }
export interface CommentsResponse { items: Comment[]; continuation: string | null; total?: string; raw: unknown; }
export interface MusicItem { id?: string; title?: string; artists: string[]; album?: string; duration?: string; thumbnails: Thumbnail[]; type: string; raw: unknown; }
export interface MusicResponse { items: MusicItem[]; continuation: string | null; raw: unknown; }
export interface MusicPlaylist extends MusicResponse { id?: string; title?: string; author?: string; }
