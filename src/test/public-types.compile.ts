import type YouTube from "@omnifla/ytube";
import type { Comment, InnertubeOptions, SessionData, Video } from "@omnifla/ytube";

const options: InnertubeOptions = { client: "web", timeout: 5_000 };
declare const youtube: YouTube;

const session: SessionData = youtube.session.export();
const parsedVideo: Promise<Video> = youtube.videos.get("video-id");
const parsedComments: Promise<Comment[]> = youtube.comments.get("video-id").then(({ items }) => items);
const rawResponse: Promise<Record<string, unknown>> = youtube.videos.getRaw("video-id");
const customRequest: Promise<{ title: string }> = youtube.request<{ title: string }>("browse", { browseId: "FEwhat_to_watch" });

void [options, session, parsedVideo, parsedComments, rawResponse, customRequest];
