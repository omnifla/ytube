import clients, { type ClientName, type ClientProfile } from "./clients.ts";
import { parseCookie, sapisidHash } from "./auth.ts";

export interface InnertubeOptions {
  client?: ClientName | ClientProfile;
  fetch?: typeof fetch;
  cookie?: string;
  apiKey?: string;
  baseURL?: string;
  hl?: string;
  gl?: string;
  timeout?: number;
  authUser?: number;
}

export interface RequestOptions {
  query?: Record<string, string>;
  signal?: AbortSignal;
  baseURL?: string;
  client?: ClientName | ClientProfile;
}

export class InnertubeError extends Error {
  status: number;
  endpoint: string;
  response: unknown;
  constructor(message: string, status: number, endpoint: string, response: unknown = null, options?: ErrorOptions) {
    super(message, options); this.name = "InnertubeError"; this.status = status; this.endpoint = endpoint; this.response = response;
  }
}

const defaultBaseURL = "https://www.youtube.com";
const fallbackClientIds: Record<string, string> = { WEB: "1", WEB_REMIX: "67", ANDROID: "3", IOS: "5", TVHTML5: "7" };

function resolveClient(client?: ClientName | ClientProfile): ClientProfile {
  return typeof client === "string" ? { ...clients[client] } : { ...(client ?? clients.web) };
}

export default class Innertube {
  client: ClientProfile;
  fetcher: typeof fetch;
  apiKey?: string;
  baseURL: string = defaultBaseURL;
  visitorData?: string;
  contextData: Record<string, unknown> = {};
  timeout: number;
  authUser: number;
  private baseOverride?: string;
  private configuredApiKey?: string;
  private hl?: string;
  private gl?: string;
  private forks = new Map<string, Innertube>();
  private currentCookie?: string;
  private generation = 0;

  constructor(options: InnertubeOptions = {}) {
    this.client = resolveClient(options.client);
    this.fetcher = options.fetch ?? fetch;
    this.currentCookie = options.cookie;
    this.timeout = options.timeout ?? 20_000;
    this.authUser = options.authUser ?? 0;
    this.baseOverride = options.baseURL;
    this.configuredApiKey = options.apiKey;
    this.hl = options.hl;
    this.gl = options.gl;
    this.apply(options.apiKey);
  }

  get cookie(): string | undefined { return this.currentCookie; }

  // Visitor data and ytcfg context identify whoever bootstrapped them, so they never outlive the cookie.
  set cookie(value: string | undefined) {
    if (value === this.currentCookie) return;
    this.currentCookie = value;
    this.generation++;
    this.contextData = {};
    this.visitorData = undefined;
    for (const child of this.forks.values()) child.cookie = value;
  }

  private apply(apiKey?: string): void {
    this.generation++;
    if (this.hl) this.client.hl = this.hl;
    if (this.gl) this.client.gl = this.gl;
    this.apiKey = apiKey ?? this.configuredApiKey ?? this.client.apiKey;
    this.baseURL = (this.baseOverride ?? this.client.baseURL ?? defaultBaseURL).replace(/\/$/, "");
    this.contextData = {};
    this.visitorData = undefined;
  }

  use(client: ClientName | ClientProfile): this {
    this.client = resolveClient(client);
    this.configuredApiKey = undefined;
    this.apply();
    return this;
  }

  private fork(client: ClientName | ClientProfile): Innertube {
    const profile = resolveClient(client);
    let child = this.forks.get(profile.name);
    if (!child) {
      child = new Innertube({ client: profile, fetch: this.fetcher, timeout: this.timeout, hl: this.hl, gl: this.gl, authUser: this.authUser, baseURL: this.baseOverride });
      this.forks.set(profile.name, child);
    }
    child.cookie = this.cookie;
    child.fetcher = this.fetcher;
    return child;
  }

