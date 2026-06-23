import { useTheme } from "@/context/theme";
import { LinearGradient } from "expo-linear-gradient";
import { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** Extra space below the chat box, on top of the safe-area inset. */
const FOOTER_BOTTOM_EXTRA = 12;

interface KeyboardScreenProps {
  children: ReactNode;
  footer?: ReactNode;
}

export default function KeyboardScreen({ children, footer }: KeyboardScreenProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const bottomPadding = Math.max(insets.bottom + FOOTER_BOTTOM_EXTRA, 24);

  return (
    <KeyboardAvoidingView style={styles.root} behavior="padding">
      <View style={styles.content}>{children}</View>

      {footer ? (
        <View>
          <LinearGradient
            colors={["transparent", colors.background]}
            style={styles.gradient}
            pointerEvents="none"
          />
          <View
            style={[
              styles.footerInner,
              {
                backgroundColor: colors.background,
                paddingBottom: bottomPadding,
              },
            ]}
          >
            {footer}
          </View>
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  gradient: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 28,
  },
  footerInner: {
    paddingTop: 8,
  },
});
