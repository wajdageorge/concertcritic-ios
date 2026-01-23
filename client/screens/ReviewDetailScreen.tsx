import React, { useState } from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  Image,
  Pressable,
} from "react-native";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { useHeaderHeight } from "@react-navigation/elements";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown, FadeInUp } from "react-native-reanimated";
import { ThemedText } from "@/components/ThemedText";
import { RatingStars } from "@/components/RatingStars";
import { storage } from "@/lib/storage";
import { Colors, Spacing, BorderRadius } from "@/constants/theme";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";

type ReviewDetailRouteProp = RouteProp<RootStackParamList, "ReviewDetail">;

interface RatingRowProps {
  label: string;
  rating: number;
  delay?: number;
}

function RatingRow({ label, rating, delay = 0 }: RatingRowProps) {
  return (
    <Animated.View 
      entering={FadeInDown.delay(delay).springify()}
      style={styles.ratingRow}
    >
      <ThemedText style={styles.ratingLabel}>{label}</ThemedText>
      <View style={styles.ratingValueContainer}>
        <RatingStars rating={rating} size={18} />
        <ThemedText style={styles.ratingValue}>{rating}/5</ThemedText>
      </View>
    </Animated.View>
  );
}

export default function ReviewDetailScreen() {
  const navigation = useNavigation();
  const route = useRoute<ReviewDetailRouteProp>();
  const headerHeight = useHeaderHeight();
  const insets = useSafeAreaInsets();
  const { review } = route.params;

  const [isLiked, setIsLiked] = useState(review.isLiked);
  const [likesCount, setLikesCount] = useState(review.likesCount);

  const handleLike = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await storage.toggleLike(review.id);
    setIsLiked(!isLiked);
    setLikesCount(isLiked ? likesCount - 1 : likesCount + 1);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const ratings = review.ratings || {
    overall: review.rating,
    performance: review.rating,
    soundQuality: review.rating,
    venue: review.rating,
    valueForMoney: review.rating,
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: Colors.dark.backgroundRoot }]}
      contentContainerStyle={{
        paddingTop: headerHeight + Spacing.xl,
        paddingBottom: insets.bottom + Spacing["3xl"],
        paddingHorizontal: Spacing.lg,
      }}
    >
      <Animated.View entering={FadeInUp.springify()} style={styles.header}>
        <Pressable 
          style={styles.userInfo}
          onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
        >
          <View style={styles.avatar}>
            {review.user?.avatarUrl ? (
              <Image
                source={{ uri: review.user.avatarUrl }}
                style={styles.avatarImage}
              />
            ) : (
              <Feather name="user" size={24} color={Colors.dark.textSecondary} />
            )}
          </View>
          <View>
            <ThemedText style={styles.displayName}>
              {review.user?.displayName || "Anonymous"}
            </ThemedText>
            <ThemedText style={styles.username}>
              @{review.user?.username || "user"}
            </ThemedText>
          </View>
        </Pressable>
      </Animated.View>

      <Animated.View 
        entering={FadeInDown.delay(100).springify()} 
        style={styles.concertCard}
      >
        <View style={styles.concertHeader}>
          <Feather name="music" size={24} color={Colors.dark.primary} />
          <ThemedText style={styles.artistName}>{review.artistName}</ThemedText>
        </View>
        <View style={styles.concertDetails}>
          <View style={styles.detailRow}>
            <Feather name="map-pin" size={16} color={Colors.dark.textSecondary} />
            <ThemedText style={styles.detailText}>{review.venueName}</ThemedText>
          </View>
          <View style={styles.detailRow}>
            <Feather name="calendar" size={16} color={Colors.dark.textSecondary} />
            <ThemedText style={styles.detailText}>
              {formatDate(review.concertDate)}
            </ThemedText>
          </View>
        </View>
      </Animated.View>

      <Animated.View 
        entering={FadeInDown.delay(200).springify()} 
        style={styles.ratingsSection}
      >
        <ThemedText style={styles.sectionTitle}>Rating Breakdown</ThemedText>
        <View style={styles.ratingsCard}>
          <RatingRow label="Overall Rating" rating={ratings.overall} delay={250} />
          <RatingRow label="Performance" rating={ratings.performance} delay={300} />
          <RatingRow label="Sound Quality" rating={ratings.soundQuality} delay={350} />
          <RatingRow label="Venue" rating={ratings.venue} delay={400} />
          <RatingRow label="Value for Money" rating={ratings.valueForMoney} delay={450} />
        </View>
      </Animated.View>

      {review.content ? (
        <Animated.View 
          entering={FadeInDown.delay(500).springify()} 
          style={styles.reviewSection}
        >
          <ThemedText style={styles.sectionTitle}>Review</ThemedText>
          <View style={styles.reviewCard}>
            <ThemedText style={styles.reviewContent}>{review.content}</ThemedText>
          </View>
        </Animated.View>
      ) : null}

      {review.photos.length > 0 ? (
        <Animated.View 
          entering={FadeInDown.delay(600).springify()} 
          style={styles.photosSection}
        >
          <ThemedText style={styles.sectionTitle}>Photos</ThemedText>
          <View style={styles.photosGrid}>
            {review.photos.map((photo, index) => (
              <Image key={index} source={{ uri: photo }} style={styles.photo} />
            ))}
          </View>
        </Animated.View>
      ) : null}

      <Animated.View 
        entering={FadeInDown.delay(700).springify()} 
        style={styles.actionsSection}
      >
        <Pressable
          onPress={handleLike}
          style={[styles.actionButton, isLiked && styles.actionButtonActive]}
        >
          <Feather
            name="heart"
            size={20}
            color={isLiked ? "#E84855" : Colors.dark.text}
          />
          <ThemedText style={[styles.actionText, isLiked && styles.actionTextActive]}>
            {likesCount} {likesCount === 1 ? "like" : "likes"}
          </ThemedText>
        </Pressable>

        <View style={styles.actionButton}>
          <Feather name="message-circle" size={20} color={Colors.dark.text} />
          <ThemedText style={styles.actionText}>
            {review.commentsCount} comments
          </ThemedText>
        </View>

        <Pressable style={styles.actionButton}>
          <Feather name="share" size={20} color={Colors.dark.text} />
          <ThemedText style={styles.actionText}>Share</ThemedText>
        </Pressable>
      </Animated.View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    marginBottom: Spacing.xl,
  },
  userInfo: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: Colors.dark.backgroundSecondary,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  avatarImage: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  displayName: {
    fontSize: 17,
    fontWeight: "600",
    color: Colors.dark.text,
  },
  username: {
    fontSize: 14,
    color: Colors.dark.textSecondary,
  },
  concertCard: {
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    marginBottom: Spacing.xl,
    borderLeftWidth: 4,
    borderLeftColor: Colors.dark.primary,
  },
  concertHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  artistName: {
    fontSize: 22,
    fontWeight: "700",
    color: Colors.dark.text,
  },
  concertDetails: {
    gap: Spacing.sm,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  detailText: {
    fontSize: 15,
    color: Colors.dark.textSecondary,
  },
  ratingsSection: {
    marginBottom: Spacing.xl,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: Colors.dark.text,
    marginBottom: Spacing.md,
  },
  ratingsCard: {
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
  },
  ratingRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.dark.border,
  },
  ratingLabel: {
    fontSize: 15,
    color: Colors.dark.text,
  },
  ratingValueContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  ratingValue: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.dark.textSecondary,
    minWidth: 30,
    textAlign: "right",
  },
  reviewSection: {
    marginBottom: Spacing.xl,
  },
  reviewCard: {
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
  },
  reviewContent: {
    fontSize: 16,
    color: Colors.dark.text,
    lineHeight: 24,
  },
  photosSection: {
    marginBottom: Spacing.xl,
  },
  photosGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  photo: {
    width: 100,
    height: 100,
    borderRadius: BorderRadius.sm,
  },
  actionsSection: {
    flexDirection: "row",
    justifyContent: "space-around",
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.sm,
  },
  actionButtonActive: {
    backgroundColor: "rgba(232, 72, 85, 0.1)",
  },
  actionText: {
    fontSize: 14,
    color: Colors.dark.text,
  },
  actionTextActive: {
    color: "#E84855",
  },
});
