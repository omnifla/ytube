/** Validate tokens before making an endpoint request. Expired tokens are reported by InnerTube. */
export function requireContinuation(token: string): string {
  if (typeof token !== "string" || token.trim().length === 0) {
    throw new TypeError("continuation token is required");
  }
  return token;
}

export async function requestContinuation<T>(
  innertube: { request<T>(endpoint: string, payload: Record<string, unknown>, options?: Record<string, unknown>): Promise<T> },
  endpoint: string,
  token: string,
  parse?: (data: any) => T,
  options?: Record<string, unknown>
): Promise<T> {
  const data = await innertube.request<any>(endpoint, { continuation: requireContinuation(token) }, options);
  return parse ? parse(data) : data;
}
