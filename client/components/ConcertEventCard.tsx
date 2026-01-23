import React from "react";
import { View, StyleSheet, Pressable } from "react-native";
import { Feather } from "@expo/vector-icons";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { ThemedText } from "@/components/ThemedText";
import { Colors, Spacing, BorderRadius } from "@/constants/theme";
import type { ConcertEvent } from "@/types";

interface ConcertEventCardProps {
  concert: ConcertEvent;
  onPress?: () => void;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function ConcertEventCard({ concert, onPress }: ConcertEventCardProps) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.98, { damping: 15 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15 });
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[styles.container, animatedStyle]}
      testID={`concert-card-${concert.id}`}
    >
      <View style={styles.dateContainer}>
        <ThemedText style={styles.dateMonth}>
          {new Date(concert.date).toLocaleDateString("en-US", { month: "short" }).toUpperCase()}
        </ThemedText>
        <ThemedText style={styles.dateDay}>
          {new Date(concert.date).getDate()}
        </ThemedText>
      </View>

      <View style={styles.details}>
        <ThemedText style={styles.artistName}>{concert.artistName}</ThemedText>
        <View style={styles.venueRow}>
          <Feather name="map-pin" size={12} color={Colors.dark.textSecondary} />
          <ThemedText style={styles.venueName} numberOfLines={1}>
            {concert.venueName}
          </ThemedText>
        </View>
        {concert.city ? (
          <ThemedText style={styles.city}>{concert.city}</ThemedText>
        ) : null}
      </View>

      <Feather name="chevron-right" size={20} color={Colors.dark.textSecondary} />
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  dateContainer: {
    width: 50,
    height: 50,
    backgroundColor: Colors.dark.primary,
    borderRadius: BorderRadius.xs,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  dateMonth: {
    fontSize: 10,
    fontWeight: "700",
    color: Colors.dark.text,
    letterSpacing: 0.5,
  },
  dateDay: {
    fontSize: 20,
    fontWeight: "700",
    color: Colors.dark.text,
    marginTop: -2,
  },
  details: {
    flex: 1,
  },
  artistName: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.dark.text,
    marginBottom: 4,
  },
  venueRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  venueName: {
    fontSize: 14,
    color: Colors.dark.textSecondary,
    flex: 1,
  },
  city: {
    fontSize: 13,
    color: Colors.dark.textSecondary,
    marginTop: 2,
  },
});
