import {
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_600SemiBold,
} from "@expo-google-fonts/dm-sans";
import { DMMono_400Regular } from "@expo-google-fonts/dm-mono";
import {
  PlayfairDisplay_600SemiBold,
} from "@expo-google-fonts/playfair-display";

export const fontAssets = {
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_600SemiBold,
  DMMono_400Regular,
  PlayfairDisplay_600SemiBold,
};

export const fonts = {
  display: "PlayfairDisplay_600SemiBold",
  body: "DMSans_400Regular",
  bodyMedium: "DMSans_500Medium",
  bodySemiBold: "DMSans_600SemiBold",
  mono: "DMMono_400Regular",
} as const;
