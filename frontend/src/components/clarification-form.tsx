import { useTheme } from "@/context/theme";
import { fonts } from "@/lib/fonts";
import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

interface ClarificationFormProps {
  questions: string[];
  onSubmit: (answers: string) => void;
  onSkip: () => void;
  disabled?: boolean;
}

export default function ClarificationForm({
  questions,
  onSubmit,
  onSkip,
  disabled = false,
}: ClarificationFormProps) {
  const { colors } = useTheme();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<string[]>(() => questions.map(() => ""));

  useEffect(() => {
    setCurrentIndex(0);
    setAnswers(questions.map(() => ""));
  }, [questions]);

  const total = questions.length;
  const currentQuestion = questions[currentIndex] ?? "";
  const currentAnswer = answers[currentIndex] ?? "";
  const isLast = currentIndex === total - 1;
  const isFirst = currentIndex === 0;

  const hasAnyAnswer = useMemo(
    () => answers.some((answer) => answer.trim().length > 0),
    [answers],
  );

  const updateAnswer = (text: string) => {
    const next = [...answers];
    next[currentIndex] = text;
    setAnswers(next);
  };

  const buildPayload = (source = answers) =>
    questions
      .map((question, index) => {
        const answer = source[index]?.trim();
        if (!answer) return null;
        return `${question}\n${answer}`;
      })
      .filter(Boolean)
      .join("\n\n");

  const submitAnswers = (source = answers) => {
    const payload = buildPayload(source);
    if (payload) onSubmit(payload);
    else onSkip();
  };

  const handleNext = () => {
    if (isLast) {
      submitAnswers();
      return;
    }
    if (!currentAnswer.trim()) return;
    setCurrentIndex((index) => Math.min(index + 1, total - 1));
  };

  const handlePrev = () => {
    setCurrentIndex((index) => Math.max(index - 1, 0));
  };

  const handleSkipQuestion = () => {
    const nextAnswers = [...answers];
    nextAnswers[currentIndex] = "";
    setAnswers(nextAnswers);

    if (isLast) {
      submitAnswers(nextAnswers);
      return;
    }

    setCurrentIndex((index) => Math.min(index + 1, total - 1));
  };

  const canAdvance = isLast ? hasAnyAnswer : currentAnswer.trim().length > 0;

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      <View style={styles.header}>
        <Text style={[styles.step, { color: colors.textSecondary, fontFamily: fonts.mono }]}>
          Question {currentIndex + 1} of {total}
        </Text>
        <Pressable onPress={onSkip} disabled={disabled} hitSlop={8}>
          <Text style={[styles.skipAll, { color: colors.textSecondary, fontFamily: fonts.bodyMedium }]}>
            Skip all
          </Text>
        </Pressable>
      </View>

      <Text style={[styles.question, { color: colors.textPrimary, fontFamily: fonts.bodySemiBold }]}>
        {currentQuestion}
      </Text>

      <TextInput
        value={currentAnswer}
        onChangeText={updateAnswer}
        editable={!disabled}
        placeholder="Type your answer"
        placeholderTextColor={colors.textSecondary}
        multiline
        style={[
          styles.input,
          {
            backgroundColor: colors.inputFill,
            color: colors.textPrimary,
            fontFamily: fonts.body,
          },
        ]}
      />

      <View style={styles.actions}>
        <Pressable
          onPress={handleSkipQuestion}
          disabled={disabled}
          style={[styles.secondaryButton, { borderColor: colors.border }]}
        >
          <Text style={[styles.secondaryText, { color: colors.textSecondary, fontFamily: fonts.bodyMedium }]}>
            Skip
          </Text>
        </Pressable>

        <View style={styles.navGroup}>
          <Pressable
            onPress={handlePrev}
            disabled={disabled || isFirst}
            style={[
              styles.navButton,
              { borderColor: colors.border, opacity: isFirst ? 0.4 : 1 },
            ]}
          >
            <Ionicons name="chevron-back" size={18} color={colors.textPrimary} />
          </Pressable>

          <Pressable
            onPress={handleNext}
            disabled={disabled || !canAdvance}
            style={[
              styles.primaryButton,
              {
                backgroundColor: canAdvance ? colors.primary : colors.inputFill,
              },
            ]}
          >
            <Text
              style={[
                styles.primaryText,
                {
                  color: canAdvance ? colors.onPrimary : colors.textSecondary,
                  fontFamily: fonts.bodySemiBold,
                },
              ]}
            >
              {isLast ? "Submit" : "Next"}
            </Text>
            {!isLast ? (
              <Ionicons
                name="chevron-forward"
                size={16}
                color={canAdvance ? colors.onPrimary : colors.textSecondary}
              />
            ) : null}
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    gap: 12,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  step: {
    fontSize: 12,
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  skipAll: {
    fontSize: 13,
  },
  question: {
    fontSize: 16,
    lineHeight: 24,
  },
  input: {
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    minHeight: 88,
    textAlignVertical: "top",
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 4,
  },
  secondaryButton: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryText: {
    fontSize: 14,
  },
  navGroup: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  navButton: {
    width: 42,
    height: 42,
    borderWidth: 1,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryButton: {
    flex: 1,
    minHeight: 42,
    borderRadius: 12,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  primaryText: {
    fontSize: 14,
  },
});
