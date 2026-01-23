import React, { useState, useCallback, useEffect } from "react";
import {
  View,
  FlatList,
  StyleSheet,
  Pressable,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown } from "react-native-reanimated";
import { ThemedText } from "@/components/ThemedText";
import { EmptyState } from "@/components/EmptyState";
import { useAuth } from "@/context/AuthContext";
import { storage } from "@/lib/storage";
import { Colors, Spacing, BorderRadius } from "@/constants/theme";
import type { Review, Venue } from "@/types";

export default function VenuesScreen() {
  const navigation = useNavigation();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();

  const [venues, setVenues] = useState<Venue[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadVenues = useCallback(async () => {
    try {
      const reviews = await storage.getReviews();
      const userReviews = reviews.filter((r) => r.userId === user?.id);
      
      const venueMap = new Map<string, Venue>();
      userReviews.forEach((review) => {
        const key = review.venueName;
        if (venueMap.has(key)) {
          const existing = venueMap.get(key)!;
          venueMap.set(key, {
            ...existing,
            concertCount: (existing.concertCount || 0) + 1,
          });
        } else {
          venueMap.set(key, {
            id: key,
            name: review.venueName,
            city: "",
            country: "",
            concertCount: 1,
          });
        }
      });

      setVenues(Array.from(venueMap.values()));
    } catch (error) {
      console.error("Failed to load venues:", error);
    } finally {
      setIsLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadVenues();
  }, [loadVenues]);

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", () => {
      loadVenues();
    });
    return unsubscribe;
  }, [navigation, loadVenues]);

  const renderItem = ({ item, index }: { item: Venue; index: number }) => (
    <Animated.View entering={FadeInDown.delay(index * 50).springify()}>
      <Pressable
        style={styles.venueCard}
        onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
      >
        <View style={styles.venueIcon}>
          <Feather name="map-pin" size={24} color={Colors.dark.primary} />
        </View>
        <View style={styles.venueDetails}>
          <ThemedText style={styles.venueName}>{item.name}</ThemedText>
          <ThemedText style={styles.venueStats}>
            {item.concertCount} concert{item.concertCount !== 1 ? "s" : ""} attended
          </ThemedText>
        </View>
        <Feather name="chevron-right" size={20} color={Colors.dark.textSecondary} />
      </Pressable>
    </Animated.View>
  );

  const renderEmptyState = () => (
    <EmptyState
      image={require("../../assets/images/empty-venues.png")}
      title="No venues yet"
      message="Start logging concerts to track the venues you've visited!"
    />
  );

  return (
    <View style={[styles.container, { backgroundColor: Colors.dark.backgroundRoot }]}>
      <FlatList
        data={venues}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{
          paddingTop: headerHeight + Spacing.xl,
          paddingBottom: tabBarHeight + Spacing.xl,
          paddingHorizontal: Spacing.lg,
          flexGrow: 1,
        }}
        scrollIndicatorInsets={{ bottom: insets.bottom }}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={renderEmptyState}
        testID="venues-list"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  venueCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  venueIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.dark.backgroundTertiary,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  venueDetails: {
    flex: 1,
  },
  venueName: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.dark.text,
    marginBottom: 2,
  },
  venueStats: {
    fontSize: 14,
    color: Colors.dark.textSecondary,
  },
});
