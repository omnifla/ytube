export async function get(browseId: string, options: Record<string, unknown> = {}) {
  if (!browseId) throw new TypeError("browseId is required");
  return this.innertube.request("browse", { browseId, ...options });
}
export async function continuation(token: string) {
  return requestContinuation(this.innertube, "browse", token);
}
import { requestContinuation } from "./continuation.ts";
