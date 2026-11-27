export interface LiveHelper { chat(videoId: string, options?: Record<string, unknown>): Promise<any>; chatContinuation(token: string): Promise<any>; }
