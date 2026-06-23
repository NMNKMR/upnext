import { useTheme } from "@/context/theme";
import { fonts } from "@/lib/fonts";
import { Pressable, StyleSheet, Text } from "react-native";

interface ToastBannerProps {
  message: string;
  onDismiss?: () => void;
}

export default function ToastBanner({ message, onDismiss }: ToastBannerProps) {
  const { colors } = useTheme();

  return (
    <Pressable
      onPress={onDismiss}
      style={[styles.container, { backgroundColor: colors.surface, borderColor: colors.border }]}
    >
      <Text style={[styles.message, { color: colors.textPrimary, fontFamily: fonts.body }]}>
        {message}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginTop: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  message: {
    fontSize: 13,
    lineHeight: 18,
  },
});
