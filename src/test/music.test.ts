import { describe, expect, test } from "bun:test";
import YouTube, { InnertubeError } from "../src/index.ts";
import searchFixture from "./fixtures/music-search.json";
import playlistFixture from "./fixtures/music-playlist.json";

describe("music helper", () => {
  test("normalizes captured WEB_REMIX search and playlist responses", async () => {
    const youtube = new YouTube({ apiKey: "fixture-key", fetch: (async () => new Response("{}")) as any });
    const music = (youtube as any).music;
    youtube.innertube.request = (async (_endpoint: string, _payload: any, options: any) => {
      expect(options.client).toBe("webRemix");
      return _endpoint === "search" ? searchFixture : playlistFixture;
    }) as any;

    const search = await music.search("Daft Punk playlist");
    expect(search.items.length).toBeGreaterThan(0);
    expect(search.items[0].title).toBeTruthy();
    expect(search.items.some((item: any) => item.id)).toBe(true);
    expect(search.items[0].raw).toBeTruthy();

    const playlist = await music.getPlaylist("PLdXJrX9OsbOVq2TKvUc3xGUp2Rm8nTUVh");
    expect(playlist.id).toBe("PLdXJrX9OsbOVq2TKvUc3xGUp2Rm8nTUVh");
    expect(playlist.items.length).toBeGreaterThan(0);
    expect(playlist.items[0].title).toContain("Daft Punk");
  });

  test("bootstraps WEB_REMIX key, context and visitor data once", async () => {
    const posts: { url: string; headers: Record<string, string>; body: any }[] = [];
    let bootstraps = 0;
    const page = `<script>ytcfg.set({"INNERTUBE_API_KEY":"music-key","VISITOR_DATA":"music-visitor","INNERTUBE_CONTEXT":{"client":{"clientName":"WEB_REMIX","clientVersion":"1.verified"},"user":{"lockedSafetyMode":false}}});</script>`;
    const fakeFetch: any = async (input: RequestInfo | URL, init?: RequestInit) => {
      if (init?.method === "POST") {
        posts.push({ url: String(input), headers: init.headers as Record<string, string>, body: JSON.parse(String(init.body)) });
        return new Response(JSON.stringify({ ok: true }), { status: 200 });
      }
      bootstraps++;
      expect(String(input)).toBe("https://music.youtube.com/");
      return new Response(page, { status: 200 });
    };
    const youtube = new YouTube({ apiKey: "web-key", fetch: fakeFetch });
    const music = (youtube as any).music;

    await music.search("Daft Punk");
    await music.getPlaylist("PL123");

    expect(bootstraps).toBe(1);
    expect(posts).toHaveLength(2);
    expect(posts[0].url).toStartWith("https://music.youtube.com/youtubei/v1/search");
    expect(posts[0].url).toContain("key=music-key");
    expect(posts[0].headers["x-goog-visitor-id"]).toBe("music-visitor");
    expect(posts[0].body.context.client).toMatchObject({ clientName: "WEB_REMIX", clientVersion: "1.verified", visitorData: "music-visitor" });
    expect(posts[0].body.context.user.lockedSafetyMode).toBe(false);
    expect(posts[0].body.query).toBe("Daft Punk");
    expect(posts[1].url).toStartWith("https://music.youtube.com/youtubei/v1/browse");
    expect(posts[1].body.browseId).toBe("VLPL123");
  });

  test("sends continuation tokens through WEB_REMIX search and normalizes more items", async () => {
    let body: any;
    let requestedClient: any;
    const youtube = new YouTube({ apiKey: "fixture", fetch: (async () => new Response("{}")) as any });
    const music = (youtube as any).music;
    youtube.innertube.request = (async (_endpoint: string, payload: any, options: any) => {
      body = payload;
      requestedClient = options.client;
      return { continuationContents: { musicShelfContinuation: { contents: [searchFixture.contents.tabbedSearchResultsRenderer.tabs[0].tabRenderer.content.sectionListRenderer.contents[0].musicCardShelfRenderer], continuations: [{ nextContinuationData: { continuation: "next-page" } }] } } };
    }) as any;
    const result = await music.continueSearch("page-token");
    expect(body).toEqual({ continuation: "page-token" });
    expect(requestedClient).toBe("webRemix");
    expect(result.continuation).toBe("next-page");
  });

  test("propagates InnerTube endpoint errors", async () => {
    const fetcher = (async (_input: RequestInfo | URL, init?: RequestInit) => init?.method === "POST"
      ? new Response(JSON.stringify({ error: { message: "private server detail" } }), { status: 403 })
      : new Response(`<script>ytcfg.set({"INNERTUBE_API_KEY":"fixture"});</script>`, { status: 200 })) as any;
    const youtube = new YouTube({ apiKey: "web-key", fetch: fetcher });
    const music = (youtube as any).music;
    try {
      await music.search("Daft Punk");
      throw new Error("expected request to reject");
    } catch (error) {
      expect(error).toBeInstanceOf(InnertubeError);
      expect((error as InnertubeError).status).toBe(403);
      expect((error as InnertubeError).endpoint).toBe("search");
      expect(String(error)).not.toContain("private server detail");
    }
  });
});
