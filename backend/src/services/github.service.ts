export interface GitHubProjectDocument {
  repoName: string;
  description: string;
  topics: string[];
  languages: string[];
  readme: string;
  url: string;
  createdAt: string;
  updatedAt: string;
}

interface GitHubRepo {
  name: string;
  full_name: string;
  description: string | null;
  topics?: string[];
  languages_url: string;
  html_url: string;
  created_at: string;
  updated_at: string;
}

async function githubFetch<T>(
  url: string,
  token: string,
  accept = "application/vnd.github+json",
): Promise<T> {
  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: accept,
      "X-GitHub-Api-Version": "2022-11-28",
    },
  });

  if (!response.ok) {
    throw new Error(`GitHub API error (${response.status}): ${response.statusText}`);
  }

  return response.json() as Promise<T>;
}

async function fetchReadme(fullName: string, token: string): Promise<string> {
  const response = await fetch(
    `https://api.github.com/repos/${fullName}/readme`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github.raw",
      },
    },
  );

  if (!response.ok) {
    return "";
  }

  return response.text();
}

async function fetchLanguages(
  languagesUrl: string,
  token: string,
): Promise<string[]> {
  try {
    const languages = await githubFetch<Record<string, number>>(
      languagesUrl,
      token,
    );
    return Object.keys(languages);
  } catch {
    return [];
  }
}

export function buildProjectContent(project: GitHubProjectDocument): string {
  return [
    `Repository: ${project.repoName}`,
    `URL: ${project.url}`,
    `Description: ${project.description || "No description"}`,
    `Topics: ${project.topics.join(", ") || "None"}`,
    `Languages: ${project.languages.join(", ") || "Unknown"}`,
    `Created: ${project.createdAt}`,
    `Updated: ${project.updatedAt}`,
    "",
    "README:",
    project.readme || "No README available.",
  ].join("\n");
}

export async function fetchGitHubProjects(
  githubToken: string,
): Promise<GitHubProjectDocument[]> {
  const repos = await githubFetch<GitHubRepo[]>(
    "https://api.github.com/user/repos?per_page=100&sort=updated&affiliation=owner",
    githubToken,
  );

  const projects: GitHubProjectDocument[] = [];

  for (const repo of repos) {
    const [readme, languages] = await Promise.all([
      fetchReadme(repo.full_name, githubToken),
      fetchLanguages(repo.languages_url, githubToken),
    ]);

    projects.push({
      repoName: repo.full_name,
      description: repo.description || "",
      topics: repo.topics || [],
      languages,
      readme,
      url: repo.html_url,
      createdAt: repo.created_at,
      updatedAt: repo.updated_at,
    });
  }

  return projects;
}
