import type { RawResponse } from "../models.js";
export interface StudioHelper { getDashboard(options?: Record<string, unknown>): Promise<RawResponse>; }
