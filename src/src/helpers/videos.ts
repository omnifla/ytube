import { parseVideo } from "../parsers/video.ts";
import type { ClientName, ClientProfile } from "../clients.ts";
export async function get(videoId: string, options: Record<string, unknown> = {}) {
  return parseVideo(await getRaw.call(this, videoId, options));
}
export async function getRaw(videoId: string, options: Record<string, unknown> = {}) {
  if (!videoId) throw new TypeError("videoId is required");
  const { client, signal, baseURL, query, ...payload } = options;
  const player = (use: any) => this.innertube.request("player", { videoId, ...payload }, { client: use, signal: signal as AbortSignal | undefined, baseURL: baseURL as string | undefined, query: query as Record<string, string> | undefined }) as Promise<any>;
  const cookie = this.innertube.cookie;
  const response = await player(client);
  // The web client currently answers without usable streams. Unless a client was chosen, ask Android
  // for them and keep web's metadata, which Android lacks.
  if (client || this.innertube.client.name !== "web" || this.innertube.cookie !== cookie || hasStreams(response)) return response;
  const android = await player("android").catch((error) => { if ((signal as AbortSignal | undefined)?.aborted) throw error; });
  // Never mix two logins in one answer.
  if (this.innertube.cookie !== cookie || !hasStreams(android)) return response;
  return { ...android, videoDetails: response.videoDetails ?? android.videoDetails, microformat: response.microformat };
}
function hasStreams(response: any): boolean {
  const { formats = [], adaptiveFormats = [] } = response?.streamingData ?? {};
  return [...formats, ...adaptiveFormats].some((format: any) => format.url);
}
export async function getByClient(videoId: string, clients: (ClientName | ClientProfile)[], options: Record<string, unknown> = {}) {
  const responses = await Promise.all(clients.map(async client => ({ client, response: await getRaw.call(this, videoId, { ...options, client }) })));
  return Object.fromEntries(responses.map(({ client, response }) => [typeof client === "string" ? client : client.name, response]));
}
export async function next(videoId: string, options: Record<string, unknown> = {}) {
  return this.innertube.request("next", { videoId, ...options });
}
