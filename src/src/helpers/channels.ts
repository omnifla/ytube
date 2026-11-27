import { parseChannel } from "../parsers/channel.ts";
export async function get(channelId: string) {
  if (!channelId) throw new TypeError("channelId is required");
  return parseChannel(await this.innertube.request("browse", { browseId: channelId }));
}
export async function getRaw(channelId: string) {
  if (!channelId) throw new TypeError("channelId is required");
  return this.innertube.request("browse", { browseId: channelId });
}
