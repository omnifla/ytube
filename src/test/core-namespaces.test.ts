import { describe, expect, test } from "bun:test";
import live from "./fixtures/innertube/v1/core-namespaces-live.json";
import YouTube from "../src/index.ts";

function recorder() {
  const calls: { url: string; headers: Record<string, string>; body: any }[] = [];
  const fetcher: any = async (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push({ url: String(input), headers: init?.headers as Record<string, string>, body: JSON.parse(String(init?.body)) });
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  };
  return { calls, fetcher };
}

describe("core namespace endpoint contracts", () => {
  test("Studio dashboard uses the experimental FEstudio browse endpoint", async () => {
    const contract = await import("./fixtures/innertube/v1/studio-dashboard-contract.json");
    expect(contract.default.capture).toMatchObject({ sanitized: true, experimental: true });
    const { calls, fetcher } = recorder();
    await ((new YouTube({ apiKey: "fixture-key", fetch: fetcher }) as any).studio.getDashboard());
    expect(new URL(calls[0].url).pathname).toBe("/youtubei/v1/browse");
    expect(calls[0].body.browseId).toBe("FEstudio");
  });

  test("Studio and live-chat edge fixtures retain empty, ended, disabled, and unavailable shapes", async () => {
    const studio = (await import("./fixtures/innertube/v1/studio-dashboard-contract.json")).default;
    const chat = (await import("./fixtures/innertube/v1/live-chat-contract.json")).default;
    expect(studio.empty.contents.twoColumnBrowseResultsRenderer.tabs).toEqual([]);
    expect(studio.disabled.contents.messageRenderer.text.simpleText).toBe("Studio unavailable");
    expect(studio.unavailable.error.code).toBe(403);
    expect(chat.active.continuationContents.liveChatContinuation.continuations[0].invalidationContinuationData.continuation).toBe("TOKEN_REDACTED");
    expect(chat.ended.continuationContents.liveChatContinuation.continuations).toEqual([]);
    expect(chat.disabled.playabilityStatus.status).toBe("LIVE_STREAM_OFFLINE");
    expect(chat.unavailable.error.code).toBe(403);
  });

  test("live fixture records sanitized endpoint and payload observations", () => {
    expect(live.sanitized).toBe(true);
    expect(live.observations.map(({ namespace }) => namespace)).toEqual([
      "browse", "channels", "playlists", "subscriptions", "videos", "account.get", "account.settings", "notifications"
    ]);
    expect(live.observations.every(({ httpStatus }) => httpStatus === 200)).toBe(true);
  });

  test("namespaces send their verified endpoint names and payloads in WEB context", async () => {
    const { calls, fetcher } = recorder();
    const yt: any = new YouTube({ apiKey: "fixture-key", fetch: fetcher });
    await yt.browse.get("FEwhat_to_watch");
    await yt.channels.getRaw("UC_x5XG1OV2P6uZZ5FSM9Ttw");
    await yt.playlists.get("PLMC9KNkIncKtPzgY-5rmhvj7fax8fdxoj");
    await yt.subscriptions.get();
    await yt.videos.getRaw("M7lc1UVf-VE", { client: "web" });
    await yt.account.get();
    await yt.account.settings();
    await yt.notifications.get();

    expect(calls.map(({ url }) => new URL(url).pathname.replace("/youtubei/v1/", ""))).toEqual([
      "browse", "browse", "browse", "browse", "player", "account/accounts_list", "account/account_menu", "notification/get_notification_menu"
    ]);
    expect(calls.map(({ body }) => {
      const { context: _context, ...payload } = body;
      return payload;
    })).toEqual([
      { browseId: "FEwhat_to_watch" },
      { browseId: "UC_x5XG1OV2P6uZZ5FSM9Ttw" },
      { browseId: "VLPLMC9KNkIncKtPzgY-5rmhvj7fax8fdxoj" },
      { browseId: "FEsubscriptions" },
      { videoId: "M7lc1UVf-VE" },
      {}, {},
      { notificationsMenuRequestType: "NOTIFICATIONS_MENU_REQUEST_TYPE_INBOX" }
    ]);
    expect(calls.every(({ body }) => body.context.client.clientName === "WEB" && body.context.client.clientVersion)).toBe(true);
    expect(calls.every(({ headers }) => headers["x-youtube-client-name"] === "1")).toBe(true);
  });

  test("signed-in WEB requests add SAPISIDHASH while anonymous requests do not", async () => {
    const anonymous = recorder();
    await (new YouTube({ apiKey: "fixture-key", fetch: anonymous.fetcher }) as any).notifications.get();
    expect(anonymous.calls[0].headers.authorization).toBeUndefined();
    const signedIn = recorder();
    await ((new YouTube({ apiKey: "fixture-key", fetch: signedIn.fetcher }).login("SAPISID=sanitized-test-value")) as any).subscriptions.get();
    expect(signedIn.calls[0].headers.authorization).toStartWith("SAPISIDHASH ");
    expect(signedIn.calls[0].headers["x-goog-authuser"]).toBe("0");
  });
});
