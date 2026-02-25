import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  Image,
  Pressable,
  ActivityIndicator,
} from "react-native";
import { useRoute, RouteProp } from "@react-navigation/native";
import { useHeaderHeight } from "@react-navigation/elements";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as WebBrowser from "expo-web-browser";
import Animated, { FadeInDown } from "react-native-reanimated";
import { ThemedText } from "@/components/ThemedText";
import { Button } from "@/components/Button";
import { useAuth } from "@/context/AuthContext";
import { getApiUrl } from "@/lib/query-client";
import { Colors, Spacing, BorderRadius } from "@/constants/theme";
import type { UpcomingEvent, User } from "@/types";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";

type EventDetailRouteProp = RouteProp<RootStackParamList, "EventDetail">;

export default function EventDetailScreen() {
  const route = useRoute<EventDetailRouteProp>();
  const headerHeight = useHeaderHeight();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { event } = route.params;

  const [isBookmarked, setIsBookmarked] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isBookmarkLoading, setIsBookmarkLoading] = useState(false);
  const [friendsGoing, setFriendsGoing] = useState<User[]>([]);

  const checkBookmarkStatus = useCallback(async () => {
    if (!user) {
      setIsLoading(false);
      return;
    }

    try {
      const response = await fetch(
        new URL(`/api/bookmarks/check?eventId=${event.id}`, getApiUrl()).toString(),
        {
          headers: {
            "x-user-id": user.id,
          },
        }
      );
      const data = await response.json();
      setIsBookmarked(data.isBookmarked);
    } catch (error) {
      console.error("Failed to check bookmark status:", error);
    } finally {
      setIsLoading(false);
    }
  }, [user, event.id]);

  const fetchFriendsGoing = useCallback(async () => {
    if (!user) return;
    try {
      const response = await fetch(
        new URL(`/api/events/${event.id}/friends-going`, getApiUrl()).toString(),
        { headers: { "x-user-id": user.id } }
      );
      if (response.ok) {
        const data = await response.json();
        setFriendsGoing(data.friends || []);
      }
    } catch (error) {
      console.error("Failed to fetch friends going:", error);
    }
  }, [user, event.id]);

  useEffect(() => {
    checkBookmarkStatus();
    fetchFriendsGoing();
  }, [checkBookmarkStatus, fetchFriendsGoing]);

  const handleBookmark = async () => {
    if (!user || isBookmarkLoading) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsBookmarkLoading(true);

    try {
      if (isBookmarked) {
        await fetch(
          new URL(`/api/bookmarks/${event.id}`, getApiUrl()).toString(),
          {
            method: "DELETE",
            headers: {
              "x-user-id": user.id,
            },
          }
        );
        setIsBookmarked(false);
      } else {
        await fetch(new URL("/api/bookmarks", getApiUrl()).toString(), {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-user-id": user.id,
          },
          body: JSON.stringify({
            eventId: event.id,
            artistName: event.artistName,
            venueName: event.venueName,
            venueId: event.venueId,
            eventDate: event.date,
            eventTime: event.time,
            city: event.city,
            imageUrl: event.imageUrl,
            priceRange: event.priceRange,
            ticketUrl: event.ticketUrl,
            description: event.description,
          }),
        });
        setIsBookmarked(true);
      }
    } catch (error) {
      console.error("Failed to toggle bookmark:", error);
    } finally {
      setIsBookmarkLoading(false);
    }
  };

  const handleGetTickets = async () => {
    if (event.ticketUrl) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      await WebBrowser.openBrowserAsync(event.ticketUrl);
    }
  };

  const formatEventDate = (dateString: string, timeString?: string) => {
    const date = new Date(dateString);
    const options: Intl.DateTimeFormatOptions = {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    };
    let formatted = date.toLocaleDateString("en-US", options);
    if (timeString) {
      const [hours, minutes] = timeString.split(":");
      const hour = parseInt(hours, 10);
      const ampm = hour >= 12 ? "PM" : "AM";
      const hour12 = hour % 12 || 12;
      formatted += ` at ${hour12}:${minutes} ${ampm}`;
    }
    return formatted;
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{
        paddingTop: headerHeight + Spacing.md,
        paddingBottom: insets.bottom + Spacing.xl,
      }}
      showsVerticalScrollIndicator={false}
    >
      <Animated.View entering={FadeInDown.springify()}>
        {event.imageUrl ? (
          <Image source={{ uri: event.imageUrl }} style={styles.heroImage} />
        ) : (
          <View style={[styles.heroImage, styles.placeholderImage]}>
            <Feather name="music" size={64} color={Colors.dark.textSecondary} />
          </View>
        )}

        <View style={styles.content}>
          <View style={styles.header}>
            <View style={styles.headerText}>
              <ThemedText style={styles.artistName}>{event.artistName}</ThemedText>
              <ThemedText style={styles.eventDate}>
                {formatEventDate(event.date, event.time)}
              </ThemedText>
            </View>
            <Pressable
              style={[
                styles.bookmarkButton,
                isBookmarked && styles.bookmarkButtonActive,
              ]}
              onPress={handleBookmark}
              disabled={isLoading || isBookmarkLoading || !user}
              testID="button-bookmark"
            >
              {isBookmarkLoading ? (
                <ActivityIndicator size="small" color={Colors.dark.primary} />
              ) : (
                <Feather
                  name={isBookmarked ? "bookmark" : "bookmark"}
                  size={24}
                  color={isBookmarked ? Colors.dark.primary : Colors.dark.textSecondary}
                  style={isBookmarked ? { opacity: 1 } : { opacity: 0.7 }}
                />
              )}
            </Pressable>
          </View>

          <View style={styles.venueSection}>
            <View style={styles.venueRow}>
              <Feather name="map-pin" size={18} color={Colors.dark.textSecondary} />
              <View style={styles.venueInfo}>
                <ThemedText style={styles.venueName}>{event.venueName}</ThemedText>
                <ThemedText style={styles.venueCity}>{event.city}</ThemedText>
              </View>
            </View>
          </View>

          {friendsGoing.length > 0 ? (
            <View style={styles.friendsGoingSection}>
              <ThemedText style={styles.friendsGoingTitle}>Friends interested</ThemedText>
              <View style={styles.friendsGoingRow}>
                <View style={styles.friendsAvatars}>
                  {friendsGoing.slice(0, 3).map((friend, index) => (
                    <View
                      key={friend.id}
                      style={[
                        styles.friendAvatar,
                        index > 0 ? { marginLeft: -8 } : undefined,
                      ]}
                    >
                      <Feather name="user" size={14} color={Colors.dark.textSecondary} />
                    </View>
                  ))}
                </View>
                <ThemedText style={styles.friendsGoingText}>
                  {friendsGoing.length === 1
                    ? `${friendsGoing[0].displayName || friendsGoing[0].username}`
                    : friendsGoing.length <= 3
                    ? friendsGoing.map(f => f.displayName || f.username).join(", ")
                    : `${friendsGoing.slice(0, 2).map(f => f.displayName || f.username).join(", ")} + ${friendsGoing.length - 2} others`}
                </ThemedText>
              </View>
            </View>
          ) : null}

          {event.priceRange ? (
            <View style={styles.priceSection}>
              <Feather name="tag" size={18} color={Colors.dark.textSecondary} />
              <ThemedText style={styles.priceText}>{event.priceRange}</ThemedText>
            </View>
          ) : null}

          {event.description ? (
            <View style={styles.descriptionSection}>
              <ThemedText style={styles.sectionTitle}>About</ThemedText>
              <ThemedText style={styles.description}>{event.description}</ThemedText>
            </View>
          ) : (
            <View style={styles.descriptionSection}>
              <ThemedText style={styles.sectionTitle}>About</ThemedText>
              <ThemedText style={styles.description}>
                Don't miss {event.artistName} live at {event.venueName} in {event.city}!
                {event.priceRange ? ` Tickets starting at ${event.priceRange}.` : ""}
              </ThemedText>
            </View>
          )}

          {event.ticketUrl ? (
            <Button
              onPress={handleGetTickets}
              style={styles.ticketButton}
              testID="button-get-tickets"
            >
              <View style={styles.ticketButtonContent}>
                <Feather name="external-link" size={18} color={Colors.dark.backgroundRoot} />
                <ThemedText style={styles.ticketButtonText}>Get Tickets</ThemedText>
              </View>
            </Button>
          ) : null}

          {user ? (
            <Pressable
              style={styles.wishlistHint}
              onPress={handleBookmark}
              disabled={isBookmarkLoading}
            >
              <Feather
                name={isBookmarked ? "check-circle" : "bookmark"}
                size={16}
                color={isBookmarked ? Colors.dark.primary : Colors.dark.textSecondary}
              />
              <ThemedText style={styles.wishlistHintText}>
                {isBookmarked
                  ? "Saved to your wishlist"
                  : "Add to wishlist to save for later"}
              </ThemedText>
            </Pressable>
          ) : null}
        </View>
      </Animated.View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.dark.backgroundRoot,
  },
  heroImage: {
    width: "100%",
    height: 280,
    backgroundColor: Colors.dark.backgroundSecondary,
  },
  placeholderImage: {
    justifyContent: "center",
    alignItems: "center",
  },
  content: {
    padding: Spacing.lg,
    gap: Spacing.lg,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  headerText: {
    flex: 1,
    marginRight: Spacing.md,
  },
  artistName: {
    fontSize: 28,
    fontWeight: "700",
    color: Colors.dark.text,
    marginBottom: Spacing.xs,
  },
  eventDate: {
    fontSize: 16,
    color: Colors.dark.primary,
    fontWeight: "500",
  },
  bookmarkButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.dark.backgroundSecondary,
    justifyContent: "center",
    alignItems: "center",
  },
  bookmarkButtonActive: {
    backgroundColor: Colors.dark.backgroundTertiary,
  },
  venueSection: {
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
  },
  venueRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.sm,
  },
  venueInfo: {
    flex: 1,
  },
  venueName: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.dark.text,
  },
  venueCity: {
    fontSize: 14,
    color: Colors.dark.textSecondary,
    marginTop: 2,
  },
  priceSection: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
  },
  priceText: {
    fontSize: 16,
    color: Colors.dark.text,
  },
  descriptionSection: {
    gap: Spacing.sm,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: Colors.dark.text,
  },
  description: {
    fontSize: 15,
    color: Colors.dark.textSecondary,
    lineHeight: 22,
  },
  ticketButton: {
    marginTop: Spacing.sm,
  },
  ticketButtonContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  ticketButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.dark.backgroundRoot,
  },
  wishlistHint: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.xs,
    paddingVertical: Spacing.sm,
  },
  wishlistHintText: {
    fontSize: 14,
    color: Colors.dark.textSecondary,
  },
  friendsGoingSection: {
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
  },
  friendsGoingTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.dark.textSecondary,
    marginBottom: Spacing.sm,
  },
  friendsGoingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  friendsAvatars: {
    flexDirection: "row",
    alignItems: "center",
  },
  friendAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.dark.backgroundTertiary,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: Colors.dark.backgroundSecondary,
  },
  friendsGoingText: {
    fontSize: 14,
    color: Colors.dark.text,
    flex: 1,
  },
});
