import { Ionicons } from "@expo/vector-icons";
import * as WebBrowser from "expo-web-browser";
import { Linking } from "react-native";

export function normalizeResourceUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function resourceIcon(url: string): keyof typeof Ionicons.glyphMap {
  const lower = url.toLowerCase();
  if (lower.includes("youtube") || lower.includes("youtu.be"))
    return "logo-youtube";
  if (lower.includes("github")) return "logo-github";
  if (
    lower.includes("mdn") ||
    lower.includes("docs") ||
    lower.includes("documentation") ||
    lower.includes("read") ||
    lower.includes("article") ||
    lower.includes("blog")
  ) {
    return "book-outline";
  }
  if (
    lower.includes("course") ||
    lower.includes("tutorial") ||
    lower.includes("learn")
  ) {
    return "school-outline";
  }
  return "link-outline";
}

export async function openResource(url: string): Promise<void> {
  const normalized = normalizeResourceUrl(url);
  if (!normalized) return;

  try {
    await WebBrowser.openBrowserAsync(normalized, {
      createTask: false,
      showInRecents: false,
    });
  } catch {
    await Linking.openURL(normalized);
  }
}
