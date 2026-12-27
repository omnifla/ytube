// Shapes copied from live WEB responses, trimmed to what the parsers read.
import { describe, expect, test } from "bun:test";
import YouTube from "../src/index.ts";
import { parseComments } from "../src/parsers/comments.ts";
import { parseSearch } from "../src/parsers/search.ts";
import { parseMusicPlaylist, parseMusicSearch } from "../src/parsers/music.ts";

const next = (token: string) => ({ continuationItemRenderer: { continuationEndpoint: { continuationCommand: { token } } } });

describe("current InnerTube shapes", () => {
  test("parses a later search page", () => {
    const page = parseSearch({ onResponseReceivedCommands: [{ appendContinuationItemsAction: { continuationItems: [{ itemSectionRenderer: { contents: [{ videoRenderer: { videoId: "v" } }] } }, next("page-3")] } }] });
    expect([page.items.map((item) => item.id), page.continuation]).toEqual([["v"], "page-3"]);
  });

  test("parses playlist lockups and skips other lockups", () => {
    const lockup = (contentType: string, contentId: string) => ({ lockupViewModel: { contentType, contentId, metadata: { lockupMetadataViewModel: { title: { content: "Mix" } } } } });
    const { items } = parseSearch({ contents: { sectionListRenderer: { contents: [lockup("LOCKUP_CONTENT_TYPE_PLAYLIST", "PL1"), lockup("LOCKUP_CONTENT_TYPE_VIDEO", "v")] } } });
    expect(items).toMatchObject([{ type: "playlist", id: "PL1", title: "Mix", url: "/playlist?list=PL1" }]);
  });

  test("reads reply tokens from a thread and from the show-more button", () => {
    const thread = { commentThreadRenderer: { commentViewModel: { commentViewModel: { commentId: "c" } }, replies: { commentRepliesRenderer: { subThreads: [next("replies")] } } } };
    const more = { continuationItemRenderer: { button: { buttonRenderer: { command: { continuationCommand: { token: "more" } } } } } };
    const page = parseComments({ onResponseReceivedEndpoints: [{ appendContinuationItemsAction: { continuationItems: [thread, more] } }] });
    expect([page.items[0].repliesContinuation, page.continuation]).toEqual(["replies", "more"]);
  });

  test("videos.get takes streams from Android when web has none, unless a client was chosen", async () => {
    const asked: string[] = [];
    const youtube = new YouTube({ apiKey: "key", fetch: (async (_url: unknown, init?: RequestInit) => {
      const name = JSON.parse(String(init?.body)).context.client.clientName;
      asked.push(name);
      return Response.json(name === "ANDROID"
        ? { videoDetails: { videoId: "v" }, playabilityStatus: { status: "OK" }, streamingData: { formats: [{ url: "https://stream" }] } }
        : { videoDetails: { videoId: "v", title: "from web" }, playabilityStatus: { status: "UNPLAYABLE" }, microformat: { playerMicroformatRenderer: { category: "Music" } } });
    }) as unknown as typeof fetch });
    expect(await youtube.videos.get("v")).toMatchObject({ title: "from web", category: "Music", streams: [{ url: "https://stream" }], playback: { status: "OK" } });
    expect((await youtube.videos.get("v", { client: "web" })).streams).toEqual([]);
    expect(asked).toEqual(["WEB", "ANDROID", "WEB"]);
  });
});

describe("current music shapes", () => {
  const column = (key: string, ...runs: string[]) => ({ [key]: { text: { runs: runs.map((text) => ({ text })) } } });
  const track = { musicResponsiveListItemRenderer: {
    flexColumns: [column("musicResponsiveListItemFlexColumnRenderer", "Song"), column("musicResponsiveListItemFlexColumnRenderer", "404M plays")],
    fixedColumns: [column("musicResponsiveListItemFixedColumnRenderer", "3:22")]
  } };

  test("reads a playlist header, track length and only the track list's token", () => {
    const playlist = parseMusicPlaylist({
      header: { musicResponsiveHeaderRenderer: { title: { runs: [{ text: "Hits" }] }, subtitle: { runs: [{ text: "Playlist" }] }, facepile: { avatarStackViewModel: { text: { content: "Someone" } } } } },
      contents: { musicPlaylistShelfRenderer: { playlistId: "PL1", contents: [track, next("page-2")] } },
      related: { continuations: [{ nextContinuationData: { continuation: "related" } }], items: [track] }
    });
    expect(playlist).toMatchObject({ id: "PL1", title: "Hits", author: "Someone", continuation: "page-2", items: [{ duration: "3:22" }] });
    expect(playlist.items).toHaveLength(1);
  });

  test("does not take an album named like a time as the track length", () => {
    const album = { text: "4:44", navigationEndpoint: { browseEndpoint: { browseId: "MPRE1" } } };
    const flex = (...runs: object[]) => ({ musicResponsiveListItemFlexColumnRenderer: { text: { runs } } });
    const [item] = parseMusicSearch({ musicResponsiveListItemRenderer: { flexColumns: [flex({ text: "Kill Jay Z" }), flex(album, { text: "2:59" })] } }).items;
    expect([item.album, item.duration]).toEqual(["4:44", "2:59"]);
  });

  test("videos.get does not mix two logins across its fallback", async () => {
    let calls = 0;
    const youtube = new YouTube({ apiKey: "key", cookie: "SAPISID=alice", fetch: (async () => {
      if (++calls === 1) youtube.login("SAPISID=bob");
      return Response.json({ playabilityStatus: { status: "UNPLAYABLE" } });
    }) as unknown as typeof fetch });
    await youtube.videos.get("v");
    expect(calls).toBe(1);
  });

  test("reads a later playlist page", () => {
    const page = parseMusicPlaylist({ onResponseReceivedActions: [{ appendContinuationItemsAction: { continuationItems: [track] } }] });
    expect([page.items.length, page.continuation]).toEqual([1, null]);
  });
});
