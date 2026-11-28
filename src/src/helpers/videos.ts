import { parseVideo } from "../parsers/video.ts";
import type { ClientName, ClientProfile } from "../clients.ts";
export async function get(videoId: string, options: Record<string, unknown> = {}) {
  if (!videoId) throw new TypeError("videoId is required");
  const { client, signal, baseURL, query, ...payload } = options;
  const raw = await this.innertube.request("player", { videoId, ...payload }, { client: client as any, signal: signal as AbortSignal | undefined, baseURL: baseURL as string | undefined, query: query as Record<string, string> | undefined });
  return parseVideo(raw);
}
export async function getRaw(videoId: string, options: Record<string, unknown> = {}) {
  if (!videoId) throw new TypeError("videoId is required");
  const { client, signal, baseURL, query, ...payload } = options;
  return this.innertube.request("player", { videoId, ...payload }, { client: client as any, signal: signal as AbortSignal | undefined, baseURL: baseURL as string | undefined, query: query as Record<string, string> | undefined });
}
export async function getByClient(videoId: string, clients: (ClientName | ClientProfile)[], options: Record<string, unknown> = {}) {
  const responses = await Promise.all(clients.map(async client => ({ client, response: await getRaw.call(this, videoId, { ...options, client }) })));
  return Object.fromEntries(responses.map(({ client, response }) => [typeof client === "string" ? client : client.name, response]));
}
export async function next(videoId: string, options: Record<string, unknown> = {}) {
  return this.innertube.request("next", { videoId, ...options });
}
