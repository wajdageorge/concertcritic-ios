import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  FlatList,
  StyleSheet,
  Image,
  Pressable,
  Alert,
  Platform,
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
import { storage } from "@/lib/storage";
import { Colors, Spacing, BorderRadius } from "@/constants/theme";
import type { Review, UserStats } from "@/types";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";

export default function ProfileScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const insets = useSafeAreaInsets();
  const { user, signOut } = useAuth();

  const [reviews, setReviews] = useState<Review[]>([]);
  const [stats, setStats] = useState<UserStats>({
    totalConcerts: 0,
    uniqueArtists: 0,
    uniqueVenues: 0,
  });
  const [isLoading, setIsLoading] = useState(true);

  const loadUserData = useCallback(async () => {
    try {
      const savedReviews = await storage.getReviews();
      const userReviews = savedReviews.filter((r) => r.userId === user?.id);
      setReviews(userReviews);

      const uniqueArtists = new Set(userReviews.map((r) => r.artistName)).size;
      const uniqueVenues = new Set(userReviews.map((r) => r.venueName)).size;

      setStats({
        totalConcerts: userReviews.length,
        uniqueArtists,
        uniqueVenues,
      });
    } catch (error) {
      console.error("Failed to load user data:", error);
    } finally {
      setIsLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadUserData();
  }, [loadUserData]);

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", () => {
      loadUserData();
    });
    return unsubscribe;
  }, [navigation, loadUserData]);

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
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await storage.deleteReview(reviewId);
    setReviews((prev) => prev.filter((r) => r.id !== reviewId));
    loadUserData();
  };

  const renderHeader = () => (
    <View style={styles.profileHeader}>
      <View style={styles.avatarContainer}>
        {user?.avatarUrl ? (
          <Image source={{ uri: user.avatarUrl }} style={styles.avatar} />
        ) : (
          <View style={styles.avatarPlaceholder}>
            <Feather name="user" size={48} color={Colors.dark.textSecondary} />
          </View>
        )}
      </View>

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
          <Feather name="log-out" size={20} color={Colors.dark.primary} />
        </Pressable>
      </View>

      <ThemedText style={styles.sectionTitle}>My Reviews</ThemedText>
    </View>
  );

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
    borderColor: Colors.dark.primary,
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
