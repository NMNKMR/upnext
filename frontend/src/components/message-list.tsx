import StreamingStatus from "@/components/streaming-status";
import { useTheme } from "@/context/theme";
import { fonts } from "@/lib/fonts";
import type { ChatMessage } from "@/lib/types/api";
import { memo, useCallback, useEffect, useMemo, useRef } from "react";
import {
  FlatList,
  Keyboard,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import Markdown from "react-native-markdown-display";

interface MessageListProps {
  messages: ChatMessage[];
  streamingContent?: string;
  isStreaming?: boolean;
  statusMessage?: string | null;
  statusStep?: string | null;
  completedStatusSteps?: string[];
}

type DisplayMessage = ChatMessage & {
  isTyping?: boolean;
  isStreaming?: boolean;
};

const NEAR_BOTTOM_THRESHOLD = 120;

interface MessageBubbleProps {
  item: DisplayMessage;
  textPrimary: string;
  textSecondary: string;
  onPrimary: string;
  primary: string;
  markdownStyles: Record<string, object>;
  statusMessage?: string | null;
  statusStep?: string | null;
  completedStatusSteps?: string[];
}

const MessageBubble = memo(function MessageBubble({
  item,
  textPrimary,
  textSecondary,
  onPrimary,
  primary,
  markdownStyles,
  statusMessage,
  statusStep,
  completedStatusSteps,
}: MessageBubbleProps) {
  const isUser = item.role === "user";

  if (item.isTyping) {
    return (
      <View style={[styles.row, styles.rowAssistant]}>
        <StreamingStatus
          statusMessage={statusMessage}
          statusStep={statusStep}
          completedSteps={completedStatusSteps}
        />
      </View>
    );
  }

  return (
    <View style={[styles.row, isUser ? styles.rowUser : styles.rowAssistant]}>
      <View
        style={[
          styles.bubble,
          {
            backgroundColor: isUser ? primary : "transparent",
            borderColor: isUser ? primary : "transparent",
            maxWidth: isUser ? "85%" : "100%",
          },
        ]}
      >
        {isUser ? (
          <Text
            style={[
              styles.text,
              {
                color: onPrimary,
                fontFamily: fonts.body,
                fontSize: 16,
              },
            ]}
          >
            {item.content}
          </Text>
        ) : (
          <Markdown style={markdownStyles}>{item.content}</Markdown>
        )}
      </View>
    </View>
  );
});

export default function MessageList({
  messages,
  streamingContent = "",
  isStreaming = false,
  statusMessage = null,
  statusStep = null,
  completedStatusSteps = [],
}: MessageListProps) {
  const { colors } = useTheme();
  const listRef = useRef<FlatList<DisplayMessage>>(null);
  const isNearBottomRef = useRef(true);
  const scrollRafRef = useRef<number | null>(null);

  const displayMessages = useMemo(() => {
    const items: DisplayMessage[] = messages.map((message) => ({
      ...message,
      isStreaming: false,
    }));

    if (isStreaming) {
      if (streamingContent) {
        items.push({
          id: "streaming",
          role: "assistant",
          content: streamingContent,
          isStreaming: true,
        });
      } else {
        items.push({
          id: "typing",
          role: "assistant",
          content: statusMessage ?? "Thinking...",
          isTyping: true,
        });
      }
    }

    return items.slice().reverse();
  }, [messages, isStreaming, streamingContent, statusMessage]);

  const markdownStyles = useMemo(
    () => ({
      body: {
        color: colors.textPrimary,
        fontFamily: fonts.body,
        fontSize: 16,
        lineHeight: 24,
      },
      heading1: {
        color: colors.textPrimary,
        fontFamily: fonts.bodySemiBold,
        fontSize: 22,
        marginBottom: 8,
      },
      heading2: {
        color: colors.textPrimary,
        fontFamily: fonts.bodySemiBold,
        fontSize: 20,
        marginBottom: 6,
      },
      heading3: {
        color: colors.textPrimary,
        fontFamily: fonts.bodySemiBold,
        fontSize: 18,
        marginBottom: 4,
      },
      paragraph: {
        marginTop: 0,
        marginBottom: 8,
      },
      bullet_list: {
        marginBottom: 8,
      },
      ordered_list: {
        marginBottom: 8,
      },
      list_item: {
        marginBottom: 4,
      },
      strong: {
        fontFamily: fonts.bodySemiBold,
      },
      em: {
        fontStyle: "italic" as const,
      },
      code_inline: {
        fontFamily: fonts.mono,
        backgroundColor: colors.inputFill,
        borderRadius: 4,
        paddingHorizontal: 4,
      },
      fence: {
        fontFamily: fonts.mono,
        backgroundColor: colors.inputFill,
        borderRadius: 8,
        padding: 10,
        marginBottom: 8,
      },
      link: {
        color: colors.primary,
      },
    }),
    [colors.inputFill, colors.primary, colors.textPrimary],
  );

  const scrollToBottom = useCallback((animated: boolean) => {
    if (!isNearBottomRef.current) return;

    if (scrollRafRef.current !== null) {
      cancelAnimationFrame(scrollRafRef.current);
    }

    scrollRafRef.current = requestAnimationFrame(() => {
      listRef.current?.scrollToOffset({ offset: 0, animated });
      scrollRafRef.current = null;
    });
  }, []);

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { contentOffset } = event.nativeEvent;
      isNearBottomRef.current = contentOffset.y <= NEAR_BOTTOM_THRESHOLD;
    },
    [],
  );

  const handleScrollBeginDrag = useCallback(() => {
    Keyboard.dismiss();
  }, []);

  const renderItem = useCallback(
    ({ item }: { item: DisplayMessage }) => (
      <MessageBubble
        item={item}
        textPrimary={colors.textPrimary}
        textSecondary={colors.textSecondary}
        onPrimary={colors.onPrimary}
        primary={colors.primary}
        markdownStyles={markdownStyles}
        statusMessage={statusMessage}
        statusStep={statusStep}
        completedStatusSteps={completedStatusSteps}
      />
    ),
    [
      colors.onPrimary,
      colors.primary,
      colors.textPrimary,
      colors.textSecondary,
      markdownStyles,
      statusMessage,
      statusStep,
      completedStatusSteps,
    ],
  );

  useEffect(() => {
    if (displayMessages.length === 0) return;
    scrollToBottom(!isStreaming);
  }, [displayMessages.length, isStreaming, scrollToBottom]);

  useEffect(() => {
    if (!isStreaming || !streamingContent) return;
    scrollToBottom(false);
  }, [streamingContent, isStreaming, scrollToBottom]);

  useEffect(
    () => () => {
      if (scrollRafRef.current !== null) {
        cancelAnimationFrame(scrollRafRef.current);
      }
    },
    [],
  );

  return (
    <FlatList
      ref={listRef}
      inverted
      style={styles.list}
      data={displayMessages}
      keyExtractor={(item) => item.id}
      renderItem={renderItem}
      contentContainerStyle={styles.listContent}
      keyboardDismissMode="on-drag"
      keyboardShouldPersistTaps="handled"
      onScroll={handleScroll}
      onScrollBeginDrag={handleScrollBeginDrag}
      scrollEventThrottle={16}
      removeClippedSubviews
      initialNumToRender={12}
      maxToRenderPerBatch={8}
      windowSize={9}
    />
  );
}

const styles = StyleSheet.create({
  list: {
    flex: 1,
  },
  listContent: {
    flexGrow: 1,
    justifyContent: "flex-end",
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  row: {
    width: "100%",
  },
  rowUser: {
    alignItems: "flex-end",
  },
  rowAssistant: {
    alignItems: "flex-start",
  },
  bubble: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 10,
  },
  text: {
    lineHeight: 22,
  },
  typingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 4,
  },
  typingText: {
    fontSize: 15,
    lineHeight: 20,
  },
});
