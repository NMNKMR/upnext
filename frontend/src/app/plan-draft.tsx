import PlanView from "@/components/plan-view";
import { useTheme } from "@/context/theme";
import { getPlan } from "@/lib/api/plans";
import { useChat } from "@/lib/hooks/use-chat";
import { fonts } from "@/lib/fonts";
import type { Plan, PlanDraft } from "@/lib/types/api";
import { normalizePlanDraft } from "@/lib/utils/plan";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function PlanDraftScreen() {
  const { planId: rawPlanId } = useLocalSearchParams<{ planId: string }>();
  const planId = Array.isArray(rawPlanId) ? rawPlanId[0] : rawPlanId;
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { planDraft, activateCurrentPlan } = useChat();
  const [plan, setPlan] = useState<Plan | PlanDraft | null>(planDraft);
  const [loading, setLoading] = useState(!planDraft);
  const [activating, setActivating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (planDraft) {
      setPlan(normalizePlanDraft(planDraft));
      setLoading(false);
      return;
    }

    if (!planId) {
      setLoading(false);
      return;
    }

    (async () => {
      setLoading(true);
      try {
        const fetched = await getPlan(planId);
        setPlan(normalizePlanDraft(fetched));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load plan");
      } finally {
        setLoading(false);
      }
    })();
  }, [planDraft, planId]);

  const handleApprove = async () => {
    if (!planId) {
      setError("Plan ID is missing");
      return;
    }
    setActivating(true);
    setError(null);
    try {
      await activateCurrentPlan(planId);
      router.back();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to activate plan");
    } finally {
      setActivating(false);
    }
  };

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.background,
          paddingBottom: insets.bottom + 16,
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors.primary} style={styles.loader} />
      ) : plan ? (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={[styles.title, { color: colors.textPrimary, fontFamily: fonts.bodySemiBold }]}>
            {plan.title}
          </Text>
          <PlanView plan={plan} compact scrollable={false} />
        </ScrollView>
      ) : (
        <Text style={[styles.error, { color: colors.textSecondary, fontFamily: fonts.body }]}>
          Plan not found
        </Text>
      )}

      {error ? (
        <Text style={[styles.error, { color: "#991B1B", fontFamily: fonts.body }]}>
          {error}
        </Text>
      ) : null}

      <Pressable
        onPress={handleApprove}
        disabled={activating || !plan}
        style={[
          styles.approveButton,
          { backgroundColor: activating ? colors.inputFill : colors.primary },
        ]}
      >
        {activating ? (
          <ActivityIndicator color={colors.onPrimary} />
        ) : (
          <Text style={[styles.approveText, { color: colors.onPrimary, fontFamily: fonts.bodySemiBold }]}>
            Approve plan
          </Text>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 24,
  },
  loader: {
    marginTop: 40,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 16,
  },
  title: {
    fontSize: 20,
    marginBottom: 8,
  },
  error: {
    textAlign: "center",
    marginTop: 16,
    fontSize: 14,
  },
  approveButton: {
    marginTop: 12,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
  },
  approveText: {
    fontSize: 15,
  },
});
