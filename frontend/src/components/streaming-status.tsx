import { useTheme } from "@/context/theme";
import { getPlannerStepLabel } from "@/lib/constants/planner-steps";
import { fonts } from "@/lib/fonts";
import { Ionicons } from "@expo/vector-icons";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

interface StreamingStatusProps {
  statusMessage?: string | null;
  statusStep?: string | null;
  completedSteps?: string[];
}

interface TimelineStepProps {
  label: string;
  state: "completed" | "active";
  showConnector: boolean;
  primary: string;
  textPrimary: string;
  textSecondary: string;
  border: string;
}

function TimelineStep({
  label,
  state,
  showConnector,
  primary,
  textPrimary,
  textSecondary,
  border,
}: TimelineStepProps) {
  const isCompleted = state === "completed";

  return (
    <View style={styles.step}>
      <View style={styles.iconColumn}>
        <View
          style={[
            styles.iconWrap,
            {
              borderColor: isCompleted ? primary : border,
              backgroundColor: isCompleted ? primary : "transparent",
            },
          ]}
        >
          {isCompleted ? (
            <Ionicons name="checkmark" size={12} color="#FFFFFF" />
          ) : (
            <ActivityIndicator size="small" color={primary} />
          )}
        </View>
        {showConnector ? (
          <View style={[styles.connector, { backgroundColor: primary }]} />
        ) : null}
      </View>

      <Text
        style={[
          styles.label,
          {
            color: isCompleted ? textSecondary : textPrimary,
            fontFamily: isCompleted ? fonts.body : fonts.bodyMedium,
            opacity: isCompleted ? 0.8 : 1,
          },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

export default function StreamingStatus({
  statusMessage,
  statusStep,
  completedSteps = [],
}: StreamingStatusProps) {
  const { colors } = useTheme();
  const activeLabel = getPlannerStepLabel(statusStep, statusMessage ?? "Thinking...");

  return (
    <View style={styles.container}>
      {completedSteps.map((step) => (
        <TimelineStep
          key={step}
          label={getPlannerStepLabel(step)}
          state="completed"
          showConnector
          primary={colors.primary}
          textPrimary={colors.textPrimary}
          textSecondary={colors.textSecondary}
          border={colors.border}
        />
      ))}

      <TimelineStep
        label={activeLabel}
        state="active"
        showConnector={false}
        primary={colors.primary}
        textPrimary={colors.textPrimary}
        textSecondary={colors.textSecondary}
        border={colors.border}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 4,
    minWidth: 240,
  },
  step: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  iconColumn: {
    width: 22,
    alignItems: "center",
  },
  iconWrap: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  connector: {
    width: 2,
    height: 18,
    marginTop: 4,
    marginBottom: 2,
    borderRadius: 1,
    opacity: 0.5,
  },
  label: {
    flex: 1,
    fontSize: 14,
    lineHeight: 22,
    paddingTop: 1,
    paddingBottom: 10,
  },
});
