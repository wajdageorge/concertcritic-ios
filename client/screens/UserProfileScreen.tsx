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
import { BadgeItem, BADGE_CATALOG } from "@/components/BadgeItem";
import { Colors, Spacing, BorderRadius } from "@/constants/theme";
import type { Review, User, UserStats, Bookmark } from "@/types";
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
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<UserProfileRouteProp>();
  const headerHeight = useHeaderHeight();
  const insets = useSafeAreaInsets();
  const { user: currentUser } = useAuth();
  const { user: paramUser, username: paramUsername } = route.params;

  const [user, setUser] = useState<User | null>(paramUser || null);
  const [userNotFound, setUserNotFound] = useState(false);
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
  const [earnedBadges, setEarnedBadges] = useState<Record<string, string>>({});
  const [avatarLoading, setAvatarLoading] = useState(false);

  const isOwnProfile = currentUser?.id === user?.id;

  useEffect(() => {
    if (!user && paramUsername) {
      (async () => {
        try {
          const res = await fetch(`${getApiUrl()}/api/users/search?q=${encodeURIComponent(paramUsername)}`);
          if (res.ok) {
            const data = await res.json();
            const found = data.users?.find((u: any) => u.username === paramUsername);
            if (found) {
              setUser(found);
            } else {
              setUserNotFound(true);
            }
          } else {
            setUserNotFound(true);
          }
        } catch (error) {
          console.error("Failed to load user from deep link:", error);
          setUserNotFound(true);
        }
      })();
    }
  }, [paramUsername, user]);

  const loadUserData = useCallback(async () => {
    if (!user) return;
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
        const badgeMap: Record<string, string> = {};
        badgesData.badges.forEach((b: any) => { badgeMap[b.badgeId] = b.earnedAt; });
        setEarnedBadges(badgeMap);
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
  }, [user?.id, currentUser, isOwnProfile]);

  const handleFollowToggle = async () => {
    if (!user || !currentUser || isOwnProfile) return;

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

  if (userNotFound) {
    return (
      <View style={[styles.profileHeader, { paddingTop: headerHeight + Spacing.xl, flex: 1, justifyContent: "center", alignItems: "center" }]}>
        <Feather name="user-x" size={48} color={Colors.dark.textSecondary} />
        <ThemedText style={{ fontSize: 18, fontWeight: "600", color: Colors.dark.text, marginTop: Spacing.md }}>User not found</ThemedText>
        <Pressable onPress={() => navigation.goBack()} style={{ marginTop: Spacing.lg }} testID="button-go-back">
          <ThemedText style={{ color: Colors.dark.primary, fontSize: 16 }}>Go Back</ThemedText>
        </Pressable>
      </View>
    );
  }

  if (!user) {
    return (
      <View style={[styles.profileHeader, { paddingTop: headerHeight + Spacing.xl, flex: 1, justifyContent: "center", alignItems: "center" }]}>
        <ActivityIndicator size="large" color={Colors.dark.primary} />
      </View>
    );
  }

  const renderHeader = () => {
    const avatarUri = user.avatarUrl != null && typeof user.avatarUrl === "string" && user.avatarUrl.trim().length > 0
      ? (user.avatarUrl.trim().startsWith("http") ? user.avatarUrl.trim() : `${getApiUrl()}${user.avatarUrl.trim()}`)
      : null;
    console.log("Loading Avatar:", user.avatarUrl);
    return (
    <View style={styles.profileHeader}>
      <View style={styles.avatarContainer}>
        {avatarUri ? (
          <View>
            <Image
              key={avatarUri}
              source={{ uri: avatarUri }}
              style={styles.avatar}
              resizeMode="cover"
              onLoadStart={() => setAvatarLoading(true)}
              onLoadEnd={() => setAvatarLoading(false)}
              onError={(e) => {
                console.log('User profile avatar load error:', e.nativeEvent.error);
                setAvatarLoading(false);
              }}
              testID="user-profile-avatar-image"
            />
            {avatarLoading ? (
              <View style={styles.avatarLoadingOverlay}>
                <ActivityIndicator size="small" color={Colors.dark.primary} />
              </View>
            ) : null}
          </View>
        ) : (
          <View style={styles.avatarPlaceholder} testID="user-profile-avatar-placeholder">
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
      <FlatList
        data={(() => {
          const padded = [...BADGE_CATALOG];
          while (padded.length % 3 !== 0) {
            padded.push({ id: `empty-${padded.length}`, icon: "", title: "", description: "" });
          }
          return padded;
        })()}
        numColumns={3}
        scrollEnabled={false}
        keyExtractor={(item) => item.id}
        columnWrapperStyle={styles.accomplishmentsRow}
        renderItem={({ item: badge }) => (
          badge.title ? (
            <BadgeItem
              badge={badge}
              achieved={badge.id in earnedBadges}
              earnedAt={earnedBadges[badge.id]}
              username={user.username}
            />
          ) : (
            <View style={{ flex: 1 }} />
          )
        )}
      />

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
  };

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
  avatarLoadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 50,
    backgroundColor: "rgba(0,0,0,0.3)",
    alignItems: "center",
    justifyContent: "center",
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
  accomplishmentsRow: {
    justifyContent: "space-between",
    marginBottom: Spacing.md,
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
