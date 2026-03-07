import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  FlatList,
  StyleSheet,
  Pressable,
  RefreshControl,
  Image,
  Linking,
} from "react-native";
import { useRoute, useNavigation, type RouteProp } from "@react-navigation/native";
import { useHeaderHeight } from "@react-navigation/elements";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown } from "react-native-reanimated";
import { ThemedText } from "@/components/ThemedText";
import { RatingStars } from "@/components/RatingStars";
import { EmptyState } from "@/components/EmptyState";
import { SkeletonLoader } from "@/components/SkeletonLoader";
import { getApiUrl } from "@/lib/query-client";
import { Colors, Spacing, BorderRadius } from "@/constants/theme";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";
import type { Review } from "@/types";

type VenueDetailRouteProp = RouteProp<RootStackParamList, "VenueDetail">;

interface VenueInfo {
  id: string;
  name: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  imageUrl?: string;
  ticketmasterUrl?: string;
  avgRating?: number | null;
  reviewCount?: number;
}

interface ReviewWithUser {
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
  };
}

export default function VenueDetailScreen() {
  const route = useRoute<VenueDetailRouteProp>();
  const navigation = useNavigation();
  const headerHeight = useHeaderHeight();
  const insets = useSafeAreaInsets();
  
  const { venueId, venueName } = route.params;

  const [venue, setVenue] = useState<VenueInfo | null>(null);
  const [reviews, setReviews] = useState<ReviewWithUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    navigation.setOptions({ headerTitle: venueName });
  }, [navigation, venueName]);

  const fetchVenueDetails = useCallback(async () => {
    try {
      const url = new URL(`/api/ticketmaster/venues`, getApiUrl());
      url.searchParams.set("keyword", venueName);
      
      const response = await fetch(url.toString());
      const data = await response.json();
      
      if (data.venues && data.venues.length > 0) {
        const foundVenue = data.venues.find((v: VenueInfo) => v.id === venueId) || data.venues[0];
        setVenue(foundVenue);
      }

      const reviewsUrl = new URL("/api/reviews", getApiUrl());
      reviewsUrl.searchParams.set("venueId", venueId);
      reviewsUrl.searchParams.set("venueName", venueName);
      
      const reviewsResponse = await fetch(reviewsUrl.toString());
      const reviewsData = await reviewsResponse.json();
      
      if (reviewsData.reviews) {
        setReviews(reviewsData.reviews);
      }
    } catch (error) {
      console.error("Failed to fetch venue details:", error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [venueId, venueName]);

  useEffect(() => {
    fetchVenueDetails();
  }, [fetchVenueDetails]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchVenueDetails();
  };

  const handleOpenTicketmaster = () => {
    if (venue?.ticketmasterUrl) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      Linking.openURL(venue.ticketmasterUrl);
    }
  };

  const formatLocation = (v: VenueInfo) => {
    const parts = [];
    if (v.city) parts.push(v.city);
    if (v.state) parts.push(v.state);
    if (v.country && v.country !== "United States Of America") {
      parts.push(v.country);
    }
    return parts.join(", ");
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const renderHeader = () => (
    <Animated.View entering={FadeInDown.springify()}>
      <View style={styles.header}>
        {venue?.imageUrl ? (
          <Image source={{ uri: venue.imageUrl }} style={styles.venueImage} />
        ) : (
          <View style={[styles.venueImage, styles.placeholderImage]}>
            <Feather name="map-pin" size={48} color={Colors.dark.primary} />
          </View>
        )}
        
        <ThemedText style={styles.venueName}>{venue?.name || venueName}</ThemedText>
        
        {venue ? (
          <ThemedText style={styles.venueLocation}>
            {formatLocation(venue)}
          </ThemedText>
        ) : null}
        
        {venue?.address ? (
          <ThemedText style={styles.venueAddress}>{venue.address}</ThemedText>
        ) : null}

        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <ThemedText style={styles.statValue}>
              {reviews.length > 0 ? (
                <RatingStars
                  rating={reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length}
                  size={16}
                />
              ) : (
                "N/A"
              )}
            </ThemedText>
            <ThemedText style={styles.statLabel}>Avg Rating</ThemedText>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <ThemedText style={styles.statValue}>{reviews.length}</ThemedText>
            <ThemedText style={styles.statLabel}>Reviews</ThemedText>
          </View>
        </View>

        {venue?.ticketmasterUrl ? (
          <Pressable style={styles.ticketButton} onPress={handleOpenTicketmaster}>
            <Feather name="external-link" size={16} color={Colors.dark.primary} />
            <ThemedText style={styles.ticketButtonText}>View on Ticketmaster</ThemedText>
          </Pressable>
        ) : null}
      </View>

      <ThemedText style={styles.sectionTitle}>
        Reviews ({reviews.length})
      </ThemedText>
    </Animated.View>
  );

  const renderReview = ({ item, index }: { item: ReviewWithUser; index: number }) => (
    <Animated.View entering={FadeInDown.delay(index * 40).springify()}>
      <View style={styles.reviewCard}>
        <View style={styles.reviewHeader}>
          <View style={styles.reviewUser}>
            <View style={styles.avatar}>
              <ThemedText style={styles.avatarText}>
                {(item.user?.displayName || item.user?.username || "U").charAt(0).toUpperCase()}
              </ThemedText>
            </View>
            <View>
              <ThemedText style={styles.reviewUserName}>
                {item.user?.displayName || item.user?.username || "Anonymous"}
              </ThemedText>
              <ThemedText style={styles.reviewDate}>
                {formatDate(item.createdAt)}
              </ThemedText>
            </View>
          </View>
          <RatingStars rating={item.rating} size={14} />
        </View>
        
        <ThemedText style={styles.reviewArtist}>{item.artistName}</ThemedText>
        
        {item.content ? (
          <ThemedText style={styles.reviewText} numberOfLines={3}>
            {item.content}
          </ThemedText>
        ) : null}
      </View>
    </Animated.View>
  );

  const renderEmptyReviews = () => (
    <EmptyState
      image={require("../../assets/images/empty-feed.png")}
      title="No reviews yet"
      message="Be the first to review this venue!"
    />
  );

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: Colors.dark.backgroundRoot }]}>
        <View style={{ paddingTop: headerHeight + Spacing.xl, paddingHorizontal: Spacing.lg }}>
          <SkeletonLoader type="concert" count={1} />
          <View style={{ marginTop: Spacing.xl }}>
            <SkeletonLoader type="review" count={3} />
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: Colors.dark.backgroundRoot }]}>
      <FlatList
        data={reviews}
        renderItem={renderReview}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmptyReviews}
        contentContainerStyle={{
          paddingTop: headerHeight + Spacing.xl,
          paddingBottom: insets.bottom + Spacing.xl,
          paddingHorizontal: Spacing.lg,
          flexGrow: 1,
        }}
        scrollIndicatorInsets={{ bottom: insets.bottom }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={Colors.dark.primary}
          />
        }
        testID="venue-detail-list"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    alignItems: "center",
    marginBottom: Spacing.xl,
  },
  venueImage: {
    width: 120,
    height: 120,
    borderRadius: 16,
    backgroundColor: Colors.dark.backgroundSecondary,
    marginBottom: Spacing.lg,
  },
  placeholderImage: {
    justifyContent: "center",
    alignItems: "center",
  },
  venueName: {
    fontSize: 24,
    fontWeight: "700",
    color: Colors.dark.text,
    textAlign: "center",
    marginBottom: Spacing.xs,
  },
  venueLocation: {
    fontSize: 16,
    color: Colors.dark.primary,
    fontWeight: "500",
    textAlign: "center",
    marginBottom: Spacing.xs,
  },
  venueAddress: {
    fontSize: 14,
    color: Colors.dark.textSecondary,
    textAlign: "center",
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: Spacing.lg,
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
  },
  statItem: {
    flex: 1,
    alignItems: "center",
  },
  statValue: {
    fontSize: 20,
    fontWeight: "700",
    color: Colors.dark.text,
    marginBottom: Spacing.xs,
  },
  statLabel: {
    fontSize: 12,
    color: Colors.dark.textSecondary,
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: Colors.dark.border,
    marginHorizontal: Spacing.lg,
  },
  ticketButton: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: Spacing.lg,
    gap: Spacing.sm,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderColor: Colors.dark.primary,
  },
  ticketButtonText: {
    fontSize: 14,
    color: Colors.dark.primary,
    fontWeight: "500",
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: Colors.dark.text,
    marginBottom: Spacing.md,
  },
  reviewCard: {
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  reviewHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: Spacing.sm,
  },
  reviewUser: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.dark.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.dark.backgroundRoot,
  },
  reviewUserName: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.dark.text,
  },
  reviewDate: {
    fontSize: 12,
    color: Colors.dark.textSecondary,
  },
  reviewArtist: {
    fontSize: 15,
    fontWeight: "500",
    color: Colors.dark.primary,
    marginBottom: Spacing.xs,
  },
  reviewText: {
    fontSize: 14,
    color: Colors.dark.textSecondary,
    lineHeight: 20,
  },
});
