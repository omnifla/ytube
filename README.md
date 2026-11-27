# youtube-client

An unofficial, Bun-first YouTube InnerTube client. This project is an independent implementation; it is not affiliated with Google or YouTube.

> Early development: InnerTube is undocumented and changes without notice. Client versions, endpoint payloads, authentication behavior and response shapes must be treated as unstable until verified against current captured responses.

## Install

```sh
bun add youtube-client
```

## Usage

```ts
import YouTube from "youtube-client";

const youtube = new YouTube();
const results = await youtube.search.all("Tyler, The Creator");
console.log(results.items);

const video = await youtube.videos.get("VIDEO_ID");
console.log(video.title, video.author);
```

Authenticated sessions currently accept an existing browser cookie string:

```ts
const youtube = new YouTube();
youtube.login(process.env.YOUTUBE_COOKIE!);
const subscriptions = await youtube.subscriptions.get();
```

Keep cookies private. Never commit them, print them in logs, or include them in bug reports. Cookie import reuses an existing browser session; it is not OAuth, does not perform Google sign-in, and does not issue or refresh OAuth tokens. Session exports contain the cookie in plaintext, so store them as secrets and do not commit or share them.

## API layout

### Official Google sign-in

The library exports `YouTubeOAuth` for OAuth 2.0 access to the **official YouTube Data API**. It is separate from `login(cookie)`: OAuth credentials are never sent to InnerTube, converted into cookies, or used to sign InnerTube requests. The project's InnerTube endpoints remain unofficial and undocumented; use the official Data API for features requiring an officially supported authenticated path.

Configure a Google Cloud OAuth client for a desktop/installed application, enable YouTube Data API v3, and pass its client ID and a registered loopback redirect URI. The caller opens the returned URL in a system browser, receives the redirect, and passes its code and state to `completeAuthorization`. PKCE (S256) and state validation are built in. The default scope is `youtube.readonly`; request additional scopes only for features that need them.

`YouTubeOAuth` requires a `tokenStore` adapter. Implement `load`, `save`, and `clear` with an OS keychain or equivalent encrypted secret store. This package has no plaintext token-storage default. Access tokens refresh near expiry; an invalid refresh token clears the stored session and requires sign-in again. `logout()` revokes Google's refresh token (or access token if no refresh token exists) and always clears local storage. Users may also revoke the app from their Google Account permissions.

This decision follows Google's [YouTube Data API authorization guide](https://developers.google.com/youtube/data/guides/authentication) and [Desktop Apps OAuth guide](https://developers.google.com/identity/protocols/oauth2/native-app). The [YouTube Developer Policies](https://developers.google.com/youtube/terms/developer-policies) require using documented API access paths, prohibit collecting credentials entered during Google's authentication process, and require scopes limited to current features. The [API Services Terms](https://developers.google.com/youtube/terms/api-services-terms-of-service) and other applicable developer policies govern use of the official API; this implementation does not make the separate undocumented InnerTube endpoints an officially supported API.

```ts
import { YouTubeOAuth } from "youtube-client";
const oauth = new YouTubeOAuth({
  clientId: process.env.GOOGLE_OAUTH_CLIENT_ID!,
  redirectUri: "http://127.0.0.1:53682/oauth2callback",
  tokenStore: secureKeychainAdapter
});
const authorization = oauth.beginAuthorization();
// Open authorization.url in the system browser and handle the registered loopback callback.
// Then: await oauth.completeAuthorization(callback.code, callback.state);
const bearer = await oauth.getAccessToken();
// Send bearer only to documented YouTube Data API endpoints.
```

The public class exposes feature namespaces (`search`, `videos`, `channels`, `playlists`, `comments`, `music`, `studio`, `live`, etc.). Each namespace is implemented in `src/helpers/`, and response normalization lives in `src/parsers/`. Shared InnerTube transport and client context live in `src/innertube.ts` and `src/clients.ts`.

### Continuations and return values

Pass the continuation string from a response's `continuation` field to the matching continuation method. Search and music search use `search.continueSearch` and `music.continueSearch`; browse, playlist, comments, and live chat use `browse.continuation`, `playlists.continuation`, `comments.continuation`, and `live.chatContinuation`. Each sends `{ continuation: token }` to its corresponding InnerTube endpoint. Music search uses the `WEB_REMIX` client. A missing or blank token rejects with `TypeError` before a request; an expired or otherwise rejected token propagates `InnertubeError` from InnerTube. End of list is represented by `continuation: null` in normalized responses; raw endpoint responses retain YouTube's shape.

`search.all`, `search.continueSearch`, `music.search`, `music.continueSearch`, `music.getPlaylist`, `comments.get`, and `comments.continuation` return normalized objects with a `raw` field containing the original response. `browse.get`, `browse.continuation`, `playlists.get`, `playlists.continuation`, `live.chat`, `live.chatContinuation`, and `comments.getRaw` return raw endpoint data. `comments.get` returns the normalized first comments response; use `comments.getRaw` when the raw response is needed.

## Development

```sh
bun install
bun run check
```

## Current limitations

- OAuth is available only for the documented YouTube Data API; no OAuth-to-InnerTube bridge or device-code flow is provided.
- YouTube Music, Studio, live chat, notifications and comments are initial endpoint explorations, not verified feature-complete implementations.
- Video metadata uses the `player` endpoint; obtaining playable media URLs may require client-specific playback requests, JavaScript deciphering and integrity/PO-token support. Those are not implemented yet.
- InnerTube client versions are defaults only; WEB bootstrap refreshes the API key, context and visitor data from YouTube's homepage.
- No anti-bot bypass, CAPTCHA solving, or access-control circumvention is provided.

### YouTube Music status

`music.search`, `music.getPlaylist` and `music.continueSearch` use the `WEB_REMIX` client against `music.youtube.com`. Search and playlist browse response shapes, along with the public homepage bootstrap fields (API key, client context/version and visitor data), were verified against unauthenticated captures in `src/test/fixtures/music-search.json` and `src/test/fixtures/music-playlist.json`. The tests check the live-bootstrap parsing contract using a fixed homepage sample and replay the captured endpoint payload shapes; fixtures are snapshots and may age as InnerTube changes.

These methods are exploratory and not feature-complete. Normalized results expose responsive-list music items and continuation tokens seen in captures; renderer coverage beyond those shapes, playlist mutation, playback, library operations and authenticated behavior have not been verified.

Use this project in accordance with YouTube's terms and applicable law. Respect access controls, privacy, rate limits and creators' rights.
