import type { Channel } from "../models.js";
export interface ChannelsHelper { get(channelId: string): Promise<Channel>; getRaw(channelId: string): Promise<any>; }
