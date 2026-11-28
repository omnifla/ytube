import { describe, expect, test } from "bun:test";
import Innertube, { InnertubeError } from "../src/innertube.ts";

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

  test("preserves status, endpoint, and parsed API error response", async () => {
    const body = { error: { code: 403, message: "Forbidden" } };
    const client = new Innertube({ apiKey: "test-key", fetch: (async () => new Response(JSON.stringify(body), { status: 403 })) as any });
    await expect(client.request("browse")).rejects.toMatchObject({ status: 403, endpoint: "browse", response: { error: { code: 403 } } });
  });

  test("recognizes YouTube playability errors in successful HTTP responses", async () => {
    const body = { playabilityStatus: { status: "ERROR", reason: "Unavailable" } };
    const client = new Innertube({ apiKey: "test-key", fetch: (async () => new Response(JSON.stringify(body), { status: 200 })) as any });
    await expect(client.request("player")).rejects.toMatchObject({ status: 200, endpoint: "player", response: body });
  });

  test.each([
    [200, "", null],
    [502, "not-json", null]
  ])("reports invalid/empty body metadata (%s)", async (status, body, response) => {
    const client = new Innertube({ apiKey: "test-key", fetch: (async () => new Response(body as string, { status: status as number })) as any });
    try { await client.request("player"); throw new Error("expected request to reject"); }
    catch (error) {
      expect(error).toBeInstanceOf(InnertubeError);
      expect(error).toMatchObject({ status, endpoint: "player", response });
    }
  });

  test("captures bootstrap failures and missing keys with bootstrap metadata", async () => {
    const failed = new Innertube({ fetch: (async () => new Response("unavailable", { status: 503 })) as any });
    await expect(failed.request("search")).rejects.toMatchObject({ status: 503, endpoint: "/", response: null });
    const missingKey = new Innertube({ fetch: (async () => new Response("<html></html>", { status: 200 })) as any });
    await expect(missingKey.request("search")).rejects.toMatchObject({ status: 200, endpoint: "/", response: null });
  });

  test("applies query, base URL and client overrides", async () => {
    let requestUrl = "";
    let clientName = "";
    const client = new Innertube({ apiKey: "web-key", fetch: (async (input: RequestInfo | URL, init?: RequestInit) => {
      requestUrl = String(input);
      clientName = JSON.parse(String(init?.body)).context.client.clientName;
      return new Response("{}", { status: 200 });
    }) as any });
    await client.request("search", {}, { baseURL: "https://example.test/", query: { foo: "bar" }, client: "android" });
    expect(requestUrl).toContain("https://example.test/youtubei/v1/search");
    expect(requestUrl).toContain("foo=bar");
    expect(requestUrl).toContain("key=AIza");
    expect(clientName).toBe("ANDROID");
  });

  test("honors an already aborted signal", async () => {
    const controller = new AbortController();
    controller.abort();
    const client = new Innertube({ apiKey: "test-key", fetch: (async (_input: RequestInfo | URL, init?: RequestInit) => {
      if (init?.signal?.aborted) throw new DOMException("Aborted", "AbortError");
      return new Response("{}", { status: 200 });
    }) as any });
    await expect(client.request("browse", {}, { signal: controller.signal })).rejects.toMatchObject({ status: 0, endpoint: "browse", response: null });
  });

  test("aborts a request when its timeout expires", async () => {
    const client = new Innertube({ apiKey: "test-key", timeout: 5, fetch: (async (_input: RequestInfo | URL, init?: RequestInit) => await new Promise((_resolve, reject) => {
      init?.signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")), { once: true });
    })) as any });
    await expect(client.request("browse")).rejects.toMatchObject({ status: 0, endpoint: "browse", response: null });
  });
});
