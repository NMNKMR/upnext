import { useTheme } from "@/context/theme";
import { fonts } from "@/lib/fonts";
import { Ionicons } from "@expo/vector-icons";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface ChatOptionsMenuProps {
  visible: boolean;
  title: string;
  onClose: () => void;
  onDelete: () => void;
  deleting?: boolean;
  canDelete?: boolean;
}

export default function ChatOptionsMenu({
  visible,
  title,
  onClose,
  onDelete,
  deleting = false,
  canDelete = true,
}: ChatOptionsMenuProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <View
          style={[
            styles.menu,
            {
              top: insets.top + 12,
              backgroundColor: colors.surface,
              borderColor: colors.border,
              shadowColor: colors.shadow,
            },
          ]}
        >
          <Pressable onPress={(e) => e.stopPropagation()}>
            <Text
              style={[
                styles.titleLabel,
                { color: colors.textSecondary, fontFamily: fonts.mono },
              ]}
            >
              Conversation
            </Text>
            <Text
              style={[
                styles.title,
                { color: colors.textPrimary, fontFamily: fonts.bodySemiBold },
              ]}
              numberOfLines={3}
            >
              {title}
            </Text>

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            <Pressable
              onPress={onDelete}
              disabled={deleting || !canDelete}
              style={[styles.deleteRow, !canDelete && styles.disabledRow]}
            >
              {deleting ? (
                <ActivityIndicator size="small" color="#DC2626" />
              ) : (
                <>
                  <Ionicons name="trash-outline" size={18} color={canDelete ? "#DC2626" : colors.textSecondary} />
                  <Text
                    style={[
                      styles.deleteText,
                      {
                        fontFamily: fonts.bodyMedium,
                        color: canDelete ? "#DC2626" : colors.textSecondary,
                      },
                    ]}
                  >
                    Delete conversation
                  </Text>
                </>
              )}
            </Pressable>
          </Pressable>
        </View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.2)",
  },
  menu: {
    position: "absolute",
    right: 16,
    width: 260,
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 6,
  },
  titleLabel: {
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  title: {
    fontSize: 15,
    lineHeight: 21,
  },
  divider: {
    height: 1,
    marginVertical: 14,
  },
  deleteRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 24,
  },
  deleteText: {
    fontSize: 15,
  },
  disabledRow: {
    opacity: 0.5,
  },
});
