export async function get(options: Record<string, unknown> = {}) {
  return this.innertube.request("browse", { browseId: "FEsubscriptions", ...options });
}
export async function feed(options: Record<string, unknown> = {}) {
  return this.innertube.request("browse", { browseId: "FEwhat_to_watch", ...options });
}
