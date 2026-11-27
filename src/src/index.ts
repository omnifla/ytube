import clients, { type ClientName, type ClientProfile } from "./clients.ts";
import Innertube, { type InnertubeOptions, type RequestOptions } from "./innertube.ts";
import Session from "./sessions.ts";
import Auth from "./auth.ts";
import initHelpers from "./helpers/index.ts";

export default class YouTube {
  static clients = clients;
  innertube: Innertube;
  session: Session;
  auth: Auth;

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

  async request<T = any>(endpoint: string, payload: Record<string, unknown> = {}): Promise<T> {
    return this.innertube.request<T>(endpoint, payload);
  }
}

initHelpers(YouTube.prototype);

export { Innertube, Session, Auth, clients };
export { default as YouTubeOAuth, YOUTUBE_READONLY_SCOPE } from "./youtube-oauth.ts";
export type { OAuthTokens, OAuthTokenStore, YouTubeOAuthOptions, AuthorizationRequest } from "./youtube-oauth.ts";
export type { ClientName, ClientProfile, InnertubeOptions, RequestOptions };
export { sapisidHash } from "./auth.ts";
export { InnertubeError } from "./innertube.ts";
