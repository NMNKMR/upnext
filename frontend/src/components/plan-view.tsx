import PlanProgress from "@/components/plan-progress";
import { useTheme } from "@/context/theme";
import { updateTask } from "@/lib/api/plans";
import { fonts } from "@/lib/fonts";
import type { Plan, PlanDraft } from "@/lib/types/api";
import { computePlanProgress, normalizePlanDraft } from "@/lib/utils/plan";
import { openResource, resourceIcon } from "@/lib/utils/resources";
import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

interface PlanViewProps {
  plan: Plan | PlanDraft;
  planId?: string;
  interactive?: boolean;
  onPlanUpdated?: (plan: Plan) => void;
  compact?: boolean;
  scrollable?: boolean;
  showProgress?: boolean;
}

export default function PlanView({
  plan,
  planId,
  interactive = false,
  onPlanUpdated,
  compact = false,
  scrollable = true,
  showProgress = true,
}: PlanViewProps) {
  const { colors } = useTheme();
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);
  const safePlan = normalizePlanDraft(plan);
  const progress = computePlanProgress(safePlan);
  const planStatus = "_id" in safePlan ? safePlan.status : "draft";

  const handleToggleTask = async (taskId: string, completed: boolean) => {
    if (!planId || !interactive || !("_id" in plan)) return;

    setUpdatingTaskId(taskId);
    try {
      const updated = await updateTask(planId, taskId, completed);
      onPlanUpdated?.(updated);
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const content = (
    <>
      {!compact && (
        <>
          <Text
            style={[
              styles.title,
              { color: colors.textPrimary, fontFamily: fonts.bodySemiBold },
            ]}
          >
            {safePlan.title}
          </Text>
          <Text
            style={[
              styles.goal,
              { color: colors.textSecondary, fontFamily: fonts.body },
            ]}
          >
            {safePlan.goal}
          </Text>
          <Text
            style={[
              styles.duration,
              { color: colors.primary, fontFamily: fonts.mono },
            ]}
          >
            {safePlan.estimatedDuration}
          </Text>
        </>
      )}

      {showProgress && progress !== null ? (
        <PlanProgress
          progress={progress}
          status={planStatus}
          compact={compact}
        />
      ) : null}

      {safePlan.phases.map((phase, phaseIndex) => (
        <View key={`${phase.title}-${phaseIndex}`} style={styles.phase}>
          <Text
            style={[
              styles.phaseTitle,
              { color: colors.textPrimary, fontFamily: fonts.bodySemiBold },
            ]}
          >
            {phase.title}
          </Text>

          {phase.objectives?.length > 0 && (
            <View style={styles.objectives}>
              {phase.objectives.map((objective, objectiveIndex) => (
                <Text
                  key={`${phaseIndex}-objective-${objectiveIndex}`}
                  style={[
                    styles.objective,
                    { color: colors.textSecondary, fontFamily: fonts.body },
                  ]}
                >
                  • {objective}
                </Text>
              ))}
            </View>
          )}

          {phase.days.map((day, dayIndex) => (
            <View key={`${day.title}-${dayIndex}`} style={styles.day}>
              <Text
                style={[
                  styles.dayTitle,
                  { color: colors.textPrimary, fontFamily: fonts.bodyMedium },
                ]}
              >
                {day.title}
              </Text>

              {day.tasks.map((task, taskIndex) => {
                const taskId =
                  "_id" in task
                    ? task._id
                    : `${phaseIndex}-${dayIndex}-${taskIndex}`;
                const completed = "_id" in task ? task.completed : false;
                const isUpdating = updatingTaskId === taskId;
                const taskTitle =
                  typeof task.title === "string" ? task.title : "Task";
                const resources = Array.isArray(task.resources)
                  ? task.resources.filter(
                      (r): r is string =>
                        typeof r === "string" && r.trim().length > 0,
                    )
                  : [];

                return (
                  <View
                    key={taskId}
                    style={[styles.taskRow, { borderColor: colors.border }]}
                  >
                    {interactive && "_id" in task ? (
                      <Pressable
                        onPress={() => handleToggleTask(task._id, !completed)}
                        disabled={isUpdating}
                        hitSlop={6}
                        style={styles.checkboxButton}
                      >
                        {isUpdating ? (
                          <ActivityIndicator
                            size="small"
                            color={colors.primary}
                          />
                        ) : (
                          <Ionicons
                            name={completed ? "checkbox" : "square-outline"}
                            size={20}
                            color={
                              completed ? colors.primary : colors.textSecondary
                            }
                          />
                        )}
                      </Pressable>
                    ) : (
                      <Ionicons
                        name="ellipse-outline"
                        size={12}
                        color={colors.textSecondary}
                      />
                    )}

                    <View style={styles.taskContent}>
                      <View style={styles.taskTitleContainer}>
                        <Text
                          style={[
                            styles.taskTitle,
                            {
                              color: colors.textPrimary,
                              fontFamily: fonts.bodyMedium,
                              textDecorationLine: completed
                                ? "line-through"
                                : "none",
                              opacity: completed ? 0.6 : 1,
                            },
                          ]}
                        >
                          {taskTitle}
                        </Text>
                        {resources.length > 0 ? (
                          <View style={styles.resourcesRow}>
                            {resources.map((url, resourceIndex) => (
                              <Pressable
                                key={`${taskId}-resource-${resourceIndex}`}
                                onPress={() => void openResource(url)}
                                hitSlop={8}
                                style={[
                                  styles.resourceButton,
                                  { backgroundColor: colors.inputFill },
                                ]}
                              >
                                <Ionicons
                                  name={resourceIcon(url)}
                                  size={16}
                                  color={colors.primary}
                                />
                              </Pressable>
                            ))}
                          </View>
                        ) : null}
                      </View>
                      {!compact &&
                      typeof task.description === "string" &&
                      task.description ? (
                        <Text
                          style={[
                            styles.taskDescription,
                            {
                              color: colors.textSecondary,
                              fontFamily: fonts.body,
                            },
                          ]}
                        >
                          {task.description}
                        </Text>
                      ) : null}
                      {!compact &&
                      typeof task.estimatedTime === "string" &&
                      task.estimatedTime ? (
                        <Text
                          style={[
                            styles.taskMeta,
                            { color: colors.primary, fontFamily: fonts.mono },
                          ]}
                        >
                          {task.estimatedTime}
                        </Text>
                      ) : null}
                    </View>
                  </View>
                );
              })}
            </View>
          ))}
        </View>
      ))}
    </>
  );

  if (!scrollable) {
    return (
      <View style={[styles.container, compact && styles.compactContainer]}>
        {content}
      </View>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={[
        styles.container,
        compact && styles.compactContainer,
      ]}
      showsVerticalScrollIndicator={false}
    >
      {content}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: 16,
    paddingHorizontal: 16,
    paddingBottom: 24,
    gap: 16,
  },
  compactContainer: {
    paddingTop: 8,
    paddingHorizontal: 0,
  },
  title: {
    fontSize: 22,
    lineHeight: 28,
  },
  goal: {
    fontSize: 15,
    lineHeight: 22,
  },
  duration: {
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  phase: {
    gap: 10,
  },
  phaseTitle: {
    fontSize: 18,
  },
  objectives: {
    gap: 4,
    paddingLeft: 4,
  },
  objective: {
    fontSize: 14,
    lineHeight: 20,
  },
  day: {
    gap: 8,
    marginTop: 4,
  },
  dayTitle: {
    fontSize: 15,
  },
  taskRow: {
    flexDirection: "row",
    gap: 10,
    alignItems: "flex-start",
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  checkboxButton: {
    width: 24,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  taskContent: {
    flex: 1,
    gap: 4,
  },
  taskTitleContainer: {
    flexDirection: "row",
    gap: 4,
    justifyContent: "space-between",
  },
  taskTitle: {
    fontSize: 14,
    lineHeight: 20,
    maxWidth: '85%',
  },
  taskDescription: {
    fontSize: 13,
    lineHeight: 18,
  },
  taskMeta: {
    fontSize: 11,
  },
  resourcesRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 4,
  },
  resourceButton: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
});
