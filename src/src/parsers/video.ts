export function parseVideo(data: any) {
  const video = data?.videoDetails ?? data?.playerResponse?.videoDetails ?? {};
  const micro = data?.microformat?.playerMicroformatRenderer ?? {};
  return {
    id: video.videoId,
    title: video.title,
    description: video.shortDescription,
    channelId: video.channelId,
    author: video.author,
    lengthSeconds: Number(video.lengthSeconds) || undefined,
    viewCount: Number(video.viewCount) || undefined,
    isLive: Boolean(video.isLiveContent),
    thumbnails: video.thumbnail?.thumbnails ?? [],
    publishDate: micro.publishDate,
    uploadDate: micro.uploadDate,
    category: micro.category,
    raw: data
  };
}
