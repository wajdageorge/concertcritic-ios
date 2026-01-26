import React, { useState, useEffect, useCallback } from "react";
import { View, FlatList, StyleSheet, Image } from "react-native";
import { useRoute, RouteProp } from "@react-navigation/native";
import { useHeaderHeight } from "@react-navigation/elements";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import Animated, { FadeInDown } from "react-native-reanimated";
import { ReviewCard } from "@/components/ReviewCard";
import { EmptyState } from "@/components/EmptyState";
import { ThemedText } from "@/components/ThemedText";
import { getApiUrl } from "@/lib/query-client";
import { Colors, Spacing, BorderRadius } from "@/constants/theme";
import type { Review, User, UserStats } from "@/types";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";

interface ReviewFromAPI {
  id: string;
  userId: string;
  artistName: string;
  venueName: string;
  venueId?: string;
  concertDate: string;
  rating: number;
  ratings?: {
    overall: number;
    performance: number;
    soundQuality: number;
    venue: number;
    valueForMoney: number;
  };
  content?: string;
  photos?: string[];
  likesCount: number;
  commentsCount?: number;
  createdAt: string;
  user?: {
    id: string;
    username: string;
    displayName?: string;
    avatarUrl?: string;
    bio?: string;
    location?: string;
    createdAt: string;
  };
}

type UserProfileRouteProp = RouteProp<RootStackParamList, "UserProfile">;

export default function UserProfileScreen() {
  const route = useRoute<UserProfileRouteProp>();
  const headerHeight = useHeaderHeight();
  const insets = useSafeAreaInsets();
  const { user } = route.params;

  const [reviews, setReviews] = useState<Review[]>([]);
  const [stats, setStats] = useState<UserStats>({
    totalConcerts: 0,
    uniqueArtists: 0,
    uniqueVenues: 0,
  });

  const loadUserData = useCallback(async () => {
    try {
      const reviewsUrl = new URL("/api/reviews", getApiUrl());
      reviewsUrl.searchParams.set("userId", user.id);
      
      const response = await fetch(reviewsUrl.toString());
      if (response.ok) {
        const data = await response.json();
        const mappedReviews: Review[] = data.reviews.map((r: ReviewFromAPI) => ({
          id: r.id,
          userId: r.userId,
          artistName: r.artistName,
          venueName: r.venueName,
          venueId: r.venueId,
          concertDate: r.concertDate,
          rating: r.rating,
          ratings: r.ratings,
          content: r.content || "",
          photos: r.photos || [],
          createdAt: r.createdAt,
          likesCount: r.likesCount,
          commentsCount: r.commentsCount || 0,
          isLiked: false,
          user: r.user ? {
            id: r.user.id,
            username: r.user.username,
            displayName: r.user.displayName || r.user.username,
            avatarUrl: r.user.avatarUrl,
            bio: r.user.bio || "",
            location: r.user.location || "",
            createdAt: r.user.createdAt,
          } : undefined,
        }));
        setReviews(mappedReviews);

        const uniqueArtists = new Set(mappedReviews.map((r) => r.artistName)).size;
        const uniqueVenues = new Set(mappedReviews.map((r) => r.venueName)).size;

        setStats({
          totalConcerts: mappedReviews.length,
          uniqueArtists,
          uniqueVenues,
        });
      }
    } catch (error) {
      console.error("Failed to load user data:", error);
    }
  }, [user.id]);

  useEffect(() => {
    loadUserData();
  }, [loadUserData]);

  const renderHeader = () => (
    <View style={styles.profileHeader}>
      <View style={styles.avatarContainer}>
        {user.avatarUrl ? (
          <Image source={{ uri: user.avatarUrl }} style={styles.avatar} />
        ) : (
          <View style={styles.avatarPlaceholder}>
            <Feather name="user" size={48} color={Colors.dark.textSecondary} />
          </View>
        )}
      </View>

      <ThemedText style={styles.displayName}>{user.displayName}</ThemedText>
      <ThemedText style={styles.username}>@{user.username}</ThemedText>

      {user.bio ? (
        <ThemedText style={styles.bio}>{user.bio}</ThemedText>
      ) : null}

      {user.location ? (
        <View style={styles.locationRow}>
          <Feather name="map-pin" size={14} color={Colors.dark.textSecondary} />
          <ThemedText style={styles.location}>{user.location}</ThemedText>
        </View>
      ) : null}

      <View style={styles.statsContainer}>
        <View style={styles.statItem}>
          <ThemedText style={styles.statNumber}>{stats.totalConcerts}</ThemedText>
          <ThemedText style={styles.statLabel}>Concerts</ThemedText>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <ThemedText style={styles.statNumber}>{stats.uniqueArtists}</ThemedText>
          <ThemedText style={styles.statLabel}>Artists</ThemedText>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <ThemedText style={styles.statNumber}>{stats.uniqueVenues}</ThemedText>
          <ThemedText style={styles.statLabel}>Venues</ThemedText>
        </View>
      </View>

      <ThemedText style={styles.sectionTitle}>Reviews</ThemedText>
    </View>
  );

  const renderItem = ({ item, index }: { item: Review; index: number }) => (
    <Animated.View entering={FadeInDown.delay(index * 50).springify()}>
      <ReviewCard review={item} />
    </Animated.View>
  );

  const renderEmptyState = () => (
    <EmptyState
      image={require("../../assets/images/empty-profile.png")}
      title="No concerts logged yet"
      message="This user hasn't shared any concert experiences yet."
    />
  );

  return (
    <View style={[styles.container, { backgroundColor: Colors.dark.backgroundRoot }]}>
      <FlatList
        data={reviews}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={renderHeader}
        contentContainerStyle={{
          paddingTop: headerHeight + Spacing.xl,
          paddingBottom: insets.bottom + Spacing.xl,
          paddingHorizontal: Spacing.lg,
          flexGrow: 1,
        }}
        scrollIndicatorInsets={{ bottom: insets.bottom }}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={renderEmptyState}
        testID="user-profile-reviews-list"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  profileHeader: {
    alignItems: "center",
    marginBottom: Spacing.xl,
  },
  avatarContainer: {
    marginBottom: Spacing.lg,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  avatarPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: Colors.dark.backgroundSecondary,
    alignItems: "center",
    justifyContent: "center",
  },
  displayName: {
    fontSize: 24,
    fontWeight: "700",
    color: Colors.dark.text,
    marginBottom: 4,
  },
  username: {
    fontSize: 16,
    color: Colors.dark.textSecondary,
    marginBottom: Spacing.sm,
  },
  bio: {
    fontSize: 15,
    color: Colors.dark.text,
    textAlign: "center",
    marginTop: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    lineHeight: 22,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: Spacing.sm,
  },
  location: {
    fontSize: 14,
    color: Colors.dark.textSecondary,
  },
  statsContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.xl,
    marginTop: Spacing.xl,
    width: "100%",
  },
  statItem: {
    flex: 1,
    alignItems: "center",
  },
  statNumber: {
    fontSize: 24,
    fontWeight: "700",
    color: Colors.dark.text,
  },
  statLabel: {
    fontSize: 13,
    color: Colors.dark.textSecondary,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: Colors.dark.border,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: Colors.dark.text,
    alignSelf: "flex-start",
    marginTop: Spacing["2xl"],
    marginBottom: Spacing.md,
  },
});
