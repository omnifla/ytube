import { createHash } from "node:crypto";
import type Session from "./sessions.ts";

const hashSchemes = [
  ["SAPISID", "SAPISIDHASH"],
  ["__Secure-1PAPISID", "SAPISID1PHASH"],
  ["__Secure-3PAPISID", "SAPISID3PHASH"]
] as const;

export function parseCookie(cookie: string): Record<string, string> {
  const jar: Record<string, string> = {};
  if (typeof cookie !== "string") return jar;
  for (const part of cookie.split(";")) {
    const index = part.indexOf("=");
    if (index <= 0) continue;
    const name = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    // Cookie names use the HTTP token character set. Ignore malformed pieces
    // rather than allowing prototype keys or ambiguous SAPISID values through.
    if (!/^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/.test(name) || /[\u0000-\u001f\u007f]/.test(value)) continue;
    Object.defineProperty(jar, name, { value, enumerable: true, configurable: true, writable: true });
  }
  return jar;
}

export function sapisidHash(cookie: string, origin: string, now = Date.now()): string | undefined {
  if (typeof cookie !== "string" || typeof origin !== "string" || !origin.trim()) return undefined;
  const jar = parseCookie(cookie);
  const timestamp = Math.floor(now / 1000);
  const parts: string[] = [];
  for (const [cookieName, scheme] of hashSchemes) {
    const value = jar[cookieName];
    if (!value) continue;
    const digest = createHash("sha1").update(`${timestamp} ${value} ${origin}`).digest("hex");
    parts.push(`${scheme} ${timestamp}_${digest}`);
  }
  return parts.length ? parts.join(" ") : undefined;
}

export default class Auth {
  private session: Session;
  constructor(session: Session) { this.session = session; }
  login(cookie: string): void { this.session.setCookie(cookie); }
  logout(): void { this.session.clear(); }
  get authenticated(): boolean { return this.session.authenticated; }
}
