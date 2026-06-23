import { useTheme } from "@/context/theme";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import type { ViewMode } from "@/stores/chat-store";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface ScreenHeaderProps {
  onOpenDrawer: () => void;
  onNewChat?: () => void;
  onOpenOptions?: () => void;
  viewMode?: ViewMode;
  onViewModeChange?: (mode: ViewMode) => void;
  showViewToggle?: boolean;
  showChatActions?: boolean;
}

export default function ScreenHeader({
  onOpenDrawer,
  onNewChat,
  onOpenOptions,
  viewMode = "chat",
  onViewModeChange,
  showViewToggle = false,
  showChatActions = false,
}: ScreenHeaderProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: insets.top + 8,
          backgroundColor: colors.background,
          borderBottomColor: colors.border,
        },
      ]}
    >
      <Pressable onPress={onOpenDrawer} hitSlop={10} style={styles.menuButton}>
        <Ionicons name="menu" size={24} color={colors.primary} />
      </Pressable>

      <View style={styles.spacer} />

      <View style={styles.actions}>
        {showViewToggle && onViewModeChange ? (
          <View style={[styles.toggle, { backgroundColor: colors.inputFill }]}>
            {(["plan", "chat"] as ViewMode[]).map((mode) => {
              const active = viewMode === mode;
              return (
                <Pressable
                  key={mode}
                  onPress={() => onViewModeChange(mode)}
                  style={[
                    styles.toggleItem,
                    active && { backgroundColor: colors.surface },
                  ]}
                >
                  <Ionicons
                    name={mode === "plan" ? "list" : "chatbubble-outline"}
                    size={16}
                    color={active ? colors.primary : colors.textSecondary}
                  />
                </Pressable>
              );
            })}
          </View>
        ) : null}

        {showChatActions ? (
          <>
            <Pressable onPress={onNewChat} hitSlop={8} style={styles.iconButton}>
              <MaterialCommunityIcons name="chat-plus" size={22} color={colors.primary} />
            </Pressable>
            <Pressable onPress={onOpenOptions} hitSlop={8} style={styles.iconButton}>
              <Ionicons name="ellipsis-vertical" size={20} color={colors.textPrimary} />
            </Pressable>
          </>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    gap: 8,
  },
  menuButton: {
    width: 32,
    alignItems: "flex-start",
  },
  spacer: {
    flex: 1,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  iconButton: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  toggle: {
    flexDirection: "row",
    borderRadius: 10,
    padding: 2,
    marginRight: 4,
  },
  toggleItem: {
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
});
