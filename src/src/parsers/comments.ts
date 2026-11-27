export interface Comment {
  id?: string;
  text?: string;
  author?: string;
  authorChannelId?: string;
  publishedTime?: string;
  likes?: string;
  replyCount?: string;
  isReply: boolean;
  repliesContinuation: string | null;
  raw: any;
}

export interface CommentsResponse { items: Comment[]; continuation: string | null; total?: string; raw: any; }

export function parseComments(data: any): CommentsResponse {
  const payloads = new Map<string, any>();
  for (const mutation of data?.frameworkUpdates?.entityBatchUpdate?.mutations ?? []) {
    const payload = mutation?.payload?.commentEntityPayload;
    const key = mutation?.entityKey ?? payload?.key;
    if (payload && key) payloads.set(key, payload);
  }
  const items: Comment[] = [];
  let continuation: string | null = null;
  let total: string | undefined;
  for (const endpoint of data?.onResponseReceivedEndpoints ?? []) {
    const list = endpoint?.reloadContinuationItemsCommand?.continuationItems ?? endpoint?.appendContinuationItemsAction?.continuationItems ?? [];
    for (const item of list) {
      if (item?.commentsHeaderRenderer) total = text(item.commentsHeaderRenderer.countText);
      const token = tokenOf(item?.continuationItemRenderer);
      if (token) continuation = token;
      const holder = item?.commentThreadRenderer?.commentViewModel ?? item?.commentViewModel;
      const view = holder?.commentViewModel ?? holder;
      const payload = view?.commentKey ? payloads.get(view.commentKey) : undefined;
      if (!payload) continue;
      items.push({
        id: payload.properties?.commentId ?? view.commentId,
        text: payload.properties?.content?.content,
        author: payload.author?.displayName,
        authorChannelId: payload.author?.channelId,
        publishedTime: payload.properties?.publishedTime,
        likes: payload.toolbar?.likeCountNotliked,
        replyCount: payload.toolbar?.replyCount,
        isReply: Number(payload.properties?.replyLevel) > 0,
        repliesContinuation: tokenOf(item?.commentThreadRenderer?.replies?.commentRepliesRenderer?.contents?.[0]?.continuationItemRenderer),
        raw: payload
      });
    }
  }
  return { items, continuation, total, raw: data };
}

function tokenOf(renderer: any): string | null {
  return renderer?.continuationEndpoint?.continuationCommand?.token ?? null;
}

function text(value: any): string | undefined {
  return value?.simpleText ?? value?.runs?.map((run: any) => run.text).join("");
}
