import type Innertube from "./innertube.ts";

export interface SessionData { cookie: string; visitorData?: string; clientName: string; clientVersion: string; }

function isCookieHeader(value: string): boolean {
  if (!value.trim() || /[\u0000-\u001f\u007f]/.test(value)) return false;
  return value.split(";").every((part) => {
    const pair = part.trim();
    const index = pair.indexOf("=");
    return index > 0 && /^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/.test(pair.slice(0, index)) &&
      !/[\u0000-\u001f\u007f]/.test(pair.slice(index + 1));
  });
}

export default class Session {
  private innertube: Innertube;
  constructor(innertube: Innertube) { this.innertube = innertube; }
  setCookie(cookie: string): void {
    if (typeof cookie !== "string" || !isCookieHeader(cookie)) throw new TypeError("A valid YouTube cookie header is required");
    const normalized = cookie.trim();
    this.innertube.cookie = normalized;
  }
  clear(): void { this.innertube.cookie = undefined; }
  get authenticated(): boolean { return Boolean(this.innertube.cookie); }
  export(): SessionData {
    return { cookie: this.innertube.cookie ?? "", ...(this.innertube.visitorData ? { visitorData: this.innertube.visitorData } : {}), clientName: this.innertube.client.clientName, clientVersion: this.innertube.client.clientVersion };
  }
  import(data: SessionData): void {
    if (!data || typeof data !== "object" || typeof data.cookie !== "string" ||
        typeof data.clientName !== "string" || typeof data.clientVersion !== "string" ||
        (data.visitorData !== undefined && typeof data.visitorData !== "string")) {
      throw new TypeError("Invalid session data");
    }
    // Validate before mutating so a malformed import cannot partially replace a session.
    const cookie = data.cookie;
    if (!isCookieHeader(cookie)) {
      throw new TypeError("Invalid session data");
    }
    this.innertube.cookie = cookie.trim();
    this.innertube.visitorData = data.visitorData || undefined;
  }
}
