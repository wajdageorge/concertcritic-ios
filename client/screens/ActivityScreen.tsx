import React, { useState, useCallback, useEffect } from "react";
import {
  View,
  FlatList,
  RefreshControl,
  StyleSheet,
  TextInput,
  Pressable,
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
import { SegmentedControl } from "@/components/SegmentedControl";
import { EmptyState } from "@/components/EmptyState";
import { SkeletonLoader } from "@/components/SkeletonLoader";
import { ThemedText } from "@/components/ThemedText";
import { useAuth } from "@/context/AuthContext";
import { getApiUrl } from "@/lib/query-client";
import { Colors, Spacing, BorderRadius } from "@/constants/theme";
import type { Review, User } from "@/types";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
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

interface UserSearchResult {
  id: string;
  username: string;
  displayName?: string;
  avatarUrl?: string;
}

export default function ActivityScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();

  const [feedType, setFeedType] = useState(0);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [userSearchQuery, setUserSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<UserSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSearch, setShowSearch] = useState(false);

  const [globalReviews, setGlobalReviews] = useState<Review[]>([]);
  const [friendsReviews, setFriendsReviews] = useState<Review[]>([]);

  const mapReviews = (data: { reviews: ReviewFromAPI[] }): Review[] => {
    return data.reviews.map((r: ReviewFromAPI) => ({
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
  };

  const loadReviews = useCallback(async () => {
    try {
      // Load global reviews
      const globalResponse = await fetch(`${getApiUrl()}/api/reviews`);
      if (globalResponse.ok) {
        const data = await globalResponse.json();
        const mappedReviews = mapReviews(data);
        setGlobalReviews(mappedReviews);
        setReviews(mappedReviews);
      }

      // Load friends' reviews if logged in
      if (user) {
        const friendsResponse = await fetch(`${getApiUrl()}/api/reviews?following=${user.id}`);
        if (friendsResponse.ok) {
          const data = await friendsResponse.json();
          setFriendsReviews(mapReviews(data));
        }
      }
    } catch (error) {
      console.error("Failed to load reviews:", error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", () => {
      loadReviews();
    });
    return unsubscribe;
  }, [navigation, loadReviews]);

  const searchUsers = useCallback(async (query: string) => {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    try {
      const response = await fetch(`${getApiUrl()}/api/users/search?q=${encodeURIComponent(query)}`);
      if (response.ok) {
        const data = await response.json();
        setSearchResults(data.users || []);
      }
    } catch (error) {
      console.error("Failed to search users:", error);
    } finally {
      setIsSearching(false);
    }
  }, []);

  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      if (userSearchQuery) {
        searchUsers(userSearchQuery);
      } else {
        setSearchResults([]);
      }
    }, 300);

    return () => clearTimeout(debounceTimer);
  }, [userSearchQuery, searchUsers]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    loadReviews();
  };

  const handleLike = async (reviewId: string) => {
    if (!user) return;

    const review = reviews.find((r) => r.id === reviewId);
    if (!review) return;

    const isCurrentlyLiked = review.isLiked;

    setReviews((prev) =>
      prev.map((r) => {
        if (r.id === reviewId) {
          return {
            ...r,
            isLiked: !r.isLiked,
            likesCount: r.isLiked ? r.likesCount - 1 : r.likesCount + 1,
          };
        }
        return r;
      })
    );

    try {
      const response = await fetch(`${getApiUrl()}/api/reviews/${reviewId}/like`, {
        method: isCurrentlyLiked ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id }),
      });

      if (!response.ok) {
        setReviews((prev) =>
          prev.map((r) => {
            if (r.id === reviewId) {
              return {
                ...r,
                isLiked: isCurrentlyLiked,
                likesCount: isCurrentlyLiked ? r.likesCount + 1 : r.likesCount - 1,
              };
            }
            return r;
          })
        );
      }
    } catch (error) {
      console.error("Failed to toggle like:", error);
    }
  };

  const handleDelete = async (reviewId: string) => {
    try {
      const response = await fetch(`${getApiUrl()}/api/reviews/${reviewId}`, {
        method: "DELETE",
      });

      if (response.ok) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setReviews((prev) => prev.filter((r) => r.id !== reviewId));
      }
    } catch (error) {
      console.error("Failed to delete review:", error);
    }
  };

  const handleReviewPress = (review: Review) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.navigate("ReviewDetail", { review });
  };

  const handleUserPress = (selectedUser: UserSearchResult) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setShowSearch(false);
    setUserSearchQuery("");
    setSearchResults([]);
    
    const userObj: User = {
      id: selectedUser.id,
      username: selectedUser.username,
      displayName: selectedUser.displayName || selectedUser.username,
      avatarUrl: selectedUser.avatarUrl,
      bio: "",
      location: "",
      createdAt: new Date().toISOString(),
    };
    navigation.navigate("UserProfile", { user: userObj });
  };

  const filteredReviews = feedType === 1 ? friendsReviews : globalReviews;

  const renderUserItem = ({ item, index }: { item: UserSearchResult; index: number }) => (
    <Animated.View entering={FadeInDown.delay(index * 30).springify()}>
      <Pressable
        style={styles.userCard}
        onPress={() => handleUserPress(item)}
        testID={`user-result-${index}`}
      >
        {item.avatarUrl ? (
          <Image source={{ uri: item.avatarUrl }} style={styles.userAvatar} />
        ) : (
          <View style={styles.userAvatarPlaceholder}>
            <ThemedText style={styles.userAvatarText}>
              {(item.displayName || item.username).charAt(0).toUpperCase()}
            </ThemedText>
          </View>
        )}
        <View style={styles.userInfo}>
          <ThemedText style={styles.userName}>{item.displayName || item.username}</ThemedText>
          <ThemedText style={styles.userUsername}>@{item.username}</ThemedText>
        </View>
        <Feather name="chevron-right" size={20} color={Colors.dark.textSecondary} />
      </Pressable>
    </Animated.View>
  );

  const handleReviewUserPress = (review: Review) => {
    if (!review.user) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    
    const userObj: User = {
      id: review.user.id,
      username: review.user.username,
      displayName: review.user.displayName || review.user.username,
      avatarUrl: review.user.avatarUrl,
      bio: review.user.bio || "",
      location: review.user.location || "",
      createdAt: review.user.createdAt,
    };
    navigation.navigate("UserProfile", { user: userObj });
  };

  const renderItem = ({ item, index }: { item: Review; index: number }) => (
    <Animated.View entering={FadeInDown.delay(index * 50).springify()}>
      <ReviewCard
        review={item}
        onPress={() => handleReviewPress(item)}
        onUserPress={() => handleReviewUserPress(item)}
        onLikePress={() => handleLike(item.id)}
        showDeleteButton={item.userId === user?.id}
        onDeletePress={() => handleDelete(item.id)}
      />
    </Animated.View>
  );

  const renderEmptyState = () => (
    <EmptyState
      image={require("../../assets/images/empty-feed.png")}
      title={feedType === 0 ? "No activity yet" : "No friends yet"}
      message={
        feedType === 0
          ? "Be the first to share a concert experience!"
          : "Follow some friends to see their reviews here"
      }
    />
  );

  return (
    <View style={[styles.container, { backgroundColor: Colors.dark.backgroundRoot }]}>
      <View style={[styles.controlsContainer, { top: headerHeight + Spacing.sm }]}>
        <View style={styles.searchRow}>
          <Pressable
            style={[styles.searchToggle, showSearch && styles.searchToggleActive]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setShowSearch(!showSearch);
              if (showSearch) {
                setUserSearchQuery("");
                setSearchResults([]);
              }
            }}
            testID="button-toggle-search"
          >
            <Feather
              name="search"
              size={20}
              color={showSearch ? Colors.dark.backgroundRoot : Colors.dark.text}
            />
          </Pressable>
          {showSearch ? (
            <View style={styles.searchBar}>
              <TextInput
                style={styles.searchInput}
                placeholder="Search users..."
                placeholderTextColor={Colors.dark.textSecondary}
                value={userSearchQuery}
                onChangeText={setUserSearchQuery}
                autoCapitalize="none"
                autoCorrect={false}
                testID="input-user-search"
              />
              {isSearching ? (
                <Feather name="loader" size={18} color={Colors.dark.textSecondary} />
              ) : null}
            </View>
          ) : (
            <View style={styles.segmentedControlContainer}>
              <SegmentedControl
                segments={["Global", "Friends"]}
                selectedIndex={feedType}
                onChange={setFeedType}
              />
            </View>
          )}
        </View>
      </View>

      {showSearch && searchResults.length > 0 ? (
        <FlatList
          data={searchResults}
          renderItem={renderUserItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{
            paddingTop: headerHeight + Spacing["4xl"] + 40,
            paddingBottom: tabBarHeight + Spacing.xl,
            paddingHorizontal: Spacing.lg,
            flexGrow: 1,
          }}
          scrollIndicatorInsets={{ bottom: insets.bottom }}
          showsVerticalScrollIndicator={false}
          testID="user-search-results"
        />
      ) : showSearch && userSearchQuery && !isSearching && searchResults.length === 0 ? (
        <View style={[styles.emptySearchContainer, { paddingTop: headerHeight + Spacing["4xl"] + 60 }]}>
          <EmptyState
            image={require("../../assets/images/empty-search.png")}
            title="No users found"
            message="Try searching with a different username"
          />
        </View>
      ) : isLoading ? (
        <View
          style={[
            styles.skeletonContainer,
            {
              paddingTop: headerHeight + Spacing["4xl"] + 40,
              paddingBottom: tabBarHeight + Spacing.xl,
            },
          ]}
        >
          <SkeletonLoader type="review" count={3} />
        </View>
      ) : (
        <FlatList
          data={filteredReviews}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{
            paddingTop: headerHeight + Spacing["4xl"] + 40,
            paddingBottom: tabBarHeight + Spacing.xl,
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
              progressViewOffset={headerHeight + 60}
            />
          }
          ListEmptyComponent={renderEmptyState}
          testID="activity-reviews-list"
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  controlsContainer: {
    position: "absolute",
    left: Spacing.lg,
    right: Spacing.lg,
    zIndex: 10,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  searchToggle: {
    width: Spacing.inputHeight,
    height: Spacing.inputHeight,
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    alignItems: "center",
    justifyContent: "center",
  },
  searchToggleActive: {
    backgroundColor: Colors.dark.primary,
    borderColor: Colors.dark.primary,
  },
  searchBar: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    height: Spacing.inputHeight,
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: Colors.dark.text,
    height: "100%",
  },
  segmentedControlContainer: {
    flex: 1,
  },
  skeletonContainer: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
  },
  emptySearchContainer: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
  },
  userCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  userAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  userAvatarPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.dark.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  userAvatarText: {
    fontSize: 18,
    fontWeight: "600",
    color: Colors.dark.backgroundRoot,
  },
  userInfo: {
    flex: 1,
    marginLeft: Spacing.md,
  },
  userName: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.dark.text,
  },
  userUsername: {
    fontSize: 14,
    color: Colors.dark.textSecondary,
  },
});
