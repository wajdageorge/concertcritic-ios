import React, { useState, useMemo } from "react";
import {
  View,
  StyleSheet,
  TextInput,
  FlatList,
  Pressable,
  ActivityIndicator,
} from "react-native";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { useHeaderHeight } from "@react-navigation/elements";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HeaderButton } from "@react-navigation/elements";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown } from "react-native-reanimated";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { ThemedText } from "@/components/ThemedText";
import { ConcertEventCard } from "@/components/ConcertEventCard";
import { RatingStars } from "@/components/RatingStars";
import { Button } from "@/components/Button";
import { useAuth } from "@/context/AuthContext";
import { storage, MOCK_CONCERTS } from "@/lib/storage";
import { Colors, Spacing, BorderRadius } from "@/constants/theme";
import type { ConcertEvent, Review } from "@/types";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";

type CreateReviewRouteProp = RouteProp<RootStackParamList, "CreateReview">;

export default function CreateReviewScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<CreateReviewRouteProp>();
  const headerHeight = useHeaderHeight();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();

  const [step, setStep] = useState(route.params?.concert ? 2 : 1);
  const [selectedConcert, setSelectedConcert] = useState<ConcertEvent | null>(
    route.params?.concert || null
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [rating, setRating] = useState(0);
  const [content, setContent] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  React.useLayoutEffect(() => {
    navigation.setOptions({
      headerLeft: () => (
        <HeaderButton
          onPress={() => {
            if (step === 2 && !route.params?.concert) {
              setStep(1);
              setSelectedConcert(null);
            } else {
              navigation.goBack();
            }
          }}
        >
          <ThemedText style={styles.headerButtonText}>Cancel</ThemedText>
        </HeaderButton>
      ),
      headerRight:
        step === 2
          ? () => (
              <HeaderButton
                onPress={handleSubmit}
                disabled={isSubmitting || rating === 0}
              >
                {isSubmitting ? (
                  <ActivityIndicator color={Colors.dark.primary} size="small" />
                ) : (
                  <ThemedText
                    style={[
                      styles.headerButtonText,
                      styles.postButton,
                      rating === 0 && styles.postButtonDisabled,
                    ]}
                  >
                    Post
                  </ThemedText>
                )}
              </HeaderButton>
            )
          : undefined,
      headerTitle: step === 1 ? "Log a Concert" : "New Review",
    });
  }, [navigation, step, isSubmitting, rating]);

  const filteredConcerts = useMemo(() => {
    if (!searchQuery) return MOCK_CONCERTS;
    const query = searchQuery.toLowerCase();
    return MOCK_CONCERTS.filter(
      (c) =>
        c.artistName.toLowerCase().includes(query) ||
        c.venueName.toLowerCase().includes(query)
    );
  }, [searchQuery]);

  const handleConcertSelect = (concert: ConcertEvent) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedConcert(concert);
    setStep(2);
  };

  const handleSubmit = async () => {
    if (!selectedConcert || rating === 0 || !user) return;

    setIsSubmitting(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const newReview: Review = {
        id: Date.now().toString(),
        userId: user.id,
        artistName: selectedConcert.artistName,
        venueName: selectedConcert.venueName,
        concertDate: selectedConcert.date,
        rating,
        content,
        photos: [],
        createdAt: new Date().toISOString(),
        user: {
          id: user.id,
          username: user.username,
          displayName: user.displayName,
          avatarUrl: user.avatarUrl,
          bio: user.bio,
          location: user.location,
          createdAt: user.createdAt,
        },
        likesCount: 0,
        commentsCount: 0,
        isLiked: false,
      };

      await storage.addReview(newReview);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      navigation.goBack();
    } catch (error) {
      console.error("Failed to create review:", error);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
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

  if (step === 1) {
    return (
      <View style={[styles.container, { backgroundColor: Colors.dark.backgroundRoot }]}>
        <View style={[styles.searchContainer, { top: headerHeight + Spacing.sm }]}>
          <View style={styles.searchBar}>
            <Feather
              name="search"
              size={20}
              color={Colors.dark.textSecondary}
              style={styles.searchIcon}
            />
            <TextInput
              style={styles.searchInput}
              placeholder="Search for a concert..."
              placeholderTextColor={Colors.dark.textSecondary}
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoCapitalize="none"
              autoCorrect={false}
              testID="input-concert-search"
            />
          </View>
        </View>

        <FlatList
          data={filteredConcerts}
          renderItem={({ item, index }) => (
            <Animated.View entering={FadeInDown.delay(index * 30).springify()}>
              <ConcertEventCard
                concert={item}
                onPress={() => handleConcertSelect(item)}
              />
            </Animated.View>
          )}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{
            paddingTop: headerHeight + Spacing["4xl"] + 20,
            paddingBottom: insets.bottom + Spacing.xl,
            paddingHorizontal: Spacing.lg,
          }}
          showsVerticalScrollIndicator={false}
          testID="concert-search-list"
        />
      </View>
    );
  }

  return (
    <KeyboardAwareScrollViewCompat
      style={[styles.container, { backgroundColor: Colors.dark.backgroundRoot }]}
      contentContainerStyle={{
        paddingTop: headerHeight + Spacing.xl,
        paddingBottom: insets.bottom + Spacing.xl,
        paddingHorizontal: Spacing.lg,
      }}
    >
      {selectedConcert ? (
        <View style={styles.concertCard}>
          <View style={styles.concertHeader}>
            <Feather name="music" size={20} color={Colors.dark.primary} />
            <ThemedText style={styles.concertArtist}>
              {selectedConcert.artistName}
            </ThemedText>
          </View>
          <ThemedText style={styles.concertVenue}>
            {selectedConcert.venueName}
          </ThemedText>
          <ThemedText style={styles.concertDate}>
            {formatDate(selectedConcert.date)}
          </ThemedText>
        </View>
      ) : null}

      <View style={styles.ratingSection}>
        <ThemedText style={styles.sectionTitle}>Your Rating</ThemedText>
        <RatingStars
          rating={rating}
          size={36}
          editable
          onRatingChange={setRating}
        />
      </View>

      <View style={styles.contentSection}>
        <ThemedText style={styles.sectionTitle}>Your Review</ThemedText>
        <TextInput
          style={styles.contentInput}
          placeholder="Share your experience at this concert..."
          placeholderTextColor={Colors.dark.textSecondary}
          value={content}
          onChangeText={setContent}
          multiline
          numberOfLines={6}
          textAlignVertical="top"
          testID="input-review-content"
        />
      </View>

      <Button
        onPress={handleSubmit}
        disabled={isSubmitting || rating === 0}
        style={styles.submitButton}
      >
        {isSubmitting ? (
          <ActivityIndicator color={Colors.dark.text} size="small" />
        ) : (
          "Post Review"
        )}
      </Button>
    </KeyboardAwareScrollViewCompat>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchContainer: {
    position: "absolute",
    left: Spacing.lg,
    right: Spacing.lg,
    zIndex: 10,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    height: Spacing.inputHeight,
    paddingHorizontal: Spacing.md,
  },
  searchIcon: {
    marginRight: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: Colors.dark.text,
    height: "100%",
  },
  headerButtonText: {
    fontSize: 16,
    color: Colors.dark.text,
  },
  postButton: {
    color: Colors.dark.primary,
    fontWeight: "600",
  },
  postButtonDisabled: {
    opacity: 0.5,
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
    marginBottom: Spacing.xs,
  },
  concertArtist: {
    fontSize: 18,
    fontWeight: "600",
    color: Colors.dark.text,
  },
  concertVenue: {
    fontSize: 15,
    color: Colors.dark.textSecondary,
    marginTop: 4,
  },
  concertDate: {
    fontSize: 14,
    color: Colors.dark.textSecondary,
    marginTop: 4,
  },
  ratingSection: {
    marginBottom: Spacing.xl,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.dark.text,
    marginBottom: Spacing.md,
  },
  contentSection: {
    marginBottom: Spacing.xl,
  },
  contentInput: {
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    padding: Spacing.lg,
    fontSize: 16,
    color: Colors.dark.text,
    minHeight: 150,
    lineHeight: 24,
  },
  submitButton: {
    backgroundColor: Colors.dark.primary,
    marginTop: Spacing.md,
  },
});
