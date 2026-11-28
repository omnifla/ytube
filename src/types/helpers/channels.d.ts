import type { Channel, RawResponse } from "../models.js";
export interface ChannelsHelper { get(channelId: string): Promise<Channel>; getRaw(channelId: string): Promise<RawResponse>; }
