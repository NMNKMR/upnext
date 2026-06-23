import PlanView from "@/components/plan-view";
import { useTheme } from "@/context/theme";
import { getPlan } from "@/lib/api/plans";
import { useChat } from "@/lib/hooks/use-chat";
import { fonts } from "@/lib/fonts";
import type { Plan, PlanDraft } from "@/lib/types/api";
import { normalizePlanDraft } from "@/lib/utils/plan";
import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface PlanDraftSheetProps {
  visible: boolean;
  planId?: string;
  onClose: () => void;
  onApproved?: () => void;
}

export default function PlanDraftSheet({
  visible,
  planId,
  onClose,
  onApproved,
}: PlanDraftSheetProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { planDraft, activateCurrentPlan } = useChat();
  const [plan, setPlan] = useState<Plan | PlanDraft | null>(null);
  const [loading, setLoading] = useState(false);
  const [activating, setActivating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;

    if (planDraft) {
      setPlan(normalizePlanDraft(planDraft));
      setLoading(false);
      setError(null);
      return;
    }

    if (!planId) {
      setPlan(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const fetched = await getPlan(planId);
        if (!cancelled) {
          setPlan(normalizePlanDraft(fetched));
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load plan");
          setPlan(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [visible, planDraft, planId]);

  const handleApprove = async () => {
    if (!planId) {
      setError("Plan ID is missing");
      return;
    }

    setActivating(true);
    setError(null);
    try {
      await activateCurrentPlan(planId);
      onApproved?.();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to activate plan");
    } finally {
      setActivating(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.container,
          {
            backgroundColor: colors.background,
            paddingTop: insets.top + 8,
            paddingBottom: insets.bottom + 16,
          },
        ]}
      >
        <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: colors.textPrimary, fontFamily: fonts.bodySemiBold }]}>
            Plan draft
          </Text>
          <Pressable onPress={onClose} hitSlop={10} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={colors.textPrimary} />
          </Pressable>
        </View>

        {loading ? (
          <ActivityIndicator color={colors.primary} style={styles.loader} />
        ) : plan ? (
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <Text style={[styles.title, { color: colors.textPrimary, fontFamily: fonts.bodySemiBold }]}>
              {plan.title}
            </Text>
            <Text style={[styles.goal, { color: colors.textSecondary, fontFamily: fonts.body }]}>
              {plan.goal}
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
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  headerTitle: {
    fontSize: 18,
  },
  closeButton: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  loader: {
    marginTop: 40,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 16,
    gap: 8,
  },
  title: {
    fontSize: 20,
    lineHeight: 26,
  },
  goal: {
    fontSize: 15,
    lineHeight: 22,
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
