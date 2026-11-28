import type { AccountHelper } from "./helpers/account.js";
import type { BrowseHelper } from "./helpers/browse.js";
import type { ChannelsHelper } from "./helpers/channels.js";
import type { CommentsHelper } from "./helpers/comments.js";
import type { LiveHelper } from "./helpers/live.js";
import type { MusicHelper } from "./helpers/music.js";
import type { NotificationsHelper } from "./helpers/notifications.js";
import type { PlaylistsHelper } from "./helpers/playlists.js";
import type { SearchHelper } from "./helpers/search.js";
import type { StudioHelper } from "./helpers/studio.js";
import type { SubscriptionsHelper } from "./helpers/subscriptions.js";
import type { VideosHelper } from "./helpers/videos.js";
export type { MusicItem, MusicResponse, MusicPlaylist } from "./models.js";
export type ClientName = "web" | "webRemix" | "android" | "ios" | "tv";
export interface ClientProfile { name: string; clientName: string; clientVersion: string; userAgent: string; clientId?: string; apiKey?: string; baseURL?: string; bootstrap?: boolean; clientFields?: Record<string, unknown>; platform?: string; osName?: string; osVersion?: string; deviceMake?: string; deviceModel?: string; hl?: string; gl?: string; }
export interface InnertubeOptions { client?: ClientName | ClientProfile; fetch?: typeof fetch; cookie?: string; apiKey?: string; baseURL?: string; hl?: string; gl?: string; timeout?: number; authUser?: number; }
export interface RequestOptions { query?: Record<string, string>; signal?: AbortSignal; baseURL?: string; client?: ClientName | ClientProfile; }
export interface SearchResult { type: "video" | "channel" | "playlist" | "unknown"; id?: string; title?: string; url?: string; thumbnails?: any[]; raw: any; }
export interface SearchResponse { items: SearchResult[]; continuation: string | null; raw: any; }
export interface VideoStream { itag?: number; url?: string; mimeType?: string; bitrate?: number; width?: number; height?: number; fps?: number; quality?: string; qualityLabel?: string; audioQuality?: string; contentLength?: string; approxDurationMs?: string; delivery: "direct" | "ciphered" | "unavailable"; requiresDeciphering: boolean; requiresPoToken: boolean; }
export interface VideoPlayback { status: string; reason?: string; hasHlsManifest: boolean; hasDashManifest: boolean; unsupported: boolean; unsupportedReason?: string; }
export interface Video { id?: string; title?: string; description?: string; channelId?: string; author?: string; lengthSeconds?: number; viewCount?: number; isLive?: boolean; thumbnails: any[]; streams: VideoStream[]; playback: VideoPlayback; publishDate?: string; uploadDate?: string; category?: string; raw: unknown; }
export declare class InnertubeError extends Error { status: number; endpoint: string; response: unknown; }
export declare class Innertube { constructor(options?: InnertubeOptions); client: ClientProfile; cookie?: string; apiKey?: string; visitorData?: string; authUser: number; readonly context: Record<string, any>; use(client: ClientName | ClientProfile): this; refresh(): Promise<void>; request<T = any>(endpoint: string, payload?: Record<string, unknown>, options?: RequestOptions): Promise<T>; }
export declare class Session { constructor(innertube: Innertube); setCookie(cookie: string): void; clear(): void; readonly authenticated: boolean; export(): { cookie: string; visitorData?: string; clientName: string; clientVersion: string }; }
export declare class Auth { constructor(session: Session); login(cookie: string): void; logout(): void; readonly authenticated: boolean; }
export interface OAuthTokens { accessToken: string; refreshToken?: string; expiresAt: number; tokenType: "Bearer"; scope?: string; }
export interface OAuthTokenStore { load(): Promise<OAuthTokens | undefined>; save(tokens: OAuthTokens): Promise<void>; clear(): Promise<void>; }
export interface YouTubeOAuthOptions { clientId: string; redirectUri: string; scopes?: string[]; fetch?: typeof fetch; tokenStore: OAuthTokenStore; }
export interface AuthorizationRequest { url: string; state: string; codeVerifier: string; }
export declare class YouTubeOAuth { constructor(options: YouTubeOAuthOptions); restore(): Promise<boolean>; readonly authenticated: boolean; beginAuthorization(): AuthorizationRequest; completeAuthorization(code: string, returnedState: string): Promise<void>; getAccessToken(): Promise<string>; logout(): Promise<void>; }
export declare const YOUTUBE_READONLY_SCOPE: string;
export default class YouTube {
  static clients: Record<ClientName, ClientProfile>;
  constructor(options?: InnertubeOptions);
  innertube: Innertube; session: Session; auth: Auth;
  login(cookie: string): this; logout(): this; use(client: ClientName | ClientProfile): this; bootstrap(): Promise<this>; request<T = any>(endpoint: string, payload?: Record<string, unknown>): Promise<T>;
  account: AccountHelper;
  browse: BrowseHelper;
  channels: ChannelsHelper;
  comments: CommentsHelper;
  live: LiveHelper;
  music: MusicHelper;
  notifications: NotificationsHelper;
  playlists: PlaylistsHelper;
  search: SearchHelper;
  studio: StudioHelper;
  subscriptions: SubscriptionsHelper;
  videos: VideosHelper;
}
export declare const clients: Record<ClientName, ClientProfile>;
export { Innertube, Session, Auth, clients };
export { YouTubeOAuth };
export declare function sapisidHash(cookie: string, origin: string, now?: number): string | undefined;
export type { InnertubeOptions, RequestOptions, ClientName, ClientProfile };
