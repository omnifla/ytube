export interface BrowseHelper { get(browseId: string, options?: Record<string, unknown>): Promise<any>; continuation(token: string): Promise<any>; }
