import { describe, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { YouTubeOAuth, YOUTUBE_READONLY_SCOPE, type OAuthTokenStore, type OAuthTokens } from "../src/youtube-oauth.ts";

function setup(fetcher: typeof fetch) {
  let saved: OAuthTokens | undefined;
  let clears = 0;
  const store: OAuthTokenStore = {
    async load() { return saved && { ...saved }; },
    async save(tokens) { saved = { ...tokens }; },
    async clear() { saved = undefined; clears++; }
  };
  const oauth = new YouTubeOAuth({ clientId: "desktop-client", redirectUri: "http://127.0.0.1:53682/callback", tokenStore: store, fetch: fetcher });
  return { oauth, store, get saved() { return saved; }, get clears() { return clears; } };
}

describe("official YouTube Data API OAuth", () => {
  test("builds a PKCE request and exchanges only after matching state", async () => {
    let posted: URLSearchParams | undefined;
    const app = setup((async (_input: RequestInfo | URL, init?: RequestInit) => {
      posted = new URLSearchParams(String(init?.body));
      return Response.json({ access_token: "access", refresh_token: "refresh", expires_in: 3600, token_type: "Bearer", scope: YOUTUBE_READONLY_SCOPE });
    }) as unknown as typeof fetch);
    const request = app.oauth.beginAuthorization();
    const url = new URL(request.url);
    expect(url.origin + url.pathname).toBe("https://accounts.google.com/o/oauth2/v2/auth");
    expect(url.searchParams.get("scope")).toBe(YOUTUBE_READONLY_SCOPE);
    expect(url.searchParams.get("code_challenge_method")).toBe("S256");
    expect(url.searchParams.get("code_challenge")).toBe(createHash("sha256").update(request.codeVerifier).digest("base64url"));
    await expect(app.oauth.completeAuthorization("code", "wrong-state")).rejects.toThrow("state validation");
    expect(posted).toBeUndefined();

    const second = app.oauth.beginAuthorization();
    await app.oauth.completeAuthorization("code", second.state);
    expect(posted?.get("code_verifier")).toBe(second.codeVerifier);
    expect(posted?.get("grant_type")).toBe("authorization_code");
    expect(app.saved?.refreshToken).toBe("refresh");
    expect(await app.oauth.getAccessToken()).toBe("access");
  });

  test("refreshes expired access tokens while retaining the refresh token", async () => {
    let calls = 0;
    const app = setup((async () => {
      calls++;
      return Response.json({ access_token: "new-access", expires_in: 3600, token_type: "Bearer" });
    }) as unknown as typeof fetch);
    await app.store.save({ accessToken: "old", refreshToken: "long-lived", expiresAt: Date.now() - 1, tokenType: "Bearer" });
    expect(await app.oauth.getAccessToken()).toBe("new-access");
    expect(calls).toBe(1);
    expect(app.saved?.refreshToken).toBe("long-lived");
    expect(app.saved!.expiresAt).toBeGreaterThan(Date.now());
  });

  test("logout revokes remotely and clears local storage", async () => {
    let revoked = "";
    let body = "";
    const app = setup((async (input: RequestInfo | URL, init?: RequestInit) => {
      revoked = String(input);
      body = String(init?.body);
      return new Response(null, { status: 200 });
    }) as unknown as typeof fetch);
    await app.store.save({ accessToken: "access", refreshToken: "refresh-secret", expiresAt: Date.now() + 1000, tokenType: "Bearer" });
    await app.oauth.restore();
    await app.oauth.logout();
    expect(revoked).toContain("oauth2.googleapis.com/revoke");
    expect(revoked).not.toContain("refresh-secret");
    expect(body).toContain("refresh-secret");
    expect(app.saved).toBeUndefined();
    expect(app.clears).toBe(1);
    expect(app.oauth.authenticated).toBe(false);
  });

  test("clears local credentials when revocation fails", async () => {
    const app = setup((async () => new Response(null, { status: 503 })) as unknown as typeof fetch);
    await app.store.save({ accessToken: "access", refreshToken: "refresh", expiresAt: Date.now() + 1000, tokenType: "Bearer" });
    await app.oauth.restore();
    await expect(app.oauth.logout()).rejects.toThrow("revocation failed");
    expect(app.saved).toBeUndefined();
    expect(app.clears).toBe(1);
  });
});
