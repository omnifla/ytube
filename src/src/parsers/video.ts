export function parseVideo(data: any) {
  const player = data?.playerResponse ?? data;
  const video = player?.videoDetails ?? data?.videoDetails ?? {};
  const micro = player?.microformat?.playerMicroformatRenderer ?? data?.microformat?.playerMicroformatRenderer ?? {};
  const streaming = player?.streamingData ?? {};
  const formats = [...(streaming.formats ?? []), ...(streaming.adaptiveFormats ?? [])];
  const streams = formats.map((format: any) => ({
    itag: format.itag, url: format.url, mimeType: format.mimeType,
    bitrate: format.bitrate, width: format.width, height: format.height,
    fps: format.fps, quality: format.quality, qualityLabel: format.qualityLabel,
    audioQuality: format.audioQuality, contentLength: format.contentLength,
    approxDurationMs: format.approxDurationMs,
    delivery: format.url ? "direct" : format.signatureCipher || format.cipher ? "ciphered" : "unavailable",
    requiresDeciphering: Boolean(format.signatureCipher || format.cipher),
    requiresPoToken: Boolean(format.requiresPoToken || format.poTokenRequired)
  }));
  const status = player?.playabilityStatus ?? {};
  const reason = status.reason ?? status.messages?.[0];
  return {
    id: video.videoId,
    title: video.title,
    description: video.shortDescription,
    channelId: video.channelId,
    author: video.author,
    lengthSeconds: finiteNonNegativeNumber(video.lengthSeconds),
    viewCount: finiteNonNegativeNumber(video.viewCount),
    isLive: Boolean(video.isLiveContent),
    thumbnails: video.thumbnail?.thumbnails ?? [],
    publishDate: micro.publishDate,
    uploadDate: micro.uploadDate,
    category: micro.category,
    streams,
    playback: {
      status: status.status ?? "UNKNOWN",
      reason,
      hasHlsManifest: Boolean(streaming.hlsManifestUrl),
      hasDashManifest: Boolean(streaming.dashManifestUrl),
      unsupported: status.status === "ERROR" || formats.length === 0,
      unsupportedReason: formats.length === 0 ? (reason ?? (status.status === "OK" ? "No formats returned by this player response" : `No playback formats; player status ${status.status ?? "unknown"}`)) : undefined
    },
    raw: data
  };
}

function finiteNonNegativeNumber(value: unknown): number | undefined {
  if (value === undefined || value === null || value === "") return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}
