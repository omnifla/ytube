import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseSearch } from "../src/parsers/search.ts";
import { parseVideo } from "../src/parsers/video.ts";
import { parseMusicSearch } from "../src/parsers/music.ts";

const fixtureDir = join(import.meta.dir, "fixtures", "innertube", "v1");
const manifest = JSON.parse(readFileSync(join(fixtureDir, "manifest.json"), "utf8").replace(/^\uFEFF/, ""));
const fixture = (name: string) => JSON.parse(readFileSync(join(fixtureDir, name), "utf8").replace(/^\uFEFF/, ""));

describe("response parsers", () => {
  test("parses video search results and continuation tokens", () => {
    const parsed = parseSearch({
      contents: {
        twoColumnSearchResultsRenderer: {
          primaryContents: {
            sectionListRenderer: {
              contents: [
                {
                  itemSectionRenderer: {
                    contents: [
                      {
                        videoRenderer: {
                          videoId: "abc123",
                          title: { runs: [{ text: "Example" }] },
                        },
                      },
                    ],
                  },
                },
                {
                  continuationItemRenderer: {
                    continuationEndpoint: {
                      continuationCommand: { token: "next-page" },
                    },
                  },
                },
              ],
            },
          },
        },
      },
    });
    expect(parsed.items[0]?.id).toBe("abc123");
    expect(parsed.items[0]?.title).toBe("Example");
    expect(parsed.continuation).toBe("next-page");
  });

  test("normalizes player video metadata", () => {
    const parsed = parseVideo({
      videoDetails: {
        videoId: "abc123",
        title: "Example",
        author: "Creator",
        lengthSeconds: "120",
        viewCount: "900",
      },
    });
    expect(parsed.id).toBe("abc123");
    expect(parsed.lengthSeconds).toBe(120);
    expect(parsed.viewCount).toBe(900);
  });

  test("parses the versioned WEB search capture and reports missing renderer paths", () => {
    const metadata = manifest.fixtures.find((entry: any) => entry.id === "web-search");
    expect(metadata).toMatchObject({ endpoint: "search", client: "WEB", clientVersion: "2.20261120.01.00", capturedAt: "2026-11-27" });
    const parsed = parseSearch(fixture(metadata.response));
    expect(parsed.items.map(item => [item.type, item.id, item.title])).toEqual([
      ["video", "fixture_video_web", "Fixture video"],
      ["channel", "UC_fixture_channel", "Fixture channel"]
    ]);
    expect(parsed.continuation).toBe("FIXTURE_CONTINUATION");
    expect(parsed.items).toHaveLength(2); // Clear signal if the expected search renderer path moves.
  });

  test("parses WEB_REMIX music renderer paths from the versioned capture", () => {
    const metadata = manifest.fixtures.find((entry: any) => entry.id === "web-remix-search");
    expect(metadata).toMatchObject({ endpoint: "search", client: "WEB_REMIX", clientVersion: "1.20261124.13.00", capturedAt: "2026-11-27" });
    const parsed = parseMusicSearch(fixture(metadata.response));
    expect(parsed.items[0]).toMatchObject({ id: "fixture_music_video", title: "Fixture song", artists: ["Fixture artist"], duration: "3:21" });
    expect(parsed.items).toHaveLength(1); // Renderer path changes fail here instead of silently returning an empty list.
    expect(parsed.continuation).toBe("FIXTURE_MUSIC_CONTINUATION");
  });

  test("parses the versioned ANDROID player capture", () => {
    const metadata = manifest.fixtures.find((entry: any) => entry.id === "android-player");
    expect(metadata).toMatchObject({ endpoint: "player", client: "ANDROID", clientVersion: "20.10.38", capturedAt: "2026-11-27" });
    expect(parseVideo(fixture(metadata.response))).toMatchObject({ id: "fixture_android_video", author: "Fixture channel", lengthSeconds: 201, viewCount: 12345 });
  });

  test("normalizes direct streams and labels ciphered or token-gated formats without decoding", () => {
    const metadata = manifest.fixtures.find((entry: any) => entry.id === "web-player");
    expect(metadata).toMatchObject({ endpoint: "player", client: "WEB" });
    const parsed = parseVideo(fixture(metadata.response));
    expect(parsed.streams).toHaveLength(3);
    expect(parsed.streams[0]).toMatchObject({ itag: 18, delivery: "direct", url: "https://example.invalid/video?itag=18", width: 640, height: 360, requiresDeciphering: false });
    expect(parsed.streams[1]).toMatchObject({ itag: 137, delivery: "ciphered", requiresDeciphering: true, url: undefined });
    expect(parsed.streams[2]).toMatchObject({ itag: 140, delivery: "direct", requiresPoToken: true });
    expect(parsed.playback).toMatchObject({ status: "OK", hasHlsManifest: true, unsupported: false });
  });

  test("reports no returned playback formats as unsupported", () => {
    expect(parseVideo({ playabilityStatus: { status: "ERROR", reason: "Playback unavailable" } }).playback)
      .toMatchObject({ status: "ERROR", unsupported: true, unsupportedReason: "Playback unavailable" });
  });

  test("fixture corpus contains no credential or personal-data fields", () => {
    const forbidden = /^(cookie|authorization|visitorData|email|phoneNumber|sessionToken|accessToken|refreshToken)$/i;
    for (const entry of manifest.fixtures) {
      const raw = readFileSync(join(fixtureDir, entry.response), "utf8");
      expect(raw).not.toMatch(/AIza[\w-]{30,}|SAPISID|SID=|@gmail\.com/i);
      const walk = (value: any) => {
        if (!value || typeof value !== "object") return;
        for (const [key, child] of Object.entries(value)) {
          expect(key).not.toMatch(forbidden);
          walk(child);
        }
      };
      walk(JSON.parse(raw.replace(/^\uFEFF/, "")));
    }
  });
});
