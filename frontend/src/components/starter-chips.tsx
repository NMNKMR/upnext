import { useTheme } from "@/context/theme";
import { fonts } from "@/lib/fonts";
import { Pressable, StyleSheet, Text, View } from "react-native";

interface StarterChipsProps {
  prompts: string[];
  onSelect: (prompt: string) => void;
}

export default function StarterChips({ prompts, onSelect }: StarterChipsProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      {prompts.map((prompt) => (
        <Pressable
          key={prompt}
          onPress={() => onSelect(prompt)}
          style={[
            styles.chip,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <Text
            style={[
              styles.chipText,
              {
                color: colors.textPrimary,
                fontFamily: fonts.bodyMedium,
              },
            ]}
            numberOfLines={2}
          >
            {prompt}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 10,
    width: "100%",
    paddingHorizontal: 24,
  },
  chip: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  chipText: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
});
