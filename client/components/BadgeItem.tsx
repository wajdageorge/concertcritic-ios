import React from "react";
import { View, StyleSheet, Pressable, Share, Platform } from "react-native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { ThemedText } from "@/components/ThemedText";
import { Colors, Spacing } from "@/constants/theme";

export interface BadgeDef {
  id: string;
  icon: string;
  title: string;
  description: string;
}

export const BADGE_CATALOG: BadgeDef[] = [
  { id: "the_debut", icon: "edit-3", title: "The Debut", description: "Log your first concert" },
  { id: "concert_fan", icon: "music", title: "Concert Fan", description: "Attend 5 concerts" },
  { id: "concert_enthusiast", icon: "award", title: "Concert Enthusiast", description: "Attend 10 concerts" },
  { id: "super_fan", icon: "star", title: "Super Fan", description: "Attend 25 concerts" },
  { id: "venue_vanguard", icon: "map-pin", title: "Venue Vanguard", description: "Visit 5 different venues" },
  { id: "variety_seeker", icon: "users", title: "Variety Seeker", description: "See 5 different artists" },
  { id: "social_butterfly", icon: "heart", title: "Social Butterfly", description: "Follow 10 users" },
];

interface BadgeItemProps {
  badge: BadgeDef;
  achieved: boolean;
  username?: string;
}

export function BadgeItem({ badge, achieved, username }: BadgeItemProps) {
  const handlePress = async () => {
    if (!achieved) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const shareText = `I earned the "${badge.title}" badge on ConcertCritic! ${badge.description}${username ? `\n\nconcertcritic://profile/${username}` : ""}`;

    try {
      if (Platform.OS === "web") {
        if (typeof navigator !== "undefined" && navigator.share) {
          await navigator.share({ title: `${badge.title} Badge`, text: shareText });
        } else if (typeof navigator !== "undefined" && navigator.clipboard) {
          await navigator.clipboard.writeText(shareText);
        }
      } else {
        await Share.share({ message: shareText, title: `${badge.title} Badge` });
      }
    } catch (_) {}
  };

  return (
    <Pressable
      style={[styles.item, !achieved && styles.locked]}
      onPress={achieved ? handlePress : undefined}
      accessibilityLabel={`${badge.title} badge${achieved ? " - earned" : " - locked"}`}
      testID={`badge-${badge.id}`}
    >
      <View style={[styles.icon, achieved && styles.iconAchieved]}>
        <Feather
          name={badge.icon as any}
          size={20}
          color={achieved ? Colors.dark.backgroundRoot : Colors.dark.textSecondary}
        />
      </View>
      <ThemedText
        style={[styles.title, !achieved && styles.titleLocked]}
        numberOfLines={1}
      >
        {badge.title}
      </ThemedText>
      {achieved ? (
        <Feather name="share" size={12} color={Colors.dark.textSecondary} />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  item: {
    alignItems: "center",
    width: 72,
    gap: Spacing.xs,
  },
  locked: {
    opacity: 0.4,
  },
  icon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.dark.backgroundSecondary,
    alignItems: "center",
    justifyContent: "center",
  },
  iconAchieved: {
    backgroundColor: Colors.dark.primary,
  },
  title: {
    fontSize: 11,
    color: Colors.dark.text,
    textAlign: "center",
  },
  titleLocked: {
    color: Colors.dark.textSecondary,
  },
});
