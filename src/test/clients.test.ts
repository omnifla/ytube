import { createHash } from "node:crypto";
import { describe, expect, test } from "bun:test";
import Innertube, { InnertubeError } from "../src/innertube.ts";
import { sapisidHash } from "../src/auth.ts";
import YouTube from "../src/index.ts";

function recorder() {
  const calls: { url: string; headers: Record<string, string>; body: any }[] = [];
  const fakeFetch: any = async (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push({ url: String(input), headers: init?.headers as Record<string, string>, body: JSON.parse(String(init?.body)) });
    return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { "content-type": "application/json" } });
  };
  return { calls, fakeFetch };
}

describe("SAPISIDHASH", () => {
  test("hashes timestamp, cookie value and origin", () => {
    const now = 1_700_000_000_000;
    const digest = createHash("sha1").update("1700000000 abc https://www.youtube.com").digest("hex");
    expect(sapisidHash("SID=x; SAPISID=abc", "https://www.youtube.com", now)).toBe(`SAPISIDHASH 1700000000_${digest}`);
  });

  test("returns undefined without a SAPISID cookie", () => {
    expect(sapisidHash("SID=x", "https://www.youtube.com")).toBeUndefined();
  });

  test("supports all SAPISID cookie variants and ignores malformed cookie pieces", () => {
    const now = 1_700_000_000_000;
    const timestamp = "1700000000";
    const cookies = [
      ["SAPISID=one", "SAPISIDHASH"],
      ["__Secure-1PAPISID=two", "SAPISID1PHASH"],
      ["__Secure-3PAPISID=three", "SAPISID3PHASH"]
    ] as const;
    for (const [cookie, scheme] of cookies) {
      const value = cookie.split("=")[1];
      const digest = createHash("sha1").update(`${timestamp} ${value} https://www.youtube.com`).digest("hex");
      expect(sapisidHash(`broken; ${cookie}; =ignored`, "https://www.youtube.com", now)).toBe(`${scheme} ${timestamp}_${digest}`);
    }
    expect(sapisidHash("__proto__=x; SAPISID=bad\nvalue", "https://www.youtube.com", now)).toBeUndefined();
  });

  test("signs web requests when a cookie is set", async () => {
    const { calls, fakeFetch } = recorder();
    const client = new Innertube({ apiKey: "k", fetch: fakeFetch, cookie: "SAPISID=abc" });
    await client.request("browse", { browseId: "FEsubscriptions" });
    expect(calls[0].headers.authorization).toStartWith("SAPISIDHASH ");
    expect(calls[0].headers["x-goog-authuser"]).toBe("0");
  });
});

describe("authentication and session safety", () => {
  test("login, export, import and logout preserve authenticated state", () => {
    const original = new YouTube({ client: "web", apiKey: "k" });
    expect(original.auth.authenticated).toBe(false);
    expect(original.login("SAPISID=private-value; SID=second-value").auth.authenticated).toBe(true);
    original.innertube.visitorData = "visitor";
    const data = original.session.export();
    expect(data).toEqual({ cookie: "SAPISID=private-value; SID=second-value", visitorData: "visitor", clientName: "WEB", clientVersion: original.innertube.client.clientVersion });

    const restored = new YouTube({ client: "web", apiKey: "k" });
    restored.session.import(data);
    expect(restored.auth.authenticated).toBe(true);
    expect(restored.session.export()).toEqual(data);
    expect(restored.logout().auth.authenticated).toBe(false);
    expect(restored.innertube.cookie).toBeUndefined();
  });

  test("rejects malformed cookies without disclosing them or replacing an existing session", () => {
    const youtube = new YouTube({ apiKey: "k" });
    youtube.login("SID=already-set");
    const malformed = "SECRET_COOKIE_WITHOUT_EQUALS";
    try { youtube.login(malformed); throw new Error("expected login to reject"); }
    catch (error) {
      expect(error).toBeInstanceOf(TypeError);
      expect(String(error)).not.toContain(malformed);
    }
    expect(youtube.innertube.cookie).toBe("SID=already-set");
    expect(() => youtube.session.import({ cookie: malformed } as any)).toThrow("Invalid session data");
    expect(youtube.innertube.cookie).toBe("SID=already-set");
  });

  test("request errors omit server text, response bodies and transport causes", async () => {
    const secret = "SECRET_COOKIE_VALUE";
    const server = new Innertube({ apiKey: "k", cookie: `SID=${secret}`, fetch: (async () => new Response(JSON.stringify({ error: { message: `rejected ${secret}` } }), { status: 403 })) as any });
    try { await server.request("browse"); throw new Error("expected request to reject"); }
    catch (error) {
      expect(error).toBeInstanceOf(InnertubeError);
      expect(String(error)).not.toContain(secret);
      expect((error as InnertubeError).response).toEqual({ error: {} });
    }

    const transport = new Innertube({ apiKey: "k", fetch: (async () => { throw new Error(`fetch failed: ${secret}`); }) as any });
    try { await transport.request("browse"); throw new Error("expected transport to reject"); }
    catch (error) {
      expect(String(error)).not.toContain(secret);
      expect((error as Error & { cause?: unknown }).cause).toBeUndefined();
    }
  });
});

describe("client identities", () => {
  test("android uses its own key, context and skips signing", async () => {
    const { calls, fakeFetch } = recorder();
    const client = new Innertube({ client: "android", fetch: fakeFetch, cookie: "SAPISID=abc" });
    await client.request("player", { videoId: "x" });
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toContain("key=AIza");
    expect(calls[0].body.context.client.clientName).toBe("ANDROID");
    expect(calls[0].body.context.client.androidSdkVersion).toBe(34);
    expect(calls[0].headers.authorization).toBeUndefined();
    expect(calls[0].headers["x-youtube-client-name"]).toBe("3");
  });

  test("use() switches identity at runtime", async () => {
    const { calls, fakeFetch } = recorder();
    const client = new Innertube({ apiKey: "k", fetch: fakeFetch });
    client.use("ios");
    await client.request("player", { videoId: "x" });
    expect(calls[0].body.context.client.clientName).toBe("IOS");
    expect(client.apiKey).toStartWith("AIza");
  });

  test("per-request client override uses that identity", async () => {
    const { calls, fakeFetch } = recorder();
    const client = new Innertube({ client: "ios", fetch: fakeFetch });
    const other = new Innertube({ client: "android", fetch: fakeFetch });
    await client.request("search", { query: "x" }, { client: "android" });
    await other.request("search", { query: "x" });
    expect(calls[0].body.context.client.clientName).toBe("ANDROID");
    expect(calls[1].body.context.client.clientName).toBe("ANDROID");
  });
});
