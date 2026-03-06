import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  FlatList,
  StyleSheet,
  Pressable,
  Alert,
  Platform,
  RefreshControl,
  Image,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown } from "react-native-reanimated";
import { ReviewCard } from "@/components/ReviewCard";
import { EmptyState } from "@/components/EmptyState";
import { SkeletonLoader } from "@/components/SkeletonLoader";
import { ThemedText } from "@/components/ThemedText";
import { useAuth } from "@/context/AuthContext";
import { getApiUrl } from "@/lib/query-client";
import { Colors, Spacing, BorderRadius } from "@/constants/theme";
import type { Review, Bookmark } from "@/types";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";

interface UserStats {
  concerts: number;
  artists: number;
  venues: number;
}

interface FollowCounts {
  followers: number;
  following: number;
}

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
    displayName: string;
    avatarUrl?: string;
    bio?: string;
    location?: string;
    createdAt: string;
  };
}

export default function ProfileScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const insets = useSafeAreaInsets();
  const { user, signOut, refreshUser } = useAuth();

  const [reviews, setReviews] = useState<Review[]>([]);
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [stats, setStats] = useState<UserStats>({ concerts: 0, artists: 0, venues: 0 });
  const [followCounts, setFollowCounts] = useState<FollowCounts>({ followers: 0, following: 0 });
  const [earnedBadgeIds, setEarnedBadgeIds] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadUserData = useCallback(async (shouldRefreshUser: boolean = false) => {
    if (!user?.id) return;
    
    try {
      if (shouldRefreshUser) {
        await refreshUser();
      }
      
      const [userResponse, reviewsResponse, bookmarksResponse, badgesResponse] = await Promise.all([
        fetch(`${getApiUrl()}/api/users/${user.id}`),
        fetch(`${getApiUrl()}/api/reviews?userId=${user.id}`),
        fetch(`${getApiUrl()}/api/bookmarks`, {
          headers: { "x-user-id": user.id },
        }),
        fetch(`${getApiUrl()}/api/users/${user.id}/badges`),
      ]);

      if (userResponse.ok) {
        const userData = await userResponse.json();
        setStats(userData.stats);
        setFollowCounts(userData.followCounts);
      }

      if (badgesResponse.ok) {
        const badgesData = await badgesResponse.json();
        setEarnedBadgeIds(new Set(badgesData.badges.map((b: any) => b.badgeId)));
      }

      if (reviewsResponse.ok) {
        const reviewsData = await reviewsResponse.json();
        const mappedReviews: Review[] = reviewsData.reviews.map((r: ReviewFromAPI) => ({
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
            displayName: r.user.displayName,
            avatarUrl: r.user.avatarUrl,
            bio: r.user.bio || "",
            location: r.user.location || "",
            createdAt: r.user.createdAt,
          } : undefined,
        }));
        setReviews(mappedReviews);
      }

      if (bookmarksResponse.ok) {
        const bookmarksData = await bookmarksResponse.json();
        setBookmarks(bookmarksData.bookmarks || []);
      }
    } catch (error) {
      console.error("Failed to load user data:", error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [user?.id, refreshUser]);

  useEffect(() => {
    if (user?.id) {
      loadUserData(true);
    }
  }, [user?.id]);

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", () => {
      loadUserData(true);
    });
    return unsubscribe;
  }, [navigation]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    loadUserData(true);
  };

  const handleEditProfile = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.navigate("EditProfile");
  };

  const handleSignOut = () => {
    if (Platform.OS === "web") {
      signOut();
      return;
    }
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign Out",
        style: "destructive",
        onPress: async () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          await signOut();
        },
      },
    ]);
  };

  const handleDelete = async (reviewId: string) => {
    try {
      const response = await fetch(`${getApiUrl()}/api/reviews/${reviewId}`, {
        method: "DELETE",
      });

      if (response.ok) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setReviews((prev) => prev.filter((r) => r.id !== reviewId));
        loadUserData();
      }
    } catch (error) {
      console.error("Failed to delete review:", error);
    }
  };

  const renderHeader = () => {
    return (
    <View style={styles.profileHeader}>
      {user?.avatarUrl && user.avatarUrl.length > 0 ? (
        <Image source={{ uri: user.avatarUrl }} style={styles.avatarImage} />
      ) : (
        <View style={styles.avatarPlaceholder}>
          <Feather name="user" size={48} color={Colors.dark.textSecondary} />
        </View>
      )}

      <ThemedText style={styles.displayName}>
        {user?.displayName || "Anonymous"}
      </ThemedText>
      <ThemedText style={styles.username}>@{user?.username || "user"}</ThemedText>

      {user?.bio ? (
        <ThemedText style={styles.bio}>{user.bio}</ThemedText>
      ) : null}

      {user?.location ? (
        <View style={styles.locationRow}>
          <Feather name="map-pin" size={14} color={Colors.dark.textSecondary} />
          <ThemedText style={styles.location}>{user.location}</ThemedText>
        </View>
      ) : null}

      <View style={styles.followRow}>
        <Pressable
          style={styles.followItem}
          onPress={() => {
            if (!user) return;
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            navigation.navigate("FollowList", { userId: user.id, type: "followers" });
          }}
          testID="button-followers"
        >
          <ThemedText style={styles.followNumber}>{followCounts.followers}</ThemedText>
          <ThemedText style={styles.followLabel}>Followers</ThemedText>
        </Pressable>
        <View style={styles.followDivider} />
        <Pressable
          style={styles.followItem}
          onPress={() => {
            if (!user) return;
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            navigation.navigate("FollowList", { userId: user.id, type: "following" });
          }}
          testID="button-following"
        >
          <ThemedText style={styles.followNumber}>{followCounts.following}</ThemedText>
          <ThemedText style={styles.followLabel}>Following</ThemedText>
        </Pressable>
      </View>

      <View style={styles.statsContainer}>
        <View style={styles.statItem}>
          <ThemedText style={styles.statNumber}>{stats.concerts}</ThemedText>
          <ThemedText style={styles.statLabel}>Concerts</ThemedText>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <ThemedText style={styles.statNumber}>{stats.artists}</ThemedText>
          <ThemedText style={styles.statLabel}>Artists</ThemedText>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <ThemedText style={styles.statNumber}>{stats.venues}</ThemedText>
          <ThemedText style={styles.statLabel}>Venues</ThemedText>
        </View>
      </View>

      <View style={styles.buttonRow}>
        <Pressable
          onPress={handleEditProfile}
          style={styles.editButton}
          testID="button-edit-profile"
        >
          <ThemedText style={styles.editButtonText}>Edit Profile</ThemedText>
        </Pressable>
        <Pressable
          onPress={handleSignOut}
          style={styles.signOutButton}
          testID="button-sign-out"
        >
          <Feather name="log-out" size={20} color="#E84855" />
        </Pressable>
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
                onPress={() => handleWishlistItemPress(bookmark)}
                testID={`wishlist-item-${index}`}
              >
                <View style={styles.wishlistInfo}>
                  <ThemedText style={styles.wishlistArtist} numberOfLines={1}>
                    {bookmark.artistName}
                  </ThemedText>
                  <ThemedText style={styles.wishlistDetails} numberOfLines={1}>
                    {formatWishlistDate(bookmark.eventDate)} · {bookmark.venueName}
                  </ThemedText>
                </View>
                <Pressable
                  style={styles.wishlistRemove}
                  onPress={() => handleRemoveBookmark(bookmark.eventId)}
                  hitSlop={8}
                >
                  <Feather name="x" size={16} color={Colors.dark.textSecondary} />
                </Pressable>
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

      <ThemedText style={styles.sectionTitle}>My Reviews</ThemedText>
    </View>
  );
  };

  const formatWishlistDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  const handleWishlistItemPress = (bookmark: Bookmark) => {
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
  };

  const handleRemoveBookmark = async (eventId: string) => {
    if (!user) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      await fetch(`${getApiUrl()}/api/bookmarks/${eventId}`, {
        method: "DELETE",
        headers: { "x-user-id": user.id },
      });
      setBookmarks((prev) => prev.filter((b) => b.eventId !== eventId));
    } catch (error) {
      console.error("Failed to remove bookmark:", error);
    }
  };

  const renderItem = ({ item, index }: { item: Review; index: number }) => (
    <Animated.View entering={FadeInDown.delay(index * 50).springify()}>
      <ReviewCard
        review={item}
        showDeleteButton
        onDeletePress={() => handleDelete(item.id)}
      />
    </Animated.View>
  );

  const renderEmptyState = () => (
    <EmptyState
      image={require("../../assets/images/empty-profile.png")}
      title="No concerts logged yet"
      message="Start logging your concert experiences!"
    />
  );

  return (
    <View style={[styles.container, { backgroundColor: Colors.dark.backgroundRoot }]}>
      {isLoading ? (
        <View
          style={[
            styles.skeletonContainer,
            {
              paddingTop: headerHeight + Spacing.xl,
              paddingBottom: tabBarHeight + Spacing.xl,
            },
          ]}
        >
          <View style={styles.skeletonHeader}>
            <View style={styles.skeletonAvatar} />
            <View style={styles.skeletonName} />
            <View style={styles.skeletonUsername} />
          </View>
          <SkeletonLoader type="review" count={2} />
        </View>
      ) : (
        <FlatList
          data={reviews}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={renderHeader}
          contentContainerStyle={{
            paddingTop: headerHeight + Spacing.xl,
            paddingBottom: tabBarHeight + Spacing.xl,
            paddingHorizontal: Spacing.lg,
            flexGrow: 1,
          }}
          scrollIndicatorInsets={{ bottom: insets.bottom }}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={renderEmptyState}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              tintColor={Colors.dark.primary}
            />
          }
          testID="profile-reviews-list"
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  skeletonContainer: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
  },
  skeletonHeader: {
    alignItems: "center",
    marginBottom: Spacing["3xl"],
  },
  skeletonAvatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: Colors.dark.backgroundSecondary,
    marginBottom: Spacing.lg,
  },
  skeletonName: {
    width: 150,
    height: 24,
    borderRadius: 6,
    backgroundColor: Colors.dark.backgroundSecondary,
    marginBottom: Spacing.sm,
  },
  skeletonUsername: {
    width: 100,
    height: 16,
    borderRadius: 4,
    backgroundColor: Colors.dark.backgroundSecondary,
  },
  profileHeader: {
    alignItems: "center",
    marginBottom: Spacing.xl,
  },
  avatarImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
    marginBottom: Spacing.lg,
  },
  avatarPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: Colors.dark.backgroundSecondary,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.lg,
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
  followRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: Spacing.lg,
  },
  followItem: {
    alignItems: "center",
    paddingHorizontal: Spacing.xl,
  },
  followNumber: {
    fontSize: 18,
    fontWeight: "700",
    color: Colors.dark.text,
  },
  followLabel: {
    fontSize: 13,
    color: Colors.dark.textSecondary,
    marginTop: 2,
  },
  followDivider: {
    width: 1,
    height: 30,
    backgroundColor: Colors.dark.border,
  },
  statsContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.xl,
    marginTop: Spacing.lg,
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
  buttonRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginTop: Spacing.xl,
    width: "100%",
  },
  editButton: {
    flex: 1,
    height: 44,
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  editButtonText: {
    fontSize: 15,
    fontWeight: "600",
    color: Colors.dark.text,
  },
  signOutButton: {
    width: 44,
    height: 44,
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#E84855",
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
    justifyContent: "space-between",
    width: "100%",
    gap: Spacing.sm,
  },
  accomplishmentItem: {
    width: "31%",
    alignItems: "center",
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
  },
  accomplishmentLocked: {
    opacity: 0.5,
  },
  accomplishmentIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.dark.backgroundTertiary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.sm,
  },
  accomplishmentIconAchieved: {
    backgroundColor: Colors.dark.primary,
  },
  accomplishmentTitle: {
    fontSize: 12,
    fontWeight: "600",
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
  wishlistRemove: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.dark.backgroundTertiary,
    alignItems: "center",
    justifyContent: "center",
  },
  wishlistMore: {
    fontSize: 13,
    color: Colors.dark.textSecondary,
    textAlign: "center",
    marginTop: Spacing.xs,
  },
});
