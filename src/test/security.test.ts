import { describe, expect, test } from "bun:test";
import Innertube from "../src/innertube.ts";
import { YouTubeOAuth, type OAuthTokens } from "../src/youtube-oauth.ts";

const bootstrap = (visitor: string) => `ytcfg.set(${JSON.stringify({ INNERTUBE_API_KEY: "key", VISITOR_DATA: visitor, INNERTUBE_CONTEXT: { user: { onBehalfOfUser: visitor } } })});`;
type Call = { url: string; headers: Headers; body: string };

function client(reply: (call: Call) => Response | Promise<Response>, cookie = "SAPISID=alice-secret-value") {
  const calls: Call[] = [];
  const innertube = new Innertube({
    cookie,
    fetch: (async (input: RequestInfo | URL, init?: RequestInit) => {
      const call = { url: String(input), headers: new Headers(init?.headers), body: String(init?.body ?? "") };
      calls.push(call);
      return reply(call);
    }) as unknown as typeof fetch
  });
  return { innertube, calls };
}
const ok = (call: Call) => call.url.endsWith("/") ? new Response(bootstrap("alice-visitor")) : Response.json({});

describe("session security", () => {
  test("never sends the cookie to another host", async () => {
    const { innertube, calls } = client(ok);
    await expect(innertube.request("browse", {}, { baseURL: "http://attacker.example" })).rejects.toThrow("Refusing");
    await expect(innertube.request("browse", {}, { baseURL: "https://youtube.com.attacker.example" })).rejects.toThrow("Refusing");
    expect(calls.every((call) => call.url.startsWith("https://www.youtube.com"))).toBe(true);
    await innertube.request("browse", {}, { client: "webRemix" });
  });

  test("redacts single cookie values and visitor data echoed by the server", async () => {
    const { innertube } = client((call) => call.url.endsWith("/") ? ok(call)
      : Response.json({ error: { debug: "alice-secret-value alice-visitor", "alice-secret-value": 1 } }, { status: 403 }));
    const error = await innertube.request<any>("browse").catch((caught) => caught);
    expect(JSON.stringify(error.response)).not.toContain("alice-");
  });

  test("logout drops the signed-in identity, including in forked clients", async () => {
    const { innertube, calls } = client(ok);
    await innertube.request("browse");
    await innertube.request("browse", {}, { client: "webRemix" });
    innertube.cookie = undefined;
    for (const options of [{}, { client: "webRemix" as const }]) {
      calls.length = 0;
      await innertube.request("browse", {}, options);
      const post = calls.at(-1)!;
      expect(post.headers.get("cookie")).toBeNull();
      if (options.client === undefined) expect(post.body).not.toContain("alice-visitor");
    }
  });

  test("logout during bootstrap discards what the old cookie fetched", async () => {
    let release!: () => void;
    const held = new Promise<void>((resolve) => { release = resolve; });
    const { innertube, calls } = client(async (call) => {
      if (!call.url.endsWith("/")) return Response.json({});
      if (!call.headers.get("cookie")) return new Response(bootstrap("anonymous"));
      await held;
      return new Response(bootstrap("alice-visitor"));
    });
    const pending = innertube.request("browse");
    innertube.cookie = undefined;
    release();
    await pending;
    expect(calls.at(-1)!.body).not.toContain("alice-visitor");
    expect(calls.at(-1)!.headers.get("cookie")).toBeNull();
  });
});

function oauth(reply: () => Promise<Response>, initial?: OAuthTokens) {
  const state = { saved: initial, calls: 0 };
  const client = new YouTubeOAuth({
    clientId: "id", redirectUri: "http://127.0.0.1/callback",
    fetch: (async () => { state.calls++; return reply(); }) as unknown as typeof fetch,
    tokenStore: {
      async load() { return state.saved; },
      async save(tokens) { state.saved = tokens; },
      async clear() { state.saved = undefined; }
    }
  });
  return { client, state };
}
const expired: OAuthTokens = { accessToken: "old", refreshToken: "alice-refresh", expiresAt: 0, tokenType: "Bearer" };
const granted = () => Response.json({ access_token: "new", expires_in: 3600, token_type: "Bearer" });

describe("OAuth security", () => {
  test("a refresh that finishes after logout does not sign back in", async () => {
    let release!: (response: Response) => void;
    const held = new Promise<Response>((resolve) => { release = resolve; });
    let first = true;
    const { client, state } = oauth(async () => { if (first) { first = false; return held; } return new Response(null); }, expired);
    await client.restore();
    const token = client.getAccessToken().catch((error) => error.message);
    await client.logout();
    release(granted());
    expect(await token).toContain("Not signed in");
    expect(state.saved).toBeUndefined();
    expect(client.authenticated).toBe(false);
  });

  test("concurrent callers share one refresh", async () => {
    const { client, state } = oauth(async () => granted(), expired);
    await client.restore();
    expect(await Promise.all([client.getAccessToken(), client.getAccessToken()])).toEqual(["new", "new"]);
    expect(state.calls).toBe(1);
  });

  test("logout revokes stored tokens that were never restored", async () => {
    const { client, state } = oauth(async () => new Response(null), expired);
    await client.logout();
    expect(state.calls).toBe(1);
    expect(state.saved).toBeUndefined();
  });

  test("a slow store load cannot overwrite refreshed tokens", async () => {
    let saved: OAuthTokens | undefined = expired;
    let loads = 0;
    const client = new YouTubeOAuth({
      clientId: "id", redirectUri: "http://127.0.0.1/callback", fetch: (async () => granted()) as unknown as typeof fetch,
      tokenStore: {
        async load() { const snapshot = saved; if (++loads === 2) await Bun.sleep(20); return snapshot; },
        async save(tokens) { saved = tokens; },
        async clear() { saved = undefined; }
      }
    });
    expect(await Promise.all([client.getAccessToken(), client.getAccessToken()])).toEqual(["new", "new"]);
  });

  test("revokes while the token is still stored, and even if the store cannot clear it", async () => {
    let storedAtRevoke: boolean | undefined;
    const app = oauth(async () => { storedAtRevoke = Boolean(app.state.saved); return new Response(null); }, expired);
    await app.client.logout();
    expect(storedAtRevoke).toBe(true);

    let revokes = 0;
    const locked = new YouTubeOAuth({
      clientId: "id", redirectUri: "http://127.0.0.1/callback", fetch: (async () => { revokes++; return new Response(null); }) as unknown as typeof fetch,
      tokenStore: { async load() { return expired; }, async save() {}, async clear() { throw new Error("vault locked"); } }
    });
    await locked.restore();
    await expect(locked.logout()).rejects.toThrow("vault locked");
    expect(revokes).toBe(1);
  });

  test("a new sign-in never inherits the previous account's refresh token", async () => {
    const { client, state } = oauth(async () => granted(), expired);
    await client.restore();
    await client.completeAuthorization("code", client.beginAuthorization().state);
    expect(state.saved?.refreshToken).toBeUndefined();
  });
});
