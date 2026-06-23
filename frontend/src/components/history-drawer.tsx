import { useTheme } from "@/context/theme";
import { useDebounce } from "@/lib/hooks/use-debounce";
import { fonts } from "@/lib/fonts";
import { USER } from "@/lib/constants/user";
import { formatDate } from "@/lib/utils/format";
import type { HistoryItem } from "@/lib/types/api";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  Keyboard,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface HistoryDrawerProps {
  visible: boolean;
  onClose: () => void;
  items: HistoryItem[];
  loading?: boolean;
  onSelect: (conversationId: string) => void;
  onNewChat: () => void;
}

const DRAWER_WIDTH_RATIO = 0.9;
const SCREEN_HEIGHT = Dimensions.get("screen").height;

function StatusBadge({
  status,
  progress,
}: {
  status?: HistoryItem["planStatus"];
  progress?: number;
}) {
  const { colors } = useTheme();

  if (!status || status === "completed") return null;

  const label =
    status === "draft"
      ? "Draft"
      : progress !== undefined
        ? `In progress · ${progress}%`
        : "In progress";

  return (
    <Text
      style={[styles.badge, { color: colors.primary, fontFamily: fonts.mono }]}
    >
      {label}
    </Text>
  );
}

export default function HistoryDrawer({
  visible,
  onClose,
  items,
  loading = false,
  onSelect,
  onNewChat,
}: HistoryDrawerProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebounce(query, 250);
  const translateX = useSharedValue(-400);
  const backdropOpacity = useSharedValue(0);

  useEffect(() => {
    translateX.value = withTiming(visible ? 0 : -400, {
      duration: visible ? 240 : 200,
    });
    backdropOpacity.value = withTiming(visible ? 0.35 : 0, {
      duration: visible ? 240 : 200,
    });
  }, [visible, translateX, backdropOpacity]);

  useEffect(() => {
    if (!visible) {
      setSearchOpen(false);
      setQuery("");
      Keyboard.dismiss();
    }
  }, [visible]);

  const filteredItems = useMemo(() => {
    if (!debouncedQuery.trim()) return items;
    const q = debouncedQuery.toLowerCase();
    return items.filter((item) => item.title.toLowerCase().includes(q));
  }, [items, debouncedQuery]);

  const handleClose = () => {
    Keyboard.dismiss();
    translateX.value = withTiming(-400, {
      duration: 200,
    });
    backdropOpacity.value = withTiming(0, {
      duration: 150,
    });
    setTimeout(() => {
      onClose();
    }, 150);
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const backdropAnimatedStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <View style={[styles.overlay, { height: SCREEN_HEIGHT }]}>
        <Pressable onPress={handleClose} style={StyleSheet.absoluteFill}>
          <Animated.View style={[styles.backdrop, backdropAnimatedStyle]} />
        </Pressable>

        <Animated.View
          style={[
            styles.drawer,
            animatedStyle,
            {
              backgroundColor: colors.background,
              width: `${DRAWER_WIDTH_RATIO * 100}%`,
              height: SCREEN_HEIGHT,
              paddingTop: insets.top + 12,
            },
          ]}
        >
          <View style={styles.header}>
            <Pressable onPress={onNewChat}>
              <Text
                style={[
                  styles.appName,
                  { color: colors.primary, fontFamily: fonts.display },
                ]}
              >
                Upnext
              </Text>
            </Pressable>

            <View style={styles.headerActions}>
              <Pressable
                onPress={() => {
                  setSearchOpen((v) => !v);
                  if (searchOpen) {
                    Keyboard.dismiss();
                    setQuery("");
                  }
                }}
                hitSlop={8}
              >
                <Ionicons
                  name={searchOpen ? "close" : "search"}
                  size={22}
                  color={colors.textPrimary}
                />
              </Pressable>

              <Pressable
                onPress={() => {
                  handleClose();
                  router.push("/settings");
                }}
                hitSlop={8}
              >
                <View
                  style={[styles.avatar, { backgroundColor: colors.primary }]}
                >
                  <Text
                    style={[
                      styles.avatarText,
                      {
                        color: colors.onPrimary,
                        fontFamily: fonts.bodySemiBold,
                      },
                    ]}
                  >
                    {USER.initials}
                  </Text>
                </View>
              </Pressable>
            </View>
          </View>

          {searchOpen && (
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search plans or conversations"
              placeholderTextColor={colors.textSecondary}
              autoFocus
              returnKeyType="search"
              style={[
                styles.searchInput,
                {
                  backgroundColor: colors.inputFill,
                  color: colors.textPrimary,
                  fontFamily: fonts.body,
                },
              ]}
            />
          )}

          {loading ? (
            <ActivityIndicator color={colors.primary} style={styles.loader} />
          ) : (
            <FlatList
              data={filteredItems}
              keyExtractor={(item) => item.conversationId}
              contentContainerStyle={[
                styles.list,
                { paddingBottom: insets.bottom + 24 },
              ]}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => {
                    onSelect(item.conversationId);
                    handleClose();
                  }}
                  style={[styles.item, { borderBottomColor: colors.border }]}
                >
                  <StatusBadge
                    status={item.planStatus}
                    progress={item.progress}
                  />
                  <Text
                    numberOfLines={2}
                    style={[
                      styles.itemTitle,
                      {
                        color: colors.textPrimary,
                        fontFamily: fonts.bodyMedium,
                      },
                    ]}
                  >
                    {item.title}
                  </Text>
                  <Text
                    style={[
                      styles.itemDate,
                      { color: colors.textSecondary, fontFamily: fonts.mono },
                    ]}
                  >
                    {formatDate(item.updatedAt)}
                  </Text>
                </Pressable>
              )}
              ListEmptyComponent={
                <Text
                  style={[
                    styles.empty,
                    { color: colors.textSecondary, fontFamily: fonts.body },
                  ]}
                >
                  No conversations yet
                </Text>
              }
            />
          )}
          <Pressable
            onPress={onNewChat}
            style={[
              styles.addChatButton,
              { backgroundColor: colors.surface, bottom: insets.bottom + 20 },
            ]}
          >
            <Ionicons
              name="add-circle-outline"
              size={24}
              color={colors.primary}
            />
            <Text style={{ color: colors.textPrimary, fontFamily: fonts.body }}>
              New chat
            </Text>
          </Pressable>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    width: "100%",
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0,0,0,1)",
  },
  drawer: {
    position: "absolute",
    top: 0,
    left: 0,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  appName: {
    fontSize: 28,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 13,
  },
  searchInput: {
    marginHorizontal: 20,
    marginBottom: 12,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
  },
  loader: {
    marginTop: 32,
  },
  list: {
    paddingHorizontal: 20,
  },
  empty: {
    textAlign: "center",
    marginTop: 32,
    fontSize: 14,
  },
  item: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    gap: 4,
  },
  badge: {
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  itemTitle: {
    fontSize: 15,
    lineHeight: 21,
  },
  itemDate: {
    fontSize: 11,
  },
  addChatButton: {
    position: "absolute",
    left: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderTopRightRadius: 12,
    borderBottomRightRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
});
