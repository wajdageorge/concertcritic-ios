import React, { useState, useCallback, useEffect } from "react";
import {
  View,
  FlatList,
  RefreshControl,
  StyleSheet,
  Pressable,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { Feather } from "@expo/vector-icons";
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { ReviewCard } from "@/components/ReviewCard";
import { SegmentedControl } from "@/components/SegmentedControl";
import { EmptyState } from "@/components/EmptyState";
import { SkeletonLoader } from "@/components/SkeletonLoader";
import { useAuth } from "@/context/AuthContext";
import { storage, SAMPLE_REVIEWS } from "@/lib/storage";
import { Colors, Spacing } from "@/constants/theme";
import type { Review } from "@/types";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export default function FeedScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();

  const [feedType, setFeedType] = useState(0);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fabScale = useSharedValue(1);
  const fabAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: fabScale.value }],
  }));

  const loadReviews = useCallback(async () => {
    try {
      const savedReviews = await storage.getReviews();
      const allReviews = [...savedReviews, ...SAMPLE_REVIEWS];
      setReviews(allReviews);
    } catch (error) {
      console.error("Failed to load reviews:", error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", () => {
      loadReviews();
    });
    return unsubscribe;
  }, [navigation, loadReviews]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    loadReviews();
  };

  const handleLike = async (reviewId: string) => {
    await storage.toggleLike(reviewId);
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
  };

  const handleDelete = async (reviewId: string) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await storage.deleteReview(reviewId);
    setReviews((prev) => prev.filter((r) => r.id !== reviewId));
  };

  const handleFabPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    fabScale.value = withSpring(0.9, { damping: 10 }, () => {
      fabScale.value = withSpring(1);
    });
    navigation.navigate("CreateReview");
  };

  const filteredReviews =
    feedType === 1
      ? reviews.filter((r) => r.userId === user?.id)
      : reviews;

  const renderItem = ({ item, index }: { item: Review; index: number }) => (
    <Animated.View entering={FadeInDown.delay(index * 50).springify()}>
      <ReviewCard
        review={item}
        onLikePress={() => handleLike(item.id)}
        onDeletePress={() => handleDelete(item.id)}
        showDeleteButton={item.userId === user?.id}
        onUserPress={() => {
          if (item.user) {
            navigation.navigate("UserProfile", { user: item.user });
          }
        }}
      />
    </Animated.View>
  );

  const renderEmptyState = () => (
    <EmptyState
      image={require("../../assets/images/empty-feed.png")}
      title="No reviews yet"
      message="Be the first to log a concert and share your experience!"
    />
  );

  return (
    <View style={[styles.container, { backgroundColor: Colors.dark.backgroundRoot }]}>
      <View style={[styles.segmentContainer, { top: headerHeight + Spacing.sm }]}>
        <SegmentedControl
          segments={["Global", "Friends"]}
          selectedIndex={feedType}
          onChange={setFeedType}
        />
      </View>

      {isLoading ? (
        <View
          style={[
            styles.skeletonContainer,
            {
              paddingTop: headerHeight + Spacing["5xl"],
              paddingBottom: tabBarHeight + Spacing.xl,
            },
          ]}
        >
          <SkeletonLoader type="review" count={4} />
        </View>
      ) : (
        <FlatList
          data={filteredReviews}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{
            paddingTop: headerHeight + Spacing["5xl"],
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
          testID="feed-list"
        />
      )}

      <AnimatedPressable
        onPress={handleFabPress}
        style={[
          styles.fab,
          { bottom: tabBarHeight + Spacing.lg },
          fabAnimatedStyle,
        ]}
        testID="button-create-review"
      >
        <Feather name="plus" size={28} color={Colors.dark.text} />
      </AnimatedPressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  segmentContainer: {
    position: "absolute",
    left: Spacing.lg,
    right: Spacing.lg,
    zIndex: 10,
  },
  skeletonContainer: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
  },
  fab: {
    position: "absolute",
    right: Spacing.lg,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.dark.primary,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: Colors.dark.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
  },
});
