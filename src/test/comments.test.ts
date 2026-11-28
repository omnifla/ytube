import { describe, expect, test } from "bun:test";
import { parseComments } from "../src/parsers/comments.ts";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const fixtureDir = join(import.meta.dir, "fixtures", "innertube", "v1");

describe("experimental comments response parsing", () => {
  test("preserves the update token and represents fixture edge cases", () => {
    const fixture = JSON.parse(readFileSync(join(fixtureDir, "comments-edge-contract.json"), "utf8"));
    expect(fixture.capture).toMatchObject({ sanitized: true, experimental: true });
    expect(parseComments(fixture.empty)).toMatchObject({ items: [], continuation: null });
    expect(parseComments(fixture.ended)).toMatchObject({ items: [], continuation: null, total: "0 comments" });
    expect(parseComments(fixture.disabled)).toMatchObject({ items: [], continuation: null });
    expect(fixture.unavailable.error.code).toBe(403);
    expect(parseComments(fixture.updateToken).continuation).toBe("UPDATE_TOKEN_REDACTED");
  });

  test("parses sanitized live entity-backed comment and continuation", () => {
    const fixture = JSON.parse(readFileSync(join(fixtureDir, "comments-live-sanitized.json"), "utf8"));
    const manifest = JSON.parse(readFileSync(join(fixtureDir, "manifest.json"), "utf8"));
    expect(manifest.fixtures.find((entry: any) => entry.id === "web-comments")).toMatchObject({ endpoint: "next", response: "comments-live-sanitized.json" });
    const result = parseComments(fixture.response);
    expect(result.items).toHaveLength(1);
    expect(result.items[0]).toMatchObject({ text: "COMMENT_TEXT_REDACTED", author: "AUTHOR_REDACTED", isReply: false });
    expect(result.continuation).toBe("CONTINUATION_REDACTED");
  });

  test("keeps missing comment fields undefined and reply defaults stable", () => {
    const result = parseComments({ onResponseReceivedEndpoints: [{ appendContinuationItemsAction: { continuationItems: [
      { commentViewModel: { commentId: "comment-without-entity" } }
    ] } }] });
    expect(result.continuation).toBeNull();
    expect(result.items[0]).toMatchObject({ id: "comment-without-entity", isReply: false, repliesContinuation: null });
    for (const field of ["text", "author", "authorChannelId", "publishedTime", "likes", "replyCount"]) {
      expect(result.items[0]).toHaveProperty(field, undefined);
    }
  });

  test("represents empty and ended comment pages without a continuation", () => {
    const empty = parseComments({ onResponseReceivedEndpoints: [{ reloadContinuationItemsCommand: { continuationItems: [] } }] });
    expect(empty).toMatchObject({ items: [], continuation: null });
    const ended = parseComments({ onResponseReceivedEndpoints: [{ reloadContinuationItemsCommand: { continuationItems: [{ commentsHeaderRenderer: { countText: { simpleText: "0 comments" } } }] } }] });
    expect(ended).toMatchObject({ items: [], continuation: null, total: "0 comments" });
  });
});
