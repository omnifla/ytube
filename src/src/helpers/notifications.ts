export async function get(options: Record<string, unknown> = {}) {
  return this.innertube.request("notification/get_notification_menu", options);
}
