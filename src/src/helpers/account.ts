export async function get() { return this.innertube.request("account/accounts_list", {}); }
export async function settings() { return this.innertube.request("account/account_menu", {}); }
