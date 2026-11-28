import { describe, expect, test } from "bun:test";
import Innertube from "../src/innertube.ts";

describe("InnerTube transport", () => {
  test("builds a client context and posts an endpoint payload", async () => {
    let requestUrl = "";
    let requestBody: any;
    const fakeFetch: any = async (input: RequestInfo | URL, init?: RequestInit) => {
      requestUrl = String(input);
      requestBody = JSON.parse(String(init?.body));
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    };
    const client = new Innertube({ apiKey: "test-key", fetch: fakeFetch });
    const result = await client.request<{ ok: boolean }>("search", { query: "cats" });
    expect(result.ok).toBe(true);
    expect(requestUrl).toContain("youtubei/v1/search");
    expect(requestUrl).toContain("key=test-key");
    expect(requestBody.context.client.clientName).toBe("WEB");
    expect(requestBody.query).toBe("cats");
  });
});
