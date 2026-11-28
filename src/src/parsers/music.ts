export interface MusicItem {
  id?: string;
  title?: string;
  artists: string[];
  album?: string;
  duration?: string;
  thumbnails: any[];
  type: string;
  raw: any;
}

export interface MusicResponse {
  items: MusicItem[];
  continuation: string | null;
  raw: any;
}

export interface MusicPlaylist extends MusicResponse {
  id?: string;
  title?: string;
  author?: string;
}

export function parseMusicSearch(data: any): MusicResponse {
  return parseItems(data);
}

export function parseMusicPlaylist(data: any): MusicPlaylist {
  const shelf = findRenderer(data, "musicPlaylistShelfRenderer");
  const header = findRenderer(data, "musicDetailHeaderRenderer") ?? findRenderer(data, "musicEditablePlaylistDetailHeaderRenderer");
  const title = text(header?.title ?? shelf?.header?.musicSideAlignedItemRenderer?.title);
  const author = text(header?.subtitle ?? header?.straplineTextOne ?? shelf?.header?.musicSideAlignedItemRenderer?.subtitle);
  return { ...parseItems(data), id: shelf?.playlistId, title, author };
}

function parseItems(data: any): MusicResponse {
  const items: MusicItem[] = [];
  const seen = new Set<any>();
  let continuation: string | null = null;
  const visit = (node: any) => {
    if (!node || typeof node !== "object") return;
    const renderer = node.musicResponsiveListItemRenderer;
    if (renderer && !seen.has(renderer)) {
      seen.add(renderer);
      const columns = renderer.flexColumns?.map((column: any) => column.musicResponsiveListItemFlexColumnRenderer?.text) ?? [];
      const titleText = columns[0];
      const titleRun = titleText?.runs?.[0];
      const watch = titleRun?.navigationEndpoint?.watchEndpoint
        ?? renderer.overlay?.musicItemThumbnailOverlayRenderer?.content?.musicPlayButtonRenderer?.playNavigationEndpoint?.watchEndpoint;
      const second = columns[1];
      const third = columns[2];
      const bylineRuns = second?.runs ?? [];
      // Keep each text run paired with its browse endpoint while filtering. Filtering
      // the text array first shifts indexes when a run has no text.
      const metadata = bylineRuns.map((run: any) => ({
        label: text(run),
        browseId: run?.navigationEndpoint?.browseEndpoint?.browseId
      })).filter((entry: any) => entry.label);
      const artists = metadata.filter((entry: any) => entry.browseId?.startsWith("UC")).map((entry: any) => entry.label);
      const album = metadata.find((entry: any) => entry.browseId?.startsWith("MPRE"))?.label;
      items.push({
        id: watch?.videoId,
        title: text(titleText),
        artists,
        album,
        duration: text(third),
        thumbnails: renderer.thumbnail?.musicThumbnailRenderer?.thumbnail?.thumbnails ?? [],
        type: watch?.watchEndpointMusicSupportedConfigs?.watchEndpointMusicConfig?.musicVideoType ?? "unknown",
        raw: renderer
      });
    }
    const token = node.continuationItemRenderer?.continuationEndpoint?.continuationCommand?.token
      ?? node.continuationEndpoint?.continuationCommand?.token
      ?? node.continuation?.reloadContinuationData?.continuation
      ?? node.nextContinuationData?.continuation;
    if (typeof token === "string") continuation = token;
    for (const value of Object.values(node)) {
      if (Array.isArray(value)) value.forEach(visit);
      else if (value && typeof value === "object") visit(value);
    }
  };
  visit(data);
  return { items, continuation, raw: data };
}

function findRenderer(data: any, key: string): any {
  if (!data || typeof data !== "object") return undefined;
  if (data[key]) return data[key];
  for (const value of Object.values(data)) {
    for (const child of Array.isArray(value) ? value : [value]) {
      const found = findRenderer(child, key);
      if (found) return found;
    }
  }
}

function text(value: any): string | undefined {
  if (typeof value === "string") return value;
  return value?.simpleText ?? value?.text ?? (value?.runs?.map((run: any) => run.text ?? "").join("") || undefined);
}