  get context() {
    return {
      ...this.contextData,
      client: {
        ...((this.contextData.client as Record<string, unknown> | undefined) ?? {}),
        clientName: this.client.clientName,
        clientVersion: this.client.clientVersion,
        hl: this.client.hl ?? "en",
        gl: this.client.gl ?? "US",
        ...(this.visitorData ? { visitorData: this.visitorData } : {}),
        ...(this.client.platform ? { platform: this.client.platform } : {}),
        ...(this.client.osName ? { osName: this.client.osName } : {}),
        ...(this.client.osVersion ? { osVersion: this.client.osVersion } : {}),
        ...(this.client.deviceMake ? { deviceMake: this.client.deviceMake } : {}),
        ...(this.client.deviceModel ? { deviceModel: this.client.deviceModel } : {}),
        ...(this.client.clientFields ?? {})
      },
      user: this.contextData.user ?? { lockedSafetyMode: false }
    };
  }

  async refresh(signal?: AbortSignal): Promise<void> {
    if (this.client.bootstrap === false) return;
    const generation = this.generation;
    const requestSignal = combineSignals(signal, this.timeout);
    let response: Response;
    let html: string;
    try {
      response = await this.fetcher(`${this.baseURL}/`, {
        headers: { "user-agent": this.client.userAgent, ...(this.cookie ? { cookie: this.cookie } : {}) },
        signal: requestSignal
      });
      html = await response.text();
    } catch (cause) {
      throw transportError("YouTube bootstrap", "/", cause, requestSignal);
    }
    // The cookie or client changed while this was in flight: drop the result and start over.
    if (generation !== this.generation) return this.refresh(signal);
    if (!response.ok) {
      throw new InnertubeError(`YouTube bootstrap failed (${response.status})`, response.status, "/", null);
    }
    const config = extractYtcfg(html);
    if (typeof config.INNERTUBE_API_KEY === "string") this.apiKey = config.INNERTUBE_API_KEY;
    if (typeof config.INNERTUBE_CONTEXT === "object" && config.INNERTUBE_CONTEXT) {
      const liveClient = (config.INNERTUBE_CONTEXT as any).client;
      if (liveClient?.clientVersion) this.client.clientVersion = liveClient.clientVersion;
      this.contextData = config.INNERTUBE_CONTEXT as Record<string, unknown>;
    }
    if (typeof config.VISITOR_DATA === "string") this.visitorData = config.VISITOR_DATA;
    if (!this.apiKey) throw new InnertubeError("YouTube did not expose INNERTUBE_API_KEY in its bootstrap config", response.status, "/", null);
  }

