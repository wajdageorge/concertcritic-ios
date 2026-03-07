import React, { useState } from "react";
import {
  View,
  StyleSheet,
  Pressable,
  Image,
  ScrollView,
  Modal,
  Dimensions,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { ThemedText } from "@/components/ThemedText";
import { RatingStars } from "@/components/RatingStars";
import { Colors, Spacing, BorderRadius } from "@/constants/theme";
import type { Review } from "@/types";

const SCREEN_WIDTH = Dimensions.get("window").width;

interface ReviewCardProps {
  review: Review;
  onPress?: () => void;
  onLikePress?: () => void;
  onDeletePress?: () => void;
  onUserPress?: () => void;
  showDeleteButton?: boolean;
}

export function ReviewCard({
  review,
  onPress,
  onLikePress,
  onDeletePress,
  onUserPress,
  showDeleteButton = false,
}: ReviewCardProps) {
  const [fullscreenPhoto, setFullscreenPhoto] = useState<string | null>(null);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffHours < 1) return "Just now";
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
    });
  };

  const formatConcertDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const handleLike = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onLikePress?.();
  };

  const handleDelete = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onDeletePress?.();
  };

  const photos = review.photos || [];
  const hasPhotos = photos.length > 0;

  return (
    <Pressable
      style={styles.card}
      onPress={onPress}
      testID={`card-review-${review.id}`}
    >
      <View style={styles.header}>
        <Pressable
          style={styles.userInfo}
          onPress={onUserPress}
          hitSlop={8}
          testID={`button-user-${review.userId}`}
        >
          {review.user?.avatarUrl ? (
            <Image
              source={{ uri: review.user.avatarUrl }}
              style={styles.avatar}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Feather name="user" size={16} color={Colors.dark.textSecondary} />
            </View>
          )}
          <View style={styles.userMeta}>
            <ThemedText style={styles.displayName}>
              {review.user?.displayName || review.user?.username || "User"}
            </ThemedText>
            {review.user?.username ? (
              <ThemedText style={styles.username}>
                @{review.user.username}
              </ThemedText>
            ) : null}
          </View>
        </Pressable>
        <ThemedText style={styles.timestamp}>
          {formatDate(review.createdAt)}
        </ThemedText>
      </View>

      <View style={styles.concertInfo}>
        <View style={styles.concertRow}>
          <Feather name="music" size={14} color={Colors.dark.primary} />
          <ThemedText style={styles.artistName} numberOfLines={1}>
            {review.artistName}
          </ThemedText>
        </View>
        <View style={styles.concertRow}>
          <Feather name="map-pin" size={14} color={Colors.dark.textSecondary} />
          <ThemedText style={styles.venueName} numberOfLines={1}>
            {review.venueName}
          </ThemedText>
          <ThemedText style={styles.concertDate}>
            {formatConcertDate(review.concertDate)}
          </ThemedText>
        </View>
      </View>

      <View style={styles.ratingRow}>
        <RatingStars rating={review.rating} size={18} />
        <ThemedText style={styles.ratingValue}>
          {Number.isInteger(review.rating)
            ? review.rating
            : review.rating.toFixed(1)}
        </ThemedText>
      </View>

      {review.content ? (
        <ThemedText style={styles.reviewText} numberOfLines={4}>
          {review.content}
        </ThemedText>
      ) : null}

      {hasPhotos ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.photoScroll}
          contentContainerStyle={styles.photoScrollContent}
        >
          {photos.map((photoUrl, index) => (
            <Pressable
              key={`photo-${index}`}
              onPress={() => setFullscreenPhoto(photoUrl)}
              testID={`photo-${review.id}-${index}`}
            >
              <Image
                source={{ uri: photoUrl }}
                style={[
                  styles.photo,
                  photos.length === 1 ? styles.photoSingle : null,
                ]}
                resizeMode="cover"
              />
            </Pressable>
          ))}
        </ScrollView>
      ) : null}

      <View style={styles.actions}>
        <Pressable
          style={styles.actionButton}
          onPress={handleLike}
          hitSlop={8}
          testID={`button-like-${review.id}`}
        >
          <Feather
            name={review.isLiked ? "heart" : "heart"}
            size={18}
            color={review.isLiked ? "#FF6B6B" : Colors.dark.textSecondary}
          />
          {review.likesCount > 0 ? (
            <ThemedText
              style={[
                styles.actionText,
                review.isLiked ? styles.likedText : null,
              ]}
            >
              {review.likesCount}
            </ThemedText>
          ) : null}
        </Pressable>

        {showDeleteButton ? (
          <Pressable
            style={styles.actionButton}
            onPress={handleDelete}
            hitSlop={8}
            testID={`button-delete-${review.id}`}
          >
            <Feather name="trash-2" size={18} color={Colors.dark.textSecondary} />
          </Pressable>
        ) : null}
      </View>

      {fullscreenPhoto ? (
        <Modal
          visible
          transparent
          animationType="fade"
          onRequestClose={() => setFullscreenPhoto(null)}
        >
          <Pressable
            style={styles.fullscreenOverlay}
            onPress={() => setFullscreenPhoto(null)}
          >
            <Image
              source={{ uri: fullscreenPhoto }}
              style={styles.fullscreenImage}
              resizeMode="contain"
            />
            <View style={styles.fullscreenClose}>
              <Feather name="x" size={24} color={Colors.dark.text} />
            </View>
          </Pressable>
        </Modal>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  userInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginRight: Spacing.sm,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  avatarPlaceholder: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.dark.backgroundDefault,
    alignItems: "center",
    justifyContent: "center",
  },
  userMeta: {
    marginLeft: Spacing.sm,
    flex: 1,
  },
  displayName: {
    fontSize: 15,
    fontWeight: "600",
    color: Colors.dark.text,
  },
  username: {
    fontSize: 13,
    color: Colors.dark.textSecondary,
  },
  timestamp: {
    fontSize: 13,
    color: Colors.dark.textSecondary,
  },
  concertInfo: {
    backgroundColor: Colors.dark.backgroundDefault,
    borderRadius: BorderRadius.sm,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderLeftWidth: 3,
    borderLeftColor: Colors.dark.primary,
  },
  concertRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    marginBottom: 4,
  },
  artistName: {
    fontSize: 15,
    fontWeight: "600",
    color: Colors.dark.text,
    flex: 1,
  },
  venueName: {
    fontSize: 13,
    color: Colors.dark.textSecondary,
    flex: 1,
  },
  concertDate: {
    fontSize: 13,
    color: Colors.dark.textSecondary,
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  ratingValue: {
    fontSize: 15,
    fontWeight: "600",
    color: "#FFB84D",
  },
  reviewText: {
    fontSize: 15,
    lineHeight: 22,
    color: Colors.dark.text,
    marginBottom: Spacing.sm,
  },
  photoScroll: {
    marginBottom: Spacing.md,
    marginHorizontal: -Spacing.lg,
  },
  photoScrollContent: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.sm,
  },
  photo: {
    width: 160,
    height: 160,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.dark.backgroundDefault,
  },
  photoSingle: {
    width: SCREEN_WIDTH - Spacing.lg * 4,
    height: 200,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xl,
    marginTop: Spacing.xs,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  actionText: {
    fontSize: 14,
    color: Colors.dark.textSecondary,
  },
  likedText: {
    color: "#FF6B6B",
  },
  fullscreenOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.95)",
    justifyContent: "center",
    alignItems: "center",
  },
  fullscreenImage: {
    width: SCREEN_WIDTH,
    height: SCREEN_WIDTH,
  },
  fullscreenClose: {
    position: "absolute",
    top: 60,
    right: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
});
