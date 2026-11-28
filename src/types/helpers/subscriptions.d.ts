import type { RawResponse } from "../models.js";
export interface SubscriptionsHelper { get(options?: Record<string, unknown>): Promise<RawResponse>; feed(options?: Record<string, unknown>): Promise<RawResponse>; }
