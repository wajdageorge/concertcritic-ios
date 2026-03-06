import React from "react";
import { View, StyleSheet, Pressable, Image, Share, Platform } from "react-native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { ThemedText } from "@/components/ThemedText";
import { RatingStars } from "@/components/RatingStars";
import { Colors, Spacing, BorderRadius } from "@/constants/theme";
import type { Review } from "@/types";

interface ReviewCardProps {
  review: Review;
  onPress?: () => void;
  onUserPress?: () => void;
  onLikePress?: () => void;
  onDeletePress?: () => void;
  showDeleteButton?: boolean;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function ReviewCard({
  review,
  onPress,
  onUserPress,
  onLikePress,
  onDeletePress,
  showDeleteButton = false,
}: ReviewCardProps) {
  const scale = useSharedValue(1);
  const likeScale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const likeAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: likeScale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.98, { damping: 15 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15 });
  };

  const handleLikePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    likeScale.value = withSpring(1.3, { damping: 10 }, () => {
      likeScale.value = withSpring(1);
    });
    onLikePress?.();
  };

  const handleShare = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const shareText = `Check out this concert review of ${review.artistName} at ${review.venueName} on ConcertCritic!\n\nconcertcritic://review/${review.id}`;
    if (Platform.OS === "web") {
      if (navigator.share) {
        try {
          await navigator.share({ title: `${review.artistName} Concert Review`, text: shareText });
        } catch (_) {}
      } else {
        await navigator.clipboard.writeText(shareText);
      }
    } else {
      try {
        await Share.share({ message: shareText, title: `${review.artistName} Concert Review` });
      } catch (_) {}
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffHours < 1) return "Just now";
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  const formatConcertDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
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
      testID={`review-card-${review.id}`}
    >
      <View style={styles.header}>
        <Pressable onPress={onUserPress} style={styles.userInfo}>
          <View style={styles.avatar}>
            {review.user?.avatarUrl != null && review.user.avatarUrl.trim().length > 0 ? (
              <Image
                source={{ uri: review.user.avatarUrl.trim() }}
                style={{ width: 40, height: 40, borderRadius: 20 }}
              />
            ) : (
              <Feather name="user" size={20} color={Colors.dark.textSecondary} />
            )}
          </View>
          <View style={styles.userDetails}>
            <ThemedText style={styles.displayName}>
              {review.user?.displayName || "Anonymous"}
            </ThemedText>
            <ThemedText style={styles.timestamp}>
              {formatDate(review.createdAt)}
            </ThemedText>
          </View>
        </Pressable>
        {showDeleteButton ? (
          <Pressable
            onPress={onDeletePress}
            style={styles.deleteButton}
            hitSlop={8}
            testID={`delete-button-${review.id}`}
          >
            <Feather name="trash-2" size={18} color="#E84855" />
          </Pressable>
        ) : null}
      </View>

      <View style={styles.concertInfo}>
        <ThemedText style={styles.artistName}>{review.artistName}</ThemedText>
        <ThemedText style={styles.venueDate}>
          {review.venueName} • {formatConcertDate(review.concertDate)}
        </ThemedText>
      </View>

      <RatingStars rating={review.rating} size={16} />

      {review.content ? (
        <ThemedText style={styles.content} numberOfLines={4}>
          {review.content}
        </ThemedText>
      ) : null}

      {review.photos.length > 0 ? (
        <View style={styles.photosContainer}>
          {review.photos.slice(0, 4).map((photo, index) => (
            <Image
              key={index}
              source={{ uri: photo }}
              style={styles.photo}
            />
          ))}
        </View>
      ) : null}

      <View style={styles.actions}>
        <AnimatedPressable
          onPress={handleLikePress}
          style={[styles.actionButton, likeAnimatedStyle]}
          testID={`like-button-${review.id}`}
        >
          <Feather
            name="heart"
            size={18}
            color={review.isLiked ? "#E84855" : Colors.dark.textSecondary}
            style={review.isLiked ? styles.likedHeart : undefined}
          />
          <ThemedText
            style={[
              styles.actionText,
              review.isLiked && styles.likedText,
            ]}
          >
            {review.likesCount}
          </ThemedText>
        </AnimatedPressable>

        <View style={styles.actionButton}>
          <Feather
            name="message-circle"
            size={18}
            color={Colors.dark.textSecondary}
          />
          <ThemedText style={styles.actionText}>
            {review.commentsCount}
          </ThemedText>
        </View>

        <Pressable
          onPress={handleShare}
          style={styles.actionButton}
          hitSlop={8}
          testID={`share-button-${review.id}`}
        >
          <Feather name="share" size={18} color={Colors.dark.textSecondary} />
        </Pressable>
      </View>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.md,
  },
  userInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.dark.backgroundTertiary,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.sm,
    overflow: "hidden",
  },
  avatarImage: {
    width: "100%",
    height: "100%",
  },
  userDetails: {
    flex: 1,
  },
  displayName: {
    fontSize: 15,
    fontWeight: "600",
    color: Colors.dark.text,
  },
  timestamp: {
    fontSize: 13,
    color: Colors.dark.textSecondary,
  },
  deleteButton: {
    padding: Spacing.xs,
  },
  concertInfo: {
    marginBottom: Spacing.sm,
  },
  artistName: {
    fontSize: 18,
    fontWeight: "600",
    color: Colors.dark.text,
    marginBottom: 2,
  },
  venueDate: {
    fontSize: 14,
    color: Colors.dark.textSecondary,
  },
  content: {
    fontSize: 15,
    color: Colors.dark.text,
    marginTop: Spacing.sm,
    lineHeight: 22,
  },
  photosContainer: {
    flexDirection: "row",
    marginTop: Spacing.md,
    gap: Spacing.xs,
  },
  photo: {
    width: 70,
    height: 70,
    borderRadius: BorderRadius.xs,
  },
  actions: {
    flexDirection: "row",
    marginTop: Spacing.lg,
    gap: Spacing.xl,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  actionText: {
    fontSize: 14,
    color: Colors.dark.textSecondary,
  },
  likedText: {
    color: "#E84855",
  },
  likedHeart: {
    textShadowColor: "#E84855",
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 6,
  },
});
