export async function getDashboard(options: Record<string, unknown> = {}) {
  return this.innertube.request("browse", { browseId: "FEstudio", ...options });
}
