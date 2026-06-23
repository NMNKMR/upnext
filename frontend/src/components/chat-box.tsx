import { useTheme } from "@/context/theme";
import { fonts } from "@/lib/fonts";
import { Ionicons } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import { useState, type RefObject } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type TextInput as TextInputType,
} from "react-native";

interface ChatBoxProps {
  value: string;
  onChange: (text: string) => void;
  onSend: () => void;
  onUploadResume?: (uri: string, name: string) => Promise<void>;
  disabled?: boolean;
  placeholder?: string;
  inputRef?: RefObject<TextInputType | null>;
}

export default function ChatBox({
  value,
  onChange,
  onSend,
  onUploadResume,
  disabled = false,
  placeholder = "Describe what you want to plan…",
  inputRef,
}: ChatBoxProps) {
  const { colors } = useTheme();
  const [uploading, setUploading] = useState(false);

  const handleUpload = async () => {
    if (!onUploadResume || disabled || uploading) return;

    const result = await DocumentPicker.getDocumentAsync({
      type: "application/pdf",
      copyToCacheDirectory: true,
    });

    if (result.canceled || !result.assets[0]) return;

    const asset = result.assets[0];
    setUploading(true);
    try {
      await onUploadResume(asset.uri, asset.name ?? "resume.pdf");
    } finally {
      setUploading(false);
    }
  };

  const canSend = value.trim().length > 0 && !disabled && !uploading;

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.surface, borderColor: colors.border, shadowColor: colors.shadow },
      ]}
    >
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.textSecondary}
        multiline
        editable={!disabled && !uploading}
        style={[
          styles.input,
          {
            color: colors.textPrimary,
            fontFamily: fonts.body,
          },
        ]}
      />

      <View style={styles.actions}>
        <Pressable
          onPress={handleUpload}
          disabled={disabled || uploading || !onUploadResume}
          style={styles.iconButton}
          hitSlop={8}
        >
          {uploading ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <Ionicons name="add" size={24} color={colors.primary} />
          )}
        </Pressable>

        <View style={styles.spacer} />

        <Pressable
          onPress={onSend}
          disabled={!canSend}
          style={[
            styles.sendButton,
            { backgroundColor: canSend ? colors.primary : colors.inputFill },
          ]}
          hitSlop={8}
        >
          <Ionicons
            name="arrow-up"
            size={18}
            color={canSend ? colors.onPrimary : colors.textSecondary}
          />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 8,
    marginHorizontal: 16,
    gap: 8,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1.84,
    elevation: 1,
  },
  input: {
    width: "100%",
    maxHeight: 120,
    minHeight: 36,
    paddingVertical: 4,
    paddingHorizontal: 4,
    fontSize: 16,
    lineHeight: 22,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
  },
  iconButton: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  spacer: {
    flex: 1,
  },
  sendButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
});
