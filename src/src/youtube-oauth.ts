import { createHash, randomBytes } from "node:crypto";

const AUTHORIZATION_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";
const REVOCATION_ENDPOINT = "https://oauth2.googleapis.com/revoke";
export const YOUTUBE_READONLY_SCOPE = "https://www.googleapis.com/auth/youtube.readonly";

export interface OAuthTokens {
  accessToken: string;
  refreshToken?: string;
  expiresAt: number;
  tokenType: "Bearer";
  scope?: string;
}

/** Supply an OS keychain or encrypted vault adapter. This package has no plaintext default. */
export interface OAuthTokenStore {
  load(): Promise<OAuthTokens | undefined>;
  save(tokens: OAuthTokens): Promise<void>;
  clear(): Promise<void>;
}

export interface YouTubeOAuthOptions {
  clientId: string;
  redirectUri: string;
  scopes?: string[];
  fetch?: typeof fetch;
  tokenStore: OAuthTokenStore;
}

export interface AuthorizationRequest { url: string; state: string; codeVerifier: string; }

function randomUrlSafe(bytes = 32): string { return randomBytes(bytes).toString("base64url"); }
function validTokenResponse(value: any): value is { access_token: string; expires_in: number; token_type: string; refresh_token?: string; scope?: string } {
  return value && typeof value.access_token === "string" && Number.isFinite(value.expires_in) &&
    value.expires_in > 0 && typeof value.token_type === "string" && value.token_type.toLowerCase() === "bearer";
}

/** OAuth for the official YouTube Data API. Never use these tokens with InnerTube. */
export class YouTubeOAuth {
  private readonly fetcher: typeof fetch;
  private readonly scopes: string[];
  private tokens?: OAuthTokens;
  private pending?: { state: string; verifier: string };

  constructor(private readonly options: YouTubeOAuthOptions) {
    if (!options.clientId?.trim() || !options.redirectUri?.trim() || !options.tokenStore) {
      throw new TypeError("clientId, redirectUri, and a secure tokenStore are required");
    }
    this.fetcher = options.fetch ?? fetch;
    this.scopes = [...new Set(options.scopes?.length ? options.scopes : [YOUTUBE_READONLY_SCOPE])];
  }

  /** Restore saved credentials from the caller's secure store. */
  async restore(): Promise<boolean> {
    const stored = await this.options.tokenStore.load();
    this.tokens = stored && isOAuthTokens(stored) ? { ...stored } : undefined;
    return Boolean(this.tokens);
  }

  get authenticated(): boolean { return Boolean(this.tokens?.refreshToken || (this.tokens && this.tokens.expiresAt > Date.now())); }

  beginAuthorization(): AuthorizationRequest {
    const state = randomUrlSafe();
    const codeVerifier = randomUrlSafe(48);
    this.pending = { state, verifier: codeVerifier };
    const url = new URL(AUTHORIZATION_ENDPOINT);
    url.search = new URLSearchParams({
      client_id: this.options.clientId,
      redirect_uri: this.options.redirectUri,
      response_type: "code",
      scope: this.scopes.join(" "),
      state,
      code_challenge: createHash("sha256").update(codeVerifier).digest("base64url"),
      code_challenge_method: "S256",
      access_type: "offline",
      include_granted_scopes: "true"
    }).toString();
    return { url: url.toString(), state, codeVerifier };
  }

  async completeAuthorization(code: string, returnedState: string): Promise<void> {
    const pending = this.pending;
    this.pending = undefined;
    if (!pending || !code || !returnedState || returnedState !== pending.state) throw new Error("OAuth state validation failed");
    if (!this.tokens) await this.restore();
    const result = await this.postToken({
      code, client_id: this.options.clientId, redirect_uri: this.options.redirectUri,
      grant_type: "authorization_code", code_verifier: pending.verifier
    });
    await this.acceptTokens(result);
  }

  /** Returns an unexpired bearer token, refreshing shortly before expiry. */
  async getAccessToken(): Promise<string> {
    if (!this.tokens) await this.restore();
    if (!this.tokens) throw new Error("Not signed in with Google OAuth");
    if (this.tokens.expiresAt <= Date.now() + 60_000) {
      if (!this.tokens.refreshToken) { this.tokens = undefined; await this.options.tokenStore.clear(); throw new Error("OAuth access token expired; sign in again"); }
      const previous = this.tokens;
      const refreshToken = previous.refreshToken!;
      try {
        const result = await this.postToken({ client_id: this.options.clientId, refresh_token: refreshToken, grant_type: "refresh_token" });
        await this.acceptTokens({ ...result, refresh_token: result.refresh_token ?? refreshToken });
      } catch (error) {
        if ((error as OAuthHttpError).status === 400 || (error as OAuthHttpError).status === 401) {
          this.tokens = undefined; await this.options.tokenStore.clear();
        }
        throw error;
      }
    }
    return this.tokens!.accessToken;
  }

  /** Revoke the refresh token at Google, then clear local credentials even if revocation fails. */
  async logout(): Promise<void> {
    const token = this.tokens?.refreshToken ?? this.tokens?.accessToken;
    this.tokens = undefined;
    this.pending = undefined;
    try {
      if (token) {
        const response = await this.fetcher(`${REVOCATION_ENDPOINT}?${new URLSearchParams({ token })}`, { method: "POST", headers: { "content-length": "0" } });
        if (!response.ok) throw new OAuthHttpError("Google OAuth revocation failed", response.status);
      }
    } finally { await this.options.tokenStore.clear(); }
  }

  private async postToken(fields: Record<string, string>): Promise<any> {
    const response = await this.fetcher(TOKEN_ENDPOINT, {
      method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(fields)
    });
    if (!response.ok) throw new OAuthHttpError("Google OAuth token request failed", response.status);
    let data: any;
    try { data = await response.json(); } catch { throw new Error("Google OAuth returned an invalid token response"); }
    if (!validTokenResponse(data)) throw new Error("Google OAuth returned an invalid token response");
    return data;
  }

  private async acceptTokens(data: any): Promise<void> {
    const tokens: OAuthTokens = {
      accessToken: data.access_token,
      ...(data.refresh_token ? { refreshToken: data.refresh_token } : this.tokens?.refreshToken ? { refreshToken: this.tokens.refreshToken } : {}),
      expiresAt: Date.now() + data.expires_in * 1000,
      tokenType: "Bearer",
      ...(typeof data.scope === "string" ? { scope: data.scope } : {})
    };
    this.tokens = tokens;
    await this.options.tokenStore.save({ ...tokens });
  }
}

class OAuthHttpError extends Error { constructor(message: string, readonly status: number) { super(message); } }
function isOAuthTokens(value: any): value is OAuthTokens {
  return value && typeof value.accessToken === "string" && Number.isFinite(value.expiresAt) && value.tokenType === "Bearer" &&
    (value.refreshToken === undefined || typeof value.refreshToken === "string");
}

export default YouTubeOAuth;
