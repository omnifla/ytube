<h1>ytube: Unofficial YouTube InnerTube client</h1>

Search YouTube and fetch videos, channels, and playlists through the unofficial InnerTube API, with optional cookie sessions and client identities.

[Get started →](https://ytube.omnifla.site)

---

**ytube** is an unofficial YouTube InnerTube client for JavaScript and TypeScript. It talks to the same internal endpoints YouTube's own clients use, behind a small namespaced API.

## Why ytube?

YouTube's official Data API is quota-limited and doesn't expose everything the apps can see. ytube gives you search, video and channel details, playlists, continuations, comments and more through one typed interface.

InnerTube is undocumented and can change without notice, so endpoints and response shapes may break. Some namespaces (music, Studio, live chat, notifications, comments) are early explorations.

## Quick start

```sh
bun add @omnifla/ytube
```

```ts
import YouTube from "@omnifla/ytube";

const youtube = new YouTube();

const results = await youtube.search.videos("Tyler, The Creator");
console.log(results.items);

const video = await youtube.videos.get("VIDEO_ID");
console.log(video.title, video.author);

const channel = await youtube.channels.get("CHANNEL_ID");
const playlist = await youtube.playlists.get("PLAYLIST_ID");
```

[Read the docs →](https://ytube.omnifla.site)

---

not affiliated with Google or YouTube.  
released under the [AGPL-3.0 License](LICENSE).
