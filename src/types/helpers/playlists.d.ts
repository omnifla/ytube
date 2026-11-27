export interface PlaylistsHelper { get(playlistId: string): Promise<any>; continuation(token: string): Promise<any>; }
