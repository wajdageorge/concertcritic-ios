import React, { useState } from "react";
import { View, StyleSheet, Pressable, Share, Platform, Modal } from "react-native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { ThemedText } from "@/components/ThemedText";
import { Colors, Spacing, BorderRadius } from "@/constants/theme";

export interface BadgeDef {
  id: string;
  icon: string;
  title: string;
  description: string;
}

export const BADGE_CATALOG: BadgeDef[] = [
  { id: "the_debut", icon: "edit-3", title: "The Debut", description: "You never forget your first time. This badge commemorates the start of your live music journal." },
  { id: "concert_fan", icon: "music", title: "Concert Fan", description: "You've attended 5 live concerts and earned your place in the crowd." },
  { id: "concert_enthusiast", icon: "award", title: "Concert Enthusiast", description: "A milestone of 10 concerts attended. You live for the encore." },
  { id: "super_fan", icon: "star", title: "Super Fan", description: "An incredible 25 concerts under your belt. You are the main character." },
  { id: "venue_vanguard", icon: "map-pin", title: "Venue Vanguard", description: "You're a regular at the local spots. You know the best views and the shortest lines." },
  { id: "variety_seeker", icon: "users", title: "Variety Seeker", description: "Seen 5 different artists perform. Your taste is as diverse as a festival lineup." },
  { id: "social_butterfly", icon: "heart", title: "Social Butterfly", description: "Connected with 10 fellow fans. Music is better with friends." },
];

const BADGE_REQUIREMENTS: Record<string, string> = {
  the_debut: "Log 1 concert to unlock",
  concert_fan: "Log 5 concerts to unlock",
  concert_enthusiast: "Log 10 concerts to unlock",
  super_fan: "Log 25 concerts to unlock",
  venue_vanguard: "Visit 5 unique venues to unlock",
  variety_seeker: "See 5 different artists to unlock",
  social_butterfly: "Follow 10 users to unlock",
};

interface BadgeItemProps {
  badge: BadgeDef;
  achieved: boolean;
  earnedAt?: string;
  username?: string;
}

function formatEarnedDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

function formatFullDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

export function BadgeItem({ badge, achieved, earnedAt, username }: BadgeItemProps) {
  const [modalVisible, setModalVisible] = useState(false);

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setModalVisible(true);
  };

  const handleShare = async () => {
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
    <>
      <Pressable
        style={styles.item}
        onPress={handlePress}
        accessibilityLabel={`${badge.title} badge${achieved ? " - earned" : " - locked"}`}
        testID={`badge-${badge.id}`}
      >
        <View style={[styles.iconCircle, achieved ? styles.iconEarned : styles.iconLocked]}>
          <Feather
            name={badge.icon as any}
            size={22}
            color={achieved ? Colors.dark.backgroundRoot : "#6B6B7B"}
          />
        </View>
        <ThemedText
          style={[styles.badgeName, !achieved && styles.badgeNameLocked]}
          numberOfLines={2}
        >
          {badge.title}
        </ThemedText>
        {achieved && earnedAt ? (
          <ThemedText style={styles.earnedDate}>
            {formatEarnedDate(earnedAt)}
          </ThemedText>
        ) : null}
      </Pressable>

      {modalVisible ? (
      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setModalVisible(false)}>
          <Pressable style={styles.modalContent} onPress={(e) => e.stopPropagation()}>
            <Pressable
              style={styles.modalClose}
              onPress={() => setModalVisible(false)}
              hitSlop={12}
              testID="button-close-badge-modal"
            >
              <Feather name="x" size={20} color={Colors.dark.textSecondary} />
            </Pressable>

            <View style={[styles.modalIcon, achieved ? styles.modalIconEarned : styles.modalIconLocked]}>
              <Feather
                name={badge.icon as any}
                size={40}
                color={achieved ? Colors.dark.backgroundRoot : "#6B6B7B"}
              />
            </View>

            <ThemedText style={styles.modalTitle}>{badge.title}</ThemedText>
            <ThemedText style={styles.modalDescription}>{badge.description}</ThemedText>

            {achieved && earnedAt ? (
              <View style={styles.modalDateRow}>
                <Feather name="calendar" size={14} color={Colors.dark.primary} />
                <ThemedText style={styles.modalDateText}>
                  Earned {formatFullDate(earnedAt)}
                </ThemedText>
              </View>
            ) : (
              <View style={styles.modalRequirement}>
                <Feather name="lock" size={14} color={Colors.dark.textSecondary} />
                <ThemedText style={styles.modalRequirementText}>
                  {BADGE_REQUIREMENTS[badge.id] || badge.description}
                </ThemedText>
              </View>
            )}

            {achieved ? (
              <Pressable style={styles.shareButton} onPress={handleShare} testID="button-share-badge">
                <Feather name="share" size={16} color={Colors.dark.backgroundRoot} />
                <ThemedText style={styles.shareButtonText}>Share Badge</ThemedText>
              </Pressable>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  item: {
    alignItems: "center",
    width: 88,
    paddingVertical: Spacing.md,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.sm,
  },
  iconEarned: {
    backgroundColor: Colors.dark.primary,
  },
  iconLocked: {
    backgroundColor: "#2A2A38",
  },
  badgeName: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.dark.text,
    textAlign: "center",
    lineHeight: 16,
  },
  badgeNameLocked: {
    color: "#6B6B7B",
  },
  earnedDate: {
    fontSize: 11,
    color: Colors.dark.textSecondary,
    marginTop: 2,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    justifyContent: "center",
    alignItems: "center",
    padding: Spacing.xl,
  },
  modalContent: {
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.lg,
    padding: Spacing.xl,
    alignItems: "center",
    width: "100%",
    maxWidth: 340,
    position: "relative",
  },
  modalClose: {
    position: "absolute",
    top: Spacing.md,
    right: Spacing.md,
  },
  modalIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.lg,
    marginTop: Spacing.sm,
  },
  modalIconEarned: {
    backgroundColor: Colors.dark.primary,
  },
  modalIconLocked: {
    backgroundColor: "#2A2A38",
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: Colors.dark.text,
    textAlign: "center",
    marginBottom: Spacing.sm,
  },
  modalDescription: {
    fontSize: 14,
    color: Colors.dark.textSecondary,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: Spacing.lg,
  },
  modalDateRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  modalDateText: {
    fontSize: 14,
    color: Colors.dark.primary,
    fontWeight: "600",
  },
  modalRequirement: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    backgroundColor: "#1A1A28",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.lg,
  },
  modalRequirementText: {
    fontSize: 13,
    color: Colors.dark.textSecondary,
    flex: 1,
  },
  shareButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    backgroundColor: Colors.dark.primary,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
  },
  shareButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.dark.backgroundRoot,
  },
});
