export function parseChannel(data: any) {
  const tabs = data?.contents?.twoColumnBrowseResultsRenderer?.tabs ?? data?.contents?.singleColumnBrowseResultsRenderer?.tabs ?? [];
  const header = data?.header?.pageHeaderRenderer ?? data?.header?.c4TabbedHeaderRenderer ?? data?.header?.pageHeaderViewModel ?? {};
  const metadata = data?.metadata?.channelMetadataRenderer ?? {};
  return { id: metadata.externalId ?? header.channelId, title: metadata.title ?? header.title, description: metadata.description, vanityUrl: metadata.vanityChannelUrl, tabs, header, raw: data };
}
