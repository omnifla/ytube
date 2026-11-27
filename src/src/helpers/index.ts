import * as account from "./account.ts";
import * as browse from "./browse.ts";
import * as channels from "./channels.ts";
import * as comments from "./comments.ts";
import * as live from "./live.ts";
import * as music from "./music.ts";
import * as notifications from "./notifications.ts";
import * as playlists from "./playlists.ts";
import * as search from "./search.ts";
import * as studio from "./studio.ts";
import * as subscriptions from "./subscriptions.ts";
import * as videos from "./videos.ts";

function namespace(proto: object, name: string, methods: Record<string, unknown>) {
  Object.defineProperty(proto, name, {
    configurable: true,
    get(this: object) {
      const bound: Record<string, Function> = {};
      for (const [key, method] of Object.entries(methods)) if (typeof method === "function") bound[key] = (method as Function).bind(this);
      Object.defineProperty(this, name, { value: bound, writable: true, configurable: true });
      return bound;
    }
  });
}

export default function initHelpers(proto: object) {
  namespace(proto, "account", account);
  namespace(proto, "browse", browse);
  namespace(proto, "channels", channels);
  namespace(proto, "comments", comments);
  namespace(proto, "live", live);
  namespace(proto, "music", music);
  namespace(proto, "notifications", notifications);
  namespace(proto, "playlists", playlists);
  namespace(proto, "search", search);
  namespace(proto, "studio", studio);
  namespace(proto, "subscriptions", subscriptions);
  namespace(proto, "videos", videos);
}
