import React, { useState } from "react";
import {
  View,
  StyleSheet,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { useHeaderHeight } from "@react-navigation/elements";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { ThemedText } from "@/components/ThemedText";
import { RatingStars } from "@/components/RatingStars";
import { Button } from "@/components/Button";
import { useAuth } from "@/context/AuthContext";
import { getApiUrl } from "@/lib/query-client";
import { Colors, Spacing, BorderRadius } from "@/constants/theme";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";
import type { RatingBreakdown } from "@/types";

type EditReviewRouteProp = RouteProp<RootStackParamList, "EditReview">;

interface RatingInputProps {
  label: string;
  value: number;
  onValueChange: (value: number) => void;
}

function RatingInput({ label, value, onValueChange }: RatingInputProps) {
  const displayValue = Number.isInteger(value) ? value : value.toFixed(1);
  return (
    <View style={styles.ratingInputContainer}>
      <View style={styles.ratingInputHeader}>
        <ThemedText style={styles.ratingInputLabel}>{label}</ThemedText>
        <ThemedText style={styles.ratingInputValue}>{displayValue}/5</ThemedText>
      </View>
      <RatingStars
        rating={value}
        size={32}
        editable
        onRatingChange={onValueChange}
        allowHalfStars
      />
    </View>
  );
}

export default function EditReviewScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<EditReviewRouteProp>();
  const headerHeight = useHeaderHeight();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { review } = route.params;

  const initialRatings = review.ratings || {
    overall: review.rating || 0,
    performance: 0,
    soundQuality: 0,
    venue: 0,
    valueForMoney: 0,
  };

  const [ratings, setRatings] = useState<RatingBreakdown>(initialRatings);
  const [content, setContent] = useState(review.content || "");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const updateRating = (key: keyof RatingBreakdown, value: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setRatings((prev) => ({ ...prev, [key]: value }));
  };

  const calculateOverall = () => {
    const { performance, soundQuality, venue, valueForMoney } = ratings;
    const sum = performance + soundQuality + venue + valueForMoney;
    const count = [performance, soundQuality, venue, valueForMoney].filter((r) => r > 0).length;
    if (count === 0) return ratings.overall;
    const avg = sum / count;
    return Math.round(avg * 2) / 2;
  };

  React.useEffect(() => {
    const overall = calculateOverall();
    if (overall !== ratings.overall) {
      setRatings((prev) => ({ ...prev, overall }));
    }
  }, [ratings.performance, ratings.soundQuality, ratings.venue, ratings.valueForMoney]);

  const handleSubmit = async () => {
    if (!user) return;

    setIsSubmitting(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const updateData = {
        rating: ratings.overall,
        content: content,
        ratings: {
          overall: ratings.overall,
          performance: ratings.performance,
          soundQuality: ratings.soundQuality,
          venue: ratings.venue,
          valueForMoney: ratings.valueForMoney,
        },
      };

      const response = await fetch(`${getApiUrl()}/api/reviews/${review.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updateData),
      });

      if (!response.ok) {
        throw new Error("Failed to update review");
      }

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("Success", "Your review has been updated.", [
        { text: "OK", onPress: () => navigation.goBack() },
      ]);
    } catch (error) {
      console.error("Failed to update review:", error);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert("Error", "Failed to update your review. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  return (
    <View style={[styles.container, { backgroundColor: Colors.dark.backgroundRoot }]}>
      <KeyboardAwareScrollViewCompat
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: headerHeight + Spacing.lg, paddingBottom: insets.bottom + 100 },
        ]}
      >
        <View style={styles.concertInfo}>
          <ThemedText style={styles.artistName}>{review.artistName}</ThemedText>
          <ThemedText style={styles.venueName}>{review.venueName}</ThemedText>
          <ThemedText style={styles.date}>{formatDate(review.concertDate)}</ThemedText>
        </View>

        <View style={styles.ratingsSection}>
          <ThemedText style={styles.sectionTitle}>Your Ratings</ThemedText>
          <RatingInput
            label="Performance"
            value={ratings.performance}
            onValueChange={(v) => updateRating("performance", v)}
          />
          <RatingInput
            label="Sound Quality"
            value={ratings.soundQuality}
            onValueChange={(v) => updateRating("soundQuality", v)}
          />
          <RatingInput
            label="Venue"
            value={ratings.venue}
            onValueChange={(v) => updateRating("venue", v)}
          />
          <RatingInput
            label="Value for Money"
            value={ratings.valueForMoney}
            onValueChange={(v) => updateRating("valueForMoney", v)}
          />

          <View style={styles.overallRating}>
            <ThemedText style={styles.overallLabel}>Overall Rating</ThemedText>
            <View style={styles.overallStars}>
              <RatingStars rating={ratings.overall} size={28} />
              <ThemedText style={styles.overallValue}>
                {Number.isInteger(ratings.overall) ? ratings.overall : ratings.overall.toFixed(1)}/5
              </ThemedText>
            </View>
          </View>
        </View>

        <View style={styles.reviewSection}>
          <ThemedText style={styles.sectionTitle}>Your Review</ThemedText>
          <TextInput
            style={styles.reviewInput}
            placeholder="Share your experience..."
            placeholderTextColor={Colors.dark.textSecondary}
            value={content}
            onChangeText={setContent}
            multiline
            textAlignVertical="top"
            testID="input-review-content"
          />
        </View>
      </KeyboardAwareScrollViewCompat>

      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + Spacing.lg }]}>
        <Button
          onPress={handleSubmit}
          disabled={isSubmitting}
          testID="button-save-review"
        >
          {isSubmitting ? "Saving..." : "Save Changes"}
        </Button>
      </View>

      {isSubmitting ? (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={Colors.dark.primary} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
  },
  concertInfo: {
    marginBottom: Spacing.xl,
    padding: Spacing.lg,
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.md,
  },
  artistName: {
    fontSize: 24,
    fontWeight: "700",
    color: Colors.dark.text,
    marginBottom: Spacing.xs,
  },
  venueName: {
    fontSize: 16,
    color: Colors.dark.primary,
    marginBottom: Spacing.xs,
  },
  date: {
    fontSize: 14,
    color: Colors.dark.textSecondary,
  },
  ratingsSection: {
    marginBottom: Spacing.xl,
    padding: Spacing.lg,
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.md,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: Colors.dark.text,
    marginBottom: Spacing.lg,
  },
  ratingInputContainer: {
    marginBottom: Spacing.lg,
  },
  ratingInputHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  ratingInputLabel: {
    fontSize: 16,
    color: Colors.dark.text,
  },
  ratingInputValue: {
    fontSize: 14,
    color: Colors.dark.textSecondary,
  },
  overallRating: {
    marginTop: Spacing.md,
    paddingTop: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: Colors.dark.border,
  },
  overallLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.dark.text,
    marginBottom: Spacing.sm,
  },
  overallStars: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  overallValue: {
    fontSize: 18,
    fontWeight: "600",
    color: Colors.dark.starRating,
  },
  reviewSection: {
    marginBottom: Spacing.xl,
    padding: Spacing.lg,
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.md,
  },
  reviewInput: {
    backgroundColor: Colors.dark.backgroundDefault,
    borderRadius: BorderRadius.sm,
    padding: Spacing.md,
    color: Colors.dark.text,
    fontSize: 16,
    minHeight: 150,
    textAlignVertical: "top",
  },
  bottomBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: Colors.dark.backgroundSecondary,
    padding: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: Colors.dark.border,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    justifyContent: "center",
    alignItems: "center",
  },
});
