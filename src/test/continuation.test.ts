import { describe, expect, test } from "bun:test";
import YouTube, { InnertubeError } from "../src/index.ts";

describe("continuation helpers", () => {
  test("uses sanitized live-chat and comments tokens on their endpoint contracts", async () => {
    const yt = new YouTube({ apiKey: "test", fetch: (async () => new Response("{}")) as any });
    const api = yt as any;
    const calls: { endpoint: string; payload: any }[] = [];
    yt.innertube.request = (async (endpoint: string, payload: any) => { calls.push({ endpoint, payload }); return {}; }) as any;
    await api.live.chatContinuation("TOKEN_REDACTED");
    await api.comments.continuation("UPDATE_TOKEN_REDACTED");
    expect(calls).toEqual([
      { endpoint: "live_chat/get_live_chat", payload: { continuation: "TOKEN_REDACTED" } },
      { endpoint: "next", payload: { continuation: "UPDATE_TOKEN_REDACTED" } }
    ]);
  });

  test("uses the matching endpoint and token for every continuation method", async () => {
    const yt = new YouTube({ apiKey: "test", fetch: (async () => new Response("{}")) as any });
    const api = yt as any;
    const calls: { endpoint: string; payload: any; options: any }[] = [];
    yt.innertube.request = (async (endpoint: string, payload: any, options: any = {}) => {
      calls.push({ endpoint, payload, options });
      return {};
    }) as any;

    await api.search.continueSearch("s");
    await api.browse.continuation("b");
    await api.playlists.continuation("p");
    await api.comments.continuation("c");
    await api.music.continueSearch("m");
    await api.live.chatContinuation("l");

    expect(calls.map(({ endpoint, payload }) => [endpoint, payload.continuation])).toEqual([
      ["search", "s"], ["browse", "b"], ["browse", "p"], ["next", "c"],
      ["search", "m"], ["live_chat/get_live_chat", "l"]
    ]);
    expect(calls[4]?.options).toEqual({ client: "webRemix" });
  });

  test("rejects missing tokens uniformly without making requests", async () => {
    const yt = new YouTube({ apiKey: "test", fetch: (async () => new Response("{}")) as any });
    const api = yt as any;
    let requests = 0;
    yt.innertube.request = (async () => { requests++; return {}; }) as any;
    const methods = [
      () => api.search.continueSearch(""), () => api.browse.continuation(""),
      () => api.playlists.continuation(""), () => api.comments.continuation(""),
      () => api.music.continueSearch(""), () => api.live.chatContinuation("")
    ];
    for (const call of methods) await expect(call()).rejects.toBeInstanceOf(TypeError);
    expect(requests).toBe(0);
  });

  test("returns normalized search pages with a null token at the end", async () => {
    const yt = new YouTube({ apiKey: "test", fetch: (async () => new Response("{}")) as any });
    const api = yt as any;
    const pages = [
      { contents: { sectionListRenderer: { contents: [{ videoRenderer: { videoId: "one", title: { simpleText: "One" } } }, { continuationItemRenderer: { continuationEndpoint: { continuationCommand: { token: "page-2" } } } }] } } },
      { contents: { sectionListRenderer: { contents: [{ videoRenderer: { videoId: "two", title: { simpleText: "Two" } } }] } } }
    ];
    yt.innertube.request = (async () => pages.shift()) as any;
    const first = await api.search.all("query");
    expect(first.items.map((item: any) => item.id)).toEqual(["one"]);
    expect(first.continuation).toBe("page-2");
    const last = await api.search.continueSearch(first.continuation!);
    expect(last.items.map((item: any) => item.id)).toEqual(["two"]);
    expect(last.continuation).toBeNull();
  });

  test("surfaces expired continuation errors from InnerTube", async () => {
    const yt = new YouTube({ apiKey: "test", fetch: (async () => new Response("{}")) as any });
    const api = yt as any;
    yt.innertube.request = (async () => { throw new InnertubeError("InnerTube browse failed (400)", 400, "browse"); }) as any;
    await expect(api.browse.continuation("expired")).rejects.toMatchObject({ status: 400, endpoint: "browse" });
  });
});
