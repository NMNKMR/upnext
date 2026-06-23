import { API_URL } from "./client";
import type { ChatRequest, ChatSSEEvent } from "@/lib/types/api";

function parseSSEBlock(block: string): ChatSSEEvent | null {
  const lines = block.split("\n");
  let eventName = "message";
  let dataLine = "";

  for (const line of lines) {
    if (line.startsWith("event: ")) eventName = line.slice(7).trim();
    if (line.startsWith("data: ")) dataLine = line.slice(6);
  }

  if (!dataLine) return null;

  try {
    return {
      event: eventName,
      data: JSON.parse(dataLine),
    } as ChatSSEEvent;
  } catch {
    return null;
  }
}

function processBuffer(
  buffer: string,
  onEvent: (event: ChatSSEEvent) => void,
): string {
  const blocks = buffer.split("\n\n");
  const remainder = blocks.pop() ?? "";

  for (const block of blocks) {
    const trimmed = block.trim();
    if (!trimmed) continue;
    const parsed = parseSSEBlock(trimmed);
    if (parsed) onEvent(parsed);
  }

  return remainder;
}

function streamWithXHR(
  body: ChatRequest,
  onEvent: (event: ChatSSEEvent) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    let buffer = "";
    let lastLength = 0;

    const consumeNewData = () => {
      const responseText = xhr.responseText ?? "";
      if (responseText.length <= lastLength) return;
      const chunk = responseText.slice(lastLength);
      lastLength = responseText.length;
      buffer += chunk;
      buffer = processBuffer(buffer, onEvent);
    };

    xhr.open("POST", `${API_URL}/api/v1/chat`);
    xhr.setRequestHeader("Content-Type", "application/json");
    xhr.setRequestHeader("Accept", "text/event-stream");

    xhr.onprogress = consumeNewData;
    xhr.onreadystatechange = () => {
      if (xhr.readyState >= XMLHttpRequest.LOADING) {
        consumeNewData();
      }
      if (xhr.readyState === XMLHttpRequest.DONE) {
        if (buffer.trim()) {
          processBuffer(`${buffer}\n\n`, onEvent);
        }
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve();
        } else {
          reject(new Error(`Chat failed: ${xhr.status || "network error"}`));
        }
      }
    };

    xhr.onerror = () => reject(new Error("Chat network request failed"));
    xhr.onabort = () => reject(new Error("Chat request aborted"));
    xhr.send(JSON.stringify(body));
  });
}

async function streamWithReader(
  body: ChatRequest,
  onEvent: (event: ChatSSEEvent) => void,
): Promise<void> {
  const response = await fetch(`${API_URL}/api/v1/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "text/event-stream",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error(`Chat failed: ${response.status}`);
  }

  const reader = response.body?.getReader();
  if (!reader) {
    throw new Error("Streaming not supported on this platform");
  }

  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    buffer = processBuffer(buffer, onEvent);
  }

  if (buffer.trim()) {
    processBuffer(`${buffer}\n\n`, onEvent);
  }
}

export async function streamChat(
  body: ChatRequest,
  onEvent: (event: ChatSSEEvent) => void,
): Promise<void> {
  try {
    await streamWithXHR(body, onEvent);
  } catch (xhrError) {
    try {
      await streamWithReader(body, onEvent);
    } catch (fetchError) {
      if (xhrError instanceof Error) throw xhrError;
      throw fetchError;
    }
  }
}