  async request<T = unknown>(endpoint: string, payload: Record<string, unknown> = {}, options: RequestOptions = {}): Promise<T> {
    const { client: override, ...rest } = options;
    if (override) {
      const name = typeof override === "string" ? clients[override].name : override.name;
      if (name !== this.client.name) return this.fork(override).request<T>(endpoint, payload, rest);
    }
    if (!this.apiKey) await this.refresh(options.signal);
    if (!this.apiKey) throw new InnertubeError(`No InnerTube API key available for client "${this.client.name}"`, 0, endpoint);
    const webFamily = this.client.bootstrap !== false;
    const requestBase = (options.baseURL ?? this.baseURL).replace(/\/$/, "");
    const url = new URL(`${requestBase}/youtubei/v1/${endpoint}`);
    url.searchParams.set("key", this.apiKey);
    url.searchParams.set("prettyPrint", "false");
    for (const [key, value] of Object.entries(options.query ?? {})) url.searchParams.set(key, value);
    const youtubeHost = url.protocol === "https:" && /(^|\.)youtube\.com$/.test(url.hostname);
    if (this.cookie && !youtubeHost && url.origin !== new URL(this.baseURL).origin) {
      throw new InnertubeError(`Refusing to send the session cookie to ${url.origin}`, 0, endpoint);
    }
    const authorization = webFamily && this.cookie ? sapisidHash(this.cookie, requestBase) : undefined;
    const headers: Record<string, string> = {
      "content-type": "application/json",
      "user-agent": this.client.userAgent,
      "x-youtube-client-name": this.client.clientId ?? fallbackClientIds[this.client.clientName] ?? "1",
      "x-youtube-client-version": this.client.clientVersion,
      ...(webFamily ? { "x-origin": requestBase, "origin": requestBase } : {}),
      ...(this.visitorData ? { "x-goog-visitor-id": this.visitorData } : {}),
      ...(this.cookie ? { cookie: this.cookie } : {}),
      ...(authorization ? { authorization, "x-goog-authuser": String(this.authUser) } : {})
    };
    const requestSignal = combineSignals(options.signal, this.timeout);
    let response: Response;
    let text: string;
    try {
      response = await this.fetcher(url, {
        method: "POST", headers,
        body: JSON.stringify({ context: this.context, ...payload }),
        signal: requestSignal
      });
      text = await response.text();
    } catch (cause) {
      throw transportError(`InnerTube ${endpoint}`, endpoint, cause, requestSignal);
    }
    let data: any;
    try {
      if (!text.trim()) throw new SyntaxError("Empty response body");
      data = JSON.parse(text);
    } catch (cause) {
      throw new InnertubeError(`InnerTube ${endpoint} returned invalid JSON`, response.status, endpoint, null);
    }
    if (!response.ok || data?.error || data?.playabilityStatus?.status === "ERROR") {
      throw new InnertubeError(`InnerTube ${endpoint} failed (${response.status})`, response.status, endpoint, safeErrorResponse(data, [
        this.cookie, this.apiKey, authorization, this.visitorData,
        // Single values get echoed too. Short ones (flags, locales) would mangle unrelated text.
        ...Object.values(parseCookie(this.cookie ?? "")).filter((value) => value.length >= 8),
        ...(authorization?.split(" ").filter((part) => part.includes("_")) ?? [])
      ]));
    }
    return data as T;
  }
}

function safeErrorResponse(data: unknown, secrets: Array<string | undefined>): unknown {
  const sensitiveValues = secrets.filter((value): value is string => Boolean(value));
  const redact = (value: unknown): unknown => {
    if (typeof value === "string") {
      return sensitiveValues.reduce((safe, secret) => safe.split(secret).join("[redacted]"), value);
    }
    if (Array.isArray(value)) return value.map(redact);
    if (!value || typeof value !== "object") return value;
    return Object.fromEntries(Object.entries(value).flatMap(([key, nested]) => {
      if (/^(message|reason|description|authorization|cookie|api[-_]?key|access[-_]?token|refresh[-_]?token|visitor[-_]?data)$/i.test(key)) return [];
      if (/^error$/i.test(key) && typeof nested === "string") return [[key, "[redacted]"]];
      return [[redact(key), redact(nested)]];
    }));
  };
  return redact(data);
}

function combineSignals(signal: AbortSignal | undefined, timeout: number): AbortSignal {
  const timeoutSignal = AbortSignal.timeout(timeout);
  return signal ? AbortSignal.any([signal, timeoutSignal]) : timeoutSignal;
}

function transportError(operation: string, endpoint: string, cause: unknown, signal: AbortSignal): InnertubeError {
  // Fetch implementations may include request headers or URLs in thrown error
  // text. Do not retain the underlying exception as `cause` either.
  const message = signal.aborted ? `${operation} aborted` : `${operation} failed`;
  return new InnertubeError(message, 0, endpoint);
}

function extractYtcfg(html: string): Record<string, any> {
  const config: Record<string, any> = {};
  const patterns = [/(?:ytcfg\.set|ytcfg\.data_)\s*\(\s*(\{[\s\S]*?\})\s*\)\s*;/g, /(?:window\[['"]ytInitialPlayerResponse['"]\]|ytInitialPlayerResponse)\s*=\s*(\{[\s\S]*?\})\s*;/g];
  for (const pattern of patterns.slice(0, 1)) {
    for (const match of html.matchAll(pattern)) {
      try { Object.assign(config, JSON.parse(match[1])); } catch { /* Ignore non-JSON script fragments. */ }
    }
  }
  return config;
}
