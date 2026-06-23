import { useTheme } from "@/context/theme";
import { syncGitHub } from "@/lib/api/github";
import { USER } from "@/lib/constants/user";
import { fonts } from "@/lib/fonts";
import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const THEME_OPTIONS: ThemeMode[] = ["light", "dark", "system"];

export default function SettingsScreen() {
  const { colors, mode, toggleTheme } = useTheme();
  const insets = useSafeAreaInsets();
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  const handleGitHubSync = async () => {
    setSyncing(true);
    setSyncMessage(null);
    setSyncError(null);
    try {
      const result = await syncGitHub();
      setSyncMessage(`Synced ${result.repositoryCount} repositories`);
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : "GitHub sync failed");
    } finally {
      setSyncing(false);
    }
  };

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.background,
          paddingBottom: insets.bottom + 24,
        },
      ]}
    >
      <View style={styles.profile}>
        <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
          <Text style={[styles.avatarText, { color: colors.onPrimary, fontFamily: fonts.bodySemiBold }]}>
            {USER.initials}
          </Text>
        </View>
        <Text style={[styles.name, { color: colors.textPrimary, fontFamily: fonts.bodySemiBold }]}>
          {USER.name}
        </Text>
        <Text style={[styles.email, { color: colors.textSecondary, fontFamily: fonts.body }]}>
          {USER.email}
        </Text>
      </View>

      <View style={[styles.section, { borderColor: colors.border, backgroundColor: colors.surface }]}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary, fontFamily: fonts.bodySemiBold }]}>
          Integrations
        </Text>
        <Pressable
          onPress={handleGitHubSync}
          disabled={syncing}
          style={[styles.button, { backgroundColor: colors.inputFill, borderColor: colors.border }]}
        >
          {syncing ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <Text style={[styles.buttonText, { color: colors.textPrimary, fontFamily: fonts.bodyMedium }]}>
              Sync GitHub
            </Text>
          )}
        </Pressable>
        {syncMessage ? (
          <Text style={[styles.feedback, { color: colors.primary, fontFamily: fonts.mono }]}>
            {syncMessage}
          </Text>
        ) : null}
        {syncError ? (
          <Text style={[styles.feedback, { color: "#991B1B", fontFamily: fonts.body }]}>
            {syncError}
          </Text>
        ) : null}
      </View>

      <View style={[styles.section, { borderColor: colors.border, backgroundColor: colors.surface }]}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary, fontFamily: fonts.bodySemiBold }]}>
          Appearance
        </Text>
        <View style={styles.themeRow}>
          {THEME_OPTIONS.map((option) => {
            const active = mode === option;
            return (
              <Pressable
                key={option}
                onPress={() => toggleTheme(option)}
                style={[
                  styles.themeOption,
                  {
                    backgroundColor: active ? colors.primary : colors.inputFill,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.themeText,
                    {
                      color: active ? colors.onPrimary : colors.textPrimary,
                      fontFamily: fonts.bodyMedium,
                    },
                  ]}
                >
                  {option.charAt(0).toUpperCase() + option.slice(1)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
    gap: 20,
  },
  profile: {
    alignItems: "center",
    gap: 8,
    paddingVertical: 16,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 24,
  },
  name: {
    fontSize: 20,
  },
  email: {
    fontSize: 14,
  },
  section: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    gap: 12,
  },
  sectionTitle: {
    fontSize: 16,
  },
  button: {
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    borderWidth: 1,
  },
  buttonText: {
    fontSize: 15,
  },
  feedback: {
    fontSize: 12,
  },
  themeRow: {
    flexDirection: "row",
    gap: 8,
  },
  themeOption: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: "center",
  },
  themeText: {
    fontSize: 13,
  },
});
