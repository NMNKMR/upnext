import Constants from "expo-constants";

function isLocalhost(url: string): boolean {
  return /localhost|127\.0\.0\.1/i.test(url);
}

function resolveApiUrl(): string {
  const envUrl = process.env.EXPO_PUBLIC_API_URL;

  // Use explicit remote URL when set (not localhost)
  if (envUrl && !isLocalhost(envUrl)) {
    return envUrl;
  }

  // In Expo Go / dev builds, reuse the Metro bundler LAN host
  const debuggerHost =
    Constants.expoGoConfig?.debuggerHost ??
    Constants.expoConfig?.hostUri;

  if (debuggerHost) {
    const host = debuggerHost.split(":")[0];
    return `http://${host}:8000`;
  }

  return envUrl ?? "http://localhost:8000";
}

export const API_URL = resolveApiUrl();

export class ApiError extends Error {
  constructor(
    message: string,
    public status?: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function apiFetch<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  try {
    const response = await fetch(`${API_URL}${path}`, init);

    if (!response.ok) {
      const text = await response.text();
      throw new ApiError(
        text || `Request failed: ${response.status}`,
        response.status,
      );
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return response.json() as Promise<T>;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(
      error instanceof Error ? error.message : "Network request failed",
    );
  }
}
