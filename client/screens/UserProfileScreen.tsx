import React, { useState, useEffect, useCallback } from "react";
import { View, FlatList, StyleSheet, Image, Pressable, ActivityIndicator } from "react-native";
import { useRoute, RouteProp, useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useHeaderHeight } from "@react-navigation/elements";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown } from "react-native-reanimated";
import { ReviewCard } from "@/components/ReviewCard";
import { EmptyState } from "@/components/EmptyState";
import { ThemedText } from "@/components/ThemedText";
import { Button } from "@/components/Button";
import { useAuth } from "@/context/AuthContext";
import { getApiUrl } from "@/lib/query-client";
import { Colors, Spacing, BorderRadius } from "@/constants/theme";
import type { Review, User, UserStats, Bookmark } from "@/types";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";

interface BadgeDef {
  id: string;
  icon: string;
  title: string;
  description: string;
}

const BADGE_CATALOG: BadgeDef[] = [
  { id: "the_debut", icon: "edit-3", title: "The Debut", description: "Log your first concert" },
  { id: "concert_fan", icon: "music", title: "Concert Fan", description: "Attend 5 concerts" },
  { id: "concert_enthusiast", icon: "award", title: "Concert Enthusiast", description: "Attend 10 concerts" },
  { id: "super_fan", icon: "star", title: "Super Fan", description: "Attend 25 concerts" },
  { id: "venue_vanguard", icon: "map-pin", title: "Venue Vanguard", description: "Visit 5 different venues" },
  { id: "variety_seeker", icon: "users", title: "Variety Seeker", description: "See 5 different artists" },
  { id: "social_butterfly", icon: "heart", title: "Social Butterfly", description: "Follow 10 users" },
];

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
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<UserProfileRouteProp>();
  const headerHeight = useHeaderHeight();
  const insets = useSafeAreaInsets();
  const { user: currentUser } = useAuth();
  const { user } = route.params;

  const [reviews, setReviews] = useState<Review[]>([]);
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [stats, setStats] = useState<UserStats>({
    totalConcerts: 0,
    uniqueArtists: 0,
    uniqueVenues: 0,
  });
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [isFollowing, setIsFollowing] = useState(false);
  const [isFollowLoading, setIsFollowLoading] = useState(false);
  const [earnedBadgeIds, setEarnedBadgeIds] = useState<Set<string>>(new Set());

  const isOwnProfile = currentUser?.id === user.id;

  const loadUserData = useCallback(async () => {
    try {
      const reviewsUrl = new URL("/api/reviews", getApiUrl());
      reviewsUrl.searchParams.set("userId", user.id);
      
      const [reviewsResponse, userResponse, wishlistResponse, badgesResponse] = await Promise.all([
        fetch(reviewsUrl.toString()),
        fetch(`${getApiUrl()}/api/users/${user.id}`),
        fetch(`${getApiUrl()}/api/users/${user.id}/wishlist`),
        fetch(`${getApiUrl()}/api/users/${user.id}/badges`),
      ]);

      if (reviewsResponse.ok) {
        const data = await reviewsResponse.json();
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

      if (userResponse.ok) {
        const userData = await userResponse.json();
        setFollowersCount(userData.followCounts?.followers || 0);
        setFollowingCount(userData.followCounts?.following || 0);
      }

      if (wishlistResponse.ok) {
        const wishlistData = await wishlistResponse.json();
        setBookmarks(wishlistData.bookmarks || []);
      }

      if (badgesResponse.ok) {
        const badgesData = await badgesResponse.json();
        setEarnedBadgeIds(new Set(badgesData.badges.map((b: any) => b.badgeId)));
      }

      // Check if current user is following this user
      if (currentUser && !isOwnProfile) {
        const isFollowingResponse = await fetch(
          `${getApiUrl()}/api/users/${currentUser.id}/is-following/${user.id}`
        );
        if (isFollowingResponse.ok) {
          const { isFollowing: following } = await isFollowingResponse.json();
          setIsFollowing(following);
        }
      }
    } catch (error) {
      console.error("Failed to load user data:", error);
    }
  }, [user.id, currentUser, isOwnProfile]);

  const handleFollowToggle = async () => {
    if (!currentUser || isOwnProfile) return;

    setIsFollowLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const url = `${getApiUrl()}/api/follow/${user.id}`;
      const response = await fetch(url, {
        method: isFollowing ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ followerId: currentUser.id }),
      });

      if (response.ok) {
        setIsFollowing(!isFollowing);
        setFollowersCount(prev => isFollowing ? prev - 1 : prev + 1);
      }
    } catch (error) {
      console.error("Failed to toggle follow:", error);
    } finally {
      setIsFollowLoading(false);
    }
  };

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

      <View style={styles.followStatsRow}>
        <Pressable
          style={styles.followStatItem}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            navigation.navigate("FollowList", { userId: user.id, type: "followers" });
          }}
          testID="button-followers"
        >
          <ThemedText style={styles.followStatNumber}>{followersCount}</ThemedText>
          <ThemedText style={styles.followStatLabel}>Followers</ThemedText>
        </Pressable>
        <View style={styles.followStatDivider} />
        <Pressable
          style={styles.followStatItem}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            navigation.navigate("FollowList", { userId: user.id, type: "following" });
          }}
          testID="button-following"
        >
          <ThemedText style={styles.followStatNumber}>{followingCount}</ThemedText>
          <ThemedText style={styles.followStatLabel}>Following</ThemedText>
        </Pressable>
      </View>

      {!isOwnProfile ? (
        <Pressable
          onPress={handleFollowToggle}
          style={[
            styles.followButton,
            isFollowing && styles.followButtonFollowing,
          ]}
          disabled={isFollowLoading}
          testID="button-follow"
        >
          {isFollowLoading ? (
            <ActivityIndicator size="small" color={isFollowing ? Colors.dark.primary : Colors.dark.text} />
          ) : (
            <ThemedText
              style={[
                styles.followButtonText,
                isFollowing && styles.followButtonTextFollowing,
              ]}
            >
              {isFollowing ? "Following" : "Follow"}
            </ThemedText>
          )}
        </Pressable>
      ) : null}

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

      <ThemedText style={styles.sectionTitle}>Accomplishments</ThemedText>
      <View style={styles.accomplishmentsGrid}>
        {BADGE_CATALOG.map((badge) => {
          const achieved = earnedBadgeIds.has(badge.id);
          return (
            <View
              key={badge.id}
              style={[
                styles.accomplishmentItem,
                !achieved && styles.accomplishmentLocked,
              ]}
            >
              <View
                style={[
                  styles.accomplishmentIcon,
                  achieved && styles.accomplishmentIconAchieved,
                ]}
              >
                <Feather
                  name={badge.icon as any}
                  size={20}
                  color={achieved ? Colors.dark.backgroundRoot : Colors.dark.textSecondary}
                />
              </View>
              <ThemedText
                style={[
                  styles.accomplishmentTitle,
                  !achieved && styles.accomplishmentTitleLocked,
                ]}
                numberOfLines={1}
              >
                {badge.title}
              </ThemedText>
            </View>
          );
        })}
      </View>

      {bookmarks.length > 0 ? (
        <>
          <ThemedText style={styles.sectionTitle}>Wishlist</ThemedText>
          <View style={styles.wishlistContainer}>
            {bookmarks.slice(0, 3).map((bookmark, index) => (
              <Pressable
                key={bookmark.id}
                style={styles.wishlistItem}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  navigation.navigate("EventDetail", {
                    event: {
                      id: bookmark.eventId,
                      artistName: bookmark.artistName,
                      venueName: bookmark.venueName,
                      venueId: bookmark.venueId,
                      date: bookmark.eventDate,
                      time: bookmark.eventTime,
                      city: bookmark.city || "",
                      imageUrl: bookmark.imageUrl,
                      priceRange: bookmark.priceRange,
                      ticketUrl: bookmark.ticketUrl,
                      description: bookmark.description,
                      isUpcoming: true,
                    },
                  });
                }}
                testID={`wishlist-item-${index}`}
              >
                <View style={styles.wishlistInfo}>
                  <ThemedText style={styles.wishlistArtist} numberOfLines={1}>
                    {bookmark.artistName}
                  </ThemedText>
                  <ThemedText style={styles.wishlistDetails} numberOfLines={1}>
                    {new Date(bookmark.eventDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })} · {bookmark.venueName}
                  </ThemedText>
                </View>
                <Feather name="chevron-right" size={16} color={Colors.dark.textSecondary} />
              </Pressable>
            ))}
            {bookmarks.length > 3 ? (
              <ThemedText style={styles.wishlistMore}>
                +{bookmarks.length - 3} more events
              </ThemedText>
            ) : null}
          </View>
        </>
      ) : null}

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
  followStatsRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: Spacing.sm,
    marginBottom: Spacing.md,
  },
  followStatItem: {
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
  },
  followStatNumber: {
    fontSize: 18,
    fontWeight: "700",
    color: Colors.dark.text,
  },
  followStatLabel: {
    fontSize: 13,
    color: Colors.dark.textSecondary,
    marginTop: 2,
  },
  followStatDivider: {
    width: 1,
    height: 30,
    backgroundColor: Colors.dark.border,
  },
  followButton: {
    backgroundColor: Colors.dark.primary,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.xl,
    borderRadius: BorderRadius.md,
    marginTop: Spacing.sm,
    minWidth: 120,
    alignItems: "center",
  },
  followButtonFollowing: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: Colors.dark.primary,
  },
  followButtonText: {
    fontSize: 15,
    fontWeight: "600",
    color: Colors.dark.text,
  },
  followButtonTextFollowing: {
    color: Colors.dark.primary,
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
  accomplishmentsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
    width: "100%",
  },
  accomplishmentItem: {
    alignItems: "center",
    width: 72,
    gap: Spacing.xs,
  },
  accomplishmentLocked: {
    opacity: 0.4,
  },
  accomplishmentIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.dark.backgroundSecondary,
    alignItems: "center",
    justifyContent: "center",
  },
  accomplishmentIconAchieved: {
    backgroundColor: Colors.dark.primary,
  },
  accomplishmentTitle: {
    fontSize: 11,
    color: Colors.dark.text,
    textAlign: "center",
  },
  accomplishmentTitleLocked: {
    color: Colors.dark.textSecondary,
  },
  wishlistContainer: {
    width: "100%",
    gap: Spacing.sm,
  },
  wishlistItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
  },
  wishlistInfo: {
    flex: 1,
    marginRight: Spacing.sm,
  },
  wishlistArtist: {
    fontSize: 15,
    fontWeight: "600",
    color: Colors.dark.text,
  },
  wishlistDetails: {
    fontSize: 13,
    color: Colors.dark.textSecondary,
    marginTop: 2,
  },
  wishlistMore: {
    fontSize: 13,
    color: Colors.dark.textSecondary,
    textAlign: "center",
    marginTop: Spacing.xs,
  },
});
