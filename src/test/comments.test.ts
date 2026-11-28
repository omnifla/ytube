import { describe, expect, test } from "bun:test";
import { readFile } from "node:fs/promises";
import { parseComments } from "../src/parsers/comments.ts";

describe("experimental comments response parsing", () => {
  test("parses sanitized live entity-backed comment and continuation", async () => {
    const fixture = JSON.parse(await readFile(new URL("./fixtures/innertube/v1/comments-live-sanitized.json", import.meta.url), "utf8"));
    const result = parseComments(fixture.response);
    expect(result.items).toHaveLength(1);
    expect(result.items[0]).toMatchObject({ text: "COMMENT_TEXT_REDACTED", author: "AUTHOR_REDACTED", isReply: false });
    expect(result.continuation).toBe("CONTINUATION_REDACTED");
  });

  test("represents empty and ended comment pages without a continuation", () => {
    const empty = parseComments({ onResponseReceivedEndpoints: [{ reloadContinuationItemsCommand: { continuationItems: [] } }] });
    expect(empty).toMatchObject({ items: [], continuation: null });
    const ended = parseComments({ onResponseReceivedEndpoints: [{ reloadContinuationItemsCommand: { continuationItems: [{ commentsHeaderRenderer: { countText: { simpleText: "0 comments" } } }] } }] });
    expect(ended).toMatchObject({ items: [], continuation: null, total: "0 comments" });
  });
});
