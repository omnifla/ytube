import { describe, expect, test } from "bun:test";
import { parseSearch } from "../src/parsers/search.ts";
import { parseVideo } from "../src/parsers/video.ts";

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
});
