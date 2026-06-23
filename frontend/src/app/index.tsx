import { Ionicons } from "@expo/vector-icons";
import ChatBox from "@/components/chat-box";
import ErrorBanner from "@/components/error-banner";
import HistoryDrawer from "@/components/history-drawer";
import KeyboardScreen from "@/components/keyboard-screen";
import StarterChips from "@/components/starter-chips";
import ToastBanner from "@/components/toast-banner";
import { useTheme } from "@/context/theme";
import { uploadResume } from "@/lib/api/upload";
import { pickRandomPrompts } from "@/lib/constants/prompts";
import { NEW_CHAT_ROUTE_ID } from "@/lib/constants/routes";
import { useChat } from "@/lib/hooks/use-chat";
import { useHistory } from "@/lib/hooks/use-history";
import { fonts } from "@/lib/fonts";
import { clearSession } from "@/lib/storage/session";
import { useChatStore } from "@/stores/chat-store";
import { router } from "expo-router";
import { useCallback, useMemo, useRef, useState } from "react";
import {
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function Index() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const inputRef = useRef<TextInput>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [input, setInput] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  const prompts = useMemo(() => pickRandomPrompts(3), []);
  const { items, loading, refresh: refreshHistory } = useHistory();
  const { sendMessage, isStreaming, error, setError, reset } = useChat();

  const handleOpenDrawer = useCallback(() => {
    Keyboard.dismiss();
    void refreshHistory();
    setDrawerOpen(true);
  }, [refreshHistory]);

  const handleSend = async () => {
    const message = input.trim();
    if (!message || isStreaming) return;

    Keyboard.dismiss();
    setInput("");
    reset();
    await clearSession();
    useChatStore.getState().setFirstUserMessage(message);

    router.replace(`/chat/${NEW_CHAT_ROUTE_ID}`);
    void sendMessage(message);
  };

  const handleChipSelect = (prompt: string) => {
    setInput(prompt);
    inputRef.current?.focus();
  };

  const handleUploadResume = async (uri: string, name: string) => {
    await uploadResume(uri, name);
    setToast("Resume uploaded — allow a moment for processing");
    setTimeout(() => setToast(null), 4000);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        <Pressable onPress={handleOpenDrawer} hitSlop={10}>
          <Ionicons name="menu" size={24} color={colors.primary} />
        </Pressable>
      </View>

      <KeyboardScreen
        footer={
          <ChatBox
            inputRef={inputRef}
            value={input}
            onChange={setInput}
            onSend={handleSend}
            onUploadResume={handleUploadResume}
            disabled={isStreaming}
          />
        }
      >
        {error ? (
          <ErrorBanner message={error} onDismiss={() => setError(null)} />
        ) : null}
        {toast ? <ToastBanner message={toast} onDismiss={() => setToast(null)} /> : null}

        <Pressable
          style={styles.center}
          onPress={Keyboard.dismiss}
          accessible={false}
        >
          <Text style={[styles.title, { color: colors.primary, fontFamily: fonts.display }]}>
            Upnext
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary, fontFamily: fonts.body }]}>
            Plan your next move with AI
          </Text>

          <StarterChips prompts={prompts} onSelect={handleChipSelect} />
        </Pressable>
      </KeyboardScreen>

      <HistoryDrawer
        visible={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        items={items}
        loading={loading && items.length === 0}
        onSelect={(id) => router.push(`/chat/${id}`)}
        onNewChat={() => {
          reset();
          setInput("");
          setDrawerOpen(false);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topBar: {
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 16,
  },
  title: {
    fontSize: 42,
  },
  subtitle: {
    fontSize: 16,
    marginBottom: 8,
  },
});
