export interface SearchResult { type: "video" | "channel" | "playlist" | "unknown"; id?: string; title?: string; url?: string; thumbnails?: any[]; raw: any; }

export function parseSearch(data: any): { items: SearchResult[]; continuation: string | null; raw: any } {
  const contents = data?.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer?.contents
    ?? data?.contents?.sectionListRenderer?.contents ?? [];
  const items: SearchResult[] = [];
  let continuation: string | null = null;
  const visit = (node: any) => {
    if (!node || typeof node !== "object") return;
    if (node.videoRenderer) {
      const v = node.videoRenderer;
      items.push({ type: "video", id: v.videoId, title: runs(v.title), url: v.videoId ? `/watch?v=${v.videoId}` : undefined, thumbnails: v.thumbnail?.thumbnails, raw: v });
    } else if (node.channelRenderer) {
      const c = node.channelRenderer;
      items.push({ type: "channel", id: c.channelId, title: runs(c.title), url: c.navigationEndpoint?.commandMetadata?.webCommandMetadata?.url, thumbnails: c.thumbnail?.thumbnails, raw: c });
    } else if (node.playlistRenderer) {
      const p = node.playlistRenderer;
      items.push({ type: "playlist", id: p.playlistId, title: runs(p.title), url: p.navigationEndpoint?.commandMetadata?.webCommandMetadata?.url, thumbnails: p.thumbnails?.[0]?.thumbnails, raw: p });
    }
    if (node.continuationItemRenderer?.continuationEndpoint?.continuationCommand?.token) continuation = node.continuationItemRenderer.continuationEndpoint.continuationCommand.token;
    for (const [key, value] of Object.entries(node)) if (key !== "videoRenderer" && key !== "channelRenderer" && key !== "playlistRenderer" && value && typeof value === "object") {
      if (Array.isArray(value)) value.forEach(visit); else visit(value);
    }
  };
  if (Array.isArray(contents)) contents.forEach(visit);
  return { items, continuation, raw: data };
}
function runs(value: any): string | undefined { return value?.simpleText ?? value?.runs?.map((r: any) => r.text).join(""); }
