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
import type { Thumbnail } from "./models.js";
export type { Thumbnail, Video, VideoStream, VideoPlayback, Channel, SearchResult, SearchResponse, Comment, CommentsResponse, RawResponse, MusicItem, MusicResponse, MusicPlaylist } from "./models.js";
export type ClientName = "web" | "webRemix" | "android" | "ios" | "tv";
export interface ClientProfile { name: string; clientName: string; clientVersion: string; userAgent: string; clientId?: string; apiKey?: string; baseURL?: string; bootstrap?: boolean; clientFields?: Record<string, unknown>; platform?: string; osName?: string; osVersion?: string; deviceMake?: string; deviceModel?: string; hl?: string; gl?: string; }
export interface InnertubeOptions { client?: ClientName | ClientProfile; fetch?: typeof fetch; cookie?: string; apiKey?: string; baseURL?: string; hl?: string; gl?: string; timeout?: number; authUser?: number; }
export interface RequestOptions { query?: Record<string, string>; signal?: AbortSignal; baseURL?: string; client?: ClientName | ClientProfile; }
export interface SearchResult { type: "video" | "channel" | "playlist" | "unknown"; id?: string; title?: string; url?: string; thumbnails?: Thumbnail[]; raw: unknown; }
export interface SearchResponse { items: SearchResult[]; continuation: string | null; raw: unknown; }
export declare class InnertubeError extends Error { constructor(message: string, status: number, endpoint: string, response?: unknown, options?: ErrorOptions); status: number; endpoint: string; response: unknown; }
export declare class Innertube { constructor(options?: InnertubeOptions); client: ClientProfile; cookie?: string; apiKey?: string; visitorData?: string; authUser: number; readonly context: Record<string, unknown>; use(client: ClientName | ClientProfile): this; refresh(): Promise<void>; request<T = unknown>(endpoint: string, payload?: Record<string, unknown>, options?: RequestOptions): Promise<T>; }
export interface SessionData { cookie: string; visitorData?: string; clientName: string; clientVersion: string; }
export declare class Session { constructor(innertube: Innertube); setCookie(cookie: string): void; clear(): void; readonly authenticated: boolean; export(): SessionData; import(data: SessionData): void; }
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
  login(cookie: string): this; logout(): this; use(client: ClientName | ClientProfile): this; bootstrap(): Promise<this>; request<T = unknown>(endpoint: string, payload?: Record<string, unknown>): Promise<T>;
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
export type { SessionData };
