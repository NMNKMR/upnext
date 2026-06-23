import AsyncStorage from "@react-native-async-storage/async-storage";

const KEYS = {
  conversationId: "upnext:conversationId",
  planId: "upnext:planId",
  activePlanId: "upnext:activePlanId",
} as const;

async function safeStorage<T>(operation: () => Promise<T>): Promise<T | null> {
  try {
    return await operation();
  } catch {
    return null;
  }
}

export async function getConversationId(): Promise<string | null> {
  return safeStorage(() => AsyncStorage.getItem(KEYS.conversationId));
}

export async function setConversationId(id: string): Promise<void> {
  await safeStorage(() => AsyncStorage.setItem(KEYS.conversationId, id));
}

export async function getPlanId(): Promise<string | null> {
  return safeStorage(() => AsyncStorage.getItem(KEYS.planId));
}

export async function setPlanId(id: string): Promise<void> {
  await safeStorage(() => AsyncStorage.setItem(KEYS.planId, id));
}

export async function getActivePlanId(): Promise<string | null> {
  return safeStorage(() => AsyncStorage.getItem(KEYS.activePlanId));
}

export async function setActivePlanId(id: string): Promise<void> {
  await safeStorage(() => AsyncStorage.setItem(KEYS.activePlanId, id));
}

export async function clearSession(): Promise<void> {
  await safeStorage(async () => {
    await AsyncStorage.multiRemove(Object.values(KEYS));
    return true;
  });
}
