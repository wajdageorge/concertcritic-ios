import React, { useEffect } from "react";
import { View, StyleSheet } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  interpolate,
} from "react-native-reanimated";
import { Colors, Spacing, BorderRadius } from "@/constants/theme";

interface SkeletonLoaderProps {
  type?: "review" | "concert" | "user";
  count?: number;
}

function SkeletonItem({ type }: { type: string }) {
  const shimmer = useSharedValue(0);

  useEffect(() => {
    shimmer.value = withRepeat(withTiming(1, { duration: 1500 }), -1, false);
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: interpolate(shimmer.value, [0, 0.5, 1], [0.3, 0.6, 0.3]),
  }));

  if (type === "review") {
    return (
      <Animated.View style={[styles.reviewCard, animatedStyle]}>
        <View style={styles.reviewHeader}>
          <View style={styles.avatarSkeleton} />
          <View style={styles.headerTextContainer}>
            <View style={styles.nameSkeleton} />
            <View style={styles.timeSkeleton} />
          </View>
        </View>
        <View style={styles.titleSkeleton} />
        <View style={styles.subtitleSkeleton} />
        <View style={styles.starsSkeleton} />
        <View style={styles.contentSkeleton} />
        <View style={styles.contentSkeleton2} />
      </Animated.View>
    );
  }

  if (type === "concert") {
    return (
      <Animated.View style={[styles.concertCard, animatedStyle]}>
        <View style={styles.dateSkeleton} />
        <View style={styles.concertDetails}>
          <View style={styles.titleSkeleton} />
          <View style={styles.venueSkeleton} />
        </View>
      </Animated.View>
    );
  }

  return (
    <Animated.View style={[styles.userCard, animatedStyle]}>
      <View style={styles.userAvatarSkeleton} />
      <View style={styles.userDetails}>
        <View style={styles.nameSkeleton} />
        <View style={styles.usernameSkeleton} />
      </View>
    </Animated.View>
  );
}

export function SkeletonLoader({ type = "review", count = 3 }: SkeletonLoaderProps) {
  return (
    <View>
      {Array.from({ length: count }).map((_, index) => (
        <SkeletonItem key={index} type={type} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  reviewCard: {
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  reviewHeader: {
    flexDirection: "row",
    marginBottom: Spacing.md,
  },
  avatarSkeleton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.dark.backgroundTertiary,
    marginRight: Spacing.sm,
  },
  headerTextContainer: {
    flex: 1,
    justifyContent: "center",
  },
  nameSkeleton: {
    width: 100,
    height: 14,
    borderRadius: 4,
    backgroundColor: Colors.dark.backgroundTertiary,
    marginBottom: 6,
  },
  timeSkeleton: {
    width: 60,
    height: 12,
    borderRadius: 4,
    backgroundColor: Colors.dark.backgroundTertiary,
  },
  titleSkeleton: {
    width: "70%",
    height: 18,
    borderRadius: 4,
    backgroundColor: Colors.dark.backgroundTertiary,
    marginBottom: 6,
  },
  subtitleSkeleton: {
    width: "50%",
    height: 14,
    borderRadius: 4,
    backgroundColor: Colors.dark.backgroundTertiary,
    marginBottom: Spacing.sm,
  },
  starsSkeleton: {
    width: 100,
    height: 16,
    borderRadius: 4,
    backgroundColor: Colors.dark.backgroundTertiary,
    marginBottom: Spacing.sm,
  },
  contentSkeleton: {
    width: "100%",
    height: 14,
    borderRadius: 4,
    backgroundColor: Colors.dark.backgroundTertiary,
    marginBottom: 6,
  },
  contentSkeleton2: {
    width: "80%",
    height: 14,
    borderRadius: 4,
    backgroundColor: Colors.dark.backgroundTertiary,
  },
  concertCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  dateSkeleton: {
    width: 50,
    height: 50,
    borderRadius: BorderRadius.xs,
    backgroundColor: Colors.dark.backgroundTertiary,
    marginRight: Spacing.md,
  },
  concertDetails: {
    flex: 1,
  },
  venueSkeleton: {
    width: "60%",
    height: 14,
    borderRadius: 4,
    backgroundColor: Colors.dark.backgroundTertiary,
  },
  userCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  userAvatarSkeleton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: Colors.dark.backgroundTertiary,
    marginRight: Spacing.md,
  },
  userDetails: {
    flex: 1,
  },
  usernameSkeleton: {
    width: 80,
    height: 14,
    borderRadius: 4,
    backgroundColor: Colors.dark.backgroundTertiary,
  },
});
