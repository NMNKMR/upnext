import { useTheme } from "@/context/theme";
import { fonts } from "@/lib/fonts";
import { StyleSheet, Text, View } from "react-native";

interface PlanProgressProps {
  progress: number;
  status?: "draft" | "active" | "completed" | null;
  compact?: boolean;
}

export default function PlanProgress({
  progress,
  status,
  compact = false,
}: PlanProgressProps) {
  const { colors } = useTheme();
  const clamped = Math.max(0, Math.min(100, progress));

  const label =
    status === "draft"
      ? "Draft plan"
      : status === "completed" || clamped === 100
        ? "Completed"
        : `${clamped}% complete`;

  return (
    <View style={[styles.container, compact && styles.compact]}>
      <View style={styles.header}>
        <Text style={[styles.label, { color: colors.textSecondary, fontFamily: fonts.mono }]}>
          Progress
        </Text>
        <Text style={[styles.value, { color: colors.primary, fontFamily: fonts.bodySemiBold }]}>
          {label}
        </Text>
      </View>
      <View style={[styles.track, { backgroundColor: colors.inputFill }]}>
        <View
          style={[
            styles.fill,
            {
              backgroundColor: colors.primary,
              width: `${clamped}%`,
            },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
    marginBottom: 4,
  },
  compact: {
    marginBottom: 12,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  label: {
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  value: {
    fontSize: 13,
  },
  track: {
    height: 8,
    borderRadius: 999,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    borderRadius: 999,
  },
});
