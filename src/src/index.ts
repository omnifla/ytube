import clients, { type ClientName, type ClientProfile } from "./clients.ts";
import Innertube, { type InnertubeOptions, type RequestOptions } from "./innertube.ts";
import Session from "./sessions.ts";
import type { SessionData } from "./sessions.ts";
import Auth from "./auth.ts";
import initHelpers from "./helpers/index.ts";
import type { AccountHelper } from "../types/helpers/account.d.ts";
import type { BrowseHelper } from "../types/helpers/browse.d.ts";
import type { ChannelsHelper } from "../types/helpers/channels.d.ts";
import type { CommentsHelper } from "../types/helpers/comments.d.ts";
import type { LiveHelper } from "../types/helpers/live.d.ts";
import type { MusicHelper } from "../types/helpers/music.d.ts";
import type { NotificationsHelper } from "../types/helpers/notifications.d.ts";
import type { PlaylistsHelper } from "../types/helpers/playlists.d.ts";
import type { SearchHelper } from "../types/helpers/search.d.ts";
import type { StudioHelper } from "../types/helpers/studio.d.ts";
import type { SubscriptionsHelper } from "../types/helpers/subscriptions.d.ts";
import type { VideosHelper } from "../types/helpers/videos.d.ts";

export default class YouTube {
  static clients = clients;
  innertube: Innertube;
  session: Session;
  auth: Auth;
  declare account: AccountHelper;
  declare browse: BrowseHelper;
  declare channels: ChannelsHelper;
  declare comments: CommentsHelper;
  declare live: LiveHelper;
  declare music: MusicHelper;
  declare notifications: NotificationsHelper;
  declare playlists: PlaylistsHelper;
  declare search: SearchHelper;
  declare studio: StudioHelper;
  declare subscriptions: SubscriptionsHelper;
  declare videos: VideosHelper;

  constructor(options: InnertubeOptions = {}) {
    this.innertube = new Innertube(options);
    this.session = new Session(this.innertube);
    this.auth = new Auth(this.session);
  }

  login(cookie: string): this {
    this.auth.login(cookie);
    return this;
  }

  logout(): this {
    this.auth.logout();
    return this;
  }

  use(client: ClientName | ClientProfile): this {
    this.innertube.use(client);
    return this;
  }

  async bootstrap(): Promise<this> {
    await this.innertube.refresh();
    return this;
  }

  async request<T = unknown>(endpoint: string, payload: Record<string, unknown> = {}): Promise<T> {
    return this.innertube.request<T>(endpoint, payload);
  }
}

initHelpers(YouTube.prototype);

export { Innertube, Session, Auth, clients };
export { default as YouTubeOAuth, YOUTUBE_READONLY_SCOPE } from "./youtube-oauth.ts";
export type { OAuthTokens, OAuthTokenStore, YouTubeOAuthOptions, AuthorizationRequest } from "./youtube-oauth.ts";
export type { ClientName, ClientProfile, InnertubeOptions, RequestOptions };
export type { SessionData };
export { sapisidHash } from "./auth.ts";
export { InnertubeError } from "./innertube.ts";
