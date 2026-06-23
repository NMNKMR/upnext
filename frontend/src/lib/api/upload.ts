import { API_URL } from "./client";

export async function uploadResume(uri: string, name: string): Promise<void> {
  const formData = new FormData();
  formData.append("file", {
    uri,
    name: name ?? "resume.pdf",
    type: "application/pdf",
  } as unknown as Blob);

  const response = await fetch(`${API_URL}/api/v1/resume/upload`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || "Resume upload failed");
  }
}
