export interface ClientProfile {
  name: string;
  clientName: string;
  clientVersion: string;
  userAgent: string;
  clientId?: string;
  apiKey?: string;
  baseURL?: string;
  bootstrap?: boolean;
  clientFields?: Record<string, unknown>;
  platform?: string;
  osName?: string;
  osVersion?: string;
  deviceMake?: string;
  deviceModel?: string;
  hl?: string;
  gl?: string;
}

// Versions are bootstrap defaults. Innertube.refresh() replaces web-family values with live ytcfg data.
const clients = {
  web: {
    name: "web", clientName: "WEB", clientVersion: "2.20261120.01.00", clientId: "1",
    userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36",
    platform: "DESKTOP", osName: "Windows", osVersion: "10.0", hl: "en", gl: "US"
  },
  webRemix: {
    name: "webRemix", clientName: "WEB_REMIX", clientVersion: "1.20261119.03.00", clientId: "67",
    baseURL: "https://music.youtube.com",
    userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36",
    platform: "DESKTOP", osName: "Windows", osVersion: "10.0", hl: "en", gl: "US"
  },
  android: {
    name: "android", clientName: "ANDROID", clientVersion: "20.10.38", clientId: "3",
    apiKey: "AIzaSyA8eiZmM1FaDVjRy-df2KTyQ_vz_yYM39w", bootstrap: false,
    userAgent: "com.google.android.youtube/20.10.38 (Linux; U; Android 14)",
    osName: "Android", osVersion: "14", deviceMake: "Google", deviceModel: "Pixel 8",
    clientFields: { androidSdkVersion: 34 }
  },
  ios: {
    name: "ios", clientName: "IOS", clientVersion: "20.10.4", clientId: "5",
    apiKey: "AIzaSyB-63vPrdThhKuerbB2N_l7Kwwcxj6yUAc", bootstrap: false,
    userAgent: "com.google.ios.youtube/20.10.4 (iPhone16,2; U; CPU iOS 18_0 like Mac OS X)",
    osName: "iPhone", osVersion: "18.0.22A3354", deviceMake: "Apple", deviceModel: "iPhone16,2"
  },
  tv: {
    name: "tv", clientName: "TVHTML5", clientVersion: "7.20261119.18.00", clientId: "7",
    userAgent: "Mozilla/5.0 (SMART-TV; LINUX; Tizen 8.0) AppleWebKit/537.36 (KHTML, like Gecko) 130.0.0.0 TV Safari/537.36"
  }
} satisfies Record<string, ClientProfile>;

export type ClientName = keyof typeof clients;
export default clients;
