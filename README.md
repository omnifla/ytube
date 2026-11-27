# ytube

An unofficial YouTube InnerTube client for JavaScript and TypeScript.

Use a small, namespaced API to search YouTube, fetch video and channel details, browse playlists, and explore other InnerTube features. This project is an independent implementation and is not affiliated with Google or YouTube.

> InnerTube is undocumented and can change without notice. Endpoint behavior and response shapes may break as YouTube changes its services.

## Quick start

Install with Bun:

```sh
bun add ytube
```

Search videos and fetch a video:

```ts
import YouTube from "ytube";

const youtube = new YouTube();

const results = await youtube.search.videos("Tyler, The Creator");
console.log(results.items);

const video = await youtube.videos.get("VIDEO_ID");
console.log(video.title, video.author);
```

The client also supports other search types and feature namespaces:

```ts
const channels = await youtube.search.channels("artist name");
const playlist = await youtube.playlists.get("PLAYLIST_ID");
const channel = await youtube.channels.get("CHANNEL_ID");
```

## Features

- Search videos, channels, and playlists
- Fetch video and channel details
- Browse playlists and continuations
- Explore comments, subscriptions, notifications, live chat, Studio, and YouTube Music endpoints
- Select or configure InnerTube client profiles
- Import an existing browser cookie for session-backed requests
- Use a separate OAuth client for the official YouTube Data API

Some namespaces are early endpoint explorations and are not feature-complete. See [Current limitations](#current-limitations).

## Authentication

### Existing browser session

Pass an existing YouTube cookie to use endpoints that require a signed-in session:

```ts
const youtube = new YouTube();
youtube.login(process.env.YOUTUBE_COOKIE!);

const subscriptions = await youtube.subscriptions.get();
```

Keep cookies private. They grant access to your browser session. Do not commit them, print them in logs, or include them in bug reports. Cookie login reuses a browser session; it is not Google OAuth and does not issue or refresh OAuth tokens.

### Official YouTube Data API OAuth

`YouTubeOAuth` is a separate client for Google's documented YouTube Data API. It does not authenticate InnerTube requests or turn OAuth credentials into cookies. Configure a Google Cloud OAuth client for a desktop app, enable YouTube Data API v3, and provide a secure token store implementing `load`, `save`, and `clear`.

```ts
import { YouTubeOAuth } from "ytube";

const oauth = new YouTubeOAuth({
  clientId: process.env.GOOGLE_OAUTH_CLIENT_ID!,
  redirectUri: "http://127.0.0.1:53682/oauth2callback",
  tokenStore: secureKeychainAdapter,
});

const authorization = oauth.beginAuthorization();
// Open authorization.url in a browser, receive the loopback callback, then:
// await oauth.completeAuthorization(callback.code, callback.state);
const accessToken = await oauth.getAccessToken();
```

The default scope is `youtube.readonly`. Store OAuth tokens in an OS keychain or another encrypted store; the package does not provide plaintext token storage. Use OAuth access tokens only with documented YouTube Data API endpoints. See Google's [YouTube Data API authorization guide](https://developers.google.com/youtube/data/guides/authentication) and [YouTube Developer Policies](https://developers.google.com/youtube/terms/developer-policies).

## API overview

The client exposes feature namespaces on a `YouTube` instance:

| Namespace | Examples |
| --- | --- |
| `search` | `all`, `videos`, `channels`, `playlists`, `continueSearch` |
| `videos` | `get`, `getRaw`, `next` |
| `channels` | `get`, `getRaw` |
| `playlists` | `get`, `continuation` |
| `browse` | `get`, `continuation` |
| `comments` | `get`, `getRaw`, `continuation` |
| `music` | `search`, `continueSearch`, `getPlaylist` |
| `subscriptions` | `get`, `feed` |
| `live` | `chat`, `chatContinuation` |
| `account`, `notifications`, `studio` | Endpoint-specific methods |

Pass a response's `continuation` token to the matching continuation method to request the next page. Normalized search, music search, and comments results include a `raw` property with the original response. Methods named `getRaw` return unnormalized endpoint data.

## Development

```sh
cd src
bun install
bun run check
```

## Current limitations

- InnerTube endpoints and client versions are unofficial and may change without notice.
- Music, Studio, live chat, notifications, and comments are exploratory and have limited response coverage.
- Video metadata is available through the player endpoint; playable media URLs, deciphering, and integrity or PO-token support are not implemented.
- The client does not provide anti-bot bypass, CAPTCHA solving, or access-control circumvention.
- OAuth supports the documented YouTube Data API only; there is no OAuth-to-InnerTube bridge or device-code flow.

Use this project in accordance with YouTube's terms and applicable law. Respect access controls, privacy, rate limits, and creators' rights.

---

Released under the [GNU Affero General Public License v3.0](LICENSE).
