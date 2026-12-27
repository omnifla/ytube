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

// Reads the first page of a playlist and its later pages.
export function parseMusicPlaylist(data: any): MusicPlaylist {
  const shelf = findRenderer(data, "musicPlaylistShelfRenderer");
  const header = findRenderer(data, "musicResponsiveHeaderRenderer");
  const oldHeader = findRenderer(data, "musicDetailHeaderRenderer") ?? findRenderer(data, "musicEditablePlaylistDetailHeaderRenderer");
  const title = text(header?.title ?? oldHeader?.title ?? shelf?.header?.musicSideAlignedItemRenderer?.title);
  const author = text(header?.facepile?.avatarStackViewModel?.text?.content ?? header?.straplineTextOne
    ?? oldHeader?.subtitle ?? oldHeader?.straplineTextOne ?? shelf?.header?.musicSideAlignedItemRenderer?.subtitle);
  // Only the track list counts: the rest of the page holds related playlists with their own tokens.
  const tracks = shelf?.contents ?? data?.onResponseReceivedActions?.[0]?.appendContinuationItemsAction?.continuationItems;
  const continuation = tracks?.at(-1)?.continuationItemRenderer?.continuationEndpoint?.continuationCommand?.token
    ?? shelf?.continuations?.[0]?.nextContinuationData?.continuation ?? null;
  return { ...parseItems(tracks ?? data), continuation, raw: data, id: shelf?.playlistId, title, author };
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
      const bylineRuns = [...(second?.runs ?? []), ...(columns[2]?.runs ?? [])]; // playlists put the album third
      // Playlists keep the length in a fixed column, search results in the byline.
      const fixed = renderer.fixedColumns?.map((column: any) => column.musicResponsiveListItemFixedColumnRenderer?.text) ?? [];
      const duration = [...fixed, ...columns.slice(1)].flatMap((column: any) => column?.runs ?? [column])
        .filter((run: any) => !run?.navigationEndpoint).map(text) // linked runs are names: there is an album called "4:44"
        .find((value) => /^\d+(:\d{2})+$/.test(value ?? ""));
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
        duration,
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
