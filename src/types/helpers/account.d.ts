import type { RawResponse } from "../models.js";
export interface AccountHelper { get(): Promise<RawResponse>; settings(): Promise<RawResponse>; }
