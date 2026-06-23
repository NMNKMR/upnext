import { apiFetch } from "./client";

interface GitHubSyncResponse {
  message: string;
  repositoryCount: number;
}

export function syncGitHub(): Promise<GitHubSyncResponse> {
  return apiFetch<GitHubSyncResponse>("/api/v1/github/sync", {
    method: "POST",
  });
}
